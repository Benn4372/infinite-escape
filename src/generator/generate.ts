// Room generator: backward chaining from the exit door, then a fairness check.
// See the technical design doc, "Procedural generation" and "Areas and navigation".

import { FAMILIES, KEY_LABELS } from '../core/markers';
import { mixSeed, Rng, stream } from '../core/rng';
import {
  GENERATOR_VERSION,
  type Area,
  type AreaId,
  type Clue,
  type Connector,
  type Content,
  type Guard,
  type ItemDef,
  type Lock,
  type LockId,
  type MarkerFamily,
  type ObjectKind,
  type RecentRoom,
  type Room,
  type RoomObject,
} from '../core/types';
import { mechanicsFor, recentPenaltyWeight, type MechanicId } from '../mechanics';
import { paramsFor, type GenParams } from './params';
import { validateRoom } from './solver';

export const MAX_ATTEMPTS = 20;
export const SLOTS_PER_AREA = 6;

const AREA_NAMES = ['Main lab', 'Storage bay', 'Office', 'Clean room', 'Server closet', 'Prep room'];
const LANDMARKS: ObjectKind[] = ['specimen-tank', 'workbench', 'bookshelf'];
const WALL_KINDS: ObjectKind[] = ['painting', 'poster', 'clock', 'whiteboard'];
const LOCKABLE_KINDS: ObjectKind[] = ['safe', 'locker', 'cabinet', 'toolbox', 'filing-cabinet', 'crate'];
const SEARCH_KINDS: ObjectKind[] = ['desk', 'plant', 'bookshelf', 'workbench', 'crate'];
const HERRINGS = ['Room 214', 'Est. 1962', 'Rack 7', 'Batch 0381', 'Shelf 12', 'Lot 55'];

const KIND_NAMES: Record<ObjectKind, string> = {
  'exit-door': 'exit door',
  cabinet: 'cabinet',
  desk: 'desk',
  locker: 'locker',
  safe: 'safe',
  toolbox: 'toolbox',
  painting: 'painting',
  poster: 'poster',
  clock: 'clock',
  whiteboard: 'whiteboard',
  plant: 'potted plant',
  bookshelf: 'bookshelf',
  crate: 'crate',
  'specimen-tank': 'specimen tank',
  workbench: 'workbench',
  'filing-cabinet': 'filing cabinet',
};
const QUALIFIERS = ['grey', 'tall', 'small', 'old', 'green', 'dented', 'white', 'narrow'];

class GenFail extends Error {}

interface Need {
  content: Content;
  forLock: LockId;
}

class Builder {
  areas: Area[] = [];
  connectors: Connector[] = [];
  objects: RoomObject[] = [];
  locks: Lock[] = [];
  items: ItemDef[] = [];
  clues: Clue[] = [];
  /** deps.get(a) = locks that must be open before lock a can be opened. */
  deps = new Map<LockId, Set<LockId>>();
  queue: Need[] = [];
  steps = 0;
  private n = 0;
  private usedFamilies: MarkerFamily[] = [];
  private usedKeyLabels: string[] = [];
  private usedNames: string[] = [];
  mechanicsUsed = new Set<MechanicId>();

  constructor(
    readonly params: GenParams,
    readonly targetSteps: number,
    readonly rng: Rng,
    readonly names: Rng,
    readonly recent: RecentRoom[],
    readonly roomNumber: number,
  ) {}

  id(prefix: string): string {
    this.n += 1;
    return `${prefix}${this.n}`;
  }

  name(kind: ObjectKind): string {
    const base = KIND_NAMES[kind];
    if (!this.usedNames.includes(base)) {
      this.usedNames.push(base);
      return base;
    }
    for (const q of this.names.shuffle(QUALIFIERS)) {
      const candidate = `${q} ${base}`;
      if (!this.usedNames.includes(candidate)) {
        this.usedNames.push(candidate);
        return candidate;
      }
    }
    throw new GenFail('ran out of object names');
  }

