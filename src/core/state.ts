// GameState and the single reducer: every change goes through `reduce`.

import { generateRoom } from '../generator/generate';
import { applyAction, initialState, lockById, objectById, type PlayAction } from './play';
import type { Content, RecentRoom, Room, RoomState } from './types';

export type Overlay = { kind: 'object'; objectId: string } | { kind: 'connector'; connectorId: string } | { kind: 'map' };

export interface Settings {
  sound: boolean;
  reducedMotion: boolean;
  textScale: number;
}

export interface Stats {
  roomsEscaped: number;
  totalMs: number;
  wrongAttempts: number;
}

export interface GameState {
  screen: 'title' | 'room' | 'escaped';
  runSeed: number | null;
  roomNumber: number;
  room: Room | null;
  roomState: RoomState | null;
  roomElapsedMs: number;
  recentRooms: RecentRoom[];
  stats: Stats;
  settings: Settings;
  ui: {
    overlay: Overlay | null;
    selectedItem: string | null;
    message: string | null;
    /** Bumped on every message so the UI can replay the shake/flash. */
    messageSeq: number;
    lastOutcome: string | null;
  };
}

export type GameAction =
  | { type: 'new-run'; runSeed: number }
  | { type: 'load'; state: GameState }
  | { type: 'to-title' }
  | { type: 'play'; action: PlayAction }
  | { type: 'inspect'; overlay: Overlay }
  | { type: 'close-overlay' }
  | { type: 'select-item'; itemId: string | null }
  | { type: 'next-room' }
  /** Dev-only: start a run at a given room. */
  | { type: 'jump'; runSeed: number; roomNumber: number }
  | { type: 'tick'; ms: number }
  | { type: 'settings'; settings: Partial<Settings> };

export const DEFAULT_SETTINGS: Settings = { sound: true, reducedMotion: false, textScale: 1 };

export function emptyState(): GameState {
  return {
    screen: 'title',
    runSeed: null,
    roomNumber: 0,
    room: null,
    roomState: null,
    roomElapsedMs: 0,
    recentRooms: [],
    stats: { roomsEscaped: 0, totalMs: 0, wrongAttempts: 0 },
    settings: { ...DEFAULT_SETTINGS },
    ui: { overlay: null, selectedItem: null, message: null, messageSeq: 0, lastOutcome: null },
  };
}

function enterRoom(state: GameState, runSeed: number, roomNumber: number, recent: RecentRoom[]): GameState {
  const room = generateRoom(runSeed, roomNumber, recent);
  return {
    ...state,
    screen: 'room',
    runSeed,
    roomNumber,
    room,
    roomState: initialState(room),
    roomElapsedMs: 0,
    recentRooms: recent,
    ui: { overlay: null, selectedItem: null, message: null, messageSeq: state.ui.messageSeq, lastOutcome: null },
  };
}

