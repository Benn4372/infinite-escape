import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { emptyState, isHandMade, reduce, sceneOf, type HandMade, type Mode, type Shelved } from '../core/state';
import type { Room } from '../core/types';
import { generateRoom } from '../generator/generate';
import { hintFor } from '../core/hints';
import { DARKROOM } from '../darkroom/def';
import { HOUSE } from '../house/def';
import { LETTERS } from '../letters/def';
import { NEXT_DOOR } from '../nextdoor/def';
import { THEATRE } from '../theatre/def';
import { SceneGame, type SceneDef } from './SceneGame';
import { AreaPicture } from './AreaPicture';
import { browserStorage, claimWriterLock, loadSave, SaveService } from '../save/saveService';
import { useCloseUp } from './CloseUp';
import { useMotion } from './motion';
import { HintButton } from './HintButton';
import { Inventory } from './Inventory';
import { RoomView, type Arrival } from './RoomView';
import type { GameAction, GameState } from '../core/state';
import type { RoomState } from '../core/types';
import { STAGE_H, STAGE_W } from './theme';

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Each game's first screen, drawn once for the home screen's tiles. */
const PREVIEW_SEED = 7;
const SCENES: Record<HandMade, SceneDef<any>> = { house: HOUSE, theatre: THEATRE, nextdoor: NEXT_DOOR, darkroom: DARKROOM, letters: LETTERS };
/** The rooms on the home screen. Next Door is still here to be played from the code, but two playtests went badly, so it is not offered. */
const OFFERED = ['house', 'theatre', 'darkroom', 'letters'] as const;
const SHOW_INFINITE = false;
let preview: Room | null = null;
function Preview({ mode }: { mode: Mode }) {
  if (isHandMade(mode)) {
    const { Scene, light, start } = SCENES[mode];
    const s = start();
    return (
      <>
        <Scene s={s} id={`tile-${mode}`} finale={0} />
        <rect class="hour-light" width={STAGE_W} height={STAGE_H} style={{ fill: light(s, 0) }} />
      </>
    );
  }
  preview ??= generateRoom(PREVIEW_SEED, 1, []);
  return <AreaPicture room={preview} areaId={preview.startArea} id="tile-infinite" />;
}

/** One game on the home screen: a picture of its first screen, its name, and where she is in it. */
function GameTile({ mode, title, blurb, progress, onOpen, onRestart }: { mode: Mode; title: string; blurb: string; progress: string | null; onOpen: () => void; onRestart: (() => void) | null }) {
  return (
    <div class="game-tile">
      <button class="tile-face" data-game={mode} onClick={onOpen} aria-label={`${title}. ${blurb}${progress ? ` ${progress}.` : ''}`}>
        <svg class="tile-picture" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} aria-hidden="true">
          <Preview mode={mode} />
        </svg>
        <span class="tile-text">
          <span class="tile-title">{title}</span>
          <span class="tile-blurb">{blurb}</span>
        </span>
        {progress && <span class="tile-badge">{progress}</span>}
      </button>
      {onRestart && (
        <button class="quiet-button tile-restart" onClick={onRestart}>
          Start over
        </button>
      )}
    </div>
  );
}

const BLURBS: Record<HandMade, string> = {
  house: 'One house, one long puzzle. Take your time with it.',
  theatre: 'An old theatre, and a play that was never finished.',
  nextdoor: 'Two apartments, one wall, and two people who have never met.',
  darkroom: 'A locked photographer’s studio, three locks, and one light switch.',
  letters: 'A post office after closing time, and a year of letters that never arrived.',
};

/** Where she is in a game, for its tile: null when it has not been started. */
function progressOf(g: Shelved | undefined): string | null {
  if (!g?.room) return null;
  return g.roomState?.escaped ? `Room ${g.roomNumber} escaped` : `Room ${g.roomNumber}`;
}

function newSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return (a[0] ?? 1) % 100000;
}


/**
 * The room and looking closer at it: one picture, with a camera that flies in
 * and out, and locks that show themselves opening before what they held moves.
 */
function Stage({ state, rs: real, room, dispatch, arrivedFrom, reduced }: { state: GameState; rs: RoomState; room: Room; dispatch: (a: GameAction) => void; arrivedFrom: Arrival; reduced: boolean }) {
  const motion = useMotion(room, real, reduced);
  const close = useCloseUp(state, motion.rs, dispatch);
  const nothing = state.ui.lastOutcome === 'wrong' || state.ui.lastOutcome === 'nothing';
  const shake = nothing && !reduced ? `${state.ui.messageSeq}` : null;
  return (
    <>
      <RoomView
        room={room}
        rs={motion.rs}
        dispatch={dispatch}
        arrivedFrom={arrivedFrom}
        camera={close.camera}
        focused={!!state.ui.overlay}
        focusLayers={close.layers}
        onBack={close.back}
        fresh={motion.fresh}
        unlocking={motion.unlocking}
        reduced={reduced}
        shake={shake}
      />
      {close.chrome}
    </>
  );
}

