// Room generator: backward chaining from the exit door, then a fairness check.
// See the technical design doc, "Procedural generation" and "Areas and navigation".
//
// Every code lock's answer needs one deduction:
//   count  - keypad slots are colored; count the props of each color in the lock's area
//   legend - a note of symbols, decoded with a wall chart found elsewhere
//   order  - paintings in one area each show a digit; a note says the reading order

import { COLORS, KEY_NAMES, LEGEND_SYMBOLS } from '../core/markers';
import { mixSeed, Rng, stream } from '../core/rng';
import {
  GENERATOR_VERSION,
  type Area,
  type AreaId,
  type Clue,
  type CodeLock,
  type Connector,
  type Content,
  type Guard,
  type ItemDef,
  type Lock,
  type LockId,
  type ObjectKind,
  type OrderRule,
  type Prop,
  type PropColor,
  type RecentRoom,
  type Room,
  type RoomObject,
} from '../core/types';
import { mechanicsFor, recentPenaltyWeight, type LockMechanic, type MechanicId } from '../mechanics';
import { paramsFor, type GenParams } from './params';
import { readOrder, validateRoom } from './solver';

export const MAX_ATTEMPTS = 20;
export const SLOTS_PER_AREA = 6;

const AREA_NAMES = ['Main lab', 'Storage bay', 'Office', 'Clean room', 'Server closet', 'Prep room'];
const LANDMARKS: ObjectKind[] = ['specimen-tank', 'workbench', 'bookshelf'];
const NOTE_WALL_KINDS: ObjectKind[] = ['poster', 'whiteboard'];
const DECOR_WALL_KINDS: ObjectKind[] = ['poster', 'clock', 'whiteboard', 'painting'];
const LOCKABLE_KINDS: ObjectKind[] = ['safe', 'locker', 'cabinet', 'toolbox', 'filing-cabinet', 'crate'];
const SEARCH_KINDS: ObjectKind[] = ['desk', 'plant', 'bookshelf', 'workbench', 'crate'];
/** Furniture with a flat top that can hold props, and how many. */
export const PROP_CAPACITY: Partial<Record<ObjectKind, number>> = {
  'wall-shelf': 5,
  desk: 3,
  workbench: 3,
  crate: 2,
  cabinet: 2,
  'filing-cabinet': 2,
  safe: 2,
};
const HERRINGS = ['Room 214', 'Est. 1962', 'Rack 7', 'Batch 0381', 'Shelf 12', 'Lot 55'];
const ORDER_RULES: OrderRule[] = ['small-to-large', 'large-to-small', 'high-to-low', 'low-to-high'];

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
  'wall-shelf': 'wall shelf',
};
const QUALIFIERS = ['grey', 'tall', 'small', 'old', 'green', 'dented', 'white', 'narrow', 'second', 'third'];

class GenFail extends Error {}

interface Need {
  content: Content;
  forLock: LockId;
  /** Clue needs that must be a picked-up note, never written on a wall. */
  noteOnly?: boolean;
}