  /** Kinds from `list`, minus the area's landmark kind, so the landmark stays unique. */
  kindsFor(areaId: AreaId, list: ObjectKind[]): ObjectKind[] {
    const area = this.areas.find((a) => a.id === areaId);
    const landmark = this.objects.find((o) => o.id === area?.landmark);
    const out = list.filter((k) => k !== landmark?.kind);
    return out.length ? out : list;
  }

  objectsIn(areaId: AreaId): RoomObject[] {
    return this.objects.filter((o) => o.areaId === areaId);
  }

  freeSlot(areaId: AreaId): number | undefined {
    const taken = new Set(this.objectsIn(areaId).map((o) => o.slot));
    const free: number[] = [];
    // The rightmost slot of the last area is reserved for the exit door.
    for (let s = 0; s < SLOTS_PER_AREA; s++) if (!taken.has(s)) free.push(s);
    return free.length ? this.rng.pick(free) : undefined;
  }

  addObject(kind: ObjectKind, areaId: AreaId, slot: number, extra: Partial<RoomObject> = {}): RoomObject {
    const o: RoomObject = {
      id: this.id('o'),
      kind,
      name: this.name(kind),
      areaId,
      slot,
      surface: [],
      searchable: false,
      hidden: [],
      ...extra,
    };
    this.objects.push(o);
    return o;
  }

  /** Locks that must be open to walk from the start to `areaId`. */
  areaGates(areaId: AreaId): LockId[] {
    const target = this.areas.find((a) => a.id === areaId);
    if (!target) throw new Error(`unknown area ${areaId}`);
    const gates: LockId[] = [];
    for (const c of this.connectors) {
      const right = this.areas.find((a) => a.id === c.to);
      if (c.lockId && right && right.column <= target.column) gates.push(c.lockId);
    }
    return gates;
  }

  dependsOn(a: LockId, b: LockId): boolean {
    const seen = new Set<LockId>();
    const stack = [a];
    while (stack.length) {
      const x = stack.pop() as LockId;
      if (x === b) return true;
      if (seen.has(x)) continue;
      seen.add(x);
      for (const y of this.deps.get(x) ?? []) stack.push(y);
    }
    return false;
  }

  /** May content needed by `forLock` sit behind all of `gates`? */
  allowed(forLock: LockId, gates: LockId[]): boolean {
    return gates.every((g) => g !== forLock && !this.dependsOn(g, forLock));
  }

  addDeps(lock: LockId, gates: LockId[]): void {
    const set = this.deps.get(lock) ?? new Set<LockId>();
    for (const g of gates) set.add(g);
    this.deps.set(lock, set);
  }

  pickLockKind(): 'code' | 'key' {
    const available = mechanicsFor(GENERATOR_VERSION, this.roomNumber).filter(
      (m) => m.id === 'combination-lock' || m.id === 'key-lock',
    );
    const options = available.filter((m) => {
      if (m.id === 'combination-lock') return this.usedFamilies.length < FAMILIES.length;
      return this.usedKeyLabels.length < KEY_LABELS.length;
    });
    if (!options.length) throw new GenFail('no lock types left');
    const m = this.rng.weighted(options, (x) => recentPenaltyWeight(x, this.recent));
    return m.id === 'combination-lock' ? 'code' : 'key';
  }

