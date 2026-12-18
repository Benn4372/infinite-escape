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

import { COLORS, KEY_NAMES, MOTIFS, TOOLS } from '../core/markers';
import { mixSeed, Rng, stream } from '../core/rng';
import {
  GENERATOR_VERSION,
  pianoKeyChar,
  type ItemId,
  PAINTS,
  type Paint,
  type Use,
  type Reaction,
  type Area,
  type AreaId,
  type Clue,
  type ClueId,
  type CodeLock,
  type Connector,
  type Content,
  type Dir,
  type Fixture,
  type Guard,
  type ItemDef,
  type Lock,
  type LockId,
  type Motif,
  type ObjectId,
  type ObjectKind,
  type Prop,
  type PropColor,
  type RecentRoom,
  type Room,
  type RoomObject,
} from '../core/types';
import { mechanicsFor, recentPenaltyWeight, type LockMechanic, type MechanicId } from '../mechanics';
import { cellsOf, PARTS, SLOTS_PER_AREA, type Layer } from './layout';
import { PARAMS, type GenParams } from './params';
import { lockedDoorProblems, lockFamily, quickValidate, validateRoom } from './solver';
import { PEEK_SLOTS } from '../core/play';

export const MAX_ATTEMPTS = 20;

/**
 * The music box and the wilted plant (built for v16) are kept but not used:
 * both were one more "find this, use it there" step. Set true to bring them back.
 */
const USE_SHELVED_PIECES = false;
export { SLOTS_PER_AREA };

/** Room names by floor: cellars below, the attic at the top, a landing and bedrooms between. */
const CELLAR_NAMES = ['Cellar', 'Coal cellar', 'Wine cellar', 'Boiler room'];
const GROUND_NAMES = ['Parlour', 'Study', 'Hall', 'Library', 'Kitchen', 'Pantry', 'Drawing room', 'Scullery', 'Music room'];
const UPSTAIRS_NAMES = ['Landing', 'Bedroom', 'Nursery', 'Sewing room', 'Bathroom', 'Dressing room'];
const ATTIC_NAMES = ['Attic', 'Loft', 'Box room', 'Lumber room'];
const GEAR_NAMES = ['small gear', 'large gear', 'middle gear'];
// No wood stove: it only opens, and beside the cooking stove it would mislead.
const LANDMARKS: ObjectKind[] = ['workbench', 'bookshelf', 'plant', 'workbench', 'bookshelf'];
/** Heavy furniture that can hide something behind it (with drag marks as the tell). */
const SLIDING_KINDS: ObjectKind[] = ['bookshelf', 'desk', 'cabinet'];
// No decor clocks: the one clock in a room is the stopped-clock puzzle.
/** Pieces with doors or a lid: always openable, even when empty. */
const DECOR_WALL_KINDS: ObjectKind[] = ['poster', 'whiteboard'];
const SEARCH_KINDS: ObjectKind[] = ['desk', 'plant', 'bookshelf', 'workbench'];
/** Lines that can only end in a key. */
const KEYS_ONLY = ['cast', 'drain'];
/** Where loose things are kept, most natural first. */
const HOMES: Partial<Record<ItemDef['kind'], ObjectKind[]>> = {
  kettle: ['cookstove', 'workbench', 'wall-shelf'],
  matches: ['fireplace', 'workbench', 'wall-shelf'],
  oil: ['workbench', 'wall-shelf'],
  shade: ['cabinet', 'filing-cabinet', 'workbench', 'wall-shelf'],
  can: ['workbench'],
  broom: ['leaning'],
  crowbar: ['leaning'],
  ladder: ['lying'],
  ladle: ['workbench', 'wall-shelf'],
  newspaper: ['workbench', 'wall-shelf'],
  paintbox: ['workbench', 'wall-shelf'],
  pendulum: ['workbench', 'wall-shelf'],
  bucket: ['leaning'],
};
/** Container kinds by the lock they carry. */
const CONTAINERS_FOR: Record<'keyhole' | 'padlock' | 'code' | 'screws' | 'nails' | 'socket' | 'gears' | 'none', ObjectKind[]> = {
  gears: ['gear-box'],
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
  rug: 'rug',
  footprints: 'dusty floor',
  floorboard: 'floorboard',
  'gear-box': 'gear box',
  'fuse-box': 'fuse box',
  'valve-panel': 'valve board',
  basin: 'stone basin',
  portrait: 'portrait',
  piano: 'piano',
  'book-row': 'row of books',
  'music-box': 'music box',
  flowerpot: 'wilted plant',
  sink: 'stone sink',
  cookstove: 'cooking stove',
  mirror: 'mirror',
  urn: 'tall vase',
  chimney: 'chimney breast',
  fireplace: 'fireplace',
  window: 'window',
  lamp: 'standing lamp',
  drain: 'drain',
  winch: 'winch',
  chandelier: 'chandelier',
  bunting: 'string of flags',
  leaning: 'broom',
  mousehole: 'mouse hole',
  floorkey: 'key on the floor',
  tallclock: 'tall clock',
  telescope: 'telescope',
  easel: 'easel',
  stainedglass: 'stained-glass window',
  shutter: 'iron shutter',
  lying: 'ladder',
};
// No color words: the art decides what color things are, and a wrong color would mislead.
const QUALIFIERS = ['tall', 'small', 'old', 'narrow', 'scratched', 'wide', 'low', 'worn', 'heavy', 'chipped', 'plain', 'dusty'];

class GenFail extends Error {}

interface Need {
  content: Content;
  forLock: LockId;
  /** Other locks this piece also serves: one clue can open two puzzles. */
  also?: LockId[];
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
  /** Set pieces: hold this, click that. */
  uses: Use[] = [];
  reactions: Reaction[] = [];
  /** The set pieces this house is built around: which hiding places, and which drawings for code locks. */
  plan_: { hides: string[]; codes: LockMechanic[]; doors: string[] } = { hides: [], codes: [], doors: [] };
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
  clockPlaced = false;
  trailPlaced = false;
  gearPlaced = false;
  /** The next tool lock uses this tool (the dumbwaiter's winch takes the handle). */
  nextTool: string | null = null;
  ladderPlaced = false;
  /** The room left dark until the fuse box is mended, and the lock that lights it. */
  dark: { areaId: AreaId; lockId: LockId } | null = null;
  /** Kinds of lock used so far: each at most once (dials, picture wheels, color wheels, clock, arrows). */
  families = new Set<string>();
  /** The two glass slides, once made: which picture sits in which ring. */
  slides: { ids: ClueId[]; pairs: { motif: Motif; ring: PropColor }[] } | null = null;
  /** The painting of a room, once made. */
  scenePainting: RoomObject | null = null;
  /** The plan of the house, once made. */
  plan: Extract<Clue, { kind: 'map' }> | null = null;
  /** Shelves whose bottles are a row to read: count puzzles put nothing on them. */
  orderedShelves = new Set<ObjectId>();
  /** Hiding places of which a room has at most one: rug, torn photo, painting of a room, house plan. */
  spots = new Set<string>();
  /** Slots kept clear, as "area:slot:layer": where hatches open. */
  reserved = new Set<string>();
  /** How each area is first reached from the start: the connector, the area before it, and how many steps. */
  tree = new Map<AreaId, { parent: AreaId | null; conn: Connector | null; depth: number }>();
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
    // No ordinals first for paintings: "fourth painting" would read as a hint about order.
    const qualifiers = [...this.names.shuffle(kind === 'portrait' ? ['small', 'old', 'faded', 'gilt', 'dark', 'dusty'] : QUALIFIERS), ...ordinals];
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

  taken(areaId: AreaId): Set<string> {
    const taken = new Set<string>();
    for (const o of this.objectsIn(areaId)) for (const c of cellsOf(o.kind, o.slot)) taken.add(c);
    for (const r of this.reserved) if (r.startsWith(`${areaId}:`)) taken.add(r.slice(areaId.length + 1));
    return taken;
  }

  freeSlots(areaId: AreaId, layers: Layer[]): number[] {
    const taken = this.taken(areaId);
    const free: number[] = [];
    for (let s = 0; s < SLOTS_PER_AREA; s++) if (layers.every((l) => !taken.has(`${s}:${l}`))) free.push(s);
    return free;
  }

  /** Slots where an object of this kind fits, all the slots it spans. */
  slotsFor(areaId: AreaId, kind: ObjectKind): number[] {
    const taken = this.taken(areaId);
    const out: number[] = [];
    for (let s = 0; s < SLOTS_PER_AREA; s++) {
      const cells = cellsOf(kind, s);
      if (cells.every((c) => !taken.has(c) && Number(c.split(':')[0]) < SLOTS_PER_AREA)) out.push(s);
    }
    return out;
  }

  freeSlotFor(areaId: AreaId, kind: ObjectKind): number | undefined {
    const free = this.slotsFor(areaId, kind);
    return free.length ? this.rng.pick(free) : undefined;
  }

  /** Walks the house from the start, once the areas and their connections are laid out. */
  buildTree(start: AreaId): void {
    this.tree = new Map([[start, { parent: null, conn: null, depth: 0 }]]);
    const queue = [start];
    while (queue.length) {
      const a = queue.shift() as AreaId;
      const depth = this.tree.get(a)?.depth ?? 0;
      for (const c of this.connectors) {
        const to = c.from === a ? c.to : c.to === a ? c.from : null;
        if (!to || this.tree.has(to)) continue;
        this.tree.set(to, { parent: a, conn: c, depth: depth + 1 });
        queue.push(to);
      }
    }
  }

  depth(areaId: AreaId): number {
    return this.tree.get(areaId)?.depth ?? 99;
  }

  /** The side of a connector she comes to first: its lock is worked from there. */
  nearSide(c: Connector): AreaId {
    return this.depth(c.from) <= this.depth(c.to) ? c.from : c.to;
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
    if (guard.type === 'remote') {
      const panel = this.objects.find((x) => x.id === guard.panelId);
      if (!panel) throw new Error('unknown panel');
      return panel.areaId;
    }
    if (guard.type === 'connector') {
      const c = this.connectors.find((x) => x.id === guard.connectorId);
      if (!c) throw new Error('unknown connector');
      return this.nearSide(c);
    }
    const o = this.objects.find((x) => x.id === guard.objectId);
    if (!o) throw new Error('unknown object');
    return o.areaId;
  }

