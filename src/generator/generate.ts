// Room generator (technical design doc, "Procedural generation").
//
// Structure: the exit door carries 3-4 locks. Each heads its own line of clues,
// built by backward chaining, so several lines are open at once and converge on
// the door. Lines may cross: a need from one line can be hidden in a container
// locked by another ("join"), creating the convergence a few steps before the exit.
//
// Every code needs one deduction:
//   count  - keypad slots are colored; count the props of each color in the lock's area
//   picture - keypad buttons carry small pictures; cards and paintings around the
//             house show those pictures, each with a small number
//   clock   - the keypad has a small clock on it; one clock has stopped at a time
// Nothing tells her the method: she notices and connects.

import { COLORS, EMBLEMS, KEY_NAMES, MOTIFS, TOOLS } from '../core/markers';
import { mixSeed, Rng, stream } from '../core/rng';
import {
  GENERATOR_VERSION,
  type Area,
  type AreaId,
  type Clue,
  type CodeLock,
  type Connector,
  type Content,
  type Fixture,
  type Guard,
  type ItemDef,
  type Lock,
  type LockId,
  type ObjectKind,
  type Prop,
  type PropColor,
  type RecentRoom,
  type Room,
  type RoomObject,
} from '../core/types';
import { mechanicsFor, recentPenaltyWeight, type LockMechanic, type MechanicId } from '../mechanics';
import { layersUsed, PARTS, SLOTS_PER_AREA, type Layer } from './layout';
import { paramsFor, type GenParams } from './params';
import { validateRoom } from './solver';

export const MAX_ATTEMPTS = 20;
export { SLOTS_PER_AREA };

const AREA_NAMES = ['Main lab', 'Storage bay', 'Office', 'Clean room', 'Server closet', 'Prep room', 'Archive'];
const LANDMARKS: ObjectKind[] = ['specimen-tank', 'workbench', 'bookshelf', 'specimen-tank', 'workbench'];
/** Heavy furniture that can hide something behind it (with drag marks as the tell). */
const SLIDING_KINDS: ObjectKind[] = ['bookshelf', 'desk', 'cabinet'];
// No decor clocks: the one clock in a room is the stopped-clock puzzle.
/** Pieces with doors or a lid: always openable, even when empty. */
const OPENABLE: ObjectKind[] = ['cabinet', 'locker', 'filing-cabinet', 'toolbox', 'safe', 'crate', 'wall-panel'];
const DECOR_WALL_KINDS: ObjectKind[] = ['poster', 'whiteboard', 'painting'];
const SEARCH_KINDS: ObjectKind[] = ['desk', 'plant', 'bookshelf', 'workbench'];
/** Container kinds by the lock they carry. */
const CONTAINERS_FOR: Record<'keyhole' | 'padlock' | 'code' | 'screws' | 'nails' | 'socket' | 'none', ObjectKind[]> = {
  keyhole: ['cabinet', 'filing-cabinet', 'locker'],
  padlock: ['toolbox', 'locker'],
  code: ['safe', 'locker'],
  screws: ['wall-panel'],
  nails: ['crate'],
  socket: ['toolbox', 'cabinet'],
  none: ['cabinet', 'filing-cabinet', 'toolbox'],
};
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
const HERRINGS = ['Room 214', 'Est. 1962', 'Rack 7', 'Batch 0381', 'Shelf 12', 'Lot 55', 'J.M. 1974', 'Bay 3'];
// Size rules only: with paintings of different sizes, 'hung highest' was ambiguous (top edge or centre?).

const KIND_NAMES: Record<ObjectKind, string> = {
  'exit-door': 'exit door',
  cabinet: 'cabinet',
  desk: 'desk',
  locker: 'tall cabinet',
  safe: 'strongbox',
  toolbox: 'cupboard',
  painting: 'painting',
  poster: 'poster',
  clock: 'clock',
  whiteboard: 'whiteboard',
  plant: 'vase of roses',
  bookshelf: 'bookshelf',
  crate: 'barrel',
  'specimen-tank': 'wood stove',
  workbench: 'side table',
  'filing-cabinet': 'white cabinet',
  'wall-shelf': 'wall shelf',
  'wall-panel': 'wall cabinet',
  dumbwaiter: 'dumbwaiter',
};
// No color words: the art decides what color things are, and a wrong color would mislead.
const QUALIFIERS = ['tall', 'small', 'old', 'narrow', 'scratched', 'wide', 'low', 'worn', 'heavy', 'chipped', 'plain', 'dusty'];

