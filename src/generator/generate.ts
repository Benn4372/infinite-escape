// Room generator (technical design doc, "Procedural generation").
//
// Structure: the exit door carries 3-4 locks. Each heads its own line of clues,
// built by backward chaining, so several lines are open at once and converge on
// the door. Lines may cross: a need from one line can be hidden in a container
// locked by another ("join"), creating the convergence a few steps before the exit.
//
// Every code needs one deduction:
//   count  - keypad slots are colored; count the props of each color in the lock's area
//   legend - a note of symbols, decoded with a chart of the same symbol set
//   order  - paintings in one area each show a digit; a note says the reading order

import { COLORS, KEY_NAMES, LEGEND_SETS, TOOLS } from '../core/markers';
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
  type Frame,
  type ObjectKind,
  type OrderRule,
  type Prop,
  type PropColor,
  type RecentRoom,
  type Room,
  type RoomObject,
} from '../core/types';
import { mechanicsFor, recentPenaltyWeight, type LockMechanic, type MechanicId } from '../mechanics';
import { layersUsed, PARTS, SLOTS_PER_AREA, type Layer } from './layout';
import { paramsFor, type GenParams } from './params';
import { readOrder, validateRoom } from './solver';

export const MAX_ATTEMPTS = 20;
export { SLOTS_PER_AREA };

const AREA_NAMES = ['Main lab', 'Storage bay', 'Office', 'Clean room', 'Server closet', 'Prep room', 'Archive'];
const LANDMARKS: ObjectKind[] = ['specimen-tank', 'workbench', 'bookshelf', 'specimen-tank', 'workbench'];
const NOTE_KINDS: ObjectKind[] = ['poster', 'whiteboard', 'desk', 'workbench'];
const DECOR_WALL_KINDS: ObjectKind[] = ['poster', 'clock', 'whiteboard', 'painting'];
const SEARCH_KINDS: ObjectKind[] = ['desk', 'plant', 'bookshelf', 'workbench'];
/** Container kinds by the lock they carry. */
const CONTAINERS_FOR: Record<'keyhole' | 'padlock' | 'code' | 'screws' | 'nails' | 'none', ObjectKind[]> = {
  keyhole: ['cabinet', 'filing-cabinet', 'locker'],
  padlock: ['toolbox', 'locker'],
  code: ['safe', 'locker'],
  screws: ['wall-panel'],
  nails: ['crate'],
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
const ORDER_RULES: OrderRule[] = ['small-to-large', 'large-to-small'];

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
};
const QUALIFIERS = ['grey', 'tall', 'small', 'old', 'green', 'dented', 'white', 'narrow', 'rusty', 'scratched', 'wide', 'low'];

class GenFail extends Error {}

interface Need {
  content: Content;
  forLock: LockId;
  thread: number;
  /** Clue needs that must be a picked-up note, never written on a wall. */
  noteOnly?: boolean;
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
  private legendSetsUsed = 0;
  countAreas = new Set<AreaId>();
  orderAreas = new Set<AreaId>();
  usedFrames: Frame[] = [];
  mechanicsUsed = new Set<MechanicId>();
  /** Every lock a mechanic was used for, for difficulty scoring. */
  mechanicUses: MechanicId[] = [];

