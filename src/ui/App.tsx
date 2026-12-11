import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { emptyState, reduce, type GameAction, type GameState, type Mode, type Shelved } from '../core/state';
import type { Room } from '../core/types';
import { generateRoom } from '../generator/generate';
import { clockmakerHouse, HOUSE_TITLE } from '../levels/clockmaker';
import { AreaPicture } from './AreaPicture';
import { browserStorage, claimWriterLock, loadSave, SaveService } from '../save/saveService';
import { ClueText, SlidePair } from './ClueView';
import manifest from '../assets/manifest.json';
import { CloseUp } from './CloseUp';
import { ItemButtons } from './Items';
import { RoomView } from './RoomView';
import { STAGE_H, STAGE_W } from './theme';

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Each game's first screen, drawn once for the home screen's tiles. */
const PREVIEW_SEED = 7;
let previews: Record<Mode, Room> | null = null;
function previewRooms(): Record<Mode, Room> {
  previews ??= { infinite: generateRoom(PREVIEW_SEED, 1, []), house: clockmakerHouse() };
  return previews;
}

/** One game on the home screen: a picture of its first screen, its name, and where she is in it. */
function GameTile({ mode, title, blurb, progress, onOpen, onRestart }: { mode: Mode; title: string; blurb: string; progress: string | null; onOpen: () => void; onRestart: (() => void) | null }) {
  const room = previewRooms()[mode];
  return (
    <div class="game-tile">
      <button class="tile-face" onClick={onOpen} aria-label={`${title}. ${blurb}${progress ? ` ${progress}.` : ''}`}>
        <svg class="tile-picture" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} aria-hidden="true">
          <AreaPicture room={room} areaId={room.startArea} id={`tile-${mode}`} />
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

/** Where she is in a game, for its tile: null when it has not been started. */
function progressOf(g: Shelved | undefined, mode: Mode): string | null {
  if (!g?.room) return null;
  if (mode === 'house') return g.roomState?.escaped ? 'Escaped' : 'In progress';
  return g.roomState?.escaped ? `Room ${g.roomNumber} escaped` : `Room ${g.roomNumber}`;
}

function newSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return (a[0] ?? 1) % 100000;
}

function Tray({ state, dispatch }: { state: GameState; dispatch: (a: GameAction) => void }) {
  const { room, roomState: rs } = state;
  if (!room || !rs) return null;
  // Only notes she picked up. Things drawn in the room stay in the room: she has to go back and look.
  const held = room.clues.filter((c) => rs.pickedUp.includes(c.id));
  // Two glass slides held at once are laid one on the other.
  const slides = held.filter((c) => c.kind === 'slide');
  const pair = slides.length === 2 ? slides : null;
  const notes = pair ? held.filter((c) => c.kind !== 'slide') : held;
  return (
    <section class="tray" aria-label="Inventory">
      <div>
        <h3>Items</h3>
        <ItemButtons state={state} dispatch={dispatch} />
      </div>
      <div>
        <h3>Notes</h3>
        {held.length === 0 ? <p class="quiet">No notes picked up yet.</p> : (
          <ul>
            {pair?.[0] && pair[1] && <li key="pair"><SlidePair a={pair[0]} b={pair[1]} /></li>}
            {notes.map((c) => <li key={c.id}><ClueText clue={c} room={room} /></li>)}
          </ul>
        )}
      </div>
    </section>
  );
}

