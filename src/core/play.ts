// The rules of a room. The game reducer and the fairness solver both go
// through applyAction, so the solver can never disagree with the game.

import type { AreaId, Connector, Content, Lock, LockId, ObjectId, Room, RoomObject, RoomState, Use } from './types';

export type PlayAction =
  | { type: 'move'; areaId: AreaId }
  /** Search an object: every drawer, shelf or pot at once (or one part, if given). */
  | { type: 'search'; objectId: ObjectId; part?: number }
  | { type: 'open'; objectId: ObjectId }
  /** Lift a painting or slide a piece of furniture aside. */
  | { type: 'reveal'; objectId: ObjectId }
  /** Pick up something uncovered: a key in a drawer, a note in a safe. */
  | { type: 'take'; contentId: string }
  | { type: 'use-item'; lockId: LockId; itemId: string }
  | { type: 'enter-code'; lockId: LockId; code: string }
  /** Look through the keyhole of a closed door into the room beyond. */
  | { type: 'peek'; connectorId: string }
  /** Hold something and click a thing in the room with it, or click it with empty hands (set pieces). */
  | { type: 'use-on'; itemId?: string; objectId: ObjectId }
  /** Hold one thing and click another in the bag. */
  | { type: 'combine'; a: string; b: string };

/** 'dark': she is in a room with no light, and cannot make anything out. */
export type Outcome = 'ok' | 'locked' | 'wrong' | 'invalid' | 'nothing' | 'dark';

export interface PlayResult {
  state: RoomState;
  outcome: Outcome;
  revealed: Content[];
  /** Reactions that followed from a use. */
  fired?: string[];
}

export function objectById(room: Room, id: ObjectId): RoomObject | undefined {
  return room.objects.find((o) => o.id === id);
}

export function lockById(room: Room, id: LockId): Lock | undefined {
  return room.locks.find((l) => l.id === id);
}

export function connectorById(room: Room, id: string): Connector | undefined {
  return room.connectors.find((c) => c.id === id);
}

/** The object holding a piece of content (in a part, a container, or on its surface). */
export function holderOf(room: Room, contentId: string): RoomObject | undefined {
  return room.objects.find(
    (o) =>
      o.hidden.some((h) => h.content.id === contentId) ||
      o.container?.contents.some((c) => c.id === contentId) ||
      o.secret?.some((c) => c.id === contentId) ||
      o.loose?.some((c) => c.id === contentId) ||
      o.held?.some((c) => c.id === contentId) ||
      o.out?.some((c) => c.id === contentId) ||
      o.surface.includes(contentId),
  );
}

/** A broom leaning on the wall, a ladder on the floor: once she has it there is nothing left there. */
export function isGone(state: RoomState, o: RoomObject): boolean {
  if (o.kind === 'floorkey') return !!state.flags?.includes(`fetched:${o.id}`);
  return (o.kind === 'leaning' || o.kind === 'lying') && !o.out?.some((c) => state.revealed.includes(c.id));
}

/** Locks worked on an object: the exit door can carry several; a fuse box or valve panel works one from afar. */
export function locksOn(room: Room, o: RoomObject): Lock[] {
  if (o.kind === 'exit-door') return room.exitLockIds.map((id) => lockById(room, id)).filter((l): l is Lock => !!l);
  const remote = room.locks.filter((l) => l.guard.type === 'remote' && l.guard.panelId === o.id);
  if (remote.length) return remote;
  const id = o.container?.lockId;
  const l = id ? lockById(room, id) : undefined;
  // A basin drained from elsewhere has no lock of its own to work.
  return l && l.guard.type === 'container' ? [l] : [];
}

/** Is this area dark: its lights wait on a fuse box that has not been mended? */
export function isDark(room: Room, state: RoomState, areaId: AreaId): boolean {
  return room.locks.some((l) => l.guard.type === 'remote' && l.guard.areaId === areaId && !state.openedLocks.includes(l.id));
}

export const partKey = (objectId: ObjectId, part: number) => `${objectId}:${part}`;

/** The stretch of the far wall a keyhole shows: the middle of the room. */
export const PEEK_SLOTS = [2, 3, 4];