class GenFail extends Error {}

interface Need {
  content: Content;
  forLock: LockId;
  thread: number;
}

type ClueInput = Clue extends unknown ? (Clue extends infer C ? (C extends Clue ? Omit<C, 'id'> : never) : never) : never;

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
  threadSteps: number[] = [];
  threadTarget: number[] = [];
  private n = 0;
  private usedKeyNames: string[] = [];
  private usedTools: string[] = [];
  private usedNames: string[] = [];
  usedMotifs: string[] = [];
  /** Areas whose paintings are a picture puzzle: no other painting may hang there. */
  pictureAreas = new Set<AreaId>();
  usedEmblems: string[] = [];
  clockPlaced = false;
  countAreas = new Set<AreaId>();
  mechanicsUsed = new Set<MechanicId>();
  /** Every lock a mechanic was used for, for difficulty scoring. */
  mechanicUses: MechanicId[] = [];

  constructor(
    readonly params: GenParams,
    readonly rng: Rng,
    readonly names: Rng,
    readonly recent: RecentRoom[],
    readonly roomNumber: number,
  ) {
    // Each room leaves out one kind of puzzle, most likely the one the last
    // rooms leaned on, so no two rooms in a row feel like the same recipe.
    const kinds: LockMechanic[] = ['count-code', 'picture-code', 'clock-code'];
    this.skipped = rng.weighted(kinds, (k) => 1 + 3 * recent.filter((r) => r.mechanics.includes(k)).length);
  }

  readonly skipped: LockMechanic;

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
    const ordinals = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
    // No ordinals first for paintings: "fourth painting" would read as a hint about order.
    const qualifiers = [...this.names.shuffle(QUALIFIERS), ...ordinals];
    for (const q of qualifiers) {
      const candidate = `${q} ${base}`;
      if (!this.usedNames.includes(candidate)) {
        this.usedNames.push(candidate);
        return candidate;
      }
    }
    for (let i = 2; ; i++) {
      const candidate = `${base} no. ${i}`;
      if (!this.usedNames.includes(candidate)) {
        this.usedNames.push(candidate);
        return candidate;
      }
    }
  }

  /** Kinds from `list`, minus the area's landmark kind and paintings in order areas. */
  kindsFor(areaId: AreaId, list: ObjectKind[]): ObjectKind[] {
    const area = this.areas.find((a) => a.id === areaId);
    const landmark = this.objects.find((o) => o.id === area?.landmark);
    // Variety: never more than two of the same kind of furniture in one area.
    const counts = new Map<ObjectKind, number>();
    for (const o of this.objectsIn(areaId)) counts.set(o.kind, (counts.get(o.kind) ?? 0) + 1);
    return list.filter((k) => k !== landmark?.kind && (counts.get(k) ?? 0) < 2 && !(k === 'painting' && this.pictureAreas.has(areaId)));
  }

  objectsIn(areaId: AreaId): RoomObject[] {
    return this.objects.filter((o) => o.areaId === areaId);
  }

  freeSlots(areaId: AreaId, layers: Layer[]): number[] {
    const taken = new Set<string>();
    for (const o of this.objectsIn(areaId)) for (const l of layersUsed(o.kind)) taken.add(`${o.slot}:${l}`);
    const free: number[] = [];
    for (let s = 0; s < SLOTS_PER_AREA; s++) if (layers.every((l) => !taken.has(`${s}:${l}`))) free.push(s);
    return free;
  }

  freeSlotFor(areaId: AreaId, kind: ObjectKind): number | undefined {
    const free = this.freeSlots(areaId, layersUsed(kind));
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
      parts: 0,
      hidden: [],
      ...extra,
    };
    this.objects.push(o);
    return o;
  }

  /** Adds an object of one of `kinds` in the area, if there is room. */
  tryAdd(areaId: AreaId, kinds: ObjectKind[], extra: Partial<RoomObject> = {}): RoomObject | undefined {
    for (const kind of this.rng.shuffle(this.kindsFor(areaId, kinds))) {
      const slot = this.freeSlotFor(areaId, kind);
      if (slot !== undefined) return this.addObject(kind, areaId, slot, extra);
    }
    return undefined;
  }

  addClue(clue: ClueInput): Clue {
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

  candidateAreas(forLock: LockId): AreaId[] {
    return this.rng.shuffle(this.areas.map((a) => a.id)).filter((a) => this.allowed(forLock, this.areaGates(a)));
  }

  /** Lock types usable on this guard, given what the room has left. */
  lockOptions(guard: Guard, lockId: LockId): LockMechanic[] {
    const opts: LockMechanic[] = [];
    const ok = (k: LockMechanic) => k !== this.skipped;
    if (this.usedKeyNames.length < KEY_NAMES.length) opts.push('key-lock');
    if (guard.type === 'container' && this.usedTools.length < TOOLS.length) opts.push('tool-lock');
    // One count puzzle per room, so "count the reds" never means two different sets of reds.
    if (this.countAreas.size === 0 && ok('count-code')) opts.push('count-code');
    if (ok('picture-code') && MOTIFS.length - this.usedMotifs.length >= this.params.codeLength && this.pictureAreaFor(lockId)) opts.push('picture-code');
    if (ok('clock-code') && !this.clockPlaced && this.clockAreaFor(lockId)) opts.push('clock-code');
    return opts;
  }

  pickLockKind(guard: Guard, lockId: LockId): LockMechanic {
    const allowed = this.lockOptions(guard, lockId);
    const options = mechanicsFor(GENERATOR_VERSION, this.roomNumber).filter((m) => allowed.includes(m.id as LockMechanic));
    if (!options.length) throw new GenFail('no lock types left');
    return this.rng.weighted(options, (x) => recentPenaltyWeight(x, this.recent)).id as LockMechanic;
  }

  randomCode(lo: number, hi: number): string {
    let code = '';
    for (let i = 0; i < this.params.codeLength; i++) code += String(this.rng.range(lo, hi));
    return code;
  }

  /**
   * Creates a lock on `guard` for line `thread`; its needs join the queue.
   * For containers, `place` creates the container once the lock type is known.
   */
  newLock(guard: Guard, gatesOfGuard: LockId[], thread: number, kind?: LockMechanic, presetId?: LockId): Lock {
    const id = presetId ?? this.id('l');
    // A walkway's lock must exist before its puzzle is placed, or the puzzle's
    // pieces could land behind the very door they open.
    if (guard.type === 'connector') {
      const c = this.connectors.find((x) => x.id === guard.connectorId);
      if (c) c.lockId = id;
    }
    const k = kind ?? this.pickLockKind(guard, id);
    this.threadSteps[thread] = (this.threadSteps[thread] ?? 0) + 1;
    this.addDeps(id, gatesOfGuard);
    let lock: Lock;

    if (k === 'key-lock' || k === 'tool-lock') {
      let item: ItemDef;
      let fixture: Fixture;
      if (k === 'tool-lock') {
        const tool = this.rng.pick(TOOLS.filter((t) => !this.usedTools.includes(t.kind)));
        this.usedTools.push(tool.kind);
        item = { id: this.id('i'), kind: tool.kind, name: tool.name, lockId: id };
        fixture = tool.fixture;
      } else {
        const name = this.rng.pick(KEY_NAMES.filter((x) => !this.usedKeyNames.includes(x)));
        this.usedKeyNames.push(name);
        // The bow's shape matches the shape engraved on its lock's plate.
        const emblem = this.rng.pick(EMBLEMS.filter((e) => !this.usedEmblems.includes(e)));
        this.usedEmblems.push(emblem);
        item = { id: this.id('i'), kind: 'key', name, lockId: id, emblem };
        fixture = guard.type === 'container' && this.rng.chance(1, 3) ? 'padlock' : 'keyhole';
      }
      this.items.push(item);
      lock = { id, kind: 'item', guard, itemId: item.id, fixture, ...(item.emblem ? { emblem: item.emblem } : {}) };
      this.queue.push({ content: { type: 'item', id: item.id }, forLock: id, thread });
    } else if (k === 'count-code') {
      lock = { id, kind: 'code', guard, code: '', scheme: { type: 'count', colors: [], areaId: '' } };
      // Area is fixed once the guard's object exists; see finishCount.
    } else if (k === 'picture-code') {
      lock = this.newPictureLock(id, guard);
    } else {
      lock = this.newClockLock(id, guard);
    }
    this.mechanicsUsed.add(k);
    this.mechanicUses.push(k);
    this.locks.push(lock);
    return lock;
  }

  /** Count locks count props in their own area: "this room" is the natural reading. */
  finishCount(lock: Lock): void {
    if (lock.kind !== 'code' || lock.scheme.type !== 'count' || lock.scheme.areaId) return;
    const areaId = this.areaOf(lock.guard);
    if (this.countAreas.size > 0) throw new GenFail('two count puzzles in one room');
    this.countAreas.add(areaId);
    const colors = this.rng.shuffle(COLORS.map((c) => c.name)).slice(0, this.params.codeLength) as PropColor[];
    lock.code = this.randomCode(1, this.params.codeLength >= 4 ? 3 : 4);
    lock.scheme = { type: 'count', colors, areaId };
    // Reserve shelf space now, before other puzzles fill the area's walls.
    const needed = lock.code.split('').reduce((n, d) => n + Number(d), 0);
    for (let i = 0; i < Math.ceil(needed / 5); i++) {
      const slot = this.freeSlotFor(areaId, 'wall-shelf');
      if (slot === undefined) break;
      this.addObject('wall-shelf', areaId, slot);
    }
  }

  /** An area with an empty stretch of wall for a row of paintings. */
  pictureAreaFor(lockId: LockId): AreaId | undefined {
    const n = this.params.codeLength;
    return this.candidateAreas(lockId).find((a) => !this.pictureAreas.has(a) && this.freeSlots(a, ['wall']).length >= n + 1 && !this.objectsIn(a).some((o) => o.kind === 'painting'));
  }

  /** A row of paintings in one area; the wheels on the lock are set to them, left to right. */
  newPictureLock(id: LockId, guard: Guard): CodeLock {
    const area = this.pictureAreaFor(id);
    if (!area) throw new GenFail('no wall for the paintings');
    const n = this.params.codeLength;
    const motifs = this.rng.shuffle(MOTIFS.filter((m) => !this.usedMotifs.includes(m))).slice(0, n);
    this.usedMotifs.push(...motifs);
    const slots = this.rng.shuffle(this.freeSlots(area, ['wall'])).slice(0, n).sort((a, b) => a - b);
    slots.forEach((slot, i) => this.addObject('painting', area, slot, { motif: motifs[i] }));
    this.pictureAreas.add(area);
    this.addDeps(id, this.areaGates(area));
    const code = motifs.map((m) => String(MOTIFS.indexOf(m))).join('');
    return { id, kind: 'code', guard, code, scheme: { type: 'picture', motifs, areaId: area } };
  }

  /** Areas where the stopped clock may hang for this lock. */
  clockAreaFor(lockId: LockId): AreaId | undefined {
    return this.candidateAreas(lockId).find((a) => this.freeSlots(a, ['wall']).length > 0);
  }

  /** One clock in the room, stopped at the code's time. */
  newClockLock(id: LockId, guard: Guard): CodeLock {
    const area = this.clockAreaFor(id);
    if (!area) throw new GenFail('no wall for the clock');
    this.clockPlaced = true;
    const hour = this.rng.range(1, 12);
    const minute = this.rng.range(0, 11) * 5;
    const code = `${hour}${String(minute).padStart(2, '0')}`;
    const slot = this.rng.pick(this.freeSlots(area, ['wall']));
    const clock = this.addObject('clock', area, slot);
    clock.surface.push(this.addClue({ kind: 'time', hour, minute }).id);
    this.addDeps(id, this.areaGates(area));
    return { id, kind: 'code', guard, code, scheme: { type: 'clock', clockId: clock.id } };
  }

  placeNeed(need: Need): void {
    const budget = (this.threadTarget[need.thread] ?? 0) - (this.threadSteps[need.thread] ?? 0);
    const strategies: string[] = [];
    // A handle is found loose on another piece of furniture: spotting it is the puzzle.
    if (need.content.type === 'item' && this.items.find((i) => i.id === need.content.id)?.kind === 'handle') {
      if (this.tryStrategy('loose', need)) return;
    }
    if (budget >= 2) strategies.push('container', 'container', 'container');
    if (budget >= 1) strategies.push('search', 'search', 'join', 'secret', 'secret');
    if (need.content.type === 'clue') strategies.push('surface', 'surface');
    strategies.push('drawer', 'join');
    const order = this.rng.shuffle(strategies);
    order.push('drawer', 'search', 'join', 'secret');
    if (need.content.type === 'clue') order.push('surface');
    for (const s of order) if (this.tryStrategy(s, need)) return;
    throw new GenFail('could not place a need');
  }

  tryStrategy(s: string, need: Need): boolean {
    for (const areaId of this.candidateAreas(need.forLock)) {
      const gates = this.areaGates(areaId);
      if (s === 'join') {
        // Cross into another line: hide this in a container that line locks.
        const target = this.rng
          .shuffle(this.objectsIn(areaId))
          .find((o) => o.container?.lockId && o.container.contents.length < 2 && this.allowed(need.forLock, [...gates, o.container.lockId]));
        if (!target?.container?.lockId) continue;
        target.container.contents.push(need.content);
        this.addDeps(need.forLock, [...gates, target.container.lockId]);
        return true;
      }
      if (s === 'container') {
        // Pick the lock type first, then a container that suits it.
        const lockId = this.id('l');
        const probeGuard: Guard = { type: 'container', objectId: '' };
        let kind: LockMechanic;
        try {
          kind = this.pickLockKind(probeGuard, lockId);
        } catch (e) {
          if (e instanceof GenFail) return false;
          throw e;
        }
        const fixtureKinds =
          kind === 'tool-lock' ? [...CONTAINERS_FOR.screws, ...CONTAINERS_FOR.nails, ...CONTAINERS_FOR.socket] : kind === 'key-lock' ? [...CONTAINERS_FOR.keyhole, ...CONTAINERS_FOR.padlock] : CONTAINERS_FOR.code;
        const o = this.tryAdd(areaId, fixtureKinds, { container: { contents: [need.content] } });
        if (!o) continue;
        if (kind === 'count-code' && this.countAreas.size > 0) {
          this.objects.splice(this.objects.indexOf(o), 1);
          continue;
        }
        // Record that the need depends on this new lock before the lock places its
        // own pieces, so they can never land behind the door the need opens.
        const before = new Set(this.deps.get(need.forLock) ?? []);
        this.addDeps(need.forLock, [...gates, lockId]);
        let lock: Lock;
        try {
          lock = this.newLock({ type: 'container', objectId: o.id }, gates, need.thread, kind, lockId);
        } catch (e) {
          if (!(e instanceof GenFail)) throw e;
          this.deps.set(need.forLock, before);
          this.objects.splice(this.objects.indexOf(o), 1);
          continue;
        }
        // Tools must match the container: screws go on panels, nails on crates.
        if (lock.kind === 'item' && (lock.fixture === 'screws' || lock.fixture === 'nails' || lock.fixture === 'socket')) {
          const want: ObjectKind = lock.fixture === 'screws' ? 'wall-panel' : lock.fixture === 'nails' ? 'crate' : 'toolbox';
          if (o.kind !== want && !(lock.fixture === 'socket' && o.kind === 'cabinet')) {
            const slot = this.freeSlotFor(areaId, want);
            if (slot === undefined) throw new GenFail('no slot for tool container');
            o.kind = want;
            o.name = this.name(want);
            o.slot = slot;
          }
        }
        this.finishCount(lock);
        if (o.container) o.container.lockId = lock.id;
        return true;
      }
      if (s === 'search') {
        const o = this.tryAdd(areaId, SEARCH_KINDS);
        if (!o) continue;
        o.searchable = true;
        o.parts = PARTS[o.kind] ?? 1;
        o.hidden.push({ content: need.content, part: this.rng.int(o.parts) });
        this.threadSteps[need.thread] = (this.threadSteps[need.thread] ?? 0) + 1;
        this.mechanicsUsed.add('hidden-object');
        this.addDeps(need.forLock, gates);
        return true;
      }
      if (s === 'surface') {
        // A card painted as a painting: the picture, with its number small in a corner.
        const clue = this.clues.find((c) => c.id === need.content.id);
        if (clue?.kind !== 'card') continue;
        const o = this.tryAdd(areaId, ['painting'], { motif: clue.motif });
        if (!o) continue;
        o.surface.push(clue.id);
        this.addDeps(need.forLock, gates);
        return true;
      }
      if (s === 'loose') {
        const host = this.rng
          .shuffle(this.objectsIn(areaId))
          .find((o) => ['desk', 'bookshelf', 'workbench', 'filing-cabinet', 'locker'].includes(o.kind) && !o.loose && !o.scuff);
        const o = host ?? this.tryAdd(areaId, ['desk', 'workbench', 'bookshelf']);
        if (!o) continue;
        o.loose = [need.content];
        this.addDeps(need.forLock, gates);
        return true;
      }
      if (s === 'secret') {
        // Hidden behind a painting that hangs askew, or behind furniture with drag marks.
        const wall = this.rng.chance(1, 2);
        const o = wall
          ? this.tryAdd(areaId, ['painting'], { tilt: true, secret: [need.content] })
          : this.tryAdd(areaId, SLIDING_KINDS.filter((k) => k !== 'cabinet'), { scuff: true, secret: [need.content] });
        if (!o) continue;
        if (!wall && PARTS[o.kind]) {
          o.searchable = true;
          o.parts = PARTS[o.kind] as number;
        }
        this.threadSteps[need.thread] = (this.threadSteps[need.thread] ?? 0) + 1;
        this.mechanicsUsed.add('secret-spot');
        this.addDeps(need.forLock, gates);
        return true;
      }
      if (s === 'drawer') {
        const o = this.tryAdd(areaId, CONTAINERS_FOR.none, { container: { contents: [need.content] } });
        if (!o) continue;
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
        const slot = this.freeSlotFor(areaId, 'wall-shelf');
        if (slot === undefined) throw new GenFail('no room for props');
        this.addObject('wall-shelf', areaId, slot);
      }
      const load = new Map<string, number>();
      const list = this.rng.shuffle(holders());
      let h = 0;
      for (const color of this.rng.shuffle(needed)) {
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
  const b = new Builder(params, puzzles, names, recent, roomNumber);

  // 1. Areas in a row joined by walkways, each with a distinct landmark.
  const areaCount = layout.range(params.areasLo, params.areasHi);
  const areaNames = names.shuffle(AREA_NAMES);
  for (let i = 0; i < areaCount; i++) b.areas.push({ id: `a${i}`, column: i, floor: 0, name: areaNames.at(i) ?? `Area ${i + 1}`, landmark: '' });
  for (let i = 0; i + 1 < areaCount; i++) b.connectors.push({ id: `w${i}`, kind: 'walkway', from: `a${i}`, to: `a${i + 1}` });
  const exitArea = b.areas.at(-1) as Area;
  const exitDoor = b.addObject('exit-door', exitArea.id, SLOTS_PER_AREA - 1);
  const landmarks = layout.shuffle(LANDMARKS);
  for (const a of b.areas) {
    const kind = landmarks.at(a.column % landmarks.length) as ObjectKind;
    const slot = b.freeSlotFor(a.id, kind);
    if (slot === undefined) throw new GenFail('no slot for landmark');
    a.landmark = b.addObject(kind, a.id, slot).id;
  }

  // 2. Lines of clues: each ends at its own lock on the exit door.
  const threads = puzzles.range(params.threadsLo, params.threadsHi);
  const total = puzzles.range(params.stepsLo, params.stepsHi);
  for (let t = 0; t < threads; t++) {
    b.threadTarget.push(Math.floor(total / threads) + (t < total % threads ? 1 : 0));
    b.threadSteps.push(0);
  }
  const exitGates = b.areaGates(exitArea.id);
  const exitLocks: Lock[] = [];
  for (let t = 0; t < threads; t++) {
    // The exit door takes keys and codes, never tools.
    const lockId = `probe${t}`;
    const kinds = b.lockOptions({ type: 'exit', objectId: exitDoor.id }, lockId).filter((k) => k !== 'tool-lock');
    // A mix on the door: at most two keyholes and at most two puzzles, chosen
    // against what the last few rooms used, so rooms do not repeat one recipe.
    const keys = exitLocks.filter((l) => l.kind === 'item').length;
    const codes = exitLocks.length - keys;
    const pick = kinds.filter((k) => (k === 'key-lock' ? keys < 2 : codes < 2));
    if (!pick.length) throw new GenFail('no lock types for the exit');
    const info = mechanicsFor(GENERATOR_VERSION, roomNumber);
    const kind = puzzles.weighted(pick, (k) => {
      const m = info.find((x) => x.id === k);
      return m ? recentPenaltyWeight(m, recent) : 1;
    });
    const lock = b.newLock({ type: 'exit', objectId: exitDoor.id }, exitGates, t, kind);
    b.finishCount(lock);
    exitLocks.push(lock);
  }

  // 3. Lock some walkways; they join the line with the most budget left.
  for (const c of b.connectors) {
    if (!puzzles.chance(params.lockedWalkwayOutOf4, 4)) continue;
    let t = 0;
    for (let i = 1; i < threads; i++) if ((b.threadTarget[i] ?? 0) - (b.threadSteps[i] ?? 0) > (b.threadTarget[t] ?? 0) - (b.threadSteps[t] ?? 0)) t = i;
    const guard: Guard = { type: 'connector', connectorId: c.id };
    const kinds = b.lockOptions(guard, 'probe').filter((k) => k !== 'tool-lock');
    if (!kinds.length) continue;
    const lock = b.newLock(guard, b.areaGates(c.from), t, puzzles.pick(kinds));
    b.finishCount(lock);
    c.lockId = lock.id;
  }
  for (const l of exitLocks) b.addDeps(l.id, b.areaGates(exitArea.id));

  // 4. Backward chaining, breadth first so the lines grow side by side.
  let guard = 0;
  while (b.queue.length) {
    if (++guard > 400) throw new GenFail('runaway queue');
    const i = puzzles.int(Math.min(3, b.queue.length));
    const [need] = b.queue.splice(i, 1);
    b.placeNeed(need as Need);
  }

  // 5. Props for count puzzles, before decor fills the free slots.
  b.placeProps();

  // 6. Decor: dead-end drawers and shelves, wall pieces, red herrings.
  let herrings = params.herrings;
  for (const a of b.areas) {
    const floorTarget = decor.range(3, 5);
    let tries = 0;
    while (b.objectsIn(a.id).filter((o) => !['painting', 'poster', 'clock', 'whiteboard', 'wall-shelf', 'wall-panel'].includes(o.kind)).length < floorTarget && tries++ < 10) {
      const kinds = b.kindsFor(a.id, SEARCH_KINDS);
      const kind = decor.pick(kinds);
      const slot = b.freeSlots(a.id, layersUsed(kind));
      if (!slot.length) break;
      b.addObject(kind, a.id, decor.pick(slot), { searchable: true, parts: PARTS[kind] ?? 1 });
    }
    const wallTarget = decor.range(1, 3);
    tries = 0;
    while (b.freeSlots(a.id, ['wall']).length > SLOTS_PER_AREA - 2 - wallTarget && tries++ < 10) {
      const kinds = b.kindsFor(a.id, DECOR_WALL_KINDS);
      const kind = decor.pick(kinds);
      const slots = b.freeSlots(a.id, ['wall']);
      if (!slots.length) break;
      const o = b.addObject(kind, a.id, decor.pick(slots));
      if (herrings > 0 && kind !== 'painting') {
        o.surface.push(b.addClue({ kind: 'herring', text: decor.pick(HERRINGS) }).id);
        herrings -= 1;
      }
    }
  }

  // Every room has at least two hands-on puzzles, not just keys.
  if (b.locks.filter((l) => l.kind === 'code').length < 2) throw new GenFail('too few puzzles');

  // 7. Anything that looks like it opens, opens: drawers pull out and doors
  // swing open even when there is nothing inside.
  for (const o of b.objects) {
    if (!o.searchable && PARTS[o.kind]) {
      o.searchable = true;
      o.parts = PARTS[o.kind] ?? 1;
    }
    if (!o.container && OPENABLE.includes(o.kind)) o.container = { contents: [] };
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
    exitLockIds: exitLocks.map((l) => l.id),
    mechanics: b.mechanicUses
      .concat(b.mechanicsUsed.has('hidden-object') ? ['hidden-object'] : [])
      .concat(b.mechanicsUsed.has('secret-spot') ? ['secret-spot'] : [])
      .sort(),
    difficulty: 0,
    fallback: false,
  };
}

/** A small room that is always fair: count the colored props to open the exit. */
export function buildFallbackRoom(runSeed: number, roomNumber: number, seed: number): Room {
  const rng = stream(seed, 'fallback');
  const colors: PropColor[] = ['red', 'blue', 'green'];
  let code = '';
  for (let i = 0; i < 3; i++) code += String(rng.range(1, 3));
  const props: Prop[] = [];
  colors.forEach((color, i) => {
    for (let k = 0; k < Number(code.charAt(i)); k++) props.push({ id: `p${i}${k}`, areaId: 'a0', holderId: k % 2 ? 'o2' : 'o4', color });
  });
  const base = { surface: [], searchable: false, parts: 0, hidden: [], areaId: 'a0' };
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
      { ...base, id: 'o1', kind: 'specimen-tank', name: 'specimen tank', slot: 0 },
      { ...base, id: 'o2', kind: 'wall-shelf', name: 'wall shelf', slot: 2 },
      { ...base, id: 'o4', kind: 'wall-shelf', name: 'second wall shelf', slot: 4 },
      { ...base, id: 'o3', kind: 'exit-door', name: 'exit door', slot: SLOTS_PER_AREA - 1 },
    ],
    props,
    locks: [{ id: 'l1', kind: 'code', guard: { type: 'exit', objectId: 'o3' }, code, scheme: { type: 'count', colors, areaId: 'a0' } }],
    items: [],
    clues: [],
    startArea: 'a0',
    exitObjectId: 'o3',
    exitLockIds: ['l1'],
    mechanics: ['count-code'],
    difficulty: 2,
    fallback: true,
  };
}

/** One generation attempt with its validation, for calibration and debugging. */
export function sampleCandidate(runSeed: number, roomNumber: number, attempt: number) {
  const seed = mixSeed(runSeed, roomNumber, attempt, GENERATOR_VERSION);
  try {
    const room = buildRoom(runSeed, roomNumber, seed, []);
    const report = validateRoom(room);
    return { room, report, error: null as string | null };
  } catch (e) {
    if (e instanceof GenFail) return { room: null, report: null, error: e.message };
    throw e;
  }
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
    if (report.locksOpened < params.minLocks) continue;
    if (report.score < params.scoreLo || report.score > params.scoreHi) continue;
    return { ...room, attempts: attempt + 1, difficulty: report.score };
  }
  return buildFallbackRoom(runSeed, roomNumber, mixSeed(runSeed, roomNumber, 'fallback'));
}
