// Room data model. A room is pure data: the generator produces it, the save
// stores it whole, and the game and the solver both play it through play.ts.

export const GENERATOR_VERSION = 1;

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

/** Families of slot markers that tie code clues to code locks. */
export type MarkerFamily = 'color' | 'shape' | 'roman';

export type Guard =
  | { type: 'exit'; objectId: ObjectId }
  | { type: 'container'; objectId: ObjectId }
  | { type: 'connector'; connectorId: string };

export interface KeyLock {
  id: LockId;
  kind: 'key';
  guard: Guard;
  /** Shared by the key and the lock, e.g. "brass". */
  label: string;
  keyItemId: ItemId;
}

export interface CodeLock {
  id: LockId;
  kind: 'code';
  guard: Guard;
  family: MarkerFamily;
  /** Digits as a string, one per slot, e.g. "407". */
  code: string;
}

export type Lock = KeyLock | CodeLock;

export interface ItemDef {
  id: ItemId;
  kind: 'key';
  name: string;
  lockId: LockId;
}

export interface CodeEntry {
  slot: number;
  digit: number;
}

export type Clue =
  | { id: ClueId; kind: 'fragment'; family: MarkerFamily; entries: CodeEntry[] }
  /** A number with no marker: a red herring that feeds no lock. */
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
  | 'filing-cabinet';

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
  /** What a search finds. Empty for a dead end. */
  hidden: Content[];
  /** Present when the object opens (cabinet door, safe, crate lid). */
  container?: { lockId?: LockId; contents: Content[] };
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
  locks: Lock[];
  items: ItemDef[];
  clues: Clue[];
  startArea: AreaId;
  exitObjectId: ObjectId;
  exitLockId: LockId;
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
  searched: ObjectId[];
  knownClues: ClueId[];
  escaped: boolean;
}