/**
 * What a keyhole shows of an area that counts as read: a clock, or a string of
 * flags, on the middle of the far wall. (She sees the rest too, but only those
 * are plain enough to read through a keyhole.)
 */
export function peekClues(room: Room, areaId: AreaId): string[] {
  return room.objects
    .filter((o) => o.areaId === areaId && (o.kind === 'clock' || o.kind === 'bunting') && PEEK_SLOTS.includes(o.slot))
    .flatMap((o) => o.surface.filter((id) => ['time', 'order'].includes(room.clues.find((c) => c.id === id)?.kind ?? '')));
}

/** Clues read the moment a container opens, never picked up: writing under a lens, a cylinder's pins, a plant's flowers. */
const SEEN_KINDS = ['ink', 'pins', 'bloom'];

function surfaceCluesIn(room: Room, areaId: AreaId): string[] {
  const out: string[] = [];
  for (const o of room.objects) if (o.areaId === areaId) out.push(...o.surface);
  return out;
}

function addUnique(list: string[], values: string[]): string[] {
  const out = list.slice();
  for (const v of values) if (!out.includes(v)) out.push(v);
  return out;
}

export function initialState(room: Room): RoomState {
  return {
    currentArea: room.startArea,
    visitedAreas: [room.startArea],
    inventory: [],
    usedItems: [],
    openedLocks: [],
    openedContainers: [],
    searched: [],
    // Loose parts are in plain sight: they can be picked up as soon as she sees them.
    revealed: room.objects.flatMap((o) => [...(o.loose ?? []), ...(o.out ?? [])].map((c) => c.id)),
    moved: [],
    knownClues: surfaceCluesIn(room, room.startArea),
    pickedUp: [],
    escaped: false,
    usesDone: [],
    flags: [],
  };
}

/** The use that holding this and clicking that would do now, done or not. */
export function useFor(room: Room, state: RoomState, itemId: string | undefined, objectId: ObjectId): Use | undefined {
  const done = state.usesDone ?? [];
  return (room.uses ?? []).find((u) => u.item === itemId && (u.target === objectId || u.door === objectId) && !done.includes(u.id));
}

/** Can a use be done from this area: its object is there, or its closed door leads out of it? */
export function useIsHere(room: Room, state: RoomState, use: Use, areaId: AreaId): boolean {
  if (use.target) return objectById(room, use.target)?.areaId === areaId;
  return !!use.door && exitsFrom(room, areaId).some((e) => e.connector.id === use.door && !isConnectorOpen(state, e.connector));
}

/** Is there a key in this door's keyhole, from the other side? Then nothing can be seen through it. */
export function keyholeBlocked(room: Room, state: RoomState, connectorId: string): boolean {
  return (room.uses ?? []).some((u) => u.door === connectorId && u.gives?.length && !(state.usesDone ?? []).includes(u.id));
}

/** The use that puts these two things together, either way round. */
export function combineFor(room: Room, state: RoomState, a: string, b: string): Use | undefined {
  return (room.uses ?? []).find((u) => u.with && ((u.item === a && u.with === b) || (u.item === b && u.with === a)) && !(state.usesDone ?? []).includes(u.id));
}

/** Does a use, then whatever follows from it. A thing with nothing left to do leaves her bag. */
function doUse(room: Room, state: RoomState, use: Use): PlayResult {
  const done = addUnique(state.usesDone ?? [], [use.id]);
  const needed = (id: string) => (room.uses ?? []).some((u) => !done.includes(u.id) && (u.item === id || u.with === id));
  const spent = [use.item, use.with].filter((id): id is string => !!id && !(use.keep && needed(id)));
  let next: RoomState = {
    ...state,
    inventory: addUnique(state.inventory.filter((id) => !spent.includes(id)), use.gives ?? []),
    usedItems: addUnique(state.usedItems, spent),
    usesDone: done,
    flags: addUnique(state.flags ?? [], use.sets ?? []),
  };
  const got = use.gets ?? [];
  if (got.length) next = { ...next, pickedUp: addUnique(next.pickedUp, got), knownClues: addUnique(next.knownClues, got) };
  return settle(room, next, use.reveals ?? [], use.shows ?? []);
}

