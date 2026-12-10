// The rules of a room. The game reducer and the fairness solver both go
// through applyAction, so the solver can never disagree with the game.

import type {
  AreaId,
  Content,
  Connector,
  Lock,
  LockId,
  ObjectId,
  Room,
  RoomObject,
  RoomState,
} from './types';

export type PlayAction =
  | { type: 'move'; areaId: AreaId }
  | { type: 'search'; objectId: ObjectId }
  | { type: 'open'; objectId: ObjectId }
  | { type: 'use-key'; lockId: LockId; itemId: string }
  | { type: 'enter-code'; lockId: LockId; code: string };

export type Outcome = 'ok' | 'locked' | 'wrong' | 'invalid' | 'nothing';

export interface PlayResult {
  state: RoomState;
  outcome: Outcome;
  revealed: Content[];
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
    knownClues: surfaceCluesIn(room, room.startArea),
    pickedUp: [],
    escaped: false,
  };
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

/** Can the player, standing in `areaId`, reach the thing this lock guards? */
export function lockIsHere(room: Room, lock: Lock, areaId: AreaId): boolean {
  const g = lock.guard;
  if (g.type === 'connector') {
    const c = connectorById(room, g.connectorId);
    return !!c && (c.from === areaId || c.to === areaId);
  }
  const o = objectById(room, g.objectId);
  return !!o && o.areaId === areaId;
}

function reveal(state: RoomState, contents: Content[]): RoomState {
  const items = contents.filter((c) => c.type === 'item').map((c) => c.id);
  const clues = contents.filter((c) => c.type === 'clue').map((c) => c.id);
  return {
    ...state,
    inventory: addUnique(state.inventory, items),
    knownClues: addUnique(state.knownClues, clues),
    pickedUp: addUnique(state.pickedUp, clues),
  };
}

/** Opens a lock and whatever it guards. */
function unlock(room: Room, state: RoomState, lock: Lock): PlayResult {
  let next: RoomState = { ...state, openedLocks: addUnique(state.openedLocks, [lock.id]) };
  let revealed: Content[] = [];
  const g = lock.guard;
  if (g.type === 'exit') {
    next = { ...next, escaped: true };
  } else if (g.type === 'container') {
    const o = objectById(room, g.objectId);
    if (o?.container) {
      revealed = o.container.contents;
      next = reveal({ ...next, openedContainers: addUnique(next.openedContainers, [o.id]) }, revealed);
    }
  }
  return { state: next, outcome: 'ok', revealed };
}

const invalid = (state: RoomState): PlayResult => ({ state, outcome: 'invalid', revealed: [] });

export function applyAction(room: Room, state: RoomState, action: PlayAction): PlayResult {
  if (state.escaped) return invalid(state);
  switch (action.type) {
    case 'move': {
      const exit = exitsFrom(room, state.currentArea).find((e) => e.to === action.areaId);
      if (!exit) return invalid(state);
      if (!isConnectorOpen(state, exit.connector)) return { state, outcome: 'locked', revealed: [] };
      const next: RoomState = {
        ...state,
        currentArea: action.areaId,
        visitedAreas: addUnique(state.visitedAreas, [action.areaId]),
        knownClues: addUnique(state.knownClues, surfaceCluesIn(room, action.areaId)),
      };
      return { state: next, outcome: 'ok', revealed: [] };
    }
    case 'search': {
      const o = objectById(room, action.objectId);
      if (!o || o.areaId !== state.currentArea || !o.searchable) return invalid(state);
      if (state.searched.includes(o.id)) return { state, outcome: 'nothing', revealed: [] };
      const next = reveal({ ...state, searched: [...state.searched, o.id] }, o.hidden);
      return { state: next, outcome: o.hidden.length ? 'ok' : 'nothing', revealed: o.hidden };
    }
    case 'open': {
      const o = objectById(room, action.objectId);
      if (!o || o.areaId !== state.currentArea || !o.container) return invalid(state);
      if (state.openedContainers.includes(o.id)) return { state, outcome: 'nothing', revealed: [] };
      const lockId = o.container.lockId;
      if (lockId && !state.openedLocks.includes(lockId)) return { state, outcome: 'locked', revealed: [] };
      const revealed = o.container.contents;
      const next = reveal({ ...state, openedContainers: [...state.openedContainers, o.id] }, revealed);
      return { state: next, outcome: 'ok', revealed };
    }
    case 'use-key': {
      const lock = lockById(room, action.lockId);
      if (!lock || lock.kind !== 'key' || state.openedLocks.includes(lock.id)) return invalid(state);
      if (!lockIsHere(room, lock, state.currentArea)) return invalid(state);
      if (!state.inventory.includes(action.itemId)) return invalid(state);
      if (lock.keyItemId !== action.itemId) return { state, outcome: 'wrong', revealed: [] };
      const res = unlock(room, state, lock);
      return { ...res, state: { ...res.state, usedItems: addUnique(res.state.usedItems, [action.itemId]) } };
    }
    case 'enter-code': {
      const lock = lockById(room, action.lockId);
      if (!lock || lock.kind !== 'code' || state.openedLocks.includes(lock.id)) return invalid(state);
      if (!lockIsHere(room, lock, state.currentArea)) return invalid(state);
      if (action.code !== lock.code) return { state, outcome: 'wrong', revealed: [] };
      return unlock(room, state, lock);
    }
  }
}
