// Room data model. A room is pure data: the generator produces it, the save
// stores it whole, and the game and the solver both play it through play.ts.
//
// Design rule: clicking everything gives the pieces, never the answer. Every
// code lock's answer passes through one deduction (count, legend or order).

export const GENERATOR_VERSION = 5;

export type AreaId = string;
export type LockId = string;
export type ObjectId = string;
export type ItemId = string;
export type ClueId = string;

export interface Area {
  id: AreaId;
  /** Position along the floor, left to right. */
  column: number;
  floor: number;
  name: string;
  /** The object id of the area's landmark, so areas are easy to tell apart. */
  landmark: ObjectId;
}

/** v1 has walkways only; ladders, hatches and elevators arrive in milestone 2. */
export type ConnectorKind = 'walkway';

export interface Connector {
  id: string;
  kind: ConnectorKind;
  /** `from` is the left area, `to` the right one. */
  from: AreaId;
  to: AreaId;
  lockId?: LockId;
}

export type Guard =
  | { type: 'exit'; objectId: ObjectId }
  | { type: 'container'; objectId: ObjectId }
  | { type: 'connector'; connectorId: string };

/** What an item lock looks like, and so what kind of item opens it. */
export type Fixture = 'keyhole' | 'padlock' | 'screws' | 'nails';

/** Opened by using one item on it: a key in a keyhole, a screwdriver on screws, a crowbar on nails. */
export interface ItemLock {
  id: LockId;
  kind: 'item';
  guard: Guard;
  itemId: ItemId;
  fixture: Fixture;
}

/** Colors used by count puzzles. Each also has a shape, so color is never the only cue. */
export type PropColor = 'red' | 'blue' | 'green' | 'yellow';

export type OrderRule = 'small-to-large' | 'large-to-small' | 'high-to-low' | 'low-to-high';

/** Frame style that marks the paintings of one order puzzle. Decor paintings have none. */
export type Frame = 'black' | 'white' | 'double';

/**
 * How the code is worked out:
 * - count: each keypad slot has a color; the digit is how many props of that
 *   color are in the lock's area.
 * - legend: a note shows symbols; a wall chart maps symbols to digits.
 * - order: paintings sharing a frame style each show a digit; a note names the
 *   frame and says the order to read them in. (Rooms show no area names, so
 *   the frame, not the room, identifies the paintings.)
 */
export type CodeScheme =
  | { type: 'count'; colors: PropColor[]; areaId: AreaId }
  | { type: 'legend'; noteClueId: ClueId; chartClueId: ClueId }
  | { type: 'order'; areaId: AreaId; noteClueId: ClueId; paintingIds: ObjectId[] };

export interface CodeLock {
  id: LockId;
  kind: 'code';
  guard: Guard;
  /** Digits as a string, one per slot, e.g. "407". */
  code: string;
  scheme: CodeScheme;
}

export type Lock = ItemLock | CodeLock;

export interface ItemDef {
  id: ItemId;
  kind: 'key' | 'screwdriver' | 'crowbar';
  /** Describes the item's look, never which lock it opens. */
  name: string;
  lockId: LockId;
}

export type Clue =
  /** A note of symbols, read with a legend chart. */
  | { id: ClueId; kind: 'symbols'; symbols: string[] }
  /** A wall chart mapping symbols to digits; includes unused decoy symbols. */
  | { id: ClueId; kind: 'legend'; pairs: { symbol: string; digit: number }[] }
  /** A note saying how to read the paintings with one frame style. */
  | { id: ClueId; kind: 'order'; frame: Frame; count: number; rule: OrderRule }
  /** A single digit on a painting, read in the order an order-note gives. */
  | { id: ClueId; kind: 'digit'; digit: number }
  /** A number that feeds no lock. */
  | { id: ClueId; kind: 'herring'; text: string };

export type Content = { type: 'item'; id: ItemId } | { type: 'clue'; id: ClueId };

export type ObjectKind =
  | 'exit-door'
  | 'cabinet'
  | 'desk'
  | 'locker'
  | 'safe'
  | 'toolbox'
  | 'painting'
  | 'poster'
  | 'clock'
  | 'whiteboard'
  | 'plant'
  | 'bookshelf'
  | 'crate'
  | 'specimen-tank'
  | 'workbench'
  | 'filing-cabinet'
  | 'wall-shelf'
  | 'wall-panel';

/** Something tucked into one part of a searchable object (one drawer, one shelf). */
export interface Hidden {
  content: Content;
  part: number;
}

export interface RoomObject {
  id: ObjectId;
  kind: ObjectKind;
  name: string;
  areaId: AreaId;
  /** Horizontal slot in the area, 0 = leftmost. */
  slot: number;
  /** Clues drawn on the object, visible to anyone in the area. */
  surface: ClueId[];
  /** True when the object can be searched (drawers, plant pot, shelves). */
  searchable: boolean;
  /** How many separately searchable parts it has (drawers, shelves). */
  parts: number;
  /** What is tucked in which part. Empty for a dead end. */
  hidden: Hidden[];
  /** Present when the object opens (cabinet door, safe, crate lid). */
  container?: { lockId?: LockId; contents: Content[] };
  /** Paintings: relative size (70-130) and height on the wall (0-3), for order puzzles. */
  size?: number;
  height?: number;
  frame?: Frame;
}

/** A small colored item drawn on a holder object, for count puzzles. */
export interface Prop {
  id: string;
  areaId: AreaId;
  holderId: ObjectId;
  color: PropColor;
}

export interface RecentRoom {
  mechanics: string[];
}

export interface Room {
  generatorVersion: number;
  runSeed: number;
  roomNumber: number;
  /** Seed actually used, after fairness retries. */
  seed: number;
  attempts: number;
  theme: 'lab';
  areas: Area[];
  connectors: Connector[];
  objects: RoomObject[];
  props: Prop[];
  locks: Lock[];
  items: ItemDef[];
  clues: Clue[];
  startArea: AreaId;
  exitObjectId: ObjectId;
  /** Every one must be opened to escape; each heads its own line of clues. */
  exitLockIds: LockId[];
  mechanics: string[];
  difficulty: number;
  /** True when the 20-retry limit was hit and a simple room was built. */
  fallback: boolean;
}

/** What the player (or the solver) has done in the current room. */
export interface RoomState {
  currentArea: AreaId;
  visitedAreas: AreaId[];
  inventory: ItemId[];
  /** Keys are not consumed, but used keys are greyed out in the UI. */
  usedItems: ItemId[];
  openedLocks: LockId[];
  openedContainers: ObjectId[];
  /** Searched parts, as "objectId:part". */
  searched: string[];
  /** Contents she has uncovered but not picked up yet (content ids). */
  revealed: string[];
  /** Clues she has seen: on walls of visited areas, or picked up. */
  knownClues: ClueId[];
  /** Clues she picked up (found by searching or opening). These go in the notes tray. */
  pickedUp: ClueId[];
  escaped: boolean;
}