/** How long the room stays on screen after the last lock, so she sees the door open. */
const DOOR_OPEN_MS = 2700;

export function App() {
  const [state, dispatch] = useReducer(reduce, undefined, emptyState);
  const [notice, setNotice] = useState<string | null>(null);
  const save = useMemo(() => new SaveService(browserStorage()), []);
  const lastArea = useRef<{ id: string; column: number; floor: number } | null>(null);

  useEffect(() => {
    const storage = browserStorage();
    if (!storage) {
      setNotice("Progress won't be saved in this window.");
    } else {
      const res = loadSave(storage);
      // Saved progress is shown on the home screen's tiles; nothing starts until she picks one.
      if (res.status === 'ok' || res.status === 'restored-backup') dispatch({ type: 'load', state: { ...res.state, screen: 'title' } });
      if (res.status === 'restored-backup') setNotice('Your notes got scrambled, so the game restored your previous save.');
      if (res.status === 'corrupt') setNotice("Your save couldn't be read, so this is a fresh start.");
    }
    // Until the writer lock arrives, saves are held back (not lost).
    save.setWritable(false);
    const otherTab = 'The game is open in another tab. Progress here will not be saved.';
    const releaseLock = claimWriterLock((writer) => {
      save.setWritable(writer);
      if (!writer) setNotice(otherTab);
      else setNotice((n) => (n === otherTab ? null : n));
    });
    const flush = () => save.flush();
    const onVis = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return () => {
      flush();
      releaseLock();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flush);
    };
  }, [save]);

  useEffect(() => save.schedule(state), [state, save]);

  // Dev builds only: ?seed=123&room=12 jumps straight to a room for puzzle testing (&area=a3 starts in that area, &carry gives her every photo piece, plan, tile and slide).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const p = new URLSearchParams(location.search);
    const seed = Number(p.get('seed'));
    const room = Number(p.get('room'));
    if (seed > 0 && room > 0) dispatch({ type: 'jump', runSeed: seed, roomNumber: room, areaId: p.get('area') ?? undefined, carry: p.has('carry') });
  }, []);

  useEffect(() => {
    if (state.screen !== 'room') return;
    const t = setInterval(() => document.visibilityState === 'visible' && dispatch({ type: 'tick', ms: 1000 }), 1000);
    return () => clearInterval(t);
  }, [state.screen]);

  const systemReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = state.settings.reducedMotion || systemReduced;

  // The last lock opened: the room stays a moment so she sees the front door swing open.
  const [, wake] = useReducer((n: number) => n + 1, 0);
  const lastScreen = useRef(state.screen);
  const openUntil = useRef(0);
  if (state.screen === 'escaped' && lastScreen.current === 'room') openUntil.current = Date.now() + (reduced ? 400 : DOOR_OPEN_MS);
  lastScreen.current = state.screen;
  const doorOpening = state.screen === 'escaped' && Date.now() < openUntil.current;
  useEffect(() => {
    if (!doorOpening) return;
    const t = setTimeout(wake, openUntil.current - Date.now() + 20);
    return () => clearTimeout(t);
  }, [doorOpening]);
  const rootClass = `app ${reduced ? 'reduced-motion' : ''}`;
  const rootStyle = { '--text-scale': String(state.settings.textScale) } as Record<string, string>;

  const scene = sceneOf(state);
  if (scene && isHandMade(state.mode) && state.screen === 'room')
    return (
      <main class={`${rootClass} playing`} style={rootStyle}>
        <SceneGame
          key={state.mode}
          def={SCENES[state.mode]}
          s={scene.s}
          held={state.ui.selectedItem}
          message={state.ui.message}
          seq={state.ui.messageSeq}
          fx={state.ui.lastOutcome}
          reduced={reduced}
          notice={notice}
          time={formatTime(scene.ms)}
          onMove={(move) => dispatch({ type: 'scene', move })}
          onHold={(itemId) => dispatch({ type: 'select-item', itemId })}
          onMenu={() => dispatch({ type: 'to-title' })}
          onDone={() => dispatch({ type: 'scene-done' })}
        />
        <p class="turn-hint" aria-hidden="true">Turn your phone sideways for a bigger room.</p>
      </main>
    );

  if (scene && isHandMade(state.mode) && state.screen === 'escaped') {
    const mode = state.mode;
    return (
      <main class={`${rootClass} escaped-screen`} style={rootStyle}>
        <div class="door-card">
          <h1>You escaped {SCENES[mode].title}</h1>
          <p>Time: {formatTime(scene.ms)}</p>
          <div class="actions column">
            <button class="primary" onClick={() => dispatch({ type: 'to-title' })}>Back to the games</button>
            <button onClick={() => dispatch({ type: 'restart-scene', mode })}>Play it again</button>
          </div>
        </div>
      </main>
    );
  }

  if (state.screen === 'title' || !state.room || !state.roomState) {
    const here = (mode: Mode): Shelved | undefined => (state.mode === mode ? state : state.shelf[mode]);
    const progress = (mode: Mode): string | null => {
      if (!isHandMade(mode)) return progressOf(here(mode));
      const at = sceneOf(state, mode);
      return at ? (at.s.won ? 'Escaped' : 'In progress') : null;
    };
    const open = (mode: Mode) => dispatch({ type: 'open-game', mode, runSeed: newSeed() });
    return (
      <main class={`${rootClass} title-screen home`} style={rootStyle}>
        <div class="tiles">
          {OFFERED.map((mode) => (
            <GameTile
              key={mode}
              mode={mode}
              title={SCENES[mode].title}
              blurb={BLURBS[mode]}
              progress={progress(mode)}
              onOpen={() => open(mode)}
              onRestart={progress(mode) ? () => dispatch({ type: 'restart-scene', mode }) : null}
            />
          ))}
          {/* Infinite is set aside for now: its code and any run in progress are kept. */}
          {SHOW_INFINITE && <GameTile
            mode="infinite"
            title="Infinite"
            blurb="A new room every time, as many as you like."
            progress={progress('infinite')}
            onOpen={() => open('infinite')}
            onRestart={progress('infinite') ? () => dispatch({ type: 'new-run', runSeed: newSeed() }) : null}
          />}
        </div>
        {notice && <p class="notice">{notice}</p>}
      </main>
    );
  }

  const { room, roomState: rs } = state;

  if (state.screen === 'escaped' && !doorOpening) {
    return (
      <main class={`${rootClass} escaped-screen`} style={rootStyle}>
        <div class="door-card">
          <h1>Room {room.roomNumber} escaped</h1>
          <p>Time: {formatTime(state.roomElapsedMs)}</p>
              <p class="quiet">
                {state.stats.roomsEscaped} {state.stats.roomsEscaped === 1 ? 'room' : 'rooms'} escaped this run · run seed {state.runSeed}
              </p>
              <div class="actions column">
                <button class="primary" onClick={() => dispatch({ type: 'next-room' })}>Next room</button>
                <button onClick={() => dispatch({ type: 'to-title' })}>Back to the games</button>
              </div>
        </div>
      </main>
    );
  }

  const area = room.areas.find((a) => a.id === rs.currentArea);
  let arrivedFrom: Arrival = 'none';
  const last = lastArea.current;
  if (area && last && last.id !== area.id) {
    if (area.floor !== last.floor) arrivedFrom = area.floor > last.floor ? 'below' : 'above';
    else arrivedFrom = area.column > last.column ? 'left' : 'right';
  }
  if (area) lastArea.current = { id: area.id, column: area.column, floor: area.floor };

  return (
    <main class={`${rootClass} playing`} style={rootStyle}>
      {/* The whole game is this one frame, as large as the window allows: nothing scrolls.
          The room on top, and under it a band for what she carries. */}
      <div class="game-frame">
      <div class="stage-wrap">
        <Stage state={state} rs={rs} room={room} dispatch={dispatch} arrivedFrom={arrivedFrom} reduced={reduced} />
        {!state.ui.overlay && state.ui.message && (
          <p class="frame-message" aria-live="polite" key={state.ui.messageSeq}>
            {state.ui.message}
          </p>
        )}
        <div class="frame-corner">
          <span class="timer" aria-label={`Room ${room.roomNumber}, time ${formatTime(state.roomElapsedMs)}`}>
            {formatTime(state.roomElapsedMs)}
          </span>
          <HintButton find={() => hintFor(room, rs)} changed={rs} />
          <button class="frame-button" onClick={() => dispatch({ type: 'to-title' })}>Menu</button>
        </div>
        {notice && <p class="frame-notice">{notice}</p>}
      </div>
      <div class="inventory-band">
        <Inventory room={room} rs={rs} selected={state.ui.selectedItem} onSelect={(itemId) => dispatch({ type: 'select-item', itemId })} onCombine={(a, b) => dispatch({ type: 'play', action: { type: 'combine', a, b } })} />
      </div>
      </div>
      <p class="turn-hint" aria-hidden="true">Turn your phone sideways for a bigger room.</p>
    </main>
  );
}