/** Whatever follows by itself from the flags as they now are. */
function settle(room: Room, state: RoomState, reveals: Content[], seen: string[]): PlayResult {
  let next = state;
  const revealed = [...reveals];
  const shows = [...seen];
  const fired: string[] = [];
  for (let more = true; more; ) {
    more = false;
    for (const r of room.reactions ?? []) {
      if ((next.usesDone ?? []).includes(r.id) || !r.needs.every((f) => (next.flags ?? []).includes(f))) continue;
      next = { ...next, usesDone: addUnique(next.usesDone ?? [], [r.id]), flags: addUnique(next.flags ?? [], r.sets ?? []) };
      revealed.push(...(r.reveals ?? []));
      shows.push(...(r.shows ?? []));
      fired.push(r.id);
      more = true;
    }
  }
  next = { ...next, revealed: addUnique(next.revealed, revealed.map((c) => c.id)), knownClues: addUnique(next.knownClues, shows) };
  return { state: next, outcome: 'ok', revealed, fired };
}

/** Can this lock be worked at all yet? */
export function lockReady(state: RoomState, lock: Lock): boolean {
  return lock.kind !== 'code' || (lock.needs ?? []).every((f) => (state.flags ?? []).includes(f));
}

/** Does this use have everything it needs? */
export function useReady(state: RoomState, use: Use): boolean {
  const flags = state.flags ?? [];
  return (use.needs ?? []).every((f) => flags.includes(f));
}

export function isConnectorOpen(state: RoomState, c: Connector): boolean {
  return !c.lockId || state.openedLocks.includes(c.lockId);
}

/** Connectors touching an area, with the area on the other side. */
export function exitsFrom(room: Room, areaId: AreaId): { connector: Connector; to: AreaId }[] {
  const out: { connector: Connector; to: AreaId }[] = [];
  for (const c of room.connectors) {
    if (c.from === areaId) out.push({ connector: c, to: c.to });
    else if (c.to === areaId) out.push({ connector: c, to: c.from });
  }
  return out;
}

/** Where a lock on a connector is worked from: a hatch's ladder from below, its padlock from above; a door from either side. */
export function lockSides(room: Room, lock: Lock): AreaId[] {
  const g = lock.guard;
  if (g.type !== 'connector') return [];
  const c = connectorById(room, g.connectorId);
  if (!c) return [];
  if (c.kind !== 'hatch') return [c.from, c.to];
  return lock.kind === 'item' && lock.fixture === 'ladder' ? [c.to] : [c.from];
}

/** The items a lock takes: one key or tool, or every gear of a gear train. */
export function itemsFor(lock: Lock): string[] {
  return lock.kind === 'item' ? (lock.itemIds ?? [lock.itemId]) : [];
}

/** Can the player, standing in `areaId`, reach the thing this lock guards? */
export function lockIsHere(room: Room, lock: Lock, areaId: AreaId): boolean {
  const g = lock.guard;
  if (g.type === 'connector') return lockSides(room, lock).includes(areaId);
  const o = objectById(room, g.type === 'remote' ? g.panelId : g.objectId);
  return !!o && o.areaId === areaId;
}

function uncover(state: RoomState, contents: Content[]): RoomState {
  return { ...state, revealed: addUnique(state.revealed, contents.map((c) => c.id)) };
}

/** Notes that only served this lock leave the tray once it opens. (Observation puzzles have none today.) */
function spentNotes(_lock: Lock): string[] {
  return [];
}

