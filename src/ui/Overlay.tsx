import { useEffect, useRef, useState } from 'preact/hooks';
import { colorDef } from '../core/markers';
import { lockById, objectById } from '../core/play';
import { lockForOverlay, type GameAction, type GameState } from '../core/state';
import type { CodeLock, KeyLock, ObjectKind, Room, RoomObject } from '../core/types';
import { ClueText } from './ClueView';
import { LAB } from './theme';

interface Props {
  state: GameState;
  dispatch: (a: GameAction) => void;
}

const DESCRIPTIONS: Record<ObjectKind, string> = {
  'exit-door': 'A heavy steel door. The way out.',
  cabinet: 'A steel cabinet with two doors.',
  desk: 'A metal desk with a single drawer.',
  locker: 'A narrow staff locker, dented at the bottom.',
  safe: 'A squat floor safe.',
  toolbox: 'A tin toolbox with a stiff clasp.',
  painting: 'A framed landscape: hills and a pale sky.',
  poster: 'A safety poster, curling at the corners.',
  clock: 'A wall clock. It stopped some time ago.',
  whiteboard: 'A whiteboard, wiped but not quite clean.',
  plant: 'A potted plant that has seen better days.',
  bookshelf: 'Shelves of binders and lab manuals.',
  crate: 'A wooden shipping crate.',
  'specimen-tank': 'A tall specimen tank. Something pale floats inside.',
  workbench: 'A workbench scarred with burns and scratches.',
  'filing-cabinet': 'A filing cabinet with four drawers.',
  'wall-shelf': 'A narrow shelf bolted to the wall.',
};

function describe(room: Room, o: RoomObject): string {
  let text = DESCRIPTIONS[o.kind];
  if (room.props.some((p) => p.holderId === o.id)) text += ' A few containers stand on top.';
  return text;
}

function Keypad({ lock, dispatch, seq }: { lock: CodeLock; dispatch: (a: GameAction) => void; seq: number }) {
  const [digits, setDigits] = useState<string>('');
  // Clear the entry after a wrong attempt.
  useEffect(() => setDigits(''), [seq]);
  const press = (d: string) => setDigits((cur) => (cur.length < lock.code.length ? cur + d : cur));
  const submit = () => {
    if (digits.length === lock.code.length) dispatch({ type: 'play', action: { type: 'enter-code', lockId: lock.id, code: digits } });
  };
  const scheme = lock.scheme;
  return (
    <div
      class="keypad"
      onKeyDown={(e) => {
        // preventDefault stops a focused digit button from also being "clicked".
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          press(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          setDigits((c) => c.slice(0, -1));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          submit();
        }
      }}
    >
      <p class="quiet">{scheme.type === 'count' ? 'A keypad with colored buttons above each digit.' : `A keypad. It takes ${lock.code.length} digits.`}</p>
      <div class="slots" aria-label="Code entered so far">
        {Array.from({ length: lock.code.length }, (_, slot) => {
          const color = scheme.type === 'count' ? colorDef(scheme.colors.at(slot) ?? 'red') : null;
          return (
            <div class="slot" key={slot}>
              {color ? (
                <>
                  <span class="glyph" style={{ color: color.hex }} aria-hidden="true">{color.glyph}</span>
                  <span class="marker-name">{color.name}</span>
                </>
              ) : (
                <span class="marker-name" style={{ color: LAB.mid }}>{slot + 1}</span>
              )}
              <span class="slot-digit">{digits.charAt(slot) || '–'}</span>
            </div>
          );
        })}
      </div>
      <div class="keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
          <button key={d} onClick={() => press(d)}>{d}</button>
        ))}
        <button class="wide" onClick={() => setDigits((c) => c.slice(0, -1))}>Delete</button>
        <button class="wide primary" disabled={digits.length !== lock.code.length} onClick={submit}>Enter</button>
      </div>
    </div>
  );
}

