import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { exitsFrom, isConnectorOpen } from '../core/play';
import { emptyState, reduce, type GameState } from '../core/state';
import type { Room, RoomState } from '../core/types';
import { browserStorage, claimWriterLock, loadSave, SaveService, type LoadResult } from '../save/saveService';
import { ClueText } from './ClueView';
import { Overlay } from './Overlay';
import { RoomView } from './RoomView';

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function newSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return (a[0] ?? 1) % 100000;
}

function AreaMap({ room, rs }: { room: Room; rs: RoomState }) {
  if (room.areas.length < 2) return null;
  const areas = [...room.areas].sort((a, b) => a.column - b.column);
  return (
    <ol class="map" aria-label="Map">
      {areas.map((a, i) => {
        const visited = rs.visitedAreas.includes(a.id);
        const here = rs.currentArea === a.id;
        const link = i > 0 ? exitsFrom(room, a.id).find((e) => e.to === areas.at(i - 1)?.id) : undefined;
        const locked = link && !isConnectorOpen(rs, link.connector);
        return (
          <li key={a.id} class={`${here ? 'here' : ''} ${visited ? 'visited' : ''}`}>
            {i > 0 && <span class="link" aria-label={locked ? 'locked door' : 'open door'}>{locked ? 'locked' : '—'}</span>}
            <span class="area" aria-current={here ? 'location' : undefined}>{visited ? a.name : '?'}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Tray({ state }: { state: GameState }) {
  const { room, roomState: rs } = state;
  if (!room || !rs) return null;
  const items = room.items.filter((i) => rs.inventory.includes(i.id));
  // Only notes she picked up. Things drawn in the room stay in the room: she has to go back and look.
  const notes = room.clues.filter((c) => rs.pickedUp.includes(c.id));
  return (
    <section class="tray" aria-label="Inventory">
      <div>
        <h3>Items</h3>
        {items.length === 0 ? <p class="quiet">Nothing yet.</p> : (
          <ul>{items.map((i) => <li key={i.id} class={rs.usedItems.includes(i.id) ? 'used' : ''}>{i.name}</li>)}</ul>
        )}
      </div>
      <div>
        <h3>Notes</h3>
        {notes.length === 0 ? <p class="quiet">No notes picked up yet.</p> : (
          <ul>{notes.map((c) => <li key={c.id}><ClueText clue={c} room={room} /></li>)}</ul>
        )}
      </div>
    </section>
  );
}

export function App() {
  const [state, dispatch] = useReducer(reduce, undefined, emptyState);
  const [load, setLoad] = useState<LoadResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const save = useMemo(() => new SaveService(browserStorage()), []);
  const lastArea = useRef<{ id: string; column: number } | null>(null);

  useEffect(() => {
    const storage = browserStorage();
    if (!storage) {
      setNotice("Progress won't be saved in this window.");
      setLoad({ status: 'none' });
    } else {
      const res = loadSave(storage);
      setLoad(res);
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
    const saved = load && (load.status === 'ok' || load.status === 'restored-backup') ? load.state : null;
    const canContinue = state.room !== null || saved !== null;
    return (
      <main class={`${rootClass} title-screen`} style={rootStyle}>
        <div class="door-card">
          <h1>Infinite Escape</h1>
          <p class="quiet">Every room is new. Every room can be solved.</p>
          <div class="actions column">
            {canContinue && (
              <button
                class="primary"
                onClick={() => {
                  if (state.room) dispatch({ type: 'load', state: { ...state, screen: state.roomState?.escaped ? 'escaped' : 'room' } });
                  else if (saved) dispatch({ type: 'load', state: saved });
                }}
              >
                Continue{saved && !state.room ? ` (room ${saved.roomNumber})` : ''}
              </button>
            )}
            <button class={canContinue ? '' : 'primary'} onClick={() => dispatch({ type: 'new-run', runSeed: newSeed() })}>
              New run
            </button>
          </div>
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
          {notice && <p class="notice">{notice}</p>}
        </div>
      </main>
    );
  }

  const { room, roomState: rs } = state;

  if (state.screen === 'escaped') {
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
            <button onClick={() => dispatch({ type: 'to-title' })}>Title screen</button>
          </div>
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
        <span class="room-label">Room {room.roomNumber}</span>
        <AreaMap room={room} rs={rs} />
        <span class="timer" aria-label="Time in this room">{formatTime(state.roomElapsedMs)}</span>
      </header>
      <div class="stage-wrap">
        <RoomView room={room} rs={rs} dispatch={dispatch} arrivedFrom={arrivedFrom} />
      </div>
      {!state.ui.overlay && <p class="message room-message" aria-live="polite">{state.ui.message}</p>}
      <Tray state={state} />
      {notice && <p class="notice">{notice}</p>}
      <Overlay state={state} dispatch={dispatch} />
    </main>
  );
}
