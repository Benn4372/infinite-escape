// GameState and the single reducer: every change goes through `reduce`.

import { generateRoom } from '../generator/generate';
import { newHouse, play as playHouse, type HouseState } from '../house/rules';
import { newTheatre, play as playTheatre, type TheatreState } from '../theatre/rules';
import { newLetters, play as playLetters, type LettersState } from '../letters/rules';
import { newNextDoor, play as playNextDoor, type NextDoorState } from '../nextdoor/rules';
import { newDarkroom, play as playDarkroom, type DarkroomState } from '../darkroom/rules';
import type { SceneMove, SceneResult, SceneState } from '../ui/SceneGame';
import { applyAction, holderOf, initialState, isGone, lockById, objectById, type PlayAction } from './play';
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

/** The two games on the home screen: endless generated rooms, or the hand-made house. */
export type Mode = 'infinite' | HandMade;
export type HandMade = 'house' | 'theatre' | 'nextdoor' | 'darkroom' | 'letters';

/** Where each hand-made room's progress is kept, how it starts, and how it is played. */
export const HAND_MADE: Record<HandMade, { slot: 'clock' | 'theatre' | 'nextdoor' | 'darkroom' | 'letters'; start: () => SceneState; play: (s: SceneState, m: SceneMove) => SceneResult }> = {
  house: { slot: 'clock', start: newHouse, play: (s, m) => playHouse(s as HouseState, m as never) },
  theatre: { slot: 'theatre', start: newTheatre, play: (s, m) => playTheatre(s as TheatreState, m as never) },
  nextdoor: { slot: 'nextdoor', start: newNextDoor, play: (s, m) => playNextDoor(s as NextDoorState, m as never) },
  darkroom: { slot: 'darkroom', start: newDarkroom, play: (s, m) => playDarkroom(s as DarkroomState, m as never) },
  letters: { slot: 'letters', start: newLetters, play: (s, m) => playLetters(s as LettersState, m as never) },
};
export const isHandMade = (m: Mode): m is HandMade => m !== 'infinite';
/** The hand-made room being played, if one is. */
export const sceneOf = (state: GameState, mode: Mode = state.mode): { s: SceneState; ms: number } | null => (isHandMade(mode) ? state[HAND_MADE[mode].slot] : null);

/** One game's progress, set aside while the other is played. */
export type Shelved = Pick<GameState, 'screen' | 'runSeed' | 'roomNumber' | 'room' | 'roomState' | 'roomElapsedMs' | 'recentRooms' | 'stats'>;