function KeyPanel({ lock, state, dispatch }: { lock: KeyLock; state: GameState; dispatch: (a: GameAction) => void }) {
  const room = state.room;
  const rs = state.roomState;
  if (!room || !rs) return null;
  const keys = room.items.filter((i) => rs.inventory.includes(i.id));
  return (
    <div class="key-panel">
      <p>A keyhole.</p>
      {keys.length === 0 ? (
        <p class="quiet">You don't have a key that might fit.</p>
      ) : (
        <div class="actions">
          {keys.map((k) => (
            <button key={k.id} onClick={() => dispatch({ type: 'play', action: { type: 'use-key', lockId: lock.id, itemId: k.id } })}>
              Try the {k.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Overlay({ state, dispatch }: Props) {
  const { room, roomState: rs, ui } = state;
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dispatch({ type: 'close-overlay' });
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);
  if (!room || !rs || !ui.overlay || ui.overlay.kind === 'map') return null;

  const lockId = lockForOverlay(state);
  const lock = lockId ? lockById(room, lockId) : undefined;
  const lockOpen = !lock || rs.openedLocks.includes(lock.id);

  let title = '';
  let body: preact.ComponentChildren = null;
  if (ui.overlay.kind === 'object') {
    const o = objectById(room, ui.overlay.objectId);
    if (!o) return null;
    title = o.name.charAt(0).toUpperCase() + o.name.slice(1);
    const clues = o.surface.map((id) => room.clues.find((c) => c.id === id)).filter((c) => !!c);
    const searched = rs.searched.includes(o.id);
    const opened = rs.openedContainers.includes(o.id);
    body = (
      <>
        <p>{describe(room, o)}</p>
        {clues.map((c) => (
          <div key={c.id} class="surface">
            <p class="quiet">{c.kind === 'digit' ? 'A number is painted small in the corner:' : c.kind === 'legend' ? 'Written on it:' : 'Written on it:'}</p>
            <p class="big-clue"><ClueText clue={c} room={room} /></p>
          </div>
        ))}
        <div class="actions">
          {o.searchable && (
            <button disabled={searched} onClick={() => dispatch({ type: 'play', action: { type: 'search', objectId: o.id } })}>
              {searched ? 'Searched' : `Search the ${o.name}`}
            </button>
          )}
          {o.container && lockOpen && (
            <button disabled={opened} onClick={() => dispatch({ type: 'play', action: { type: 'open', objectId: o.id } })}>
              {opened ? 'Opened' : `Open the ${o.name}`}
            </button>
          )}
        </div>
      </>
    );
  } else if (ui.overlay.kind === 'connector') {
    const id = ui.overlay.connectorId;
    const c = room.connectors.find((x) => x.id === id);
    if (!c) return null;
    const otherId = c.from === rs.currentArea ? c.to : c.from;
    const other = room.areas.find((a) => a.id === otherId);
    title = `Door to the ${other?.name.toLowerCase() ?? 'next area'}`;
    body = lockOpen ? (
      <div class="actions">
        <button onClick={() => dispatch({ type: 'play', action: { type: 'move', areaId: otherId } })}>Go through</button>
      </div>
    ) : null;
  }

  const shake = ui.lastOutcome === 'wrong' && !state.settings.reducedMotion ? `shake-${ui.messageSeq % 2}` : '';

  return (
    <div class="overlay-scrim" onClick={(e) => e.target === e.currentTarget && dispatch({ type: 'close-overlay' })}>
      <div class={`overlay ${shake}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button ref={close} class="close" aria-label="Close" onClick={() => dispatch({ type: 'close-overlay' })}>
            Close
          </button>
        </header>
        {body}
        {lock && !lockOpen && (lock.kind === 'code'
          ? <Keypad lock={lock} dispatch={dispatch} seq={ui.lastOutcome === 'wrong' ? ui.messageSeq : 0} />
          : <KeyPanel lock={lock} state={state} dispatch={dispatch} />)}
        <p class="message" aria-live="polite">{ui.message}</p>
      </div>
    </div>
  );
}