export function App() {
  const [state, dispatch] = useReducer(reduce, undefined, emptyState);
  const [notice, setNotice] = useState<string | null>(null);
  const save = useMemo(() => new SaveService(browserStorage()), []);
  const lastArea = useRef<{ id: string; column: number } | null>(null);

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

  // Dev builds only: ?seed=123&room=12 jumps straight to a room for puzzle testing.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const p = new URLSearchParams(location.search);
    const seed = Number(p.get('seed'));
    const room = Number(p.get('room'));
    if (seed > 0 && room > 0) dispatch({ type: 'jump', runSeed: seed, roomNumber: room });
  }, []);

  useEffect(() => {
    if (state.screen !== 'room') return;
    const t = setInterval(() => document.visibilityState === 'visible' && dispatch({ type: 'tick', ms: 1000 }), 1000);
    return () => clearInterval(t);
  }, [state.screen]);

  const systemReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = state.settings.reducedMotion || systemReduced;
  const rootClass = `app ${reduced ? 'reduced-motion' : ''}`;
  const rootStyle = { '--text-scale': String(state.settings.textScale) } as Record<string, string>;

  if (state.screen === 'title' || !state.room || !state.roomState) {
    const here = (mode: Mode): Shelved | undefined => (state.mode === mode ? state : state.shelf[mode]);
    const progress = (mode: Mode) => progressOf(here(mode), mode);
    const open = (mode: Mode) => dispatch({ type: 'open-game', mode, runSeed: newSeed() });
    return (
      <main class={`${rootClass} title-screen home`} style={rootStyle}>
        <h1 class="home-title">Escape rooms</h1>
        <div class="tiles">
          <GameTile
            mode="house"
            title={HOUSE_TITLE}
            blurb="One house, three rooms. About ten minutes."
            progress={progress('house')}
            onOpen={() => open('house')}
            onRestart={progress('house') ? () => dispatch({ type: 'restart-house' }) : null}
          />
          <GameTile
            mode="infinite"
            title="Infinite"
            blurb="A new room every time, as many as you like."
            progress={progress('infinite')}
            onOpen={() => open('infinite')}
            onRestart={progress('infinite') ? () => dispatch({ type: 'new-run', runSeed: newSeed() }) : null}
          />
        </div>
        <div class="home-settings">
          <label class="setting">
            <input
              type="checkbox"
              checked={state.settings.reducedMotion}
              onChange={(e) => dispatch({ type: 'settings', settings: { reducedMotion: e.currentTarget.checked } })}
            />
            Reduce motion
          </label>
          <label class="setting">
            Text size
            <select
              value={String(state.settings.textScale)}
              onChange={(e) => dispatch({ type: 'settings', settings: { textScale: Number(e.currentTarget.value) } })}
            >
              <option value="1">Normal</option>
              <option value="1.2">Large</option>
              <option value="1.4">Larger</option>
            </select>
          </label>
        </div>
        {notice && <p class="notice">{notice}</p>}
        <p class="credits quiet">
          {manifest.assets.map((m) => (
            <span key={m.name}>
              <a href={m.creditUrl} target="_blank" rel="noopener noreferrer">{m.credit}</a> ({m.license}).{' '}
            </span>
          ))}
        </p>
      </main>
    );
  }

  const { room, roomState: rs } = state;
  const house = state.mode === 'house';

  if (state.screen === 'escaped') {
    return (
      <main class={`${rootClass} escaped-screen`} style={rootStyle}>
        <div class="door-card">
          {house ? <h1>You escaped {HOUSE_TITLE}</h1> : <h1>Room {room.roomNumber} escaped</h1>}
          <p>Time: {formatTime(state.roomElapsedMs)}</p>
          {house ? (
            <div class="actions column">
              <button class="primary" onClick={() => dispatch({ type: 'to-title' })}>Back to the games</button>
              <button onClick={() => dispatch({ type: 'restart-house' })}>Play it again</button>
            </div>
          ) : (
            <>
              <p class="quiet">
                {state.stats.roomsEscaped} {state.stats.roomsEscaped === 1 ? 'room' : 'rooms'} escaped this run · run seed {state.runSeed}
              </p>
              <div class="actions column">
                <button class="primary" onClick={() => dispatch({ type: 'next-room' })}>Next room</button>
                <button onClick={() => dispatch({ type: 'to-title' })}>Back to the games</button>
              </div>
            </>
          )}
        </div>
      </main>
    );
  }

  const area = room.areas.find((a) => a.id === rs.currentArea);
  let arrivedFrom = 0;
  if (area && lastArea.current && lastArea.current.id !== area.id) arrivedFrom = area.column > lastArea.current.column ? -1 : 1;
  if (area) lastArea.current = { id: area.id, column: area.column };

  return (
    <main class={`${rootClass} playing`} style={rootStyle}>
      <header class="hud">
        <button class="quiet-button" onClick={() => dispatch({ type: 'to-title' })}>Menu</button>
        <span class="room-label">{house ? HOUSE_TITLE : `Room ${room.roomNumber}`}</span>
        <span class="timer" aria-label="Time in this room">{formatTime(state.roomElapsedMs)}</span>
      </header>
      <div class="stage-wrap">
        <RoomView room={room} rs={rs} dispatch={dispatch} arrivedFrom={arrivedFrom} />
        {/* Looking closer happens in the same frame: the room zooms in on what she clicked. */}
        <CloseUp state={state} dispatch={dispatch} />
      </div>
      {!state.ui.overlay && <p class="message room-message" aria-live="polite">{state.ui.message}</p>}
      <Tray state={state} dispatch={dispatch} />
      {notice && <p class="notice">{notice}</p>}
    </main>
  );
}