/** Opens a lock and whatever it guards. Spent keys, tools and notes go away. */
function unlock(room: Room, state: RoomState, lock: Lock): PlayResult {
  const spent = spentNotes(lock);
  let next: RoomState = {
    ...state,
    openedLocks: addUnique(state.openedLocks, [lock.id]),
    inventory: lock.kind === 'item' ? state.inventory.filter((id) => id !== lock.itemId) : state.inventory,
    pickedUp: state.pickedUp.filter((id) => !spent.includes(id)),
  };
  let revealed: Content[] = [];
  const g = lock.guard;
  if (g.type === 'exit') {
    if (room.exitLockIds.every((id) => next.openedLocks.includes(id))) next = { ...next, escaped: true };
  } else if (g.type === 'container' || (g.type === 'remote' && g.objectId)) {
    const o = objectById(room, g.objectId ?? '');
    if (o?.container) {
      // Some things are read there and then (writing under the lens, the pins, the flowers); the rest is there to take.
      const isSeen = (c: Content) => c.type === 'clue' && SEEN_KINDS.includes(room.clues.find((x) => x.id === c.id)?.kind ?? '');
      const seen = o.container.contents.filter(isSeen).map((c) => c.id);
      revealed = o.container.contents.filter((c) => !isSeen(c));
      next = uncover({ ...next, openedContainers: addUnique(next.openedContainers, [o.id]), knownClues: addUnique(next.knownClues, seen) }, revealed);
    }
  }
  if (lock.kind === 'code' && lock.sets?.length) return settle(room, { ...next, flags: addUnique(next.flags ?? [], lock.sets) }, revealed, []);
  return { state: next, outcome: 'ok', revealed };
}

const invalid = (state: RoomState): PlayResult => ({ state, outcome: 'invalid', revealed: [] });
const dark = (state: RoomState): PlayResult => ({ state, outcome: 'dark', revealed: [] });