class Builder {
  areas: Area[] = [];
  connectors: Connector[] = [];
  objects: RoomObject[] = [];
  props: Prop[] = [];
  locks: Lock[] = [];
  items: ItemDef[] = [];
  clues: Clue[] = [];
  /** deps.get(a) = locks that must be open before lock a can be opened. */
  deps = new Map<LockId, Set<LockId>>();
  queue: Need[] = [];
  steps = 0;
  private n = 0;
  private usedKeyNames: string[] = [];
  private usedNames: string[] = [];
  usedSchemes = new Set<LockMechanic>();
  /** Area whose paintings belong to an order puzzle: no other paintings may go there. */
  orderArea: AreaId | null = null;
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
    // Paintings get ordinal names: "white painting" or "small painting" would mislead an order puzzle.
    const qualifiers = kind === 'painting' ? ['second', 'third', 'fourth', 'fifth', 'sixth'] : this.names.shuffle(QUALIFIERS);
    for (const q of qualifiers) {
      const candidate = `${q} ${base}`;
      if (!this.usedNames.includes(candidate)) {
        this.usedNames.push(candidate);
        return candidate;
      }
    }
    throw new GenFail('ran out of object names');
  }

  /** Kinds from `list`, minus the area's landmark kind (so it stays unique) and paintings in the order area. */
  kindsFor(areaId: AreaId, list: ObjectKind[]): ObjectKind[] {
    const area = this.areas.find((a) => a.id === areaId);
    const landmark = this.objects.find((o) => o.id === area?.landmark);
    let out = list.filter((k) => k !== landmark?.kind);
    if (areaId === this.orderArea) out = out.filter((k) => k !== 'painting');
    if (!out.length) throw new GenFail('no kinds left');
    return out;
  }

  objectsIn(areaId: AreaId): RoomObject[] {
    return this.objects.filter((o) => o.areaId === areaId);
  }

  freeSlots(areaId: AreaId): number[] {
    const taken = new Set(this.objectsIn(areaId).map((o) => o.slot));
    const free: number[] = [];
    for (let s = 0; s < SLOTS_PER_AREA; s++) if (!taken.has(s)) free.push(s);
    return free;
  }

  freeSlot(areaId: AreaId): number | undefined {
    const free = this.freeSlots(areaId);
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

  addClue(clue: Clue extends unknown ? (Clue extends infer C ? (C extends Clue ? Omit<C, 'id'> : never) : never) : never): Clue {
    const c = { ...clue, id: this.id('c') } as Clue;
    this.clues.push(c);
    return c;
  }

  areaOf(guard: Guard): AreaId {
    if (guard.type === 'connector') {
      const c = this.connectors.find((x) => x.id === guard.connectorId);
      if (!c) throw new Error('unknown connector');
      return c.from;
    }
    const o = this.objects.find((x) => x.id === guard.objectId);
    if (!o) throw new Error('unknown object');
    return o.areaId;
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

  /** Areas where content for `forLock` may go, in random order. */
  candidateAreas(forLock: LockId): AreaId[] {
    return this.rng.shuffle(this.areas.map((a) => a.id)).filter((a) => this.allowed(forLock, this.areaGates(a)));
  }

  pickLockKind(): LockMechanic {
    const options = mechanicsFor(GENERATOR_VERSION, this.roomNumber).filter((m): m is typeof m & { id: LockMechanic } => {
      if (m.id === 'hidden-object') return false;
      if (m.id === 'key-lock') return this.usedKeyNames.length < KEY_NAMES.length;
      return !this.usedSchemes.has(m.id as LockMechanic);
    });
    if (!options.length) throw new GenFail('no lock types left');
    return this.rng.weighted(options, (x) => recentPenaltyWeight(x, this.recent)).id;
  }

  randomCode(lo: number, hi: number): string {
    let code = '';
    for (let i = 0; i < this.params.codeLength; i++) code += String(this.rng.range(lo, hi));
    return code;
  }

  /** Creates a lock on `guard`; its needs join the queue. */
  newLock(guard: Guard, gatesOfGuard: LockId[], kind: LockMechanic = this.pickLockKind()): Lock {
    const id = this.id('l');
    this.steps += 1;
    this.addDeps(id, gatesOfGuard);
    let lock: Lock;

    if (kind === 'key-lock') {
      const name = this.rng.pick(KEY_NAMES.filter((k) => !this.usedKeyNames.includes(k)));
      this.usedKeyNames.push(name);
      const item: ItemDef = { id: this.id('i'), kind: 'key', name, lockId: id };
      this.items.push(item);
      lock = { id, kind: 'key', guard, keyItemId: item.id };
      this.queue.push({ content: { type: 'item', id: item.id }, forLock: id });
    } else if (kind === 'count-code') {
      // Count props in the lock's own area: "this room" is the natural reading.
      const areaId = this.areaOf(guard);
      const colors = this.rng.shuffle(COLORS.map((c) => c.name)).slice(0, this.params.codeLength) as PropColor[];
      const code = this.randomCode(1, 4);
      lock = { id, kind: 'code', guard, code, scheme: { type: 'count', colors, areaId } };
    } else if (kind === 'legend-code') {
      const code = this.randomCode(0, 9);
      const symbols = this.rng.shuffle(LEGEND_SYMBOLS);
      // Each digit gets one symbol; the chart adds decoy pairs.
      const digitSymbol = new Map<number, string>();
      const usedDigits = [...new Set(code.split('').map(Number))];
      usedDigits.forEach((d, i) => digitSymbol.set(d, symbols.at(i) as string));
      const decoyDigits = this.rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !usedDigits.includes(d))).slice(0, 7 - usedDigits.length);
      decoyDigits.forEach((d, i) => digitSymbol.set(d, symbols.at(usedDigits.length + i) as string));
      const note = this.addClue({ kind: 'symbols', symbols: code.split('').map((d) => digitSymbol.get(Number(d)) as string) });
      const pairs = this.rng.shuffle([...digitSymbol.entries()].map(([digit, symbol]) => ({ symbol, digit })));
      const chart = this.addClue({ kind: 'legend', pairs });
      lock = { id, kind: 'code', guard, code, scheme: { type: 'legend', noteClueId: note.id, chartClueId: chart.id } };
      this.queue.push({ content: { type: 'clue', id: note.id }, forLock: id, noteOnly: true });
      this.queue.push({ content: { type: 'clue', id: chart.id }, forLock: id });
    } else {
      lock = this.newOrderLock(id, guard);
    }
    this.usedSchemes.add(kind);
    this.mechanicsUsed.add(kind);
    this.locks.push(lock);
    return lock;
  }

  /** Paintings in one area show the digits; a note gives the reading order. */
  newOrderLock(id: LockId, guard: Guard): CodeLock {
    const n = this.params.codeLength;
    const area = this.candidateAreas(id).find((a) => this.freeSlots(a).length >= n && !this.objectsIn(a).some((o) => o.kind === 'painting'));
    if (!area) throw new GenFail('no area for an order puzzle');
    this.orderArea = area;
    const rule = this.rng.pick(ORDER_RULES);
    // At least 22% apart, so "smallest to largest" is clear at a glance.
    const sizes = this.rng.shuffle([60, 82, 104, 126, 148]).slice(0, n);
    const heights = this.rng.shuffle([0, 1, 2, 3]).slice(0, n);
    const slots = this.rng.shuffle(this.freeSlots(area)).slice(0, n);
    const paintings = slots.map((slot, i) =>
      this.addObject('painting', area, slot, { size: sizes.at(i) as number, height: heights.at(i) as number }),
    );
    const code = this.randomCode(0, 9);
    const ordered = readOrder(paintings, rule);
    ordered.forEach((p, i) => {
      const clue = this.addClue({ kind: 'digit', digit: Number(code.charAt(i)) });
      p.surface.push(clue.id);
    });
    const note = this.addClue({ kind: 'order', areaId: area, count: n, rule });
    this.addDeps(id, this.areaGates(area));
    this.queue.push({ content: { type: 'clue', id: note.id }, forLock: id, noteOnly: true });
    return { id, kind: 'code', guard, code, scheme: { type: 'order', areaId: area, noteClueId: note.id, paintingIds: paintings.map((p) => p.id) } };
  }

  placeNeed(need: Need): void {
    const budget = this.targetSteps - this.steps;
    const strategies: string[] = [];
    if (budget >= 2) strategies.push('container', 'container');
    if (budget >= 1) strategies.push('search', 'search');
    if (need.content.type === 'clue' && !need.noteOnly) strategies.push('surface');
    strategies.push('drawer', 'reuse-search');
    const order = this.rng.shuffle(strategies);
    order.push('drawer', 'reuse-search', 'search');
    if (need.content.type === 'clue' && !need.noteOnly) order.push('surface');

    for (const s of order) {
      if (this.tryStrategy(s, need)) return;
    }
    throw new GenFail('could not place a need');
  }

  tryStrategy(s: string, need: Need): boolean {
    for (const areaId of this.candidateAreas(need.forLock)) {
      const gates = this.areaGates(areaId);
      if (s === 'reuse-search') {
        const o = this.rng.shuffle(this.objectsIn(areaId)).find((x) => x.searchable && x.hidden.length > 0 && x.hidden.length < 2);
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
        let lock: Lock;
        try {
          lock = this.newLock({ type: 'container', objectId: o.id }, gates);
        } catch (e) {
          if (!(e instanceof GenFail)) throw e;
          this.objects.splice(this.objects.indexOf(o), 1);
          continue;
        }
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
        const kind = this.rng.pick(this.kindsFor(areaId, NOTE_WALL_KINDS));
        this.addObject(kind, areaId, slot, { surface: [need.content.id] });
        this.addDeps(need.forLock, gates);
        return true;
      }
      if (s === 'drawer') {
        const kind = this.rng.pick(this.kindsFor(areaId, ['cabinet', 'filing-cabinet', 'toolbox']));
        this.addObject(kind, areaId, slot, { container: { contents: [need.content] } });
        this.addDeps(need.forLock, gates);
        return true;
      }
    }
    return false;
  }

  /** Puts each count lock's props on flat tops and shelves in its area. */
  placeProps(): void {
    for (const lock of this.locks) {
      if (lock.kind !== 'code' || lock.scheme.type !== 'count') continue;
      const { colors, areaId } = lock.scheme;
      const needed: PropColor[] = [];
      colors.forEach((c, i) => {
        for (let k = 0; k < Number(lock.code.charAt(i)); k++) needed.push(c);
      });
      const holders = () => this.objectsIn(areaId).filter((o) => (PROP_CAPACITY[o.kind] ?? 0) > 0);
      const capacity = () => holders().reduce((sum, o) => sum + (PROP_CAPACITY[o.kind] ?? 0), 0);
      while (capacity() < needed.length) {
        const slot = this.freeSlot(areaId);
        if (slot === undefined) throw new GenFail('no room for props');
        this.addObject('wall-shelf', areaId, slot);
      }
      const load = new Map<string, number>();
      const list = this.rng.shuffle(holders());
      let h = 0;
      for (const color of this.rng.shuffle(needed)) {
        // Round-robin across holders so props are spread around the area.
        for (let tries = 0; tries < list.length; tries++) {
          const holder = list.at(h % list.length) as RoomObject;
          h++;
          const used = load.get(holder.id) ?? 0;
          if (used < (PROP_CAPACITY[holder.kind] ?? 0)) {
            load.set(holder.id, used + 1);
            this.props.push({ id: this.id('p'), areaId, holderId: holder.id, color });
            break;
          }
        }
      }
      if (this.props.filter((p) => p.areaId === areaId).length !== needed.length) throw new GenFail('props did not fit');
    }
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
  const landmarks = layout.shuffle(LANDMARKS);
  for (const a of b.areas) {
    const kind = landmarks.at(a.column % landmarks.length) as ObjectKind;
    const slot = a.column === areaCount - 1 ? layout.range(0, SLOTS_PER_AREA - 2) : (b.freeSlot(a.id) as number);
    a.landmark = b.addObject(kind, a.id, slot).id;
  }

  // 2. The exit door sits in the rightmost slot of the area farthest from the start.
  const exitArea = b.areas.at(-1) as Area;
  const exitDoor = b.addObject('exit-door', exitArea.id, SLOTS_PER_AREA - 1);
  // Early rooms always end on a code: a key on the exit door is too little to think about.
  const exitKind = roomNumber <= 3 ? (puzzles.chance(1, 2) ? 'count-code' : 'order-code') : undefined;
  const exitLock = b.newLock({ type: 'exit', objectId: exitDoor.id }, b.areaGates(exitArea.id), exitKind);

  // 3. Lock some walkways; their needs must be found before the walkway.
  for (const c of b.connectors) {
    if (b.steps >= targetSteps) break;
    if (!puzzles.chance(params.lockedWalkwayOutOf4, 4)) continue;
    const lock = b.newLock({ type: 'connector', connectorId: c.id }, b.areaGates(c.from));
    c.lockId = lock.id;
  }
  b.addDeps(exitLock.id, b.areaGates(exitArea.id));

  // 4. Backward chaining: place every need, creating new locks as budget allows.
  let guard = 0;
  while (b.queue.length) {
    if (++guard > 200) throw new GenFail('runaway queue');
    b.placeNeed(b.queue.shift() as Need);
  }

  // 5. Props for count puzzles, before decor fills the free slots.
  b.placeProps();

  // 6. Decor: dead-end searchables, plain wall objects and red herrings.
  let herrings = params.herrings;
  for (const a of b.areas) {
    const target = decor.range(4, 5);
    while (b.objectsIn(a.id).length < target) {
      const slot = b.freeSlot(a.id);
      if (slot === undefined) break;
      if (decor.chance(1, 2)) {
        b.addObject(decor.pick(b.kindsFor(a.id, SEARCH_KINDS)), a.id, slot, { searchable: true });
      } else {
        const kind = decor.pick(b.kindsFor(a.id, DECOR_WALL_KINDS));
        const o = b.addObject(kind, a.id, slot, kind === 'painting' ? { size: 100, height: 1 } : {});
        if (herrings > 0 && kind !== 'painting') {
          const clue = b.addClue({ kind: 'herring', text: decor.pick(HERRINGS) });
          o.surface.push(clue.id);
          herrings -= 1;
        }
      }
    }
  }

  return {
    generatorVersion: GENERATOR_VERSION,
    runSeed,
    roomNumber,
    seed,
    attempts: 0,
    theme: 'lab',
    areas: b.areas,
    connectors: b.connectors,
    objects: b.objects,
    props: b.props,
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
}

/** A tiny room that is always fair: count the colored props to open the exit. */
export function buildFallbackRoom(runSeed: number, roomNumber: number, seed: number): Room {
  const rng = stream(seed, 'fallback');
  const colors: PropColor[] = ['red', 'blue', 'green'];
  let code = '';
  for (let i = 0; i < 3; i++) code += String(rng.range(1, 3));
  const props: Prop[] = [];
  colors.forEach((color, i) => {
    for (let k = 0; k < Number(code.charAt(i)); k++) props.push({ id: `p${i}${k}`, areaId: 'a0', holderId: k % 2 ? 'o2' : 'o4', color });
  });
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
      { id: 'o1', kind: 'specimen-tank', name: 'specimen tank', areaId: 'a0', slot: 0, surface: [], searchable: false, hidden: [] },
      { id: 'o2', kind: 'wall-shelf', name: 'wall shelf', areaId: 'a0', slot: 1, surface: [], searchable: false, hidden: [] },
      { id: 'o4', kind: 'wall-shelf', name: 'second wall shelf', areaId: 'a0', slot: 3, surface: [], searchable: false, hidden: [] },
      { id: 'o3', kind: 'exit-door', name: 'exit door', areaId: 'a0', slot: 5, surface: [], searchable: false, hidden: [] },
    ],
    props,
    locks: [{ id: 'l1', kind: 'code', guard: { type: 'exit', objectId: 'o3' }, code, scheme: { type: 'count', colors, areaId: 'a0' } }],
    items: [],
    clues: [],
    startArea: 'a0',
    exitObjectId: 'o3',
    exitLockId: 'l1',
    mechanics: ['count-code'],
    difficulty: 2,
    fallback: true,
  };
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