  /** Creates a lock on `guard`; its needs join the queue. */
  newLock(guard: Guard, gatesOfGuard: LockId[]): Lock {
    const kind = this.pickLockKind();
    const id = this.id('l');
    this.steps += 1;
    let lock: Lock;
    if (kind === 'code') {
      const family = this.rng.pick(FAMILIES.filter((f) => !this.usedFamilies.includes(f)));
      this.usedFamilies.push(family);
      let code = '';
      for (let i = 0; i < this.params.codeLength; i++) code += String(this.rng.int(10));
      lock = { id, kind: 'code', guard, family, code };
      this.mechanicsUsed.add('combination-lock');
      // Split the slots into fragments, one clue each.
      const fragments = this.rng.range(1, Math.min(this.params.maxFragments, this.params.codeLength));
      const slots = this.rng.shuffle(Array.from({ length: this.params.codeLength }, (_, i) => i));
      const groups: number[][] = Array.from({ length: fragments }, () => []);
      slots.forEach((s, i) => groups.at(i % fragments)?.push(s));
      for (const g of groups) {
        g.sort((x, y) => x - y);
        const clue: Clue = {
          id: this.id('c'),
          kind: 'fragment',
          family,
          entries: g.map((slot) => ({ slot, digit: Number(code.charAt(slot)) })),
        };
        this.clues.push(clue);
        this.queue.push({ content: { type: 'clue', id: clue.id }, forLock: id });
      }
    } else {
      const label = this.rng.pick(KEY_LABELS.filter((k) => !this.usedKeyLabels.includes(k)));
      this.usedKeyLabels.push(label);
      const item: ItemDef = { id: this.id('i'), kind: 'key', name: `${label} key`, lockId: id };
      this.items.push(item);
      lock = { id, kind: 'key', guard, label, keyItemId: item.id };
      this.mechanicsUsed.add('key-lock');
      this.queue.push({ content: { type: 'item', id: item.id }, forLock: id });
    }
    this.locks.push(lock);
    this.addDeps(id, gatesOfGuard);
    return lock;
  }

  /** Areas where content for `forLock` may go, in random order. */
  candidateAreas(forLock: LockId, extraGates: LockId[] = []): AreaId[] {
    return this.rng
      .shuffle(this.areas.map((a) => a.id))
      .filter((a) => this.allowed(forLock, [...this.areaGates(a), ...extraGates]));
  }

  placeNeed(need: Need): void {
    const budget = this.targetSteps - this.steps;
    const strategies: ('container' | 'search' | 'surface' | 'drawer' | 'reuse-search')[] = [];
    if (budget >= 2) strategies.push('container', 'container');
    if (budget >= 1) strategies.push('search', 'search');
    if (need.content.type === 'clue') strategies.push('surface');
    strategies.push('drawer', 'reuse-search');
    const order = this.rng.shuffle(strategies);
    // Always keep the cheap fallbacks at the end.
    order.push('surface', 'drawer', 'reuse-search');

    for (const s of order) {
      if (s === 'surface' && need.content.type !== 'clue') continue;
      if (this.tryStrategy(s, need)) return;
    }
    throw new GenFail('could not place a need');
  }

  tryStrategy(s: string, need: Need): boolean {
    for (const areaId of this.candidateAreas(need.forLock)) {
      const gates = this.areaGates(areaId);
      if (s === 'reuse-search') {
        const o = this.rng
          .shuffle(this.objectsIn(areaId))
          .find((x) => x.searchable && x.hidden.length > 0 && x.hidden.length < 2);
        if (!o) continue;
        o.hidden.push(need.content);
        this.addDeps(need.forLock, gates);
        return true;
      }
      const slot = this.freeSlot(areaId);
      if (slot === undefined) continue;
      if (s === 'container') {
        const kind = this.rng.pick(this.kindsFor(areaId, LOCKABLE_KINDS));
        const o = this.addObject(kind, areaId, slot, { container: { contents: [need.content] } });
        const lock = this.newLock({ type: 'container', objectId: o.id }, gates);
        if (o.container) o.container.lockId = lock.id;
        this.addDeps(need.forLock, [...gates, lock.id]);
        return true;
      }
      if (s === 'search') {
        const kind = this.rng.pick(this.kindsFor(areaId, SEARCH_KINDS));
        this.addObject(kind, areaId, slot, { searchable: true, hidden: [need.content] });
        this.steps += 1;
        this.mechanicsUsed.add('hidden-object');
        this.addDeps(need.forLock, gates);
        return true;
      }
      if (s === 'surface') {
        const kind = this.rng.pick(WALL_KINDS);
        this.addObject(kind, areaId, slot, { surface: [need.content.id] });
        this.addDeps(need.forLock, gates);
        return true;
      }
      if (s === 'drawer') {
        this.addObject(this.rng.pick(['cabinet', 'filing-cabinet', 'toolbox'] as ObjectKind[]), areaId, slot, {
          container: { contents: [need.content] },
        });
        this.addDeps(need.forLock, gates);
        return true;
      }
    }
    return false;
  }
}