export interface GameState {
  screen: 'title' | 'room' | 'escaped';
  /** Which game the fields below belong to. */
  mode: Mode;
  /** The other game's progress, so switching never loses it. */
  shelf: Partial<Record<Mode, Shelved>>;
  runSeed: number | null;
  roomNumber: number;
  room: Room | null;
  roomState: RoomState | null;
  roomElapsedMs: number;
  recentRooms: RecentRoom[];
  stats: Stats;
  settings: Settings;
  /** The Clockmaker's House, which has rules of its own: where she is in it, and for how long. */
  clock: { s: HouseState; ms: number } | null;
  /** The Last Act, the same. */
  theatre: { s: TheatreState; ms: number } | null;
  /** Next Door, the same. */
  nextdoor: { s: NextDoorState; ms: number } | null;
  /** The Darkroom, the same. */
  darkroom: { s: DarkroomState; ms: number } | null;
  /** The Dead Letter Office, the same. */
  letters: { s: LettersState; ms: number } | null;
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
  /** From the home screen: resume that game where she left it, or start it. */
  | { type: 'open-game'; mode: Mode; runSeed: number }
  /** Start a hand-made room again from the beginning. */
  | { type: 'restart-scene'; mode: HandMade }
  | { type: 'scene'; move: SceneMove }
  /** The ending has played out. */
  | { type: 'scene-done' }
  | { type: 'load'; state: GameState }
  | { type: 'to-title' }
  | { type: 'play'; action: PlayAction }
  | { type: 'inspect'; overlay: Overlay }
  | { type: 'close-overlay' }
  | { type: 'select-item'; itemId: string | null }
  | { type: 'next-room' }
  /** Dev-only: start a run at a given room. */
  | { type: 'jump'; runSeed: number; roomNumber: number; areaId?: string; carry?: boolean }
  | { type: 'tick'; ms: number }
  /** Show a line of text without doing anything (feeling about in a dark room). */
  | { type: 'say'; text: string }
  | { type: 'settings'; settings: Partial<Settings> };

export const DEFAULT_SETTINGS: Settings = { sound: true, reducedMotion: false, textScale: 1 };

export function emptyState(): GameState {
  return {
    screen: 'title',
    mode: 'infinite',
    shelf: {},
    runSeed: null,
    roomNumber: 0,
    room: null,
    roomState: null,
    roomElapsedMs: 0,
    recentRooms: [],
    stats: { roomsEscaped: 0, totalMs: 0, wrongAttempts: 0 },
    settings: { ...DEFAULT_SETTINGS },
    clock: null,
    theatre: null,
    nextdoor: null,
    darkroom: null,
    letters: null,
    ui: { overlay: null, selectedItem: null, message: null, messageSeq: 0, lastOutcome: null },
  };
}

function enterRoom(state: GameState, runSeed: number, roomNumber: number, recent: RecentRoom[]): GameState {
  return showRoom({ ...state, mode: 'infinite' }, generateRoom(runSeed, roomNumber, recent), runSeed, roomNumber, recent);
}

function enterScene(state: GameState, mode: HandMade): GameState {
  const { slot, start } = HAND_MADE[mode];
  return { ...state, mode, screen: 'room', [slot]: { s: start(), ms: 0 }, ui: { ...emptyState().ui, messageSeq: state.ui.messageSeq } };
}

function showRoom(state: GameState, room: Room, runSeed: number, roomNumber: number, recent: RecentRoom[]): GameState {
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

function shelve(state: GameState): Shelved {
  const { screen, runSeed, roomNumber, room, roomState, roomElapsedMs, recentRooms, stats } = state;
  return { screen, runSeed, roomNumber, room, roomState, roomElapsedMs, recentRooms, stats };
}

const NO_PROGRESS: Shelved = { screen: 'title', runSeed: null, roomNumber: 0, room: null, roomState: null, roomElapsedMs: 0, recentRooms: [], stats: { roomsEscaped: 0, totalMs: 0, wrongAttempts: 0 } };

/** Puts the current game on the shelf and takes `mode`'s progress off it (or none). */
function switchTo(state: GameState, mode: Mode): GameState {
  if (state.mode === mode) return state;
  const shelf = { ...state.shelf, [state.mode]: shelve(state) };
  const saved = shelf[mode] ?? NO_PROGRESS;
  delete shelf[mode];
  return { ...state, ...saved, mode, shelf, ui: { ...state.ui, overlay: null } };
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
    case 'slide':
      return 'a glass slide';
    case 'photo':
      return 'a torn piece of an old photograph';
    case 'map':
      return 'a folded plan of the house';
    case 'tile':
      return `a small ${clue.color} tile with dots on it`;
    case 'pipes':
      return 'a drawing of some pipes';
    case 'sheet':
      return 'a page of sheet music';
    case 'pins':
      return "the music box's tune";
    case 'order':
      return 'a string of flags';
    case 'bloom':
      return 'the flowers';
    case 'almanac':
      return 'a page torn from an almanac';
    case 'study':
      return 'a small picture in colored glass';
    default:
      return 'a scrap of paper';
  }
}

function exitProgress(room: Room, state: RoomState): string {
  const left = room.exitLockIds.filter((id) => !state.openedLocks.includes(id)).length;
  return left === 1 ? 'One lock left on the exit door.' : `${left} locks left on the exit door.`;
}

/** What she finds in a room with no light. */
export const DARK_TEXT = "It's pitch dark in here. You feel for the light switch by the door and flick it: nothing. The power must be off.";

/** Two things in her bag that nearly go together: what is missing. */
export function nearPair(room: Room, a: string, b: string): string | null {
  const kinds = [a, b].map((id) => room.items.find((i) => i.id === id)?.kind).sort().join('+');
  const lines: Record<string, string> = {
    'magnet+mouse': 'The magnet sticks to its nose, and drops off again when you put the mouse down. It is not going anywhere until it is wound.',
    'soap+spoon': 'You hold the spoon against the print in the soap. The same kind of metal would fill it nicely, if it were not so solid.',
    'ladle-spoon+soap': 'The spoon is still a spoon. It would have to run like water to fill that print.',
    'bucket+kettle-full': 'You pour a little in. It runs straight out again through the hole, over your shoes.',
    'brush+paintbox': 'You would rather not start painting in your bag.',
    'letter+needle': 'You try to lift the seal with the needle. The paper begins to tear, and you stop.',
    'candle+matches': 'You could light it, but there is hardly any wick left. It is mostly wax.',
    'cord+mouse': 'On a string it would only get tangled.',
    'key+soap': 'The print in the soap is of a different key.',
  };
  return lines[kinds] ?? null;
}

/** Sensible things that do not work: why not, which is worth knowing. */
function nearMiss(item: string | undefined, on: string | undefined): string | null {
  const at = `${item}>${on}`;
  const lines: Record<string, string> = {
    'magnet>drain': 'You hold the magnet to the bars. Something down there stirs and clinks, but it is much too far down.',
    'cord>drain': 'You let the cord down between the bars. It reaches the bottom easily, but there is nothing on the end to catch hold with.',
    'broom>drain': 'The broom handle is far too thick to go between the bars.',
    'broom>fireplace': 'You poke about in the grate. Nothing but coals and ash.',
    'broom>chandelier': 'Even with the broom you cannot reach. The chandelier sways a little on its chain.',
    'broom>urn': 'You poke the broom handle down the neck. Whatever is in there only bobs out of the way.',
    'magnet>urn': 'You lower your hand with the magnet as far as the neck allows. Not nearly far enough.',
    'line>urn': 'You let the magnet down on its cord. It bumps against cork, and nothing sticks.',
    'kettle>urn': 'The kettle is empty.',
    'kettle>cookstove': 'There is no use in heating an empty kettle.',
    'kettle>fireplace': 'The kettle is empty.',
    'kettle-full>chimney': 'Water would only run down the chimney.',
    'kettle-full>drain': 'You pour a little down the drain. It gurgles away, and what is down there stays where it is.',
    'kettle-full>lamp': 'This lamp burns oil, not water.',
    'matches>fireplace': 'There is nothing left in the grate worth lighting.',
    'matches>window': 'Setting fire to the curtains will not help.',
    'oil>cookstove': 'The stove burns wood. Oil on it would be a very bad idea.',
    'oil>fireplace': 'Oil on an open fire would be a very bad idea.',
    'oil>sink': 'The tap does not squeak.',
    'bucket>shutter': 'You could hang the bucket there, but with that hole in it nothing would stay inside.',
    'bucket>sink': 'You fill the bucket. Before you have turned round it has emptied itself over the floor.',
    'bucket-sound>sink': 'It would be far too heavy to carry full.',
    'crowbar>shutter': 'You get the crowbar under the edge and heave. The shutter is far too heavy.',
    'broom>shutter': 'The broom bends. The shutter does not.',
    'spoon>cookstove': 'It would melt, and run all over the stove. It needs something to melt in.',
    'ladle>cookstove': 'There is nothing in the ladle to heat.',
    'soap>sink': 'Water would wash the print away.',
    'candle>cookstove': 'It would melt into a puddle. It is more use as it is.',
    'mouse>mousehole': 'You set it down at the hole. It rolls a finger width and stops. Its spring has run down.',
    'mouse-wound>mousehole': 'It whirrs off into the hole, bumps about on the other side, and comes back out with nothing but dust. It needs some way to carry things.',
    'magnet>mousehole': 'You reach in with the magnet as far as your wrist goes. Not nearly far enough.',
    'broom>mousehole': 'Far too thick.',
    'needle>mousehole': 'You poke about. Nothing but dust.',
    'letter>mirror': 'You hold the letter up to the mirror. A sealed letter, the other way round.',
    'letter-blank>mirror': 'A blank page, the other way round.',
    'letter-blank>lamp': 'The lamp is warm, but not warm enough.',
    'letter-blank>window': 'You hold the page up to the light. Nothing, though the paper is a little stiff in places.',
    'letter>fireplace': 'It would burn before the seal gave.',
    'eyepiece>tallclock': 'It is not part of a clock.',
    'pendulum>telescope': 'It is not part of a telescope.',
    'oil>tallclock': 'The wheels are not stuck. Something is missing.',
    'brush>stainedglass': 'The colors are in the glass.',
    'paintbox>stainedglass': 'The glass has all the color it needs.',
    'shade>cookstove': 'The stove has no use for a lampshade.',
    'shade>chandelier': 'The chandelier is out of reach, and it has candles, not a lamp.',
    'matches>chandelier': 'The candles are far out of reach.',
    'cord>winch': 'The winch has a good chain already. It just will not turn.',
    'handle>sink': 'The old handle is the wrong shape for the tap.',
    'tap-handle>winch': 'The winch has its own crank. It is the rust that stops it.',
  };
  return lines[at] ?? null;
}

function messageFor(room: Room, state: RoomState, action: PlayAction, outcome: string, revealed: Content[], fired: string[] = []): string | null {
  const name = (id: string) => objectById(room, id)?.name ?? 'it';
  if (outcome === 'dark') return action.type === 'peek' ? 'You put your eye to the keyhole. Beyond it, nothing but darkness.' : DARK_TEXT;
  const lockIsExit = (lockId: string) => room.exitLockIds.includes(lockId);
  switch (action.type) {
    case 'search':
      if (outcome === 'nothing') return 'Nothing in there.';
      return 'Something is tucked in there.';
    case 'open':
      if (outcome === 'locked' && objectById(room, action.objectId)?.kind === 'basin') return 'You roll up a sleeve, but the water is far too deep and murky. Something glints at the bottom.';
      if (outcome === 'locked') return `The ${name(action.objectId)} won't open.`;
      if (outcome === 'nothing') return null;
      return revealed.length ? null : `The ${name(action.objectId)} is empty.`;
    case 'reveal': {
      const o = objectById(room, action.objectId);
      if (o?.kind === 'rug') return outcome === 'nothing' ? 'Only floorboards under it.' : 'You roll the rug back. Something was lying underneath.';
      if (o?.kind === 'floorboard') return outcome === 'nothing' ? 'The boards are nailed down tight.' : 'One board comes up. Something is hidden underneath.';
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
      const guard = lock?.guard.type === 'container' ? objectById(room, lock.guard.objectId) : undefined;
      if (lock?.kind === 'item' && lock.fixture === 'winder') {
        const tune = guard?.container?.contents.some((c) => room.clues.find((x) => x.id === c.id)?.kind === 'pins');
        return tune
          ? 'You fit the little key and wind it. The lid lifts, and the cylinder turns, its pins plucking the comb: a short tune, over and over.'
          : 'You fit the little key and wind it. The lid lifts on a thin, tinkling tune.';
      }
      if (lock?.kind === 'item' && lock.fixture === 'water') return 'You water the plant. The soil darkens, the stems lift, and one by one the buds open.';
      if (lock?.kind === 'item' && lock.fixture === 'lens') return 'You hold the red glass up to the scribbles. The red lines fade away, and numbers written in blue stand out.';
      if (lock?.kind === 'item' && lock.fixture === 'fuse') {
        const g = lock.guard;
        const where = g.type === 'remote' && g.areaId ? room.areas.find((a) => a.id === g.areaId)?.name.toLowerCase() : null;
        return `The fuse clicks into its holder and the lever stays up. A lamp on the box glows${where ? `, and the lights come on in the ${where}` : ''}.`;
      }
      if (lock?.kind === 'item' && lock.fixture === 'gears') {
        return state.openedLocks.includes(lock.id) ? 'The last gear meshes. The whole train turns, and the little drawer springs open.' : `The ${item?.name ?? 'gear'} fits onto a peg. Nothing turns yet.`;
      }
      const done =
        lock?.kind === 'item' && lock.fixture === 'ladder'
          ? 'You unfold the ladder under the hatch and push the hatch open.'
          : guard?.kind === 'dumbwaiter'
            ? 'You fit the handle and wind. Something rattles up the shaft and the little doors swing open.'
            : lock?.kind === 'item' && lock.fixture === 'screws'
          ? 'The screws come out and the panel swings free.'
          : lock?.kind === 'item' && lock.fixture === 'nails'
            ? 'You lever the lid off.'
            : `The ${item?.name ?? 'key'} turns.`;
      return lockIsExit(action.lockId) ? `${done} ${exitProgress(room, state)}` : done;
    }
    case 'enter-code': {
      const worked = room.locks.find((l) => l.id === action.lockId);
      if (outcome === 'locked') return (worked?.kind === 'code' && worked.not) || 'It will not move yet.';
      if (outcome === 'ok' && worked?.kind === 'code' && worked.says) return [worked.says, ...(room.reactions ?? []).filter((r) => fired.includes(r.id)).map((r) => r.says)].filter(Boolean).join(' ');
      if (outcome === 'wrong') return "The lock doesn't give. Wrong combination.";
      if (outcome !== 'ok') return null;
      if (state.escaped) return 'The last lock gives. The door swings open.';
      const code = room.locks.find((l) => l.id === action.lockId);
      if (code?.kind === 'code' && code.scheme.type === 'piano' && !lockIsExit(action.lockId)) return 'The last note rings out, and something clicks inside the piano. The top lid lifts.';
      if (code?.kind === 'code' && code.scheme.type === 'valves') {
        const basin = code.guard.type === 'remote' && code.guard.objectId ? objectById(room, code.guard.objectId) : undefined;
        const where = basin ? room.areas.find((a) => a.id === basin.areaId)?.name.toLowerCase() : null;
        return `Water rushes through the pipe, valve after valve, and away down the drain.${where ? ` Somewhere in the ${where}, a basin gurgles as it drains.` : ''}`;
      }
      return lockIsExit(action.lockId) ? `A lock clicks open. ${exitProgress(room, state)}` : 'It clicks open.';
    }
    case 'move':
      if (outcome === 'locked') return 'That way is locked.';
      return null;
    case 'peek':
      return outcome === 'locked' ? 'You put your eye to the keyhole. Black. Something is in it, from the other side.' : null;
    case 'combine':
      if (outcome === 'wrong') return nearPair(room, action.a, action.b);
      return outcome === 'ok' ? ((room.uses ?? []).find((u) => u.with && [action.a, action.b].includes(u.with) && (state.usesDone ?? []).includes(u.id))?.says ?? null) : null;
    case 'use-on': {
      const item = room.items.find((i) => i.id === action.itemId);
      const mine = (room.uses ?? []).filter((u) => u.item === action.itemId && (u.target === action.objectId || u.door === action.objectId));
      const after = (room.reactions ?? []).filter((r) => fired.includes(r.id)).map((r) => r.says);
      if (outcome === 'ok') return [mine.filter((u) => (state.usesDone ?? []).includes(u.id)).at(-1)?.says, ...after].filter(Boolean).join(' ') || null;
      if (outcome === 'locked') return mine.find((u) => !(state.usesDone ?? []).includes(u.id))?.not ?? 'Not yet.';
      if (outcome === 'wrong') return mine.length ? 'You have done that already.' : nearMiss(item?.kind, objectById(room, action.objectId)?.kind) ?? `You try the ${item?.name ?? 'thing'} on the ${name(action.objectId)}. Nothing comes of it.`;
      return null;
    }
  }
}

export function reduce(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'new-run': {
      const s = switchTo(state, 'infinite');
      return enterRoom({ ...emptyState(), settings: s.settings, shelf: s.shelf, clock: s.clock, theatre: s.theatre, nextdoor: s.nextdoor, darkroom: s.darkroom, letters: s.letters }, action.runSeed, 1, []);
    }
    case 'open-game': {
      const s = switchTo(state, action.mode);
      if (isHandMade(action.mode)) {
        const scene = sceneOf(s);
        return scene ? { ...s, screen: scene.s.won ? 'escaped' : 'room', ui: { ...emptyState().ui, messageSeq: s.ui.messageSeq } } : enterScene(s, action.mode);
      }
      if (s.room && s.roomState) return { ...s, screen: s.roomState.escaped ? 'escaped' : 'room' };
      return enterRoom({ ...s, stats: NO_PROGRESS.stats }, action.runSeed, 1, []);
    }
    case 'restart-scene':
      return enterScene(switchTo(state, action.mode), action.mode);
    case 'scene': {
      const scene = sceneOf(state);
      if (!scene || !isHandMade(state.mode)) return state;
      const { slot, play } = HAND_MADE[state.mode];
      const res = play(scene.s, action.move);
      // Two things that do not go together: the one she clicked is simply the one in her hand now.
      const held = action.move.type === 'join' ? (res.state === scene.s ? (action.move.b ?? null) : null) : state.ui.selectedItem;
      return {
        ...state,
        [slot]: { ...scene, s: res.state },
        ui: { ...state.ui, message: res.say, messageSeq: state.ui.messageSeq + 1, lastOutcome: res.fx ?? null, selectedItem: held && res.state.bag.some((t) => t === held) && res.fx !== 'won' ? held : null },
      };
    }
    case 'scene-done':
      return sceneOf(state)?.s.won && state.screen === 'room' ? { ...state, screen: 'escaped' } : state;
    case 'load':
      return action.state;
    case 'to-title':
      return { ...state, screen: 'title', ui: { ...state.ui, overlay: null } };
    case 'play': {
      if (!state.room || !state.roomState) return state;
      const res = applyAction(state.room, state.roomState, action.action);
      if (res.outcome === 'invalid') return state;
      const message = messageFor(state.room, res.state, action.action, res.outcome, res.revealed, res.fired);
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
          // What she used up leaves her hand; what still has a use stays in it.
          selectedItem: res.outcome === 'ok' && (action.action.type === 'use-item' || (state.ui.selectedItem && !res.state.inventory.includes(state.ui.selectedItem))) ? null : state.ui.selectedItem,
        },
      };
      // A lock that just opened closes its close-up, except containers, which show their contents.
      const from = action.action.type === 'take' ? holderOf(state.room, action.action.contentId) : undefined;
      if (from && isGone(res.state, from)) next = { ...next, ui: { ...next.ui, overlay: null } };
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
      if (state.runSeed === null || state.mode !== 'infinite') return state;
      return enterRoom(state, state.runSeed, state.roomNumber + 1, state.recentRooms);
    case 'jump': {
      const s = enterRoom({ ...emptyState(), settings: state.settings, shelf: state.shelf, clock: state.clock, theatre: state.theatre, nextdoor: state.nextdoor, darkroom: state.darkroom, letters: state.letters }, action.runSeed, action.roomNumber, []);
      const papers = action.carry ? (s.room?.clues ?? []).filter((c) => ['photo', 'map', 'tile', 'slide', 'pipes', 'sheet'].includes(c.kind)).map((c) => c.id) : [];
      if (s.roomState && papers.length) s.roomState = { ...s.roomState, pickedUp: papers, knownClues: [...s.roomState.knownClues, ...papers] };
      const area = s.room?.areas.find((a) => a.id === action.areaId);
      if (!area || !s.room || !s.roomState) return s;
      // Dev only: start somewhere else in the house, as if she had walked there.
      const surface = s.room.objects.filter((o) => o.areaId === area.id).flatMap((o) => o.surface);
      return { ...s, roomState: { ...s.roomState, currentArea: area.id, visitedAreas: [...s.roomState.visitedAreas, area.id], knownClues: [...s.roomState.knownClues, ...surface] } };
    }
    case 'tick':
      if (state.screen !== 'room') return state;
      if (isHandMade(state.mode)) {
        const scene = sceneOf(state);
        return scene && !scene.s.won ? { ...state, [HAND_MADE[state.mode].slot]: { ...scene, ms: scene.ms + action.ms } } : state;
      }
      return { ...state, roomElapsedMs: state.roomElapsedMs + action.ms };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.settings } };
    case 'say':
      return { ...state, ui: { ...state.ui, message: action.text, messageSeq: state.ui.messageSeq + 1, lastOutcome: null } };
  }
}

export { lockById };