export function describeContent(room: Room, c: Content): string {
  if (c.type === 'item') {
    const name = room.items.find((i) => i.id === c.id)?.name;
    if (!name) return 'something';
    return `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
  }
  const clue = room.clues.find((x) => x.id === c.id);
  switch (clue?.kind) {
    case 'card':
      return 'a small picture card';
    default:
      return 'a scrap of paper';
  }
}

function exitProgress(room: Room, state: RoomState): string {
  const left = room.exitLockIds.filter((id) => !state.openedLocks.includes(id)).length;
  return left === 1 ? 'One lock left on the exit door.' : `${left} locks left on the exit door.`;
}

function messageFor(room: Room, state: RoomState, action: PlayAction, outcome: string, revealed: Content[]): string | null {
  const name = (id: string) => objectById(room, id)?.name ?? 'it';
  const lockIsExit = (lockId: string) => room.exitLockIds.includes(lockId);
  switch (action.type) {
    case 'search':
      if (outcome === 'nothing') return 'Nothing in there.';
      return 'Something is tucked in there.';
    case 'open':
      if (outcome === 'locked') return `The ${name(action.objectId)} won't open.`;
      if (outcome === 'nothing') return null;
      return revealed.length ? null : `The ${name(action.objectId)} is empty.`;
    case 'reveal': {
      const o = objectById(room, action.objectId);
      if (outcome === 'nothing') return o?.kind === 'painting' ? 'Nothing behind it.' : "It won't budge.";
      return o?.kind === 'painting' ? 'You lift the painting. Something is behind it.' : 'It slides aside. Something was hidden behind it.';
    }
    case 'take': {
      const c: Content = room.items.some((i) => i.id === action.contentId) ? { type: 'item', id: action.contentId } : { type: 'clue', id: action.contentId };
      return `You take ${describeContent(room, c)}.`;
    }
    case 'use-item': {
      const item = room.items.find((i) => i.id === action.itemId);
      const lock = room.locks.find((l) => l.id === action.lockId);
      if (outcome === 'wrong') return item?.kind === 'key' ? `The ${item.name} doesn't fit.` : `The ${item?.name ?? 'tool'} is no use here.`;
      if (outcome !== 'ok') return null;
      if (state.escaped) return 'The last lock gives. The door swings open.';
      const done =
        lock?.kind === 'item' && lock.fixture === 'screws'
          ? 'The screws come out and the panel swings free.'
          : lock?.kind === 'item' && lock.fixture === 'nails'
            ? 'You lever the lid off.'
            : `The ${item?.name ?? 'key'} turns.`;
      return lockIsExit(action.lockId) ? `${done} ${exitProgress(room, state)}` : done;
    }
    case 'enter-code': {
      if (outcome === 'wrong') return "The lock doesn't give. Wrong combination.";
      if (outcome !== 'ok') return null;
      if (state.escaped) return 'The last lock gives. The door swings open.';
      return lockIsExit(action.lockId) ? `A lock clicks open. ${exitProgress(room, state)}` : 'It clicks open.';
    }
    case 'move':
      if (outcome === 'locked') return 'That way is locked.';
      return null;
  }
}

export function reduce(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'new-run':
      return enterRoom({ ...emptyState(), settings: state.settings }, action.runSeed, 1, []);
    case 'load':
      return action.state;
    case 'to-title':
      return { ...state, screen: 'title', ui: { ...state.ui, overlay: null } };
    case 'play': {
      if (!state.room || !state.roomState) return state;
      const res = applyAction(state.room, state.roomState, action.action);
      if (res.outcome === 'invalid') return state;
      const message = messageFor(state.room, res.state, action.action, res.outcome, res.revealed);
      const wrong = res.outcome === 'wrong';
      let next: GameState = {
        ...state,
        roomState: res.state,
        stats: wrong ? { ...state.stats, wrongAttempts: state.stats.wrongAttempts + 1 } : state.stats,
        ui: {
          ...state.ui,
          message,
          messageSeq: state.ui.messageSeq + 1,
          lastOutcome: res.outcome,
          selectedItem: action.action.type === 'use-item' && res.outcome === 'ok' ? null : state.ui.selectedItem,
        },
      };
      // A lock that just opened closes its close-up, except containers, which show their contents.
      if (action.action.type === 'move') next = { ...next, ui: { ...next.ui, overlay: null } };
      if (res.state.escaped) {
        const recent = [...state.recentRooms, { mechanics: state.room.mechanics }].slice(-3);
        next = {
          ...next,
          screen: 'escaped',
          recentRooms: recent,
          stats: {
            ...next.stats,
            roomsEscaped: next.stats.roomsEscaped + 1,
            totalMs: next.stats.totalMs + state.roomElapsedMs,
          },
          ui: { ...next.ui, overlay: null },
        };
      }
      return next;
    }
    case 'inspect':
      return { ...state, ui: { ...state.ui, overlay: action.overlay, message: null, lastOutcome: null } };
    case 'close-overlay':
      return { ...state, ui: { ...state.ui, overlay: null } };
    case 'select-item':
      return { ...state, ui: { ...state.ui, selectedItem: action.itemId === state.ui.selectedItem ? null : action.itemId } };
    case 'next-room':
      if (state.runSeed === null) return state;
      return enterRoom(state, state.runSeed, state.roomNumber + 1, state.recentRooms);
    case 'jump':
      return enterRoom({ ...emptyState(), settings: state.settings }, action.runSeed, action.roomNumber, []);
    case 'tick':
      if (state.screen !== 'room') return state;
      return { ...state, roomElapsedMs: state.roomElapsedMs + action.ms };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.settings } };
  }
}

export { lockById };