function buildRoom(runSeed: number, roomNumber: number, seed: number, recent: RecentRoom[]): Room {
  const params = paramsFor(roomNumber);
  const layout = stream(seed, 'layout');
  const puzzles = stream(seed, 'puzzles');
  const names = stream(seed, 'names');
  const decor = stream(seed, 'decor');

  const targetSteps = puzzles.range(params.stepsLo, params.stepsHi);
  const b = new Builder(params, targetSteps, puzzles, names, recent, roomNumber);

  // 1. Area layout: a row of areas joined by walkways.
  const areaCount = layout.range(params.areasLo, params.areasHi);
  const areaNames = names.shuffle(AREA_NAMES);
  for (let i = 0; i < areaCount; i++) {
    b.areas.push({ id: `a${i}`, column: i, floor: 0, name: areaNames.at(i) ?? `Area ${i + 1}`, landmark: '' });
  }
  for (let i = 0; i + 1 < areaCount; i++) {
    b.connectors.push({ id: `w${i}`, kind: 'walkway', from: `a${i}`, to: `a${i + 1}` });
  }
  // Each area gets a distinct landmark so it is easy to tell apart.
  const landmarks = layout.shuffle(LANDMARKS);
  for (const a of b.areas) {
    const kind = landmarks.at(a.column % landmarks.length) as ObjectKind;
    const slot = b.freeSlot(a.id);
    if (slot === undefined) throw new GenFail('no slot for landmark');
    a.landmark = b.addObject(kind, a.id, slot).id;
  }

  // 2. The exit door sits in the area farthest from the start.
  const exitArea = b.areas.at(-1) as Area;
  const exitDoor = b.addObject('exit-door', exitArea.id, SLOTS_PER_AREA - 1 + 0);
  // Move anything already in the exit slot.
  const clash = b.objects.find((o) => o !== exitDoor && o.areaId === exitArea.id && o.slot === exitDoor.slot);
  if (clash) {
    const slot = b.freeSlot(exitArea.id);
    if (slot === undefined) throw new GenFail('no slot');
    clash.slot = slot;
  }
  const exitLock = b.newLock({ type: 'exit', objectId: exitDoor.id }, b.areaGates(exitArea.id));

  // 3. Lock some walkways; their needs must be found before the walkway.
  for (const c of b.connectors) {
    if (b.steps >= targetSteps) break;
    if (!puzzles.chance(params.lockedWalkwayOutOf4, 4)) continue;
    const left = b.areas.find((a) => a.id === c.from) as Area;
    const lock = b.newLock({ type: 'connector', connectorId: c.id }, b.areaGates(left.id));
    c.lockId = lock.id;
  }
  // The exit depends on every walkway lock on the way to it.
  b.addDeps(exitLock.id, b.areaGates(exitArea.id));

  // 4. Backward chaining: place every need, creating new locks as budget allows.
  let guard = 0;
  while (b.queue.length) {
    if (++guard > 200) throw new GenFail('runaway queue');
    b.placeNeed(b.queue.shift() as Need);
  }

  // 5. Decor: dead-end searchables, plain wall objects and red herrings.
  let herrings = params.herrings;
  for (const a of b.areas) {
    const target = decor.range(4, 5);
    while (b.objectsIn(a.id).length < target) {
      const slot = b.freeSlot(a.id);
      if (slot === undefined) break;
      if (decor.chance(1, 2)) {
        b.addObject(decor.pick(b.kindsFor(a.id, SEARCH_KINDS)), a.id, slot, { searchable: true });
      } else {
        const o = b.addObject(decor.pick(WALL_KINDS), a.id, slot);
        if (herrings > 0) {
          const clue: Clue = { id: b.id('c'), kind: 'herring', text: decor.pick(HERRINGS) };
          b.clues.push(clue);
          o.surface.push(clue.id);
          herrings -= 1;
        }
      }
    }
  }

  const room: Room = {
    generatorVersion: GENERATOR_VERSION,
    runSeed,
    roomNumber,
    seed,
    attempts: 0,
    theme: 'lab',
    areas: b.areas,
    connectors: b.connectors,
    objects: b.objects,
    locks: b.locks,
    items: b.items,
    clues: b.clues,
    startArea: 'a0',
    exitObjectId: exitDoor.id,
    exitLockId: exitLock.id,
    mechanics: [...b.mechanicsUsed].sort(),
    difficulty: 0,
    fallback: false,
  };
  return room;
}