export function applyAction(room: Room, state: RoomState, action: PlayAction): PlayResult {
  if (state.escaped) return invalid(state);
  switch (action.type) {
    case 'move': {
      const exit = exitsFrom(room, state.currentArea).find((e) => e.to === action.areaId);
      if (!exit) return invalid(state);
      if (!isConnectorOpen(state, exit.connector)) return { state, outcome: 'locked', revealed: [] };
      // In the dark she gets in, but sees nothing: the room only counts as seen once it is lit.
      const lit = !isDark(room, state, action.areaId);
      const next: RoomState = {
        ...state,
        currentArea: action.areaId,
        visitedAreas: lit ? addUnique(state.visitedAreas, [action.areaId]) : state.visitedAreas,
        knownClues: lit ? addUnique(state.knownClues, surfaceCluesIn(room, action.areaId)) : state.knownClues,
      };
      return { state: next, outcome: 'ok', revealed: [] };
    }
    case 'search': {
      const o = objectById(room, action.objectId);
      if (!o || o.areaId !== state.currentArea || !o.searchable) return invalid(state);
      if (isDark(room, state, o.areaId)) return dark(state);
      const parts = action.part === undefined ? Array.from({ length: o.parts }, (_, p) => p) : [action.part];
      if (parts.some((p) => p < 0 || p >= o.parts)) return invalid(state);
      const fresh = parts.filter((p) => !state.searched.includes(partKey(o.id, p)));
      if (!fresh.length) return { state, outcome: 'nothing', revealed: [] };
      const found = o.hidden.filter((h) => fresh.includes(h.part)).map((h) => h.content);
      const next = uncover({ ...state, searched: [...state.searched, ...fresh.map((p) => partKey(o.id, p))] }, found);
      return { state: next, outcome: found.length ? 'ok' : 'nothing', revealed: found };
    }
    case 'open': {
      const o = objectById(room, action.objectId);
      if (!o || o.areaId !== state.currentArea || !o.container) return invalid(state);
      if (isDark(room, state, o.areaId)) return dark(state);
      if (state.openedContainers.includes(o.id)) return { state, outcome: 'nothing', revealed: [] };
      const lockId = o.container.lockId;
      if (lockId && !state.openedLocks.includes(lockId)) return { state, outcome: 'locked', revealed: [] };
      const revealed = o.container.contents;
      const next = uncover({ ...state, openedContainers: [...state.openedContainers, o.id] }, revealed);
      return { state: next, outcome: 'ok', revealed };
    }
    case 'use-on': {
      const o = objectById(room, action.objectId);
      const door = o ? undefined : exitsFrom(room, state.currentArea).find((e) => e.connector.id === action.objectId && !isConnectorOpen(state, e.connector));
      if ((!door && o?.areaId !== state.currentArea) || (action.itemId && !state.inventory.includes(action.itemId))) return invalid(state);
      if (isDark(room, state, state.currentArea)) return dark(state);
      const use = useFor(room, state, action.itemId, action.objectId);
      if (!use) return { state, outcome: 'wrong', revealed: [] };
      if (!useReady(state, use)) return { state, outcome: 'locked', revealed: [] };
      return doUse(room, state, use);
    }
    case 'combine': {
      if (!state.inventory.includes(action.a) || !state.inventory.includes(action.b)) return invalid(state);
      const use = combineFor(room, state, action.a, action.b);
      return use ? doUse(room, state, use) : { state, outcome: 'wrong', revealed: [] };
    }
    case 'peek': {
      const exit = exitsFrom(room, state.currentArea).find((e) => e.connector.id === action.connectorId);
      if (!exit || exit.connector.kind !== 'walkway' || isConnectorOpen(state, exit.connector)) return invalid(state);
      if (isDark(room, state, state.currentArea) || isDark(room, state, exit.to)) return dark(state);
      if (keyholeBlocked(room, state, exit.connector.id)) return { state, outcome: 'locked', revealed: [] };
      const seen = peekClues(room, exit.to);
      return { state: { ...state, knownClues: addUnique(state.knownClues, seen) }, outcome: 'ok', revealed: [] };
    }
    case 'reveal': {
      const o = objectById(room, action.objectId);
      if (!o || o.areaId !== state.currentArea) return invalid(state);
      if (isDark(room, state, o.areaId)) return dark(state);
      if (state.moved.includes(o.id)) return { state, outcome: 'nothing', revealed: [] };
      const found = o.secret ?? [];
      // Only objects with a tell actually move; anything else stays put.
      if (!found.length) return { state, outcome: 'nothing', revealed: [] };
      const next = uncover({ ...state, moved: [...state.moved, o.id] }, found);
      return { state: next, outcome: 'ok', revealed: found };
    }
    case 'take': {
      if (!state.revealed.includes(action.contentId)) return invalid(state);
      const holder = holderOf(room, action.contentId);
      if (!holder || holder.areaId !== state.currentArea) return invalid(state);
      if (isDark(room, state, holder.areaId)) return dark(state);
      const isItem = room.items.some((i) => i.id === action.contentId);
      const next: RoomState = {
        ...state,
        revealed: state.revealed.filter((id) => id !== action.contentId),
        inventory: isItem ? addUnique(state.inventory, [action.contentId]) : state.inventory,
        knownClues: isItem ? state.knownClues : addUnique(state.knownClues, [action.contentId]),
        pickedUp: isItem ? state.pickedUp : addUnique(state.pickedUp, [action.contentId]),
      };
      return { state: next, outcome: 'ok', revealed: [] };
    }
    case 'use-item': {
      const lock = lockById(room, action.lockId);
      if (!lock || lock.kind !== 'item' || state.openedLocks.includes(lock.id)) return invalid(state);
      if (!lockIsHere(room, lock, state.currentArea)) return invalid(state);
      if (!state.inventory.includes(action.itemId)) return invalid(state);
      if (isDark(room, state, state.currentArea)) return dark(state);
      const takes = itemsFor(lock);
      if (!takes.includes(action.itemId)) return { state, outcome: 'wrong', revealed: [] };
      if (takes.length > 1) {
        // A gear goes onto its peg; the train turns once the last one is in.
        const fitted: RoomState = { ...state, inventory: state.inventory.filter((id) => id !== action.itemId), usedItems: addUnique(state.usedItems, [action.itemId]) };
        if (!takes.every((id) => fitted.usedItems.includes(id))) return { state: fitted, outcome: 'ok', revealed: [] };
        return unlock(room, fitted, lock);
      }
      const res = unlock(room, state, lock);
      return { ...res, state: { ...res.state, usedItems: addUnique(res.state.usedItems, [action.itemId]) } };
    }
    case 'enter-code': {
      const lock = lockById(room, action.lockId);
      if (!lock || lock.kind !== 'code' || state.openedLocks.includes(lock.id)) return invalid(state);
      if (!lockIsHere(room, lock, state.currentArea)) return invalid(state);
      if (isDark(room, state, state.currentArea)) return dark(state);
      if (!lockReady(state, lock)) return { state, outcome: 'locked', revealed: [] };
      if (action.code !== lock.code) return { state, outcome: 'wrong', revealed: [] };
      return unlock(room, state, lock);
    }
  }
}