  constructor(
    readonly params: GenParams,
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
    const ordinals = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
    const qualifiers = kind === 'painting' ? ordinals : [...this.names.shuffle(QUALIFIERS), ...ordinals];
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
    let out = list.filter((k) => k !== landmark?.kind);
    if (this.orderAreas.has(areaId)) out = out.filter((k) => k !== 'painting');
    return out;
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

  orderAreaFor(lockId: LockId): AreaId | undefined {
    const n = this.params.codeLength;
    if (this.usedFrames.length >= 3) return undefined;
    return this.candidateAreas(lockId).find(
      (a) => !this.orderAreas.has(a) && this.freeSlots(a, ['wall']).length >= n && !this.objectsIn(a).some((o) => o.kind === 'painting'),
    );
  }

  /** Lock types usable on this guard, given what the room has left. */
  lockOptions(guard: Guard, lockId: LockId): LockMechanic[] {
    const opts: LockMechanic[] = [];
    if (this.usedKeyNames.length < KEY_NAMES.length) opts.push('key-lock');
    if (guard.type === 'container' && this.usedTools.length < TOOLS.length) opts.push('tool-lock');
    // One count puzzle per room, so "count the reds" never means two different sets of reds.
    if (this.countAreas.size === 0) opts.push('count-code');
    if (this.legendSetsUsed < LEGEND_SETS.length) opts.push('legend-code');
    if (this.orderAreaFor(lockId)) opts.push('order-code');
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
        item = { id: this.id('i'), kind: 'key', name, lockId: id };
        fixture = guard.type === 'container' && this.rng.chance(1, 3) ? 'padlock' : 'keyhole';
      }
      this.items.push(item);
      lock = { id, kind: 'item', guard, itemId: item.id, fixture };
      this.queue.push({ content: { type: 'item', id: item.id }, forLock: id, thread });
    } else if (k === 'count-code') {
      lock = { id, kind: 'code', guard, code: '', scheme: { type: 'count', colors: [], areaId: '' } };
      // Area is fixed once the guard's object exists; see finishCount.
    } else if (k === 'legend-code') {
      const set = LEGEND_SETS.at(this.legendSetsUsed) as string[];
      this.legendSetsUsed += 1;
      const code = this.randomCode(0, 9);
      const symbols = this.rng.shuffle(set);
      const digitSymbol = new Map<number, string>();
      const usedDigits = [...new Set(code.split('').map(Number))];
      usedDigits.forEach((d, i) => digitSymbol.set(d, symbols.at(i) as string));
      const decoys = this.rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !usedDigits.includes(d))).slice(0, 7 - usedDigits.length);
      decoys.forEach((d, i) => digitSymbol.set(d, symbols.at(usedDigits.length + i) as string));
      const note = this.addClue({ kind: 'symbols', symbols: code.split('').map((d) => digitSymbol.get(Number(d)) as string) });
      const chart = this.addClue({ kind: 'legend', pairs: this.rng.shuffle([...digitSymbol.entries()].map(([digit, symbol]) => ({ symbol, digit }))) });
      lock = { id, kind: 'code', guard, code, scheme: { type: 'legend', noteClueId: note.id, chartClueId: chart.id } };
      this.queue.push({ content: { type: 'clue', id: note.id }, forLock: id, thread, noteOnly: true });
      this.queue.push({ content: { type: 'clue', id: chart.id }, forLock: id, thread });
    } else {
      lock = this.newOrderLock(id, guard, thread);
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

  /** Paintings in one area show the digits; a note gives the reading order. */
  newOrderLock(id: LockId, guard: Guard, thread: number): CodeLock {
    const n = this.params.codeLength;
    const area = this.orderAreaFor(id);
    if (!area) throw new GenFail('no area for an order puzzle');
    this.orderAreas.add(area);
    const frame = this.rng.pick((['black', 'white', 'double'] as Frame[]).filter((f) => !this.usedFrames.includes(f)));
    this.usedFrames.push(frame);
    const rule = this.rng.pick(ORDER_RULES);
    // At least 22% apart, so "smallest to largest" is clear at a glance.
    const sizes = this.rng.shuffle([60, 82, 104, 126, 148]).slice(0, n);
    const heights = this.rng.shuffle([0, 1, 2, 3]).slice(0, n);
    const slots = this.rng.shuffle(this.freeSlots(area, ['wall'])).slice(0, n);
    const paintings = slots.map((slot, i) => this.addObject('painting', area, slot, { size: sizes.at(i) as number, height: heights.at(i) as number, frame }));
    const code = this.randomCode(0, 9);
    readOrder(paintings, rule).forEach((p, i) => {
      p.surface.push(this.addClue({ kind: 'digit', digit: Number(code.charAt(i)) }).id);
    });
    const note = this.addClue({ kind: 'order', frame, count: n, rule });
    this.addDeps(id, this.areaGates(area));
    this.queue.push({ content: { type: 'clue', id: note.id }, forLock: id, thread, noteOnly: true });
    return { id, kind: 'code', guard, code, scheme: { type: 'order', areaId: area, noteClueId: note.id, paintingIds: paintings.map((p) => p.id) } };
  }

  placeNeed(need: Need): void {
    const budget = (this.threadTarget[need.thread] ?? 0) - (this.threadSteps[need.thread] ?? 0);
    const strategies: string[] = [];
    if (budget >= 2) strategies.push('container', 'container', 'container');
    if (budget >= 1) strategies.push('search', 'search', 'join');
    if (need.content.type === 'clue' && !need.noteOnly) strategies.push('surface');
    strategies.push('drawer', 'join');
    const order = this.rng.shuffle(strategies);
    order.push('drawer', 'search', 'join');
    if (need.content.type === 'clue' && !need.noteOnly) order.push('surface');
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
          kind === 'tool-lock' ? [...CONTAINERS_FOR.screws, ...CONTAINERS_FOR.nails] : kind === 'key-lock' ? [...CONTAINERS_FOR.keyhole, ...CONTAINERS_FOR.padlock] : CONTAINERS_FOR.code;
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
        if (lock.kind === 'item' && (lock.fixture === 'screws' || lock.fixture === 'nails')) {
          const want = lock.fixture === 'screws' ? 'wall-panel' : 'crate';
          if (o.kind !== want) {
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
        const o = this.tryAdd(areaId, NOTE_KINDS);
        if (!o) continue;
        o.surface.push(need.content.id);
        if (PARTS[o.kind]) {
          o.searchable = true;
          o.parts = PARTS[o.kind] as number;
        }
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
    // At most one keyhole on the door: the rest are codes, so the finale is a puzzle, not a key hunt.
    const keyOnDoor = exitLocks.some((l) => l.kind === 'item');
    const pick = kinds.filter((k) => !(keyOnDoor && k === 'key-lock'));
    if (!pick.length) throw new GenFail('no lock types for the exit');
    const kind = puzzles.weighted(pick, (k) => (k === 'key-lock' ? 5 : 10));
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
      const o = b.addObject(kind, a.id, decor.pick(slots), kind === 'painting' ? { size: 100, height: 1 } : {});
      if (herrings > 0 && kind !== 'painting' && kind !== 'clock') {
        o.surface.push(b.addClue({ kind: 'herring', text: decor.pick(HERRINGS) }).id);
        herrings -= 1;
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
    exitLockIds: exitLocks.map((l) => l.id),
    mechanics: b.mechanicUses.concat(b.mechanicsUsed.has('hidden-object') ? ['hidden-object'] : []).sort(),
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