  /**
   * Locks on the way from the start to `areaId`, along the first route found.
   * With a loop there may be another way round, but this one always works.
   */
  areaGates(areaId: AreaId): LockId[] {
    if (!this.tree.has(areaId)) throw new Error(`unknown area ${areaId}`);
    const gates: LockId[] = [];
    // Nothing in a dark room can be seen before the lights are on.
    if (this.dark?.areaId === areaId) gates.push(this.dark.lockId);
    for (let a: AreaId | null = areaId; a; ) {
      const t = this.tree.get(a);
      if (!t?.conn) break;
      if (t.conn.lockId) gates.push(t.conn.lockId);
      a = t.parent;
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

  /** Locked doors with nothing she needs behind them yet. */
  hungry = new Set<LockId>();

  locksOf(need: Need): LockId[] {
    return [need.forLock, ...(need.also ?? [])];
  }

  allowedFor(need: Need, gates: LockId[]): boolean {
    return this.locksOf(need).every((l) => this.allowed(l, gates));
  }

  addDepsFor(need: Need, gates: LockId[]): void {
    for (const l of this.locksOf(need)) this.addDeps(l, gates);
  }

  /** The locks between the start and a piece already placed, or null while it waits to be placed. */
  contentGates(id: string, seen = new Set<string>()): LockId[] | null {
    if (seen.has(id)) return [];
    seen.add(id);
    const o = this.objects.find(
      (x) =>
        x.surface.includes(id) ||
        x.hidden.some((h) => h.content.id === id) ||
        x.container?.contents.some((c) => c.id === id) ||
        x.secret?.some((c) => c.id === id) ||
        x.loose?.some((c) => c.id === id),
    );
    if (!o) return null;
    const gates = [...this.areaGates(o.areaId)];
    if (o.container?.lockId && o.container.contents.some((c) => c.id === id)) gates.push(o.container.lockId);
    if (o.secret?.some((c) => c.id === id)) {
      // Behind a hiding place only a marker shows: until every marker is placed, where it can be reached from is unknown.
      for (const m of o.markedBy ?? []) {
        const g = this.contentGates(m, seen);
        if (!g) return null;
        gates.push(...g);
      }
    }
    return gates;
  }

  /**
   * Lets `locks` use clues another puzzle already has: a piece still waiting
   * is placed where all of them can reach it; a piece already placed must be
   * reachable without them. False (and nothing changed) if it cannot be.
   */
  shareWith(locks: LockId[], ids: string[]): boolean {
    const plans: (() => void)[] = [];
    for (const id of ids) {
      const queued = this.queue.find((n) => n.content.id === id);
      if (queued) {
        plans.push(() => (queued.also = [...(queued.also ?? []), ...locks]));
        continue;
      }
      const gates = this.contentGates(id);
      if (!gates || !locks.every((l) => this.allowed(l, gates))) return false;
      plans.push(() => {
        for (const l of locks) this.addDeps(l, gates);
      });
    }
    for (const p of plans) p();
    return true;
  }

  addDeps(lock: LockId, gates: LockId[]): void {
    const set = this.deps.get(lock) ?? new Set<LockId>();
    for (const g of gates) {
      set.add(g);
      this.hungry.delete(g);
    }
    this.deps.set(lock, set);
  }

  /** Areas a piece for these locks may go in; those behind a door that guards nothing yet come first. */
  candidateAreas(forLock: LockId | LockId[]): AreaId[] {
    const locks = Array.isArray(forLock) ? forLock : [forLock];
    const ok = this.rng.shuffle(this.areas.map((a) => a.id)).filter((a) => locks.every((l) => this.allowed(l, this.areaGates(a))));
    // Then the rooms with least in them, so every room comes to matter and none is crammed.
    const fill = new Map(ok.map((a) => [a, this.objectsIn(a).length]));
    ok.sort((a, b) => (fill.get(a) ?? 0) - (fill.get(b) ?? 0));
    const behindHungry = (a: AreaId) => this.areaGates(a).some((g) => this.hungry.has(g));
    return [...ok.filter(behindHungry), ...ok.filter((a) => !behindHungry(a))];
  }

  /**
   * The door that cannot be opened without looking through its own keyhole:
   * its lock takes two parts, and one of them hangs in the room behind it.
   * Planned before any lock, so nothing else takes its place.
   */
  peep: { lockId: LockId; kind: LockMechanic; family: string; near: AreaId; far: AreaId; slot: number } | null = null;

  planPeep(): void {
    const ways = this.rng.shuffle(this.connectors).flatMap((c) => {
      if (c.kind !== 'walkway' || !c.lockId) return [];
      const near = this.nearSide(c);
      const far = near === c.from ? c.to : c.from;
      const slots = this.freeSlots(far, ['wall']).filter((x) => PEEK_SLOTS.includes(x));
      return slots.length && this.dark?.areaId !== near && this.dark?.areaId !== far ? [{ lockId: c.lockId, near, far, slot: this.rng.pick(slots) }] : [];
    });
    const way = ways[0];
    if (!way) return;
    const [kind, family] = this.rng.pick<[LockMechanic, string]>([['count-code', 'dials'], ['count-code', 'dials'], ['tile-code', 'dials'], ['volume-code', 'keypad'], ['volume-code', 'keypad'], ['picture-code', 'wheels'], ['clock-code', 'clock'], ['clock-code', 'clock']]);
    this.peep = { ...way, kind, family };
    if (kind === 'clock-code') this.reserved.add(`${way.far}:${way.slot}:wall`);
    else this.hangFlags(way.far, way.slot, this.areaGates(way.near));
    this.mechanicsUsed.add('keyhole-part');
  }

  /** Is this kind of lock kept for the door with the keyhole? */
  keptFor(family: string, lockId: LockId): boolean {
    return this.peep?.family === family && this.peep.lockId !== lockId;
  }

  /**
   * The house's one string of flags. The order of its colors is the missing
   * half of every lock that has four colored things to it, so one find serves
   * several puzzles. `gates` are the locks before she can see it.
   */
  flags: { id: ClueId; colors: PropColor[]; gates: LockId[] } | null = null;

  hangFlags(area: AreaId, slot: number, gates: LockId[]): void {
    const colors = this.rng.shuffle(COLORS.map((c) => c.name)) as PropColor[];
    const clue = this.addClue({ kind: 'order', colors });
    this.addObject('bunting', area, slot, { surface: [clue.id] });
    this.flags = { id: clue.id, colors, gates };
  }

  flagsFit(lockId: LockId): boolean {
    return this.flags ? this.allowed(lockId, this.flags.gates) : this.candidateAreas(lockId).some((a) => this.freeSlots(a, ['wall']).length > 0);
  }

  /** The flags' order for this lock, hanging them first if no lock has needed them yet. */
  orderFor(lockId: LockId): { id: ClueId; colors: PropColor[] } {
    if (!this.flags) {
      const area = this.candidateAreas(lockId).find((a) => this.freeSlots(a, ['wall']).length > 0);
      if (!area) throw new GenFail('no wall for the flags');
      this.hangFlags(area, this.rng.pick(this.freeSlots(area, ['wall'])), this.areaGates(area));
    }
    const f = this.flags as { id: ClueId; colors: PropColor[]; gates: LockId[] };
    if (!this.allowed(lockId, f.gates)) throw new GenFail('the flags hang too far in');
    this.addDeps(lockId, f.gates);
    return f;
  }

  /** Four colors as they hang or stand, never already in the flags' order. */
  jumbled(order: PropColor[]): PropColor[] {
    for (;;) {
      const c = this.rng.shuffle(order);
      if (c.join() !== order.join() && c.join() !== [...order].reverse().join()) return c;
    }
  }

  /** Lock types usable on this guard, given what the room has left. */
  lockOptions(guard: Guard, lockId: LockId): LockMechanic[] {
    // No two puzzles of a kind in one room: each puzzle lock appears at most once.
    const opts: LockMechanic[] = [];
    if (this.usedKeyNames.length < KEY_NAMES.length) opts.push('key-lock');
    if (guard.type === 'container' && this.usedTools.length < TOOLS.length) opts.push('tool-lock');
    if (guard.type === 'container' && !this.gearPlaced) opts.push('gear-lock');
    // Every kind of lock can take more than one kind of clue, and some clues serve two locks.
    // Each takes at least two finds: what to set, and in what order (or the other half of it).
    const free = (f: string) => !this.families.has(f) && !this.keptFor(f, lockId);
    const flags = this.flagsFit(lockId);
    if (free('dials') && flags) {
      if (this.countAreas.size === 0) opts.push('count-code');
      opts.push('tile-code');
    }
    if (free('wheels')) {
      if (flags && this.pictureAreaFor(lockId)) opts.push('picture-code');
      if (this.canShareSlides(lockId)) opts.push('slide-code');
    }
    if (free('colorwheels')) {
      // The wilted plant is shelved for now: more fetching than thinking.
      if (USE_SHELVED_PIECES && this.potAreaFor(lockId)) opts.push('bloom-color');
      if (this.canShareSlides(lockId)) opts.push('slide-color');
    }
    if (free('clock') && this.clockAreasFor(lockId)) opts.push('clock-code');
    // The drawing in the steam on a mirror, or thrown by the lamp, can feed any of three kinds of lock.
    if (free('wheels') || free('arrows') || free('keypad')) {
      if (this.plan_.codes.includes('steam-code') && !this.steamPlaced && this.steamAreaFor(lockId)) opts.push('steam-code');
      if (this.plan_.codes.includes('shadow-code') && !this.shadowPlaced && this.shadowPlan(lockId)) opts.push('shadow-code');
      if (this.plan_.codes.includes('letter-code') && !this.letterPlaced) opts.push('letter-code');
      if (this.plan_.codes.includes('night-code') && !this.nightPlaced && this.nightPlan(lockId)) opts.push('night-code');
    }
    if (free('keypad')) {
      if (this.inkAreaFor(lockId)) opts.push('ink-code');
      if (flags && this.rowAreaFor(lockId)) opts.push('volume-code');
    }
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

    if (k === 'key-lock' || k === 'tool-lock' || k === 'ladder-lock') {
      let item: ItemDef;
      let fixture: Fixture;
      const hatch = guard.type === 'connector' && this.connectors.find((x) => x.id === guard.connectorId)?.kind === 'hatch';
      if (k === 'tool-lock') {
        const free = TOOLS.filter((t) => !this.usedTools.includes(t.kind));
        const tool = free.find((t) => t.kind === this.nextTool) ?? this.rng.pick(free);
        this.nextTool = null;
        this.usedTools.push(tool.kind);
        item = { id: this.id('i'), kind: tool.kind, name: tool.name, lockId: id };
        fixture = tool.fixture;
      } else if (k === 'ladder-lock') {
        // A hatch in the ceiling with nothing to climb: the ladder is somewhere else in the house.
        this.ladderPlaced = true;
        item = { id: this.id('i'), kind: 'ladder', name: 'folding ladder', lockId: id };
        fixture = 'ladder';
      } else {
        // Keys differ only in look; which one fits is found by trying them.
        const name = this.rng.pick(KEY_NAMES.filter((x) => !this.usedKeyNames.includes(x)));
        this.usedKeyNames.push(name);
        item = { id: this.id('i'), kind: 'key', name, lockId: id };
        fixture = hatch || (guard.type === 'container' && this.rng.chance(1, 3)) ? 'padlock' : 'keyhole';
      }
      this.items.push(item);
      lock = { id, kind: 'item', guard, itemId: item.id, fixture };
      this.queue.push({ content: { type: 'item', id: item.id }, forLock: id, thread });
    } else if (k === 'power-lock') {
      // A fuse box with one holder empty: the fuse is somewhere in the house.
      const item: ItemDef = { id: this.id('i'), kind: 'fuse', name: 'fuse', lockId: id };
      this.items.push(item);
      lock = { id, kind: 'item', guard, itemId: item.id, fixture: 'fuse' };
      this.queue.push({ content: { type: 'item', id: item.id }, forLock: id, thread });
    } else if (k === 'ink-code') {
      lock = this.newInkLock(id, guard, thread);
    } else if (k === 'volume-code') {
      lock = this.newVolumeLock(id, guard);
    } else if (k === 'piano-code') {
      lock = this.newPianoLock(id, guard, thread);
    } else if (k === 'pipe-code' || k === 'pipe-plan') {
      lock = this.newValveLock(id, guard, thread, k === 'pipe-plan');
    } else if (k === 'gear-lock') {
      // A gear train with empty pegs: the gears are spread around the house.
      this.gearPlaced = true;
      const names = this.rng.shuffle(GEAR_NAMES).slice(0, this.params.codeLength >= 4 ? 3 : 2);
      const ids = names.map((name) => {
        const item: ItemDef = { id: this.id('i'), kind: 'gear', name, lockId: id };
        this.items.push(item);
        this.queue.push({ content: { type: 'item', id: item.id }, forLock: id, thread });
        return item.id;
      });
      lock = { id, kind: 'item', guard, itemId: ids[0] as string, itemIds: ids, fixture: 'gears' };
    } else if (k === 'trail-code') {
      lock = this.newTrailLock(id, guard);
    } else if (k === 'tile-code') {
      lock = this.newTileLock(id, guard, thread);
    } else if (k === 'slide-code' || k === 'slide-color') {
      lock = this.newSlideLock(id, guard, thread, k);
    } else if (k === 'bloom-color') {
      lock = this.newBloomLock(id, guard, thread);
    } else if (k === 'steam-code') {
      lock = this.newSteamLock(id, guard, thread);
    } else if (k === 'letter-code') {
      lock = this.newLetterLock(id, guard, thread);
    } else if (k === 'night-code') {
      lock = this.newNightLock(id, guard, thread);
    } else if (k === 'shadow-code') {
      lock = this.newShadowLock(id, guard, thread);
    } else if (k === 'shelf-code') {
      lock = this.newShelfLock(id, guard);
    } else if (k === 'scene-clock') {
      lock = this.newSceneClockLock(id, guard);
    } else if (k === 'route-code') {
      lock = this.newRouteLock(id, guard, thread);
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
    if (lock.kind === 'code') this.families.add(lockFamily(lock));
    this.locks.push(lock);
    return lock;
  }

  /** An area with a free stretch of wall for a poster. */
  inkAreaFor(lockId: LockId): AreaId | undefined {
    return this.candidateAreas(lockId).find((a) => this.freeSlots(a, ['wall']).length > 0 && this.kindsFor(a, ['poster']).length > 0);
  }

  /**
   * A number pad, set from numbers written in blue on a poster under a
   * tangle of red scribbles. Only through a red glass lens (hidden somewhere
   * in the house) do the red lines vanish and the numbers stand out.
   */
  newInkLock(id: LockId, guard: Guard, thread: number): CodeLock {
    const area = this.inkAreaFor(id);
    if (!area) throw new GenFail('no wall for the poster');
    const digits = Array.from({ length: 4 }, () => String(this.rng.range(0, 9))).join('');
    const ink = this.addClue({ kind: 'ink', digits });
    const lensLock = this.id('l');
    const poster = this.addObject('poster', area, this.rng.pick(this.freeSlots(area, ['wall'])), { container: { contents: [{ type: 'clue', id: ink.id }], lockId: lensLock } });
    const lens: ItemDef = { id: this.id('i'), kind: 'lens', name: 'red glass lens', lockId: lensLock };
    this.items.push(lens);
    this.locks.push({ id: lensLock, kind: 'item', guard: { type: 'container', objectId: poster.id }, itemId: lens.id, fixture: 'lens' });
    this.addDeps(lensLock, this.areaGates(area));
    this.addDeps(id, [lensLock, ...this.areaGates(area)]);
    this.queue.push({ content: { type: 'item', id: lens.id }, forLock: lensLock, thread });
    return { id, kind: 'code', guard, code: digits, scheme: { type: 'ink', clueId: ink.id } };
  }

  /** An area with a free stretch of wall for a row of books. */
  rowAreaFor(lockId: LockId): AreaId | undefined {
    return this.candidateAreas(lockId).find((a) => this.freeSlots(a, ['wall']).length > 0 && this.kindsFor(a, ['book-row']).length > 0);
  }

  /** A number pad, set from the numbers on the spines of the volumes that stick out of a row, left to right. */
  newVolumeLock(id: LockId, guard: Guard): CodeLock {
    const order = this.orderFor(id);
    const area = this.rowAreaFor(id);
    if (!area) throw new GenFail('no wall for the books');
    // Nine volumes put back in no order; four stick out, each bound in its own color.
    const numbers = this.rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const out = this.rng.shuffle(numbers.map((_, i) => i)).slice(0, 4).sort((a, b) => a - b);
    const bound = this.jumbled(order.colors);
    const books = numbers.map((n, i) => ({ n, out: out.includes(i), color: bound[out.indexOf(i)] }));
    const row = this.addObject('book-row', area, this.rng.pick(this.freeSlots(area, ['wall'])), { books });
    this.addDeps(id, this.areaGates(area));
    return { id, kind: 'code', guard, code: order.colors.map((c) => String(books.find((b) => b.color === c)?.n)).join(''), scheme: { type: 'volumes', rowId: row.id, orderId: order.id } };
  }

  /**
   * A piano: a few of its white keys are clean where someone played them, and
   * a page of sheet music somewhere gives the tune, one note at a time. The
   * lowest note is the leftmost clean key, and so on up.
   */
  newPianoLock(id: LockId, guard: Guard, thread: number): CodeLock {
    if (guard.type !== 'container') throw new Error('the piano opens itself');
    const piano = this.objects.find((o) => o.id === guard.objectId);
    if (!piano) throw new Error('unknown piano');
    const n = this.params.codeLength;
    // Real pitches on a treble staff: key 0 is middle C (on its ledger line),
    // key 11 the G above the top line. The keyboard goes on to the C above.
    const keys = this.rng.shuffle(Array.from({ length: 12 }, (_, i) => i)).slice(0, n).sort((a, b) => a - b);
    // A tune, not a scale: never straight up or straight down.
    let order = keys;
    for (let tries = 0; tries < 30 && (order.join() === keys.join() || order.join() === [...keys].reverse().join()); tries++) order = this.rng.shuffle(keys);
    piano.clean = keys;
    // The tune is on a page of sheet music, or pinned on a music box's cylinder.
    const boxAt = USE_SHELVED_PIECES && this.rng.chance(1, 2) ? this.musicBoxAreaFor([id]) : undefined;
    let sheet: Clue;
    if (boxAt) {
      sheet = this.addClue({ kind: 'pins', notes: order });
      const box = this.musicBox ?? this.newMusicBox(boxAt, thread);
      box.container?.contents.push({ type: 'clue', id: sheet.id });
      this.addDeps(id, [...this.areaGates(box.areaId), box.container?.lockId as LockId]);
      this.mechanicsUsed.add('musicbox-tune');
    } else {
      sheet = this.addClue({ kind: 'sheet', notes: order });
      this.queue.push({ content: { type: 'clue', id: sheet.id }, forLock: id, thread });
    }
    return { id, kind: 'code', guard, code: order.map(pianoKeyChar).join(''), scheme: { type: 'piano', pianoId: piano.id, sheetId: sheet.id } };
  }

  /** "the tall vase in the Scullery": for hint lines written at build time. */
  where(o: RoomObject): string {
    const area = this.areas.find((a) => a.id === o.areaId);
    return `the ${o.name} in the ${(area?.name ?? 'house').toLowerCase()}`;
  }

  /** What a piece of content looks like, in a sentence. */
  describe(c: Content): string {
    const item = this.items.find((i) => i.id === c.id);
    if (item) return `the ${item.name}`;
    const clue = this.clues.find((x) => x.id === c.id);
    return clue?.kind === 'photo' ? 'a scrap of photograph' : clue?.kind === 'tile' ? 'a small tile' : 'a folded paper';
  }

  /**
   * The house's one sink; its tap has often lost its handle. Null if the one
   * there is cannot serve these locks.
   */
  sink: { id: ObjectId; area: AreaId; running?: string; node: LockId[] } | null = null;

  sinkFor(locks: LockId[], near: AreaId | undefined, thread: number): { id: ObjectId; area: AreaId; running?: string; node: LockId[] } | null {
    const have = this.sink;
    if (have) return locks.every((l) => this.allowed(l, have.node)) ? have : null;
    // Near what the water is for, like a kitchen, so she is not sent back and forth across the house.
    const areas = this.candidateAreas(locks).filter((a) => this.slotsFor(a, 'sink').length > 0);
    const area = (near && areas.includes(near) ? near : undefined) ?? areas.find((a) => near && this.areaGates(a).join() === this.areaGates(near).join()) ?? areas[0];
    if (!area) return null;
    const sink = this.addObject('sink', area, this.freeSlotFor(area, 'sink') as number);
    const gates = this.areaGates(area);
    const made: NonNullable<Builder['sink']> = { id: sink.id, area, node: gates };
    if (this.rng.chance(2, 3)) {
      const mend = this.id('u');
      const handle: ItemDef = { id: this.id('i'), kind: 'tap-handle', name: 'tap handle', lockId: mend };
      this.items.push(handle);
      made.running = `running:${sink.id}`;
      made.node = [mend, ...gates];
      this.uses.push({
        id: mend,
        item: handle.id,
        target: sink.id,
        sets: [made.running],
        says: 'The handle fits the bare spindle of the tap. You give it a turn, and water splutters out.',
        hint: [`The tap on ${this.where(sink)} has no handle.`, 'A handle would fit its bare spindle. Have you found one?', 'Hold the tap handle and click the sink.'],
      });
      this.addDeps(mend, gates);
      this.queue.push({ content: { type: 'item', id: handle.id }, forLock: mend, thread });
    }
    this.sink = made;
    return made;
  }

  /** A kettle, filled at the sink: it serves the vase, the stove, the fire and the bucket, so finding it never says which. */
  water: { full: ItemId; fill: string } | null = null;

  waterFor(locks: LockId[], near: AreaId | undefined, thread: number): { full: ItemId; fill: string } | null {
    const have = this.water;
    if (have) return locks.every((l) => this.allowed(l, [have.fill])) ? have : null;
    const sink = this.sinkFor(locks, near, thread);
    if (!sink) return null;
    const water = { full: this.id('i'), fill: this.id('u') };
    const kettle: ItemDef = { id: this.id('i'), kind: 'kettle', name: 'empty kettle', lockId: water.fill };
    this.items.push(kettle, { id: water.full, kind: 'kettle-full', name: 'kettle of water', lockId: water.fill });
    this.uses.push({
      id: water.fill,
      item: kettle.id,
      target: sink.id,
      needs: sink.running ? [sink.running] : undefined,
      gives: [water.full],
      says: 'You hold the kettle under the tap and fill it to the brim.',
      not: 'You hold the kettle under the tap, but the tap has no handle to turn: just a bare spindle.',
      hint: ['Water could be useful. Where does the water in this house come from?', `Fill the empty kettle at the sink in the ${this.areaName(sink.area)}.`, 'Hold the empty kettle and click the sink.'],
    });
    this.addDeps(water.fill, sink.node);
    this.queue.push({ content: { type: 'item', id: kettle.id }, forLock: water.fill, thread });
    this.mechanicsUsed.add('water');
    this.water = water;
    return water;
  }

  /** The house's one stove, cold until a match is put to it. `boil` is the use that boils the kettle on it, once something needs steam. */
  stove: { id: ObjectId; area: AreaId; lit: string; light: LockId; boil?: string } | null = null;

  stoveFor(locks: LockId[], area: AreaId | undefined, thread: number): NonNullable<Builder['stove']> | null {
    const have = this.stove;
    if (have) return locks.every((l) => this.allowed(l, [have.light])) && (!area || have.area === area) ? have : null;
    const at = area ?? this.candidateAreas(locks).find((a) => this.slotsFor(a, 'cookstove').length > 0);
    if (!at || !this.slotsFor(at, 'cookstove').length) return null;
    const matches = this.toolFor('matches', 'box of matches', locks, thread);
    if (!matches) return null;
    const stove = this.addObject('cookstove', at, this.freeSlotFor(at, 'cookstove') as number);
    const light = this.id('u');
    const lit = `lit:${stove.id}`;
    this.uses.push({
      id: light,
      item: matches.item,
      target: stove.id,
      keep: true,
      sets: [lit],
      says: 'You strike a match and hold it to the kindling in the firebox. It catches, and soon the stove is ticking with heat.',
      hint: [`${this.where(stove).replace(/^the/, 'The')} is cold.`, 'There is kindling in the firebox. It only needs a flame.', 'Hold the box of matches and click the stove.'],
    });
    this.addDeps(light, [matches.node, ...this.areaGates(at)]);
    this.stove = { id: stove.id, area: at, lit, light };
    return this.stove;
  }

  /** Steam: the kettle boiled on the lit stove. Gives the flag it sets, and the use other things wait for. */
  steamFor(locks: LockId[], stove: NonNullable<Builder['stove']>, thread: number): { flag: string; node: LockId } | null {
    const flag = `boil:${stove.id}`;
    const had = stove.boil;
    if (had) return locks.every((l) => this.allowed(l, [had])) ? { flag, node: had } : null;
    const water = this.waterFor(locks, stove.area, thread);
    if (!water) return null;
    const boil = this.id('u');
    this.uses.push({
      id: boil,
      item: water.full,
      target: stove.id,
      needs: [stove.lit],
      keep: true,
      sets: [flag],
      says: 'You set the kettle on the stove. Before long it whistles, and steam rolls through the room.',
      not: 'You set the kettle on the stove, but the stove is stone cold.',
      hint: ['Something in this house could do with a little steam.', `Boil the kettle of water on the stove in the ${this.areaName(stove.area)}.`, 'Hold the kettle of water and click the stove.'],
    });
    this.addDeps(boil, [stove.light, water.fill]);
    stove.boil = boil;
    return { flag, node: boil };
  }

  /** Pictures, arrows or numbers in a row, for whichever kind of lock is free. */
  newDrawing(): { clue: Clue; code: string; face: 'wheels' | 'arrows' | 'keypad' } {
    const faces = (['wheels', 'arrows', 'keypad'] as const).filter((f) => !this.families.has(f) && this.peep?.family !== f);
    if (!faces.length) throw new GenFail('no lock free for a drawing');
    const face = this.rng.pick(faces);
    const n = face === 'keypad' ? 4 : this.params.codeLength;
    let clue: Clue;
    let code: string;
    if (face === 'wheels') {
      const motifs = this.rng.shuffle(MOTIFS.filter((m) => !this.usedMotifs.includes(m))).slice(0, n);
      this.usedMotifs.push(...motifs);
      clue = this.addClue({ kind: 'steam', motifs });
      code = motifs.map((m) => String(MOTIFS.indexOf(m))).join('');
    } else if (face === 'arrows') {
      const dirs = Array.from({ length: n }, () => this.rng.pick(['U', 'D', 'L', 'R'] as Dir[]));
      clue = this.addClue({ kind: 'steam', dirs });
      code = dirs.join('');
    } else {
      const digits = Array.from({ length: n }, () => String(this.rng.range(0, 9))).join('');
      clue = this.addClue({ kind: 'steam', digits });
      code = digits;
    }
    return { clue, code, face };
  }

  /**
   * Things that serve more than one set piece (matches, an oil can), so that
   * finding one never says what it is for. Each has a node in the dependency
   * graph that stands for having it in her bag.
   */
  tools = new Map<string, { node: LockId; item: ItemId }>();

  toolFor(kind: ItemDef['kind'], name: string, locks: LockId[], thread: number): { node: LockId; item: ItemId } | null {
    const have = this.tools.get(kind);
    if (have) return locks.every((l) => this.allowed(l, [have.node])) ? have : null;
    const t = { node: this.id('u'), item: this.id('i') };
    this.items.push({ id: t.item, kind, name, lockId: t.node });
    this.queue.push({ content: { type: 'item', id: t.item }, forLock: t.node, thread });
    this.tools.set(kind, t);
    return t;
  }

  /**
   * The house's one window that matters: its curtain is drawn with empty
   * hands. That darkens the room (for the lamp), and where the drain needs a
   * line, its cord comes away in her hand. One click, two puzzles.
   */
  window: { area: AreaId; use: Use } | null = null;

  windowIn(area: AreaId): { area: AreaId; use: Use } {
    const o = this.addObject('window', area, this.rng.pick(this.freeSlots(area, ['wall'])));
    const use: Use = {
      id: this.id('u'),
      target: o.id,
      sets: [`dark:${area}`],
      says: 'You draw the curtains together. The daylight goes, and the room sinks into gloom.',
      hint: [`It is very bright in the ${this.areaName(area)}.`, `The curtains of ${this.where(o)} can be drawn.`, 'With nothing in your hand, click the window.'],
    };
    this.uses.push(use);
    this.addDeps(use.id, this.areaGates(area));
    this.window = { area, use };
    return this.window;
  }

  areaName(area: AreaId): string {
    return (this.areas.find((a) => a.id === area)?.name ?? 'house').toLowerCase();
  }

  /** Adds an item that only one line uses, and queues it to be found. */
  findable(kind: ItemDef['kind'], name: string, forUse: LockId, thread: number): ItemId {
    const id = this.made(kind, name, forUse);
    this.queue.push({ content: { type: 'item', id }, forLock: forUse, thread });
    return id;
  }

  /** Adds an item she makes herself along the way. */
  made(kind: ItemDef['kind'], name: string, forUse: LockId): ItemId {
    const id = this.id('i');
    this.items.push({ id, kind, name, lockId: forUse });
    return id;
  }

  /** "The tall clock in the hall", to open a sentence. */
  Where(id: ObjectId): string {
    return this.where(this.objects.find((o) => o.id === id) as RoomObject).replace(/^the/, 'The');
  }

  letterPlaced = false;

  /**
   * A letter sealed with wax. Torn open it would be spoiled; in the steam of a
   * kettle the seal lifts. The page inside is blank, until it is held over the
   * hot stove: then what was drawn in lemon juice turns brown.
   */
  newLetterLock(id: LockId, guard: Guard, thread: number): CodeLock {
    const { clue, code, face } = this.newDrawing();
    const stove = this.stoveFor([id], undefined, thread);
    const steam = stove && this.steamFor([id], stove, thread);
    if (!stove || !steam) throw new GenFail('no steam for the letter');
    const [open, warm] = [this.id('u'), this.id('u')] as [string, string];
    const letter = this.findable('letter', 'sealed letter', open, thread);
    const page = this.made('letter-blank', 'blank page', warm);
    this.uses.push(
      { id: open, item: letter, target: stove.id, needs: [steam.flag], gives: [page], says: 'You hold the letter in the steam of the kettle. The seal softens and lifts away whole. Inside is one sheet of paper, and there is nothing on it at all.', not: 'The wax seal is hard as stone. Dry heat would only scorch the paper. Something gentler might lift it.', hint: ['That letter is sealed with wax. Tearing it would be a pity.', 'Steam lifts a seal. Is there a kettle in the house?', 'Boil the kettle on the stove, then hold the sealed letter and click the stove.'] },
      { id: warm, item: page, target: stove.id, needs: [stove.lit], gets: [clue.id], says: 'You hold the blank page over the hot plate. Slowly, brown lines creep across it: somebody drew this in lemon juice.', hint: ['Nobody seals up an empty page.', 'Some inks only show when they are warm.', 'Hold the blank page and click the hot stove.'] },
    );
    this.addDeps(open, [steam.node]);
    this.addDeps(warm, [open]);
    this.addDeps(id, [warm]);
    this.letterPlaced = true;
    this.threadSteps[thread] = (this.threadSteps[thread] ?? 0) + 4;
    return { id, kind: 'code', guard, code, scheme: { type: 'mirror', clueId: clue.id, face } };
  }

  nightPlaced = false;

  nightPlan(lockId: LockId): { clock: AreaId; scope: AreaId } | null {
    const ok = this.candidateAreas(lockId).filter((a) => a !== this.dark?.areaId);
    const clock = ok.find((a) => this.slotsFor(a, 'tallclock').length > 0);
    const scope = ok.find((a) => a !== clock && this.slotsFor(a, 'telescope').length > 0);
    return clock && scope ? { clock, scope } : null;
  }

  /**
   * Night falls over the whole house. A tall clock has lost its pendulum; hung,
   * and set to the hour the moon rises (a page of an almanac says), it strikes,
   * and it is dark outside every window. Then the telescope, given back its
   * eyepiece, shows the stars, and somebody has joined them up into a drawing.
   */
  newNightLock(id: LockId, guard: Guard, thread: number): CodeLock {
    const plan = this.nightPlan(id);
    if (!plan) throw new GenFail('no room for the tall clock');
    const { clue, code, face } = this.newDrawing();
    const clock = this.addObject('tallclock', plan.clock, this.freeSlotFor(plan.clock, 'tallclock') as number);
    const scope = this.addObject('telescope', plan.scope, this.freeSlotFor(plan.scope, 'telescope') as number);
    const [hang, fit, look, moon] = [this.id('u'), this.id('u'), this.id('u'), this.id('l')] as [string, string, string, string];
    const pendulum = this.findable('pendulum', 'pendulum', hang, thread);
    const eyepiece = this.findable('eyepiece', 'eyepiece', fit, thread);
    const hour = this.rng.range(1, 12);
    const minute = this.rng.range(0, 11) * 5;
    const almanac = this.addClue({ kind: 'almanac', hour, minute });
    this.queue.push({ content: { type: 'clue', id: almanac.id }, forLock: moon, thread });
    const swing = `swing:${clock.id}`;
    const eye = `eye:${scope.id}`;
    this.uses.push(
      { id: hang, item: pendulum, target: clock.id, sets: [swing], says: 'You hook the pendulum into the case and give it a push. Tick. Tock. The old clock is going again, though its hands are wrong.', hint: [`${this.Where(clock.id)} is silent, and its case is empty.`, 'Something ought to swing in there.', 'Hold the pendulum and click the tall clock.'] },
      { id: fit, item: eyepiece, target: scope.id, sets: [eye], says: 'The eyepiece screws into the end of the telescope with a soft click.', hint: [`${this.Where(scope.id)} has nothing to look into: its end is just an open tube.`, 'There ought to be a small eyepiece on it.', 'Hold the eyepiece and click the telescope.'] },
      { id: look, target: scope.id, needs: ['night', eye], sets: [`stars:${scope.id}`], shows: [clue.id], says: 'You put your eye to the telescope. The night sky swims into view, and fine lines are scratched on the glass from star to star. Together they make a drawing.', not: 'You bend down and look through the telescope. Nothing but a pale, empty blur.', hint: [`Night has fallen. What in this house is made for looking at the night?`, `Look through ${this.where(scope)}.`, 'With nothing in your hand, click the telescope.'] },
    );
    const lock: CodeLock = {
      id: moon,
      kind: 'code',
      guard: { type: 'remote', panelId: clock.id },
      code: `${hour}${String(minute).padStart(2, '0')}`,
      scheme: { type: 'moon', clueId: almanac.id },
      needs: [swing],
      not: 'You push the hands round, and they flop back to where they were. The clock is dead: there is nothing hanging in its case.',
      sets: ['night'],
      says: 'The tall clock strikes, slow and deep. As the last stroke dies away the light turns blue, then black. Outside every window in the house it is night.',
    };
    this.locks.push(lock);
    this.mechanicUses.push('moon-clock');
    this.mechanicsUsed.add('moon-clock');
    this.families.add('moon');
    this.addDeps(hang, this.areaGates(plan.clock));
    this.addDeps(moon, [hang, ...this.areaGates(plan.clock)]);
    this.addDeps(fit, this.areaGates(plan.scope));
    this.addDeps(look, [moon, fit, ...this.areaGates(plan.scope)]);
    this.addDeps(id, [look]);
    this.nightPlaced = true;
    this.threadSteps[thread] = (this.threadSteps[thread] ?? 0) + 5;
    return { id, kind: 'code', guard, code, scheme: { type: 'mirror', clueId: clue.id, face } };
  }

  shadowPlaced = false;

  /** A lit room with floor for a lamp and wall for a window (or the window it has). */
  shadowPlan(lockId: LockId): AreaId | undefined {
    const w = this.window;
    return this.candidateAreas(lockId).find((a) => a !== this.dark?.areaId && (!w || w.area === a) && this.slotsFor(a, 'lamp').length > 0 && (!!w || this.freeSlots(a, ['wall']).length > 1));
  }

  /**
   * A standing lamp with a bare, dry burner. Filled with oil, lit, hooded with
   * a lampshade somebody pricked full of holes, and the curtains drawn, it
   * throws a drawing on the wall. In any order; each step says what it lacks.
   */
  newShadowLock(id: LockId, guard: Guard, thread: number): CodeLock {
    const area = this.shadowPlan(id);
    if (!area) throw new GenFail('no room for the lamp');
    const { clue, code, face } = this.newDrawing();
    const gates = this.areaGates(area);
    const lamp = this.addObject('lamp', area, this.freeSlotFor(area, 'lamp') as number);
    const win = this.window ?? this.windowIn(area);
    const oil = this.toolFor('oil', 'oil can', [id], thread);
    const matches = this.toolFor('matches', 'box of matches', [id], thread);
    if (!oil || !matches || !this.allowed(id, [win.use.id])) throw new GenFail('the lamp cannot be lit');
    const shade: ItemDef = { id: this.id('i'), kind: 'shade', name: 'pierced lampshade', lockId: '' };
    const [fill, light, hood] = [this.id('u'), this.id('u'), this.id('u')] as [string, string, string];
    shade.lockId = hood;
    this.items.push(shade);
    const where = this.where(lamp);
    const f = (x: string) => `${x}:${lamp.id}`;
    this.uses.push(
      { id: fill, item: oil.item, target: lamp.id, keep: true, sets: [f('oil')], says: 'You fill the dry lamp with oil. The wick darkens as it soaks.', hint: [`The wick of ${where} is bone dry.`, 'A lamp like this burns oil. Is there an oil can in the house?', 'Hold the oil can and click the lamp.'] },
      { id: light, item: matches.item, target: lamp.id, keep: true, needs: [f('oil')], sets: [f('lamp')], says: 'You touch a match to the wick, and the lamp burns with a clear, steady flame.', not: 'The match burns down to your fingers. The wick will not take: it is bone dry.', hint: [`${this.where(lamp).replace(/^the/, 'The')} is ready to light.`, 'It only needs a match now.', 'Hold the box of matches and click the lamp.'] },
      { id: hood, item: shade.id, target: lamp.id, sets: [f('shade')], says: 'You set the lampshade on the lamp. It is pricked all over with tiny holes.', hint: ['Somebody pricked that lampshade full of holes, and not at random.', `It would fit ${where}.`, 'Hold the pierced lampshade and click the lamp.'] },
    );
    const fire = this.id('u');
    this.reactions.push({ id: fire, needs: [f('lamp'), f('shade'), `dark:${area}`], at: lamp.id, sets: [f('shadow')], shows: [clue.id], says: 'In the gloom the light comes through the holes, and a drawing hangs on the wall, made of small bright points.' });
    this.addDeps(fill, [oil.node, ...gates]);
    this.addDeps(light, [matches.node, fill, ...gates]);
    this.addDeps(hood, gates);
    this.addDeps(id, [light, hood, win.use.id, ...gates]);
    this.queue.push({ content: { type: 'item', id: shade.id }, forLock: hood, thread });
    this.shadowPlaced = true;
    return { id, kind: 'code', guard, code, scheme: { type: 'mirror', clueId: clue.id, face } };
  }

  steamPlaced = false;

  /** An area with wall for a mirror and floor for a stove. */
  steamAreaFor(lockId: LockId): AreaId | undefined {
    return this.candidateAreas(lockId).find((a) => this.freeSlots(a, ['wall']).length > 0 && (this.stove ? this.stove.area === a : this.slotsFor(a, 'cookstove').length > 0));
  }

  /**
   * A drawing a finger once left on a mirror, by a cold stove: light the stove
   * (the matches are elsewhere), boil the kettle on it, and the steam shows the
   * drawing. Pictures, arrows or numbers, for whichever lock is free.
   */
  newSteamLock(id: LockId, guard: Guard, thread: number): CodeLock {
    const area = this.steamAreaFor(id);
    if (!area) throw new GenFail('no room for the stove and mirror');
    const { clue, code, face } = this.newDrawing();
    const gates = this.areaGates(area);
    const stove = this.stoveFor([id], area, thread);
    const steam = stove && this.steamFor([id], stove, thread);
    if (!steam) throw new GenFail('no steam for the mirror');
    const mirror = this.addObject('mirror', area, this.rng.pick(this.freeSlots(area, ['wall'])));
    this.reactions.push({ id: this.id('u'), needs: [steam.flag], at: mirror.id, sets: [`steam:${mirror.id}`], shows: [clue.id], says: 'The mirror clouds over, and a drawing appears in the mist, where a finger once traced it.' });
    this.addDeps(id, [steam.node, ...gates]);
    this.steamPlaced = true;
    // Matches, the stove, the kettle and the steam: a line of its own.
    this.threadSteps[thread] = (this.threadSteps[thread] ?? 0) + 4;
    return { id, kind: 'code', guard, code, scheme: { type: 'mirror', clueId: clue.id, face } };
  }

  /** The house's one music box, once there is one. */
  musicBox: RoomObject | null = null;

  /** Where a music box may stand for these locks: the one there is, or an area with room on the floor. */
  musicBoxAreaFor(locks: LockId[]): AreaId | undefined {
    const box = this.musicBox;
    if (box?.container?.lockId) {
      const winder = box.container.lockId;
      return locks.every((l) => this.allowed(l, [...this.areaGates(box.areaId), winder])) ? box.areaId : undefined;
    }
    return this.candidateAreas(locks).find((a) => this.slotsFor(a, 'music-box').length > 0);
  }

  /**
   * A music box on a little stand, with its winding key gone. Wound, its lid
   * lifts: the cylinder turns, and there is a tray under it.
   */
  newMusicBox(area: AreaId, thread: number): RoomObject {
    const slot = this.freeSlotFor(area, 'music-box');
    if (slot === undefined) throw new GenFail('no floor for the music box');
    const winder = this.id('l');
    const box = this.addObject('music-box', area, slot, { container: { contents: [], lockId: winder } });
    const key: ItemDef = { id: this.id('i'), kind: 'winder', name: 'little winding key', lockId: winder };
    this.items.push(key);
    this.locks.push({ id: winder, kind: 'item', guard: { type: 'container', objectId: box.id }, itemId: key.id, fixture: 'winder' });
    this.addDeps(winder, this.areaGates(area));
    this.queue.push({ content: { type: 'item', id: key.id }, forLock: winder, thread });
    this.musicBox = box;
    return box;
  }

  /** An area with floor for a plant pot. */
  potAreaFor(lockId: LockId): AreaId | undefined {
    return this.candidateAreas(lockId).find((a) => this.slotsFor(a, 'flowerpot').length > 0);
  }

  /**
   * Color wheels, set from a wilted plant: watered (the watering can is
   * somewhere in the house), it puts out one flower on each stem, left to right.
   */
  newBloomLock(id: LockId, guard: Guard, thread: number): CodeLock {
    const area = this.potAreaFor(id);
    if (!area) throw new GenFail('no floor for the plant');
    const colors = this.rng.shuffle(COLORS.map((c) => c.name)).slice(0, this.params.codeLength) as PropColor[];
    const bloom = this.addClue({ kind: 'bloom', colors });
    const water = this.id('l');
    const pot = this.addObject('flowerpot', area, this.freeSlotFor(area, 'flowerpot') as number, { container: { contents: [{ type: 'clue', id: bloom.id }], lockId: water } });
    const can: ItemDef = { id: this.id('i'), kind: 'can', name: 'watering can', lockId: water };
    this.items.push(can);
    this.locks.push({ id: water, kind: 'item', guard: { type: 'container', objectId: pot.id }, itemId: can.id, fixture: 'water' });
    this.addDeps(water, this.areaGates(area));
    this.addDeps(id, [water, ...this.areaGates(area)]);
    this.queue.push({ content: { type: 'item', id: can.id }, forLock: water, thread });
    return { id, kind: 'code', guard, code: colors.map((c) => String(COLORS.findIndex((x) => x.name === c))).join(''), scheme: { type: 'bloom', potId: pot.id, clueId: bloom.id } };
  }

  /**
   * Colored valves on a board, turned in the order the water runs through
   * them. The pipe winds across the board from valve to valve, never in
   * reading order; or it is boxed in, and a drawing of it is somewhere else.
   */
  newValveLock(id: LockId, guard: Guard, thread: number, plan: boolean): CodeLock {
    if (guard.type !== 'remote') throw new Error('valves are worked at a panel');
    const panel = this.objects.find((o) => o.id === guard.panelId);
    if (!panel) throw new Error('unknown panel');
    const n = this.params.codeLength;
    const colors = this.rng.shuffle(COLORS.map((c) => c.name)).slice(0, n) as PropColor[];
    // Up and down in a zigzag, each at its own x: a straight run between any two never crosses a third.
    const spots = n === 3 ? [[0.2, 0.3], [0.5, 0.7], [0.8, 0.3]] : [[0.15, 0.3], [0.39, 0.7], [0.62, 0.28], [0.86, 0.68]];
    const reading = (vs: { color: PropColor; x: number; y: number }[]) => {
      const byX = [...vs].sort((a, b) => a.x - b.x || a.y - b.y).map((v) => v.color).join();
      return byX === vs.map((v) => v.color).join() || byX === [...vs].reverse().map((v) => v.color).join();
    };
    let valves: { color: PropColor; x: number; y: number }[] = [];
    for (let tries = 0; tries < 50 && (!valves.length || reading(valves)); tries++) {
      valves = this.rng.shuffle(spots.slice(0, n)).map(([x = 0.5, y = 0.5], i) => ({ color: colors[i] as PropColor, x, y }));
    }
    panel.valves = valves;
    let diagramId: ClueId | undefined;
    if (plan) {
      panel.boxed = true;
      const diagram = this.addClue({ kind: 'pipes', panelId: panel.id });
      diagramId = diagram.id;
      this.queue.push({ content: { type: 'clue', id: diagram.id }, forLock: id, thread });
    }
    return { id, kind: 'code', guard, code: colors.map((c) => String(COLORS.findIndex((x) => x.name === c))).join(''), scheme: { type: 'valves', panelId: panel.id, colors, ...(diagramId ? { diagramId } : {}) } };
  }

  /** Small colored tiles with dots, each found somewhere different; each dial takes its tile's dots. */
  newTileLock(id: LockId, guard: Guard, thread: number): CodeLock {
    const { id: orderId, colors } = this.orderFor(id);
    const pips = colors.map(() => this.rng.range(1, 6));
    const tiles = colors.map((color, i) => this.addClue({ kind: 'tile', color, pips: pips[i] as number }));
    for (const t of tiles) this.queue.push({ content: { type: 'clue', id: t.id }, forLock: id, thread });
    return { id, kind: 'code', guard, code: pips.join(''), scheme: { type: 'tiles', colors, tileIds: tiles.map((t) => t.id), orderId } };
  }

  /** Can a lock use the glass slides: none made yet, or the ones made are within its reach. */
  canShareSlides(lockId: LockId): boolean {
    if (!this.slides) return true;
    return this.slides.ids.every((cid) => {
      if (this.queue.some((n) => n.content.id === cid)) return true;
      const g = this.contentGates(cid);
      return !!g && this.allowed(lockId, g);
    });
  }

  /**
   * Two glass slides: one etched with pictures, one with colored rings at
   * the same places. Laid together, each picture sits in a ring (and one
   * sits outside them all). Picture wheels in colored rings, or color wheels
   * marked with pictures, are both set from them, and one pair can open both.
   */
  newSlideLock(id: LockId, guard: Guard, thread: number, k: 'slide-code' | 'slide-color'): CodeLock {
    if (!this.slides) {
      const motifs = this.rng.shuffle([...MOTIFS]).slice(0, COLORS.length + 1);
      const rings = this.rng.shuffle(COLORS.map((c) => c.name)) as PropColor[];
      const spots = this.rng.shuffle([
        [0.2, 0.3],
        [0.5, 0.25],
        [0.8, 0.32],
        [0.28, 0.72],
        [0.62, 0.7],
      ]);
      const marks = motifs.map((motif, i) => ({ x: spots[i]?.[0] ?? 0.5, y: spots[i]?.[1] ?? 0.5, motif, ...(rings[i] ? { ring: rings[i] } : {}) }));
      const a = this.addClue({ kind: 'slide', layer: 'pictures', marks });
      const b = this.addClue({ kind: 'slide', layer: 'rings', marks });
      this.slides = { ids: [a.id, b.id], pairs: marks.flatMap((m) => (m.ring ? [{ motif: m.motif, ring: m.ring }] : [])) };
      for (const c of [a, b]) this.queue.push({ content: { type: 'clue', id: c.id }, forLock: id, thread });
    } else if (!this.shareWith([id], this.slides.ids)) {
      throw new GenFail('slides out of reach');
    }
    const pairs = this.rng.shuffle(this.slides.pairs).slice(0, this.params.codeLength);
    if (k === 'slide-code') {
      return {
        id,
        kind: 'code',
        guard,
        code: pairs.map((p) => String(MOTIFS.indexOf(p.motif))).join(''),
        scheme: { type: 'picture', motifs: pairs.map((p) => p.motif), areaId: '', rings: pairs.map((p) => p.ring) },
      };
    }
    return { id, kind: 'code', guard, code: pairs.map((p) => String(COLORS.findIndex((c) => c.name === p.ring))).join(''), scheme: { type: 'slidecolor', motifs: pairs.map((p) => p.motif) } };
  }

  /** An area with room on its wall for one more shelf; the count puzzle's room first, so the bottles can do both jobs. */
  shelfAreaFor(lockId: LockId): AreaId | undefined {
    const ok = this.candidateAreas(lockId).filter((a) => this.freeSlots(a, ['wall']).length > 0 && this.kindsFor(a, ['wall-shelf']).length);
    return ok.find((a) => this.countAreas.has(a)) ?? ok[0];
  }

  /** A shelf with one bottle of each of some colors, in a row: color wheels are set to them, left to right. */
  newShelfLock(id: LockId, guard: Guard): CodeLock {
    const area = this.shelfAreaFor(id);
    if (!area) throw new GenFail('no wall for the shelf');
    const colors = this.rng.shuffle(COLORS.map((c) => c.name)).slice(0, this.params.codeLength) as PropColor[];
    const shelf = this.addObject('wall-shelf', area, this.rng.pick(this.freeSlots(area, ['wall'])));
    this.orderedShelves.add(shelf.id);
    for (const color of colors) this.props.push({ id: this.id('p'), areaId: area, holderId: shelf.id, color });
    this.addDeps(id, this.areaGates(area));
    return { id, kind: 'code', guard, code: colors.map((c) => String(COLORS.findIndex((x) => x.name === c))).join(''), scheme: { type: 'shelf', shelfId: shelf.id, colors } };
  }

  /**
   * Where a painting of a room showing the time could go: the painting
   * already made (it can show the time too), or a new one on a free wall,
   * of a room with space for a clock.
   */
  sceneClockPlan(lockId: LockId): { painting: RoomObject | null; hang: AreaId; painted: AreaId } | null {
    if (this.clockPlaced) return null;
    const p = this.scenePainting;
    if (p?.scene) {
      const painted = p.scene.areaId;
      if (p.scene.time || !this.allowed(lockId, this.areaGates(p.areaId))) return null;
      if (!this.objectsIn(painted).some((o) => o.kind === 'clock') && !this.freeSlots(painted, ['wall']).length) return null;
      return { painting: p, hang: p.areaId, painted };
    }
    const hang = this.candidateAreas(lockId).find((a) => this.kindsFor(a, ['painting']).length && this.freeSlots(a, ['wall']).length);
    if (!hang) return null;
    // The painted room needs a free wall for its clock (and, if it is the same room, one more for the painting).
    const painted = this.rng.shuffle(this.areas.map((a) => a.id)).find((a) => this.freeSlots(a, ['wall']).length > (a === hang ? 1 : 0));
    return painted ? { painting: null, hang, painted } : null;
  }

  /**
   * A painting of a room in the house, with every clock in it at one time;
   * the clock lock wants that time. The real clock in that room just ticks.
   */
  newSceneClockLock(id: LockId, guard: Guard): CodeLock {
    const plan = this.sceneClockPlan(id);
    if (!plan) throw new GenFail('no wall for the painting');
    this.clockPlaced = true;
    const time = { hour: this.rng.range(1, 12), minute: this.rng.range(0, 11) * 5 };
    const painting = plan.painting ?? this.newScenePainting(plan.hang, plan.painted);
    if (!this.objectsIn(plan.painted).some((o) => o.kind === 'clock')) {
      const free = this.freeSlots(plan.painted, ['wall']);
      if (!free.length) throw new GenFail('no wall for the clock');
      this.addObject('clock', plan.painted, this.rng.pick(free), { clockStyle: 'ticking' });
    }
    if (painting.scene) painting.scene.time = time;
    this.addDeps(id, this.areaGates(painting.areaId));
    return { id, kind: 'code', guard, code: `${time.hour}${String(time.minute).padStart(2, '0')}`, scheme: { type: 'clock', clockId: painting.id } };
  }

  /** The one painting of a room in the house, hung in `hang`, showing `painted`. */
  newScenePainting(hang: AreaId, painted: AreaId): RoomObject {
    const clue = this.addClue({ kind: 'scene' });
    const painting = this.addObject('painting', hang, this.rng.pick(this.freeSlots(hang, ['wall'])), { scene: { areaId: painted, open: [], moved: [] }, surface: [clue.id] });
    // One per house, so its name is enough to tell it apart.
    painting.name = 'painting of a room';
    this.scenePainting = painting;
    return painting;
  }

  /**
   * A walk through the house, room by room along its doors and hatches,
   * never through the same room twice: the route drawn on the plan.
   */
  routeFor(n: number, random = true): { from: AreaId; dirs: Dir[] } | null {
    const step = (a: AreaId) =>
      this.connectors.flatMap((c) => {
        const other = c.from === a ? c.to : c.to === a ? c.from : null;
        if (!other) return [];
        const A = this.areas.find((x) => x.id === a);
        const B = this.areas.find((x) => x.id === other);
        if (!A || !B) return [];
        const d: Dir = B.floor > A.floor ? 'U' : B.floor < A.floor ? 'D' : B.column > A.column ? 'R' : 'L';
        return [{ to: other, d }];
      });
    const walk = (at: AreaId, seen: AreaId[], dirs: Dir[]): Dir[] | null => {
      if (dirs.length === n) return dirs;
      const next = step(at).filter((x) => !seen.includes(x.to));
      for (const x of random ? this.rng.shuffle(next) : next) {
        const r = walk(x.to, [...seen, x.to], [...dirs, x.d]);
        if (r) return r;
      }
      return null;
    };
    const starts = this.areas.map((a) => a.id);
    for (const from of random ? this.rng.shuffle(starts) : starts) {
      const dirs = walk(from, [from], []);
      if (dirs) return { from, dirs };
    }
    return null;
  }

  /**
   * Torn photo pieces and the plan mark hiding places, so they never go in a
   * place that only a marker shows: two could each hide the other's marker.
   */
  isMarker(need: Need): boolean {
    const clue = this.clues.find((c) => c.id === need.content.id);
    return clue?.kind === 'photo' || clue?.kind === 'map';
  }

  /** May the X go on a plan that already exists (it must not have one yet, and must be in reach)? */
  canSharePlanFor(need: Need): boolean {
    if (!this.plan) return true;
    if (this.plan.areaId) return false;
    if (this.queue.some((n) => n.content.id === this.plan?.id)) return true;
    const g = this.contentGates(this.plan.id);
    return !!g && this.allowedFor(need, g);
  }

  /** May a route go on the plan: none made yet, or one with no route whose place is in reach. */
  canSharePlan(lockId: LockId): boolean {
    if (!this.plan) return true;
    if (this.plan.route) return false;
    if (this.queue.some((n) => n.content.id === this.plan?.id)) return true;
    const g = this.contentGates(this.plan.id);
    return !!g && this.allowed(lockId, g);
  }

  /** The arrow lock wants the route drawn on the plan of the house; the plan may also mark a floorboard. */
  newRouteLock(id: LockId, guard: Guard, thread: number): CodeLock {
    const route = this.routeFor(this.params.codeLength);
    if (!route) throw new GenFail('no route through the house');
    if (this.plan) {
      if (!this.shareWith([id], [this.plan.id])) throw new GenFail('plan out of reach');
      this.plan.route = route;
    } else {
      this.plan = this.addClue({ kind: 'map', route }) as Extract<Clue, { kind: 'map' }>;
      this.queue.push({ content: { type: 'clue', id: this.plan.id }, forLock: id, thread });
    }
    return { id, kind: 'code', guard, code: route.dirs.join(''), scheme: { type: 'route', mapId: this.plan.id } };
  }

  /** Count locks count props in their own area: "this room" is the natural reading. */
  finishCount(lock: Lock): void {
    if (lock.kind !== 'code' || lock.scheme.type !== 'count' || lock.scheme.areaId) return;
    const areaId = this.areaOf(lock.guard);
    if (this.countAreas.size > 0) throw new GenFail('two count puzzles in one room');
    this.countAreas.add(areaId);
    const { id: orderId, colors } = this.orderFor(lock.id);
    lock.code = this.randomCode(1, this.params.codeLength >= 4 ? 3 : 4);
    lock.scheme = { type: 'count', colors, areaId, orderId };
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
    const order = this.orderFor(id);
    const area = this.pictureAreaFor(id);
    if (!area) throw new GenFail('no wall for the paintings');
    const n = this.params.codeLength;
    const motifs = this.rng.shuffle(MOTIFS.filter((m) => !this.usedMotifs.includes(m))).slice(0, n);
    this.usedMotifs.push(...motifs);
    const slots = this.rng.shuffle(this.freeSlots(area, ['wall'])).slice(0, n).sort((a, b) => a - b);
    const frames = this.jumbled(order.colors);
    slots.forEach((slot, i) => this.addObject('painting', area, slot, { motif: motifs[i], tint: frames[i] }));
    this.pictureAreas.add(area);
    this.addDeps(id, this.areaGates(area));
    const code = order.colors.map((c) => String(MOTIFS.indexOf(motifs[frames.indexOf(c)] as Motif))).join('');
    return { id, kind: 'code', guard, code, scheme: { type: 'picture', motifs, areaId: area, orderId: order.id } };
  }

  /** An area with open floor for a trail of footprints; dusty cellars and attics first. */
  trailAreaFor(lockId: LockId): AreaId | undefined {
    const areas = this.candidateAreas(lockId).filter((a) => this.slotsFor(a, 'footprints').length > 0);
    const dusty = areas.find((a) => (this.areas.find((x) => x.id === a)?.floor ?? 0) !== 0);
    return dusty ?? areas[0];
  }

  /** Footprints in the dust that turn at every step; the arrow lock wants the same route. */
  newTrailLock(id: LockId, guard: Guard): CodeLock {
    const area = this.trailAreaFor(id);
    if (!area) throw new GenFail('no floor for the footprints');
    const turns: Record<Dir, Dir[]> = { U: ['L', 'R'], D: ['L', 'R'], L: ['U', 'D'], R: ['U', 'D'] };
    const dirs: Dir[] = [this.rng.pick(['U', 'D', 'L', 'R'] as Dir[])];
    while (dirs.length < this.params.codeLength) dirs.push(this.rng.pick(turns[dirs.at(-1) as Dir]));
    const slot = this.rng.pick(this.slotsFor(area, 'footprints'));
    const o = this.addObject('footprints', area, slot, { trail: dirs });
    this.trailPlaced = true;
    this.addDeps(id, this.areaGates(area));
    return { id, kind: 'code', guard, code: dirs.join(''), scheme: { type: 'trail', objectId: o.id } };
  }

  /** Something already standing (or newly put) in the area that could hide a thing without any tell of its own. */
  /** Furniture with nothing in, on, behind or about it yet. */
  untouched(o: RoomObject): boolean {
    return !o.hidden.length && !o.container && !o.out && !o.secret && !o.scuff && !o.tilt && !o.loose && !this.props.some((p) => p.holderId === o.id);
  }

  plainHidingPlace(areaId: AreaId, need: Need): RoomObject | undefined {
    const ok = (o: RoomObject) =>
      !this.holdsSibling(o, need) &&
      !o.secret && !o.scuff && !o.tilt && !o.loose && !o.container && !o.motif && !o.scene && !o.surface.length && !o.out && !o.hidden.length && (o.kind === 'bookshelf' || o.kind === 'desk');
    return this.rng.shuffle(this.objectsIn(areaId)).find(ok) ?? this.tryAdd(areaId, ['bookshelf', 'desk']);
  }

  /** Areas where the stopped clock may hang for this lock. */
  clockAreasFor(lockId: LockId): AreaId[] | null {
    const need = this.peep?.lockId === lockId ? 1 : 2;
    const ok = this.candidateAreas(lockId).filter((a) => a !== this.dark?.areaId && this.freeSlots(a, ['wall']).length > 0);
    return ok.length >= need ? ok.slice(0, need) : null;
  }

  /** One clock in the room, stopped at the code's time. */
  newClockLock(id: LockId, guard: Guard): CodeLock {
    const areas = this.clockAreasFor(id);
    if (!areas) throw new GenFail('no walls for the clocks');
    const hour = this.rng.range(1, 12);
    const minute = this.rng.range(0, 11) * 5;
    const spots = areas.map((a) => ({ area: a, slot: this.rng.pick(this.freeSlots(a, ['wall'])), gates: this.areaGates(a) }));
    if (this.peep?.lockId === id) spots.push({ area: this.peep.far, slot: this.peep.slot, gates: this.areaGates(this.peep.near) });
    const [h, m] = this.rng.shuffle(spots).map((x, i) => {
      const clock = this.addObject('clock', x.area, x.slot, { hand: i ? 'minute' : 'hour' });
      clock.surface.push(this.addClue({ kind: 'time', hour, minute }).id);
      this.addDeps(id, x.gates);
      return clock;
    }) as [RoomObject, RoomObject];
    return { id, kind: 'code', guard, code: `${hour}${String(minute).padStart(2, '0')}`, scheme: { type: 'clock', clockId: h.id, minuteId: m.id } };
  }

  placeNeed(need: Need): void {
    const budget = (this.threadTarget[need.thread] ?? 0) - (this.threadSteps[need.thread] ?? 0);
    const strategies: string[] = [];
    // A handle is found loose on another piece of furniture: spotting it is the puzzle.
    if (need.content.type === 'item' && this.items.find((i) => i.id === need.content.id)?.kind === 'handle') {
      if (this.tryStrategy('loose', need)) return;
    }
    const thing = this.items.find((i) => i.id === need.content.id);
    // The key to a door inside the house may be on the wrong side of it.
    if (thing?.kind === 'key') for (const way of this.plan_.doors) if (!this.spots.has(way) && this.tryStrategy(way, need)) return;
    // The set pieces the house is built around come first: they are what the rest hangs from.
    const placed = this.plan_.hides.filter((x) => this.spots.has(x)).length;
    // (Matches stay dry: never in a vase, a basin or a piano.)
    // Some lines only suit a key: when one comes up they get the first try, or they would hardly ever be seen.
    const order1 = thing?.kind === 'key' ? [...this.plan_.hides].sort((a, b) => Number(KEYS_ONLY.includes(b)) - Number(KEYS_ONLY.includes(a))) : this.plan_.hides;
    if (placed < this.params.hides && thing?.kind !== 'matches') for (const piece of order1) if (!this.spots.has(piece) && this.tryStrategy(piece, need)) return;
    // Big things are where they would be kept; small ones mostly in a drawer or on a shelf.
    if (this.bulky(need)) {
      // A ladder behind a painting would be silly: if there is no place for it, this is not the house.
      if (this.keepNaturally(need)) return;
      throw new GenFail('nowhere to keep a big thing');
    }
    const small = !thing || ['matches', 'magnet', 'tap-handle', 'key', 'fuse', 'lens', 'screwdriver', 'soap', 'spoon', 'mouse', 'winder', 'needle', 'letter', 'eyepiece', 'brush', 'candle'].includes(thing.kind);
    const searched = this.objects.filter((o) => o.hidden.length).length;
    if (small && searched < 4 && this.rng.chance(thing?.kind === 'matches' ? 1 : 2, 3) && this.tryStrategy('search', need)) return;
    if (thing?.kind === 'matches' && this.keepNaturally(need)) return;
    const old = ['rug', 'photo', 'scene', 'map', 'lift'];
    const roomForOld = old.filter((x) => this.spots.has(x)).length < this.params.spots;
    if (budget >= 2) strategies.push('container');
    if (budget >= 1) strategies.push('search', 'join', 'secret');
    if (roomForOld && !this.bulky(need)) for (const spot of old) if (!this.spots.has(spot) && budget >= (spot === 'rug' ? 1 : 2)) strategies.push(spot);
    // The music box is also the piano's tune half the time: as a hiding place it comes up less, so it never feels like a fixture.
    if (USE_SHELVED_PIECES && budget >= 2 && !this.spots.has('musicbox') && this.rng.chance(1, 3)) strategies.push('musicbox');
    if (need.content.type === 'clue') strategies.push('surface', 'surface');
    strategies.push('drawer', 'join');
    const order = this.rng.shuffle(strategies);
    order.push('drawer', 'search', 'join', 'secret');
    if (need.content.type === 'clue') order.push('surface');
    for (const s of order) if (this.tryStrategy(s, need)) return;
    throw new GenFail('could not place a need');
  }

  /**
   * Puts a thing where it would be kept in a real house: the kettle on the
   * stove, the broom against a wall, the ladder along the floor, the matches
   * on the mantelpiece. Tries each kind of place in turn, all over the house.
   */
  keepNaturally(need: Need): boolean {
    const item = this.items.find((i) => i.id === need.content.id);
    const homes = item && HOMES[item.kind];
    if (!homes) return false;
    // Mostly the most natural place, but not in every house.
    const places = this.rng.chance(2, 3) ? homes : this.rng.shuffle(homes);
    const areas = this.candidateAreas(this.locksOf(need));
    for (const kind of places) {
      const stands = (o: RoomObject) => o.kind === kind && !o.out && !o.scuff && !o.secret && !o.loose && !this.props.some((p) => p.holderId === o.id) && !this.orderedShelves.has(o.id);
      for (const areaId of areas) {
        let host = this.objectsIn(areaId).find(stands);
        if (!host && ['leaning', 'lying', 'workbench', 'wall-shelf'].includes(kind)) {
          host = this.tryAdd(areaId, [kind]);
          // On its own it is simply called what it is.
          if (host && (kind === 'leaning' || kind === 'lying')) host.name = item.name;
        }
        if (!host) continue;
        host.out = [need.content];
        this.addDepsFor(need, this.areaGates(areaId));
        return true;
      }
    }
    return false;
  }

  /** Counts a set piece as placed: a whole line of its own. */
  placedPiece(kind: 'urn' | 'chimney' | 'drain' | 'chandelier' | 'cast' | 'bucket' | 'canvas' | 'poke' | 'mouse', need: Need): true {
    this.spots.add(kind);
    this.mechanicsUsed.add(`${kind}-spot`);
    this.threadSteps[need.thread] = (this.threadSteps[need.thread] ?? 0) + 4;
    return true;
  }

  /** Things that do not go in a drawer, a vase or a chandelier. */
  bulky(need: Need): boolean {
    const item = this.items.find((i) => i.id === need.content.id);
    return !!item && !!HOMES[item.kind] && item.kind !== 'matches';
  }

  /** Too big for a music box's tray: tools, a ladder, a watering can. */
  tooBigForBox(need: Need): boolean {
    const item = this.items.find((i) => i.id === need.content.id);
    return !!item && ['ladder', 'crowbar', 'can', 'screwdriver'].includes(item.kind);
  }

  /** Does this already hold another piece for the same lock? Gears and photo pieces are spread around. */
  holdsSibling(o: RoomObject, need: Need): boolean {
    const held = [...o.hidden.map((h) => h.content), ...(o.container?.contents ?? []), ...(o.secret ?? []), ...(o.loose ?? [])];
    return held.some((c) => {
      const item = this.items.find((i) => i.id === c.id);
      if (item && item.lockId === need.forLock) return true;
      const clue = this.clues.find((x) => x.id === c.id);
      const mine = this.clues.find((x) => x.id === need.content.id);
      return clue?.kind === 'photo' && mine?.kind === 'photo';
    });
  }

  tryStrategy(s: string, need: Need): boolean {
    for (const areaId of this.candidateAreas(this.locksOf(need))) {
      const gates = this.areaGates(areaId);
      const item = this.items.find((i) => i.id === need.content.id);
      if (s === 'join') {
        // Cross into another line: hide this in a container that line locks.
        const target = this.rng
          .shuffle(this.objectsIn(areaId))
          .find((o) => o.container?.lockId && o.kind !== 'dumbwaiter' && o.kind !== 'basin' && o.kind !== 'poster' && o.kind !== 'flowerpot' && !(['music-box', 'piano', 'safe', 'wall-panel', 'gear-box'].includes(o.kind) && this.bulky(need)) && o.container.contents.length < 2 && !this.holdsSibling(o, need) && this.allowedFor(need, [...gates, o.container.lockId]));
        if (!target?.container?.lockId) continue;
        target.container.contents.push(need.content);
        this.addDepsFor(need, [...gates, target.container.lockId]);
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
          kind === 'tool-lock'
            ? [...CONTAINERS_FOR.screws, ...CONTAINERS_FOR.nails, ...CONTAINERS_FOR.socket]
            : kind === 'key-lock'
              ? [...CONTAINERS_FOR.keyhole, ...CONTAINERS_FOR.padlock]
              : kind === 'gear-lock'
                ? CONTAINERS_FOR.gears
                : CONTAINERS_FOR.code;
        const o = this.tryAdd(areaId, fixtureKinds, { container: { contents: [need.content] } });
        if (!o) continue;
        if (kind === 'count-code' && this.countAreas.size > 0) {
          this.objects.splice(this.objects.indexOf(o), 1);
          continue;
        }
        // Record that the need depends on this new lock before the lock places its
        // own pieces, so they can never land behind the door the need opens.
        const before = new Set(this.deps.get(need.forLock) ?? []);
        this.addDepsFor(need, [...gates, lockId]);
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
        // In the furniture that is there already, if it has nothing else about it.
        const o = this.rng.shuffle(this.objectsIn(areaId)).find((x) => SEARCH_KINDS.includes(x.kind) && this.untouched(x)) ?? this.tryAdd(areaId, SEARCH_KINDS);
        if (!o) continue;
        o.searchable = true;
        o.parts = PARTS[o.kind] ?? 1;
        o.hidden.push({ content: need.content, part: this.rng.int(o.parts) });
        this.threadSteps[need.thread] = (this.threadSteps[need.thread] ?? 0) + 1;
        this.mechanicsUsed.add('hidden-object');
        this.addDepsFor(need, gates);
        return true;
      }
      if (s === 'surface') {
        // A card painted as a painting: the picture, with its number small in a corner.
        const clue = this.clues.find((c) => c.id === need.content.id);
        if (clue?.kind !== 'card') continue;
        const o = this.tryAdd(areaId, ['painting'], { motif: clue.motif });
        if (!o) continue;
        o.surface.push(clue.id);
        this.addDepsFor(need, gates);
        return true;
      }
      if (s === 'loose') {
        const host = this.rng
          .shuffle(this.objectsIn(areaId))
          .find((o) => ['desk', 'bookshelf', 'workbench', 'filing-cabinet', 'locker'].includes(o.kind) && !o.loose && !o.scuff);
        const o = host ?? this.tryAdd(areaId, ['desk', 'workbench', 'bookshelf']);
        if (!o) continue;
        o.loose = [need.content];
        this.addDepsFor(need, gates);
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
        this.addDepsFor(need, gates);
        return true;
      }
      if (s === 'lift') {
        // A key in a dumbwaiter: wound up from this floor by its winch, whose
        // handle is missing; from the floor below the key can be seen in the car.
        if (this.spots.has('lift') || this.usedTools.includes('handle')) return false;
        if (item?.kind !== 'key') return false;
        const up = this.areas.find((a) => a.id === areaId);
        const down = this.areas.find((a) => up && a.column === up.column && a.floor === up.floor - 1);
        if (!up || !down) continue;
        const below = this.freeSlots(down.id, ['wall']);
        const slots = this.freeSlots(areaId, ['wall']).filter((x) => below.includes(x));
        if (!slots.length) continue;
        const slot = this.rng.pick(slots);
        const lockId = this.id('l');
        const lift = this.addObject('dumbwaiter', areaId, slot, { container: { contents: [need.content] } });
        const shaft = this.addObject('dumbwaiter', down.id, slot, { shaftOf: lift.id });
        shaft.name = 'bottom of a shaft';
        this.addDepsFor(need, [...gates, lockId]);
        this.nextTool = 'handle';
        const lock = this.newLock({ type: 'container', objectId: lift.id }, gates, need.thread, 'tool-lock', lockId);
        if (lift.container) lift.container.lockId = lock.id;
        this.spots.add('lift');
        this.mechanicsUsed.add('lift-spot');
        return true;
      }
      if (s === 'basin') {
        // At the bottom of a basin of murky water, drained by valves on a board
        // in another room if there is one: which valves, and in what order, is the puzzle.
        if (this.spots.has('basin') || this.families.has('valves')) return false;
        // Small things only: a ladder or a crowbar would stick out of the water.
        if (this.bulky(need)) return false;
        const slot = this.freeSlotFor(areaId, 'basin');
        if (slot === undefined) continue;
        const boards = this.candidateAreas(this.locksOf(need)).filter((a) => this.freeSlots(a, ['wall']).length > 0);
        const at = boards.find((a) => a !== areaId) ?? boards[0];
        if (!at) continue;
        const lockId = this.id('l');
        const basin = this.addObject('basin', areaId, slot, { container: { contents: [need.content] } });
        const board = this.addObject('valve-panel', at, this.rng.pick(this.freeSlots(at, ['wall'])));
        this.addDepsFor(need, [...gates, lockId]);
        const lock = this.newLock({ type: 'remote', panelId: board.id, objectId: basin.id }, this.areaGates(at), need.thread, 'pipe-plan', lockId);
        if (basin.container) basin.container.lockId = lock.id;
        this.spots.add('basin');
        return true;
      }
      if (s === 'urn') {
        // Far down a narrow-necked vase, floating: fill it with water and it comes up.
        if (!item || this.bulky(need)) return false;
        const slot = this.freeSlotFor(areaId, 'urn');
        if (slot === undefined) continue;
        const pour = this.id('u');
        // The vase stands first, so the sink (often in the same room) takes another spot.
        const urn = this.addObject('urn', areaId, slot, { held: [need.content] });
        const water = this.waterFor(this.locksOf(need), areaId, need.thread);
        if (!water) {
          this.objects.splice(this.objects.indexOf(urn), 1);
          continue;
        }
        const where = this.where(urn);
        this.uses.push({
          id: pour,
          item: water.full,
          target: urn.id,
          keep: true,
          reveals: [need.content],
          says: 'You pour water into the vase. Slowly the level rises, and what was floating at the bottom bobs up to the neck, tied to a cork.',
          hint: [`Something is floating far down inside ${where}. Your hand will not go in. How could you bring it up?`, `Water would lift it. Fill the kettle and bring it to ${where}.`, 'Hold the kettle of water and click the vase.'],
        });
        this.addDeps(pour, [water.fill, ...gates]);
        this.addDepsFor(need, [...gates, pour]);
        return this.placedPiece('urn', need);
      }
      if (s === 'chimney') {
        // On the ledge inside a chimney upstairs: knocked off with a broom, it lands in the fireplace below,
        // where a fire may be burning: then it lies among the coals until the fire is put out.
        if (!item || this.bulky(need)) return false;
        const area = this.areas.find((a) => a.id === areaId);
        const slot = this.freeSlotFor(areaId, 'fireplace');
        if (!area || slot === undefined) continue;
        const above = this.rng.shuffle(this.areas.filter((a) => a.column === area.column && a.floor > area.floor && this.slotsFor(a.id, 'chimney').length > 0));
        const up = above.find((a) => this.allowedFor(need, this.areaGates(a.id)) && this.dark?.areaId !== a.id);
        if (!up) continue;
        const fire = this.addObject('fireplace', areaId, slot, { held: [need.content] });
        const water = item.kind === 'matches' ? null : this.waterFor(this.locksOf(need), areaId, need.thread);
        // Better a thing that can land in a fire: most others wait for another hiding place.
        if (!water && this.rng.chance(3, 4)) {
          this.objects.splice(this.objects.indexOf(fire), 1);
          return false;
        }
        const knock = this.id('u');
        const chimney = this.addObject('chimney', up.id, this.freeSlotFor(up.id, 'chimney') as number, { fallsTo: fire.id });
        const broom: ItemDef = { id: this.id('i'), kind: 'broom', name: 'long broom', lockId: knock };
        this.items.push(broom);
        const fell = `fell:${chimney.id}`;
        const out = `out:${fire.id}`;
        this.uses.push({
          id: knock,
          item: broom.id,
          target: chimney.id,
          sets: [fell],
          says: `You reach in with the broom and nudge the ${item.name}. It slides off the ledge and drops away down the chimney, clattering against the bricks as it falls.`,
          hint: [`There is something on the ledge inside ${this.where(chimney)}, out of reach.`, 'Push it off with something long. Then think about where a chimney goes: down, past the floors below.', 'Hold the broom and click the chimney breast.'],
        });
        this.addDeps(knock, this.areaGates(up.id));
        const deps = [knock];
        if (water) {
          const douse = this.id('u');
          this.uses.push({
            id: douse,
            item: water.full,
            target: fire.id,
            keep: true,
            sets: [out],
            says: 'You tip water over the fire. It goes out with a hiss and a great cloud of steam, and the coals turn black.',
            hint: [`The fire in ${this.where(fire)} is much too hot to reach into.`, 'Fires do not like water. The kettle holds plenty.', 'Hold the kettle of water and click the fireplace.'],
          });
          this.addDeps(douse, [water.fill, ...gates]);
          deps.push(douse);
        }
        this.reactions.push({ id: this.id('u'), needs: water ? [fell, out] : [fell], at: fire.id, reveals: [need.content], says: water ? `Among the black, wet coals lies the ${item.name}.` : '' });
        this.addDepsFor(need, [...gates, ...this.areaGates(up.id), ...deps]);
        this.queue.push({ content: { type: 'item', id: broom.id }, forLock: knock, thread: need.thread });
        return this.placedPiece('chimney', need);
      }
      if (s === 'cast') {
        // No key at all, only its print in a bar of soap: she melts a spoon and casts it.
        if (item?.kind !== 'key') return false;
        const locks = this.locksOf(need);
        const stove = this.stoveFor(locks, undefined, need.thread);
        if (!stove) return false;
        const sink = this.sinkFor(locks, stove.area, need.thread);
        // The stove is there now and has to be used: without water to cool the key, this is not the house.
        if (!sink) throw new GenFail('no water to cool the key');
        const [drop, melt, fill, cool] = [this.id('u'), this.id('u'), this.id('u'), this.id('u')] as [string, string, string, string];
        const ladle = this.findable('ladle', 'long ladle', drop, need.thread);
        const spoon = this.findable('spoon', 'pewter spoon', drop, need.thread);
        const soap = this.findable('soap', 'bar of soap', fill, need.thread);
        const loaded = this.made('ladle-spoon', 'ladle with a spoon in it', melt);
        const molten = this.made('molten', 'ladle of molten pewter', fill);
        const mould = this.made('mould', 'filled mould', cool);
        item.name = 'rough pewter key';
        this.uses.push(
          { id: drop, item: ladle, with: spoon, gives: [loaded], says: 'The soft pewter spoon folds neatly into the bowl of the ladle.', hint: ['A spoon that bends in your fingers is made of something soft.', 'Pewter melts easily, in the right thing to melt it in.', 'Hold the ladle, then click the pewter spoon in your bag.'] },
          { id: melt, item: loaded, target: stove.id, needs: [stove.lit], gives: [molten], says: 'You hold the ladle on the hot plate. The spoon sags, shivers, and runs together into a bright pool.', not: 'You set the ladle on the stove. The plate is cold, and nothing happens to the spoon.', hint: ['The spoon is in the ladle. Now it wants heat.', `${this.Where(stove.id)} would be hot enough, once it is lit.`, 'Hold the ladle with the spoon in it and click the lit stove.'] },
          { id: fill, item: molten, with: soap, gives: [mould], says: 'You pour the molten pewter into the print in the soap. It fills every notch, right to the edge.', hint: ['Look closely at the bar of soap. Somebody pressed a key into it.', 'What a key has left its shape in can give the shape back.', 'Hold the ladle of molten pewter, then click the bar of soap in your bag.'] },
          { id: cool, item: mould, target: sink.id, needs: sink.running ? [sink.running] : undefined, gives: [need.content.id], says: 'You run cold water over the mould. It hisses. The soap breaks away in your hands, and there lies a rough pewter key.', not: 'The mould is far too hot to open. Cold water would cool it, but the tap has no handle to turn.', hint: ['The metal in the mould is still soft and hot.', `Cold water would set it. ${this.Where(sink.id)} is the place.`, 'Hold the filled mould and click the sink.'] },
        );
        this.addDeps(melt, [drop, stove.light]);
        this.addDeps(fill, [melt]);
        this.addDeps(cool, [fill, ...sink.node]);
        this.addDepsFor(need, [cool]);
        return this.placedPiece('cast', need);
      }
      if (s === 'bucket') {
        // An iron shutter on a rope over a pulley: something heavy on the other end would lift it.
        if (this.bulky(need)) return false;
        const slot = this.freeSlotFor(areaId, 'shutter');
        if (slot === undefined) continue;
        const shutter = this.addObject('shutter', areaId, slot, { held: [need.content] });
        const water = this.waterFor(this.locksOf(need), areaId, need.thread);
        if (!water) {
          this.objects.splice(this.objects.indexOf(shutter), 1);
          continue;
        }
        const [mend, hang, pour] = [this.id('u'), this.id('u'), this.id('u')] as [string, string, string];
        const bucket = this.findable('bucket', 'bucket with a hole', mend, need.thread);
        const candle = this.findable('candle', 'stub of candle', mend, need.thread);
        const sound = this.made('bucket-sound', 'mended bucket', hang);
        const hung = `hung:${shutter.id}`;
        this.uses.push(
          { id: mend, item: bucket, with: candle, gives: [sound], says: 'You work the candle wax soft between your fingers and press it into the hole, inside and out. It holds.', hint: ['A bucket with a hole in it holds nothing.', 'Wax would stop a hole that size.', 'Hold the bucket, then click the stub of candle in your bag.'] },
          { id: hang, item: sound, target: shutter.id, sets: [hung], says: 'You hang the bucket on the hook at the end of the rope. The rope tightens, but the shutter is heavier by far.', hint: [`${this.Where(shutter.id)} hangs on a rope that runs over a pulley to an empty hook.`, 'Anything heavy on that hook would pull the shutter up. What can be made heavy?', 'Hold the mended bucket and click the shutter.'] },
          { id: pour, item: water.full, target: shutter.id, keep: true, needs: [hung], sets: [`up:${shutter.id}`], reveals: [need.content], says: 'You fill the bucket from the kettle. It grows heavy, sinks, and on the other side of the pulley the iron shutter goes grinding up.', not: 'You could pour water here, but there is nothing on the hook to pour it into.', hint: ['The bucket on the hook is much too light.', 'Water is heavy.', 'Hold the kettle of water and click the shutter.'] },
        );
        this.addDeps(hang, [mend, ...gates]);
        this.addDeps(pour, [hang, water.fill]);
        this.addDepsFor(need, [pour, ...gates]);
        return this.placedPiece('bucket', need);
      }
      if (s === 'canvas') {
        // An unfinished painting: done in the colors of the stained glass, a drawer in the easel springs open.
        if (this.bulky(need)) return false;
        const slot = this.freeSlotFor(areaId, 'easel');
        if (slot === undefined) continue;
        const glassAt = this.candidateAreas(this.locksOf(need)).find((a) => a !== areaId && a !== this.dark?.areaId && this.freeSlots(a, ['wall']).length > 0);
        if (!glassAt) continue;
        // At least two of the four have to be mixed.
        let colors: Paint[];
        do colors = this.rng.shuffle([...PAINTS]).slice(0, 4);
        while (colors.filter((c) => ['orange', 'green', 'purple'].includes(c)).length < 2);
        const study = this.addClue({ kind: 'study', colors });
        this.addObject('stainedglass', glassAt, this.rng.pick(this.freeSlots(glassAt, ['wall'])), { surface: [study.id] });
        const lockId = this.id('l');
        const easel = this.addObject('easel', areaId, slot, { container: { contents: [need.content], lockId } });
        const [paints, ready] = [this.id('u'), this.id('u')] as [string, string];
        const box = this.findable('paintbox', 'box of paints', paints, need.thread);
        const brush = this.findable('brush', 'fine brush', ready, need.thread);
        const [p, b] = [`paints:${easel.id}`, `brush:${easel.id}`];
        this.uses.push(
          { id: paints, item: box, target: easel.id, sets: [p], says: 'You open the box of paints beside the palette. There are only three left: red, yellow and blue.', hint: [`Somebody left a picture half done on ${this.where(easel)}.`, 'It needs its paints back.', 'Hold the box of paints and click the easel.'] },
          { id: ready, item: brush, target: easel.id, sets: [b], says: 'You lay the brush ready across the palette.', hint: [`There is nothing to paint with at ${this.where(easel)}.`, 'A brush would do. Have you found one?', 'Hold the fine brush and click the easel.'] },
        );
        this.locks.push({
          id: lockId,
          kind: 'code',
          guard: { type: 'container', objectId: easel.id },
          code: colors.map((c) => String(PAINTS.indexOf(c))).join(''),
          scheme: { type: 'canvas', clueId: study.id },
          needs: [p, b],
          not: 'The picture is only drawn in, not painted. It wants both paints and a brush.',
          says: 'You put in the last color and step back. It is the very same picture. Something clicks, and a little drawer slides out under the canvas.',
        });
        this.families.add('canvas');
        this.addDeps(paints, gates);
        this.addDeps(ready, gates);
        this.addDeps(lockId, [paints, ready, ...gates, ...this.areaGates(glassAt)]);
        this.addDepsFor(need, [lockId, ...gates]);
        return this.placedPiece('canvas', need);
      }
      if (s === 'poke' || s === 'mouse') {
        // The key to a door is on the far side of it.
        const lock = this.locks.find((l) => l.id === need.forLock);
        const g = lock?.guard;
        const c = g?.type === 'connector' ? this.connectors.find((x) => x.id === g.connectorId) : undefined;
        if (item?.kind !== 'key' || need.also?.length || !c || c.kind !== 'walkway' || lock?.kind !== 'item' || lock.fixture !== 'keyhole') return false;
        const near = this.nearSide(c);
        const far = near === c.from ? c.to : c.from;
        if (this.dark && (this.dark.areaId === near || this.dark.areaId === far)) return false;
        const here = this.areaGates(near);
        if (s === 'poke') {
          // In the keyhole itself. A newspaper under the door catches it when it is pushed out.
          const [slide, push] = [this.id('u'), this.id('u')] as [string, string];
          const paper = this.findable('newspaper', 'old newspaper', slide, need.thread);
          const needle = this.findable('needle', 'knitting needle', push, need.thread);
          const under = `paper:${c.id}`;
          this.uses.push(
            { id: slide, item: paper, door: c.id, sets: [under], says: 'You open out the newspaper and slide it under the door, until only its edge is left on your side.', hint: ['You cannot see through one of the keyholes. Something is in it, on the other side.', 'If that fell out, it would land on the floor in there. Could it land on something you can pull back?', 'Hold the old newspaper and click the closed door.'] },
            { id: push, item: needle, door: c.id, needs: [under], gives: [need.content.id], says: 'You push the needle into the keyhole. Something gives, and drops with a small flat sound onto paper. Gently you draw the newspaper back under the door, and a key comes with it.', not: 'You push the needle in and feel something shift. You stop. If it fell now, it would lie on the floor in there, and you would never reach it.', hint: ['The newspaper is under the door. Now what is in the keyhole has to fall on it.', 'It only wants a push, with something long and thin.', 'Hold the knitting needle and click the closed door.'] },
          );
          this.addDeps(slide, here);
          this.addDeps(push, [slide, ...here]);
          this.addDepsFor(need, [push]);
          return this.placedPiece('poke', need);
        }
        // On the floor, in sight of the keyhole. Only something very small could get in there and back.
        if (this.items.some((i) => i.kind === 'magnet')) return false;
        const hole = this.freeSlotFor(near, 'mousehole');
        const spots = this.slotsFor(far, 'floorkey').filter((x) => PEEK_SLOTS.includes(x));
        if (hole === undefined || !spots.length) return false;
        const [wind, stick, send] = [this.id('u'), this.id('u'), this.id('u')] as [string, string, string];
        const mouseHole = this.addObject('mousehole', near, hole);
        const lies = this.addObject('floorkey', far, this.rng.pick(spots));
        const mouse = this.findable('mouse', 'clockwork mouse', wind, need.thread);
        const winder = this.findable('winder', 'little winding key', wind, need.thread);
        const magnet = this.findable('magnet', 'horseshoe magnet', stick, need.thread);
        const wound = this.made('mouse-wound', 'wound-up mouse', stick);
        const armed = this.made('mouse-magnet', 'mouse with a magnet', send);
        this.uses.push(
          { id: wind, item: mouse, with: winder, gives: [wound], says: 'The little key fits the hole in its side. You wind until it will wind no more, and hold the wheels still with your thumb.', hint: ['A toy mouse with a small square hole in its side.', 'It wants winding up.', 'Hold the clockwork mouse, then click the winding key in your bag.'] },
          { id: stick, item: wound, with: magnet, gives: [armed], says: 'The magnet snaps onto the tin nose of the mouse as if it belonged there.', hint: ['The mouse will run now. But it cannot carry anything back.', 'What would make metal stick to it?', 'Hold the wound-up mouse, then click the magnet in your bag.'] },
          { id: send, item: armed, target: mouseHole.id, sets: [`fetched:${lies.id}`], gives: [need.content.id], says: 'You let it go at the mouse hole. It whirrs away into the dark. You hear it bump about behind the door, then a clink, and the whirring comes back. Out rolls the mouse with a key on its nose.', hint: ['Look through the keyholes. In one room, a key is lying on the floor.', `You cannot get in there, but ${this.where(mouseHole)} goes through the wall. Something small could.`, 'Hold the mouse with the magnet and click the mouse hole.'] },
        );
        this.addDeps(stick, [wind]);
        this.addDeps(send, [stick, ...here]);
        this.addDepsFor(need, [send]);
        return this.placedPiece('mouse', need);
      }
      if (s === 'drain') {
        // Under the bars of a drain, far too deep for an arm: fished up with a magnet on a curtain cord.
        if (!item || !['key', 'handle'].includes(item.kind) || this.items.some((i) => i.kind === 'magnet')) return false;
        const slot = this.freeSlotFor(areaId, 'drain');
        if (slot === undefined) continue;
        const locks = this.locksOf(need);
        const at = this.window ? this.window.area : this.candidateAreas(locks).find((a) => a !== this.dark?.areaId && this.freeSlots(a, ['wall']).length > 0);
        if (!at || !this.allowedFor(need, this.areaGates(at)) || (this.window && !this.allowedFor(need, [this.window.use.id]))) continue;
        const drain = this.addObject('drain', areaId, slot, { held: [need.content] });
        const win = this.window ?? this.windowIn(at);
        const [tie, fish] = [this.id('u'), this.id('u')] as [string, string];
        const magnet: ItemDef = { id: this.id('i'), kind: 'magnet', name: 'horseshoe magnet', lockId: tie };
        const cord: ItemDef = { id: this.id('i'), kind: 'cord', name: 'curtain cord', lockId: tie };
        const line: ItemDef = { id: this.id('i'), kind: 'line', name: 'magnet on a cord', lockId: fish };
        this.items.push(magnet, cord, line);
        win.use.gives = [cord.id];
        win.use.says = 'You pull the cord. The curtains sweep together, the room sinks into gloom, and the whole length of cord comes away in your hand.';
        win.use.hint = [`Nobody has touched the curtains in the ${this.areaName(win.area)}.`, 'Try the cord that draws them.', 'With nothing in your hand, click the window.'];
        this.uses.push(
          { id: tie, item: magnet.id, with: cord.id, gives: [line.id], says: 'You knot the cord to the magnet. It hangs and turns at the end of its line.', hint: ['Two things you carry would be more use together.', 'A magnet can lift a thing, and a cord can reach it.', 'Hold the magnet, then click the cord in your bag.'] },
          { id: fish, item: line.id, target: drain.id, reveals: [need.content], says: `You let the magnet down between the bars on its cord. A click. Hand over hand you draw it up, and the ${item.name} comes with it.`, hint: [`Something glints far down ${this.where(drain)}.`, 'It is metal, and it is a long way down. Something could be let down to it.', 'Hold the magnet on its cord and click the drain.'] },
        );
        this.addDeps(tie, [win.use.id]);
        this.addDeps(fish, [tie, ...gates]);
        this.addDepsFor(need, [...gates, fish]);
        this.queue.push({ content: { type: 'item', id: magnet.id }, forLock: tie, thread: need.thread });
        return this.placedPiece('drain', need);
      }
      if (s === 'chandelier') {
        // Among the crystals of a chandelier, let down by a winch in the room over it, which has rusted solid.
        if (this.bulky(need)) return false;
        const area = this.areas.find((a) => a.id === areaId);
        const up = this.areas.find((a) => area && a.column === area.column && a.floor === area.floor + 1);
        const slot = this.freeSlotFor(areaId, 'chandelier');
        if (!up || slot === undefined || this.dark?.areaId === areaId || this.dark?.areaId === up.id || !this.slotsFor(up.id, 'winch').length || !this.allowedFor(need, this.areaGates(up.id))) continue;
        if (item?.kind === 'oil') return false;
        const oil = this.toolFor('oil', 'oil can', this.locksOf(need), need.thread);
        if (!oil) return false;
        const light = this.addObject('chandelier', areaId, slot, { held: [need.content] });
        const winch = this.addObject('winch', up.id, this.freeSlotFor(up.id, 'winch') as number);
        const [grease, wind] = [this.id('u'), this.id('u')] as [string, string];
        this.uses.push(
          { id: grease, item: oil.item, target: winch.id, keep: true, sets: [`oiled:${winch.id}`], says: 'You work oil into the rusty cogs until it runs out brown. The crank gives a little under your hand.', hint: [`${this.where(winch).replace(/^the/, 'The')} will not turn.`, 'It is rusted solid. Something would loosen it.', 'Hold the oil can and click the winch.'] },
          { id: wind, target: winch.id, needs: [`oiled:${winch.id}`], sets: [`down:${light.id}`], reveals: [need.content], says: 'You lean on the crank, and it turns. Link by link the chain runs out through the hole in the floor, and somewhere under your feet glass tinkles.', not: 'You throw your weight on the crank. It does not move at all: the cogs are one lump of rust.', hint: [`Something in ${this.where(light)} is worth reaching, and its chain goes up through the ceiling.`, `The chain comes up at ${this.where(winch)}, right above.`, 'With nothing in your hand, click the winch.'] },
        );
        this.addDeps(grease, [oil.node, ...this.areaGates(up.id)]);
        this.addDeps(wind, [grease]);
        this.addDepsFor(need, [...gates, wind]);
        return this.placedPiece('chandelier', need);
      }
      if (s === 'out') return this.keepNaturally(need);
      if (s === 'musicbox') {
        // In the tray under a music box's cylinder: it opens when it is wound.
        if (this.spots.has('musicbox') || this.tooBigForBox(need)) return false;
        let box = this.musicBox;
        if (box && box.areaId !== areaId) continue;
        if (!box && !this.slotsFor(areaId, 'music-box').length) continue;
        box ??= this.newMusicBox(areaId, need.thread);
        const winder = box.container?.lockId as LockId;
        if (!this.allowedFor(need, [...gates, winder])) continue;
        box.container?.contents.push(need.content);
        this.addDepsFor(need, [...gates, winder]);
        this.spots.add('musicbox');
        this.mechanicsUsed.add('musicbox-spot');
        this.threadSteps[need.thread] = (this.threadSteps[need.thread] ?? 0) + 1;
        return true;
      }
      if (s === 'piano') {
        // Inside the piano, under its lid: it opens when the right tune is played.
        if (this.spots.has('piano') || this.families.has('piano')) return false;
        if (this.bulky(need)) return false;
        const slot = this.freeSlotFor(areaId, 'piano');
        if (slot === undefined) continue;
        const lockId = this.id('l');
        const piano = this.addObject('piano', areaId, slot, { container: { contents: [need.content] } });
        this.addDepsFor(need, [...gates, lockId]);
        const lock = this.newLock({ type: 'container', objectId: piano.id }, gates, need.thread, 'piano-code', lockId);
        if (piano.container) piano.container.lockId = lock.id;
        this.spots.add('piano');
        return true;
      }
      if (s === 'gaze') {
        // A portrait with its eyes turned to the furniture right beside it.
        if (this.spots.has('gaze')) return false;
        const ok = (o: RoomObject) => (o.kind === 'desk' || o.kind === 'bookshelf') && !o.secret && !o.scuff && !o.loose && !o.container && !o.markedBy && !this.holdsSibling(o, need);
        const wall = this.freeSlots(areaId, ['wall']);
        const beside = (o: RoomObject) => [o.slot - 1, o.slot + 1].filter((x) => wall.includes(x));
        let target = this.rng.shuffle(this.objectsIn(areaId)).find((o) => ok(o) && beside(o).length > 0);
        if (!target) {
          const added = this.tryAdd(areaId, ['desk', 'bookshelf']);
          if (added && beside(added).length) target = added;
          else if (added) this.objects.splice(this.objects.indexOf(added), 1);
        }
        if (!target) continue;
        const at = this.rng.pick(beside(target));
        const clue = this.addClue({ kind: 'gaze' });
        this.addObject('portrait', areaId, at, { gaze: target.slot < at ? 'L' : 'R', surface: [clue.id] });
        target.secret = [need.content];
        target.markedBy = [clue.id];
        if (PARTS[target.kind]) {
          target.searchable = true;
          target.parts = PARTS[target.kind] as number;
        }
        this.spots.add('gaze');
        this.threadSteps[need.thread] = (this.threadSteps[need.thread] ?? 0) + 1;
        this.mechanicsUsed.add('gaze-spot');
        this.addDepsFor(need, gates);
        return true;
      }
      if (s === 'rug') {
        // Under a rug with one corner turned up.
        if (this.spots.has('rug')) return false;
        const o = this.tryAdd(areaId, ['rug'], { tilt: true, secret: [need.content] });
        if (!o) continue;
        this.spots.add('rug');
        this.threadSteps[need.thread] = (this.threadSteps[need.thread] ?? 0) + 1;
        this.mechanicsUsed.add('rug-spot');
        this.addDepsFor(need, gates);
        return true;
      }
      if (s === 'photo' || s === 'scene') {
        // A hiding place with no tell of its own: a torn photo with it circled,
        // or a painting of the room with it moved, shows where.
        if (this.spots.has(s) || this.isMarker(need)) return false;
        // The painting of a room may already hang (showing a time): then it is of this room or not at all.
        const existing = s === 'scene' ? this.scenePainting : null;
        if (existing && (existing.scene?.areaId !== areaId || !this.allowedFor(need, this.areaGates(existing.areaId)))) continue;
        const hang = s === 'scene' && !existing ? this.candidateAreas(this.locksOf(need)).find((a) => this.kindsFor(a, ['painting']).length && this.freeSlots(a, ['wall']).length > 1) : undefined;
        if (s === 'scene' && !existing && !hang) continue;
        const o = this.plainHidingPlace(areaId, need);
        if (!o) continue;
        if (s === 'scene') {
          const painting = existing ?? this.newScenePainting(hang as AreaId, areaId);
          if (painting.scene) painting.scene.moved = [o.id];
          o.markedBy = [...painting.surface];
          this.addDepsFor(need, this.areaGates(painting.areaId));
        } else {
          const pieces = [0, 1, 2].map((piece) => this.addClue({ kind: 'photo', areaId, markId: o.id, piece, of: 3 }));
          o.markedBy = pieces.map((c) => c.id);
          for (const c of pieces) this.queue.push({ content: { type: 'clue', id: c.id }, forLock: need.forLock, also: need.also, thread: need.thread });
        }
        o.secret = [need.content];
        if (PARTS[o.kind]) {
          o.searchable = true;
          o.parts = PARTS[o.kind] as number;
        }
        this.spots.add(s);
        this.threadSteps[need.thread] = (this.threadSteps[need.thread] ?? 0) + 2;
        this.mechanicsUsed.add(s === 'photo' ? 'photo-spot' : 'scene-spot');
        this.addDepsFor(need, gates);
        return true;
      }
      if (s === 'map') {
        // One loose floorboard, and somewhere a plan of the house with an X over it.
        if (this.spots.has('map') || this.isMarker(need)) return false;
        if (!this.canSharePlanFor(need)) return false;
        const o = this.tryAdd(areaId, ['floorboard'], { secret: [need.content] });
        if (!o) continue;
        if (this.plan) {
          // The plan already shows a route: it gets the X as well.
          this.shareWith(this.locksOf(need), [this.plan.id]);
          this.plan.areaId = areaId;
          this.plan.slot = o.slot;
        } else {
          this.plan = this.addClue({ kind: 'map', areaId, slot: o.slot }) as Extract<Clue, { kind: 'map' }>;
          this.queue.push({ content: { type: 'clue', id: this.plan.id }, forLock: need.forLock, also: need.also, thread: need.thread });
        }
        o.markedBy = [this.plan.id];
        this.spots.add('map');
        this.threadSteps[need.thread] = (this.threadSteps[need.thread] ?? 0) + 2;
        this.mechanicsUsed.add('map-spot');
        this.addDepsFor(need, gates);
        return true;
      }
      if (s === 'drawer') {
        const o = this.tryAdd(areaId, CONTAINERS_FOR.none, { container: { contents: [need.content] } });
        if (!o) continue;
        this.addDepsFor(need, gates);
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
      // Bottles already in the room (a shelf read in order) count too.
      const needed: PropColor[] = [];
      colors.forEach((c, i) => {
        const already = this.props.filter((p) => p.areaId === areaId && p.color === c).length;
        const more = Number(lock.code.charAt(i)) - already;
        if (more < 0) throw new GenFail('too many bottles already');
        for (let k = 0; k < more; k++) needed.push(c);
      });
      const before = this.props.filter((p) => p.areaId === areaId).length;
      const holders = () => this.objectsIn(areaId).filter((o) => (PROP_CAPACITY[o.kind] ?? 0) > 0 && !this.orderedShelves.has(o.id) && !o.out);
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
      if (this.props.filter((p) => p.areaId === areaId).length !== before + needed.length) throw new GenFail('props did not fit');
    }
  }
}

/**
 * Lays out the areas and joins them. Each new area grows off one already
 * placed: beside it through a door, or above or below it through a hatch.
 * A cellar is only ever one floor down, and the house is at most two floors up.
 */
function layOut(b: Builder, rng: Rng, names: Rng, params: GenParams): void {
  const n = rng.range(params.areasLo, params.areasHi);
  const style = rng.pick(['corridor', 'tower', 'spread', 'spread'] as const);
  const weight = { corridor: { side: 6, up: 1.2, down: 1 }, tower: { side: 2, up: 4, down: 2 }, spread: { side: 3, up: 2, down: 1.5 } }[style];
  const cells: { column: number; floor: number }[] = [{ column: 0, floor: 0 }];
  const at = new Map<string, number>([['0,0', 0]]);
  const links: { a: number; b: number; kind: 'walkway' | 'hatch' }[] = [];
  const hatches = (i: number) => links.filter((l) => l.kind === 'hatch' && (l.a === i || l.b === i)).length;
  for (let i = 1; i < n; i++) {
    const options: { from: number; column: number; floor: number; kind: 'walkway' | 'hatch'; w: number }[] = [];
    cells.forEach((c, from) => {
      // A corridor grows from its newest end; other houses from anywhere.
      const recent = style === 'corridor' && from === i - 1 ? 3 : 1;
      const tries = [
        { column: c.column - 1, floor: c.floor, kind: 'walkway' as const, w: weight.side },
        { column: c.column + 1, floor: c.floor, kind: 'walkway' as const, w: weight.side },
        { column: c.column, floor: c.floor + 1, kind: 'hatch' as const, w: weight.up },
        { column: c.column, floor: c.floor - 1, kind: 'hatch' as const, w: weight.down },
      ];
      for (const t of tries) {
        if (at.has(`${t.column},${t.floor}`) || t.floor < -1 || t.floor > 2 || Math.abs(t.column) > 3) continue;
        if (t.kind === 'hatch' && hatches(from) >= 2) continue;
        options.push({ from, ...t, w: t.w * recent });
      }
    });
    if (!options.length) break;
    const o = rng.weighted(options, (x) => x.w);
    at.set(`${o.column},${o.floor}`, cells.length);
    cells.push({ column: o.column, floor: o.floor });
    links.push({ a: o.from, b: cells.length - 1, kind: o.kind });
  }
  // Sometimes a second way between two neighbours, so the house loops round.
  if (rng.chance(1, 2)) {
    const extra: { a: number; b: number; kind: 'walkway' | 'hatch' }[] = [];
    cells.forEach((c, a) => {
      const right = at.get(`${c.column + 1},${c.floor}`);
      const up = at.get(`${c.column},${c.floor + 1}`);
      if (right !== undefined && !links.some((l) => (l.a === a && l.b === right) || (l.a === right && l.b === a))) extra.push({ a, b: right, kind: 'walkway' });
      if (up !== undefined && hatches(a) < 2 && hatches(up) < 2 && !links.some((l) => (l.a === a && l.b === up) || (l.a === up && l.b === a))) extra.push({ a, b: up, kind: 'hatch' });
    });
    if (extra.length) links.push(rng.pick(extra));
  }
  const minCol = Math.min(...cells.map((c) => c.column));
  const top = Math.max(...cells.map((c) => c.floor));
  const pools = new Map<string, string[]>([
    ['cellar', names.shuffle(CELLAR_NAMES)],
    ['ground', names.shuffle(GROUND_NAMES)],
    ['upstairs', names.shuffle(UPSTAIRS_NAMES)],
    ['attic', names.shuffle(ATTIC_NAMES)],
  ]);
  cells.forEach((c, i) => {
    const pool = c.floor < 0 ? 'cellar' : c.floor === 0 ? 'ground' : c.floor === top && c.floor >= 1 && (c.floor === 2 || top === 1 && i % 2 === 1) ? 'attic' : 'upstairs';
    const name = pools.get(pool)?.shift() ?? `Room ${i + 1}`;
    b.areas.push({ id: `a${i}`, column: c.column - minCol, floor: c.floor, name, landmark: '' });
  });
  links.forEach((l, i) => {
    const A = cells[l.a] as { column: number; floor: number };
    const B = cells[l.b] as { column: number; floor: number };
    if (l.kind === 'walkway') {
      const [left, right] = A.column < B.column ? [l.a, l.b] : [l.b, l.a];
      b.connectors.push({ id: `w${i}`, kind: 'walkway', from: `a${left}`, to: `a${right}` });
      return;
    }
    const [upper, lower] = A.floor > B.floor ? [l.a, l.b] : [l.b, l.a];
    const from = `a${upper}`;
    const to = `a${lower}`;
    // The hatch opens at the same slot in both rooms, kept clear in both; never at the far right, where a front door may go.
    const free = [1, 2, 3, 4, 5].filter((slot) => [from, to].every((a) => ['wall', 'floor', 'ground'].every((layer) => !b.reserved.has(`${a}:${slot}:${layer}`))));
    if (!free.length) throw new GenFail('no room for a hatch');
    const slot = rng.pick(free);
    for (const a of [from, to]) for (const layer of ['wall', 'floor', 'ground']) b.reserved.add(`${a}:${slot}:${layer}`);
    b.connectors.push({ id: `h${i}`, kind: 'hatch', from, to, slot });
  });
  b.buildTree('a0');
}

/** Is this the only way between its two sides? */
function isBridge(b: Builder, c: Connector): boolean {
  const seen = new Set<AreaId>([c.from]);
  const queue = [c.from];
  while (queue.length) {
    const a = queue.shift() as AreaId;
    for (const x of b.connectors) {
      if (x === c) continue;
      const to = x.from === a ? x.to : x.to === a ? x.from : null;
      if (to && !seen.has(to)) {
        seen.add(to);
        queue.push(to);
      }
    }
  }
  return !seen.has(c.to);
}

/** The way out is in the farthest room with no door on its right, where the front door stands. */
function pickExitArea(b: Builder, rng: Rng): Area {
  const ok = b.areas.filter(
    (a) =>
      a.id !== 'a0' &&
      !b.connectors.some((c) => c.kind === 'walkway' && c.from === a.id) &&
      ['wall', 'floor'].every((layer) => !b.reserved.has(`${a.id}:${SLOTS_PER_AREA - 1}:${layer}`)),
  );
  if (!ok.length) throw new GenFail('nowhere for the front door');
  const far = Math.max(...ok.map((a) => b.depth(a.id)));
  return rng.pick(ok.filter((a) => b.depth(a.id) >= far - 1));
}

function buildRoom(runSeed: number, roomNumber: number, seed: number, recent: RecentRoom[]): Room {
  const params = PARAMS;
  const layout = stream(seed, 'layout');
  const puzzles = stream(seed, 'puzzles');
  const names = stream(seed, 'names');
  const decor = stream(seed, 'decor');
  const b = new Builder(params, puzzles, names, recent, roomNumber);

  // 1. The house: areas side by side and on floors above and below, joined by
  // doors and by hatches with ladders. Some houses are a long corridor, some
  // a tower, some spread both ways, and some loop back on themselves.
  layOut(b, layout, names, params);
  const exitArea = pickExitArea(b, layout);
  const exitDoor = b.addObject('exit-door', exitArea.id, SLOTS_PER_AREA - 1);
  const landmarks = layout.shuffle(LANDMARKS);
  b.areas.forEach((a, i) => {
    const kind = landmarks.at(i % landmarks.length) as ObjectKind;
    const slot = b.freeSlotFor(a.id, kind);
    if (slot === undefined) throw new GenFail('no slot for landmark');
    a.landmark = b.addObject(kind, a.id, slot).id;
  });

  // 2. Lines of clues: each ends at its own lock on the exit door.
  // Which lines this house is made of, in order of preference: one that does not
  // fit makes way for the next. Those the last houses had come last, so that
  // what she meets next is new to her for as long as it can be.
  const lately = (m: string) => recent.filter((x) => x.mechanics.includes(m)).length;
  const fresh = <T extends string>(all: T[], id: (x: T) => string) => puzzles.shuffle(all).sort((x, y) => lately(id(x)) - lately(id(y)));
  const hides = fresh(['urn', 'chimney', 'drain', 'chandelier', 'basin', 'piano', 'cast', 'bucket', 'canvas'], (x) => (x === 'basin' ? 'pipe-plan' : x === 'piano' ? 'piano-code' : `${x}-spot`));
  const drawn = fresh<LockMechanic>(['steam-code', 'shadow-code', 'letter-code', 'night-code'], (x) => x).slice(0, params.drawings);
  b.plan_ = { hides, codes: drawn, doors: fresh(['poke', 'mouse'], (x) => `${x}-spot`) };
  const threads = puzzles.range(params.threadsLo, params.threadsHi);
  const total = puzzles.range(params.stepsLo, params.stepsHi);
  for (let t = 0; t < threads; t++) {
    b.threadTarget.push(Math.floor(total / threads) + (t < total % threads ? 1 : 0));
    b.threadSteps.push(0);
  }
  // 3. Lock some doors and hatches; each joins the line with the most budget left.
  // Every lock is decided before any pieces are placed, so a piece never lands
  // behind a door that only gets locked later.
  const order = [...b.connectors].sort((x, y) => b.depth(b.nearSide(x)) - b.depth(b.nearSide(y)));
  let ladderPlanned = false;
  // Only a few doors are locked, and each has much of the house behind it:
  // the ones on the way to the front door, then those with the most rooms beyond.
  const beyond = (c: Connector) => {
    const passes = (a: AreaId) => {
      for (let t = b.tree.get(a); t?.conn; t = t.parent ? b.tree.get(t.parent) : undefined) if (t.conn === c) return true;
      return false;
    };
    return b.areas.filter((a) => passes(a.id)).length + (passes(exitArea.id) ? 2 : 0) + puzzles.int(10) / 10;
  };
  // Doors on a loop stay open: there is always another way round them.
  const lockable = order.filter((c) => isBridge(b, c)).map((c) => ({ c, n: beyond(c) })).sort((x, y) => y.n - x.n);
  let doors = params.doors;
  for (const { c } of lockable) {
    if (!doors) break;
    // Only one ladder in a house: a second hatch in a ceiling stays open, with its ladder fixed in place.
    if (c.kind === 'hatch' && b.nearSide(c) === c.to) {
      if (ladderPlanned) continue;
      ladderPlanned = true;
    }
    c.lockId = b.id('l');
    doors--;
  }
  // The house's power: a side room with one way in is dark until its fuse box is mended.
  const leaves = b.areas.filter((a) => a.id !== 'a0' && a.id !== exitArea.id && b.connectors.filter((c) => c.from === a.id || c.to === a.id).length === 1);
  if (leaves.length && puzzles.chance(1, 3)) b.dark = { areaId: puzzles.pick(leaves).id, lockId: b.id('l') };
  // In most houses one door needs what only its own keyhole shows. In the rest a keyhole is just a keyhole.
  if (puzzles.chance(4, 5)) b.planPeep();
  // The exit door's locks first, so the door gets its pick of puzzles; the
  // doors on the way are already decided, so their gates are known.
  const exitGates = b.areaGates(exitArea.id);
  const exitLocks: Lock[] = [];
  for (let t = 0; t < threads; t++) {
    // The exit door takes keys and codes, never tools.
    const lockId = `probe${t}`;
    const kinds = b.lockOptions({ type: 'exit', objectId: exitDoor.id }, lockId).filter((k) => k !== 'tool-lock' && k !== 'gear-lock');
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
    // The planned drawings open the way out; what is left is picked as before.
    const planned = b.plan_.codes.find((k) => (kinds as LockMechanic[]).includes(k));
    // And the flags serve the front door too, more often than not: one find, two locks.
    const flagged = (['count-code', 'tile-code', 'volume-code', 'picture-code'] as const).filter((k) => (kinds as LockMechanic[]).includes(k));
    const shared = !planned && flagged.length && puzzles.chance(b.flags ? 4 : 3, 5) ? puzzles.pick([...flagged]) : undefined;
    const lock = b.newLock({ type: 'exit', objectId: exitDoor.id }, exitGates, t, planned ?? shared ?? kind);
    b.finishCount(lock);
    exitLocks.push(lock);
  }

  for (const c of b.connectors) if (c.lockId) b.hungry.add(c.lockId);
  if (b.dark) b.hungry.add(b.dark.lockId);
  /** The line with the most budget left. */
  const roomiest = () => {
    let t = 0;
    for (let i = 1; i < threads; i++) if ((b.threadTarget[i] ?? 0) - (b.threadSteps[i] ?? 0) > (b.threadTarget[t] ?? 0) - (b.threadSteps[t] ?? 0)) t = i;
    return t;
  };
  // Then the locks on the doors and hatches themselves.
  for (const c of order) {
    if (!c.lockId) continue;
    const t = roomiest();
    const guard: Guard = { type: 'connector', connectorId: c.id };
    let kind: LockMechanic | null = null;
    if (b.peep?.lockId === c.lockId) kind = b.peep.kind;
    else if (c.kind === 'hatch') {
      // A trapdoor is padlocked from above; a hatch in the ceiling needs a ladder brought to it.
      if (b.nearSide(c) === c.to) kind = 'ladder-lock';
      else if (b.lockOptions(guard, c.lockId).includes('key-lock')) kind = 'key-lock';
    } else {
      const kinds = b.lockOptions(guard, c.lockId).filter((k) => k !== 'tool-lock' && k !== 'gear-lock');
      const flagged = kinds.filter((k) => ['count-code', 'tile-code', 'volume-code', 'picture-code'].includes(k));
      const served = b.locks.filter((l) => l.kind === 'code' && 'orderId' in l.scheme && l.scheme.orderId).length;
      if (b.flags && served < 2 && flagged.length && puzzles.chance(2, 3)) kind = puzzles.pick(flagged);
      else if (kinds.length) kind = kinds.includes('key-lock') && puzzles.chance(2, 3) ? 'key-lock' : puzzles.pick(kinds);
    }
    if (!kind) {
      delete c.lockId;
      continue;
    }
    const lock = b.newLock(guard, b.areaGates(b.nearSide(c)), t, kind, c.lockId);
    b.finishCount(lock);
  }

  // The fuse box, somewhere she can get to without the lights.
  if (b.dark) {
    const dark = b.dark;
    const at = b.candidateAreas(dark.lockId).find((a) => a !== dark.areaId && b.freeSlots(a, ['wall']).length > 0);
    if (!at) throw new GenFail('nowhere for the fuse box');
    const box = b.addObject('fuse-box', at, puzzles.pick(b.freeSlots(at, ['wall'])));
    b.newLock({ type: 'remote', panelId: box.id, areaId: dark.areaId }, b.areaGates(at), roomiest(), 'power-lock', dark.lockId);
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

  // Once it is night it is dark in the lamp's room too, curtains or no curtains.
  for (const l of b.locks) if (l.kind === 'code' && l.sets?.includes('night') && b.window) l.sets.push(`dark:${b.window.area}`);

  // 5. Props for count puzzles, before decor fills the free slots.
  b.placeProps();

  // 6. Decor: things to look at, never things to search.
  let herrings = params.herrings;
  for (const a of b.areas) {
    // Bottles that mean nothing: a shelf of them in a room with no bottle puzzle,
    // never one of each color in a row (that would read as a puzzle).
    // Never beside the flags or behind the keyhole, where they would look like the ones to count.
    if (!b.countAreas.has(a.id) && a.id !== b.peep?.far && !b.objectsIn(a.id).some((o) => o.kind === 'bunting') && decor.chance(1, 3)) {
      const slots = b.freeSlots(a.id, ['wall']).filter((x) => b.kindsFor(a.id, ['wall-shelf']).length && x >= 0);
      if (slots.length) {
        const shelf = b.addObject('wall-shelf', a.id, decor.pick(slots));
        const first = decor.pick(COLORS.map((c) => c.name)) as PropColor;
        const colors: PropColor[] = [first, first, ...Array.from({ length: decor.range(0, 3) }, () => decor.pick(COLORS.map((c) => c.name)) as PropColor)];
        for (const color of decor.shuffle(colors)) b.props.push({ id: b.id('p'), areaId: a.id, holderId: shelf.id, color });
      }
    }
    // Portraits of the family, looking straight out: a portrait is not a clue in itself.
    if (decor.chance(1, 3)) {
      const slots = b.freeSlots(a.id, ['wall']);
      if (slots.length && b.kindsFor(a.id, ['portrait']).length) b.addObject('portrait', a.id, decor.pick(slots));
    }
    // A notice here and there. No plain paintings or rugs: everything that lifts has something under it.
    const wallTarget = decor.range(0, 1);
    let tries = 0;
    for (let n = 0; n < wallTarget && b.freeSlots(a.id, ['wall']).length > 3 && tries++ < 10; n++) {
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

  // Every house has the set pieces it was planned around (one may not have found a place).
  // And no room is there only to be walked through.
  const matters = (o: RoomObject) => o.hidden.length || o.container || o.secret || o.out || o.held || o.loose || o.fallsTo || o.trail || o.books || o.valves || o.motif || o.scene || o.kind === 'exit-door' || o.kind === 'clock' || o.kind === 'bunting' || o.kind === 'fuse-box' || o.kind === 'mirror' || o.kind === 'stainedglass' || o.kind === 'floorkey' || b.uses.some((u) => u.target === o.id) || b.props.some((p) => p.holderId === o.id && b.countAreas.has(o.areaId));
  if (b.areas.some((a) => !b.objectsIn(a.id).some(matters))) throw new GenFail('a room with nothing in it');
  const placed = hides.filter((x) => b.spots.has(x)).length + [b.steamPlaced, b.shadowPlaced, b.letterPlaced, b.nightPlaced].filter(Boolean).length;
  if (placed < params.hides + params.drawings - (params.hides > 2 ? 1 : 0)) throw new GenFail('too few set pieces');

  // 7. As in a real escape room, nothing is there only to be checked: furniture
  // opens if there is something in it. The rest says at a glance that it is empty.
  for (const o of b.objects) {
    o.searchable = o.hidden.length > 0;
    o.parts = o.searchable ? (PARTS[o.kind] ?? 1) : 0;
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
    uses: b.uses,
    reactions: b.reactions,
    startArea: 'a0',
    exitObjectId: exitDoor.id,
    exitLockIds: exitLocks.map((l) => l.id),
    mechanics: b.mechanicUses
      .concat((['hidden-object', 'secret-spot', 'rug-spot', 'photo-spot', 'scene-spot', 'map-spot', 'lift-spot', 'gaze-spot', 'keyhole-part', 'musicbox-spot', 'musicbox-tune', 'urn-spot', 'chimney-spot', 'drain-spot', 'chandelier-spot', 'cast-spot', 'bucket-spot', 'canvas-spot', 'poke-spot', 'mouse-spot', 'water'] as MechanicId[]).filter((m) => b.mechanicsUsed.has(m)))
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
  const params = PARAMS;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const seed = mixSeed(runSeed, roomNumber, attempt, GENERATOR_VERSION);
    let room: Room;
    try {
      room = buildRoom(runSeed, roomNumber, seed, recent.slice(-3));
    } catch (e) {
      if (e instanceof GenFail) continue;
      throw e;
    }
    const report = quickValidate(room);
    if (!report.fair) continue;
    // A use (the kettle filled, the stove lit) is a step of thinking as much as a lock is.
    if (report.locksOpened + (room.uses?.length ?? 0) < params.minLocks) continue;
    if (report.score < params.scoreLo || report.score > params.scoreHi) continue;
    if (lockedDoorProblems(room).length) continue;
    return { ...room, attempts: attempt + 1, difficulty: report.score };
  }
  return buildFallbackRoom(runSeed, roomNumber, mixSeed(runSeed, roomNumber, 'fallback'));
}