/** A tiny room that is always fair: one code on a painting opens the exit. */
export function buildFallbackRoom(runSeed: number, roomNumber: number, seed: number): Room {
  const rng = stream(seed, 'fallback');
  let code = '';
  for (let i = 0; i < 3; i++) code += String(rng.int(10));
  return {
    generatorVersion: GENERATOR_VERSION,
    runSeed,
    roomNumber,
    seed,
    attempts: MAX_ATTEMPTS,
    theme: 'lab',
    areas: [{ id: 'a0', column: 0, floor: 0, name: 'Main lab', landmark: 'o1' }],
    connectors: [],
    objects: [
      { id: 'o1', kind: 'specimen-tank', name: 'specimen tank', areaId: 'a0', slot: 1, surface: [], searchable: false, hidden: [] },
      { id: 'o2', kind: 'painting', name: 'painting', areaId: 'a0', slot: 3, surface: ['c1'], searchable: false, hidden: [] },
      { id: 'o3', kind: 'exit-door', name: 'exit door', areaId: 'a0', slot: 5, surface: [], searchable: false, hidden: [] },
    ],
    locks: [{ id: 'l1', kind: 'code', guard: { type: 'exit', objectId: 'o3' }, family: 'color', code }],
    items: [],
    clues: [
      {
        id: 'c1',
        kind: 'fragment',
        family: 'color',
        entries: [0, 1, 2].map((slot) => ({ slot, digit: Number(code.charAt(slot)) })),
      },
    ],
    startArea: 'a0',
    exitObjectId: 'o3',
    exitLockId: 'l1',
    mechanics: ['combination-lock'],
    difficulty: 2,
    fallback: true,
  };
}

export interface GenerateResult {
  room: Room;
}

/**
 * Pure and deterministic: the same (runSeed, roomNumber, recentRooms) always
 * gives the same room. Failed attempts retry with the next sub-seed.
 */
export function generateRoom(runSeed: number, roomNumber: number, recent: RecentRoom[] = []): Room {
  const params = paramsFor(roomNumber);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const seed = mixSeed(runSeed, roomNumber, attempt, GENERATOR_VERSION);
    let room: Room;
    try {
      room = buildRoom(runSeed, roomNumber, seed, recent.slice(-3));
    } catch (e) {
      if (e instanceof GenFail) continue;
      throw e;
    }
    const report = validateRoom(room);
    if (!report.fair) continue;
    if (report.score < params.scoreLo || report.score > params.scoreHi) continue;
    return { ...room, attempts: attempt + 1, difficulty: report.score };
  }
  return buildFallbackRoom(runSeed, roomNumber, mixSeed(runSeed, roomNumber, 'fallback'));
}
