// Close-up view: clicking an object zooms in on it, and everything is done by
// touching what you see. Pull a drawer, pick up the key inside, try a key on
// the keyhole, read what is scratched into the desk, count bottles on a shelf.
// There are no "Search" or "Open" buttons.

import { useEffect, useState } from 'preact/hooks';
import { colorDef } from '../core/markers';
import { holderOf, locksOn, objectById, partKey } from '../core/play';
import type { GameAction, GameState } from '../core/state';
import type { Clue, CodeLock, Lock, ObjectKind, Room, RoomObject, RoomState } from '../core/types';
import { ClueSvg } from './ClueView';
import { Keyhole, Keypad as KeypadArt, ObjectArt, Padlock, SHAPES, type Box } from './ObjectArt';
import { PropArt, PROP_W } from './Props';
import { ItemButtons } from './Items';
import { ItemArt, NoteArt } from './Things';
import { LAB } from './theme';

const W = 1000;
const H = 620;
const FLOOR = 560;

interface Props {
  state: GameState;
  dispatch: (a: GameAction) => void;
}

const DESCRIPTIONS: Record<ObjectKind, string> = {
  'exit-door': 'A heavy steel door. The way out.',
  cabinet: 'A steel cabinet with two doors.',
  desk: 'A metal desk with a stack of drawers.',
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
  'filing-cabinet': 'A filing cabinet.',
  'wall-shelf': 'A narrow shelf bolted to the wall.',
  'wall-panel': 'A ventilation panel set into the wall.',
};

function hot(label: string, onClick: () => void) {
  return {
    class: 'hotspot',
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': label,
    onClick: (e: MouseEvent) => {
      e.stopPropagation();
      onClick();
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick();
      }
    },
  };
}

/** Fits an object's room proportions into the close-up frame. */
function fitBox(kind: ObjectKind, maxW: number, maxH: number, scale = 1): Box {
  const s = SHAPES[kind];
  const k = Math.min(maxW / s.w, maxH / Math.max(s.h, 60)) * scale;
  const w = s.w * k;
  const h = Math.max(s.h, kind === 'wall-shelf' ? 24 : s.h) * k;
  const y = s.wall ? (H - h) / 2 - 20 : FLOOR - h;
  return { x: (W - w) / 2, y, w, h };
}

function KeypadPanel({ lock, dispatch, seq, onClose }: { lock: CodeLock; dispatch: (a: GameAction) => void; seq: number; onClose: () => void }) {
  const [digits, setDigits] = useState('');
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
                <span class="marker-name">&nbsp;</span>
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
        <button onClick={() => setDigits((c) => c.slice(0, -1))}>Delete</button>
        <button onClick={onClose}>Step back</button>
        <button class="wide primary" disabled={digits.length !== lock.code.length} onClick={submit}>Enter</button>
      </div>
    </div>
  );
}

/** What she could pick up from this object (and this part), drawn where it lies. */
function Pickups({ room, rs, o, part, x, y, w, dispatch }: { room: Room; rs: RoomState; o: RoomObject; part?: number; x: number; y: number; w: number; dispatch: (a: GameAction) => void }) {
  const ids = rs.revealed.filter((id) => {
    if (holderOf(room, id)?.id !== o.id) return false;
    if (part === undefined) return !o.hidden.some((h) => h.content.id === id);
    return o.hidden.some((h) => h.content.id === id && h.part === part);
  });
  if (!ids.length) return null;
  const step = w / (ids.length + 1);
  return (
    <>
      {ids.map((id, i) => {
        const item = room.items.find((it) => it.id === id);
        const clue = room.clues.find((c) => c.id === id);
        const cx = x + step * (i + 1);
        const label = item ? `Take the ${item.name}` : 'Take the note';
        return (
          <g key={id} {...hot(label, () => dispatch({ type: 'play', action: { type: 'take', contentId: id } }))}>
            {/* A pale patch so a dark key shows up inside a dark drawer. */}
            <rect x={cx - 70} y={y - 45} width="140" height="90" fill="transparent" />
            <rect x={cx - 52} y={y - 30} width="104" height="60" rx="10" fill={LAB.wall} stroke={LAB.dark} stroke-width="2" />
            {item ? <ItemArt item={item} x={cx} y={y} s={1.2} /> : clue ? <NoteArt clue={clue} x={cx} y={y} s={1.2} /> : null}
          </g>
        );
      })}
    </>
  );
}

/** A lock fixture drawn large; clicking it is how she uses it. */
function Fixture({ lock, x, y, open, onUse }: { lock: Lock; x: number; y: number; open: boolean; onUse: () => void }) {
  const look = lock.kind === 'code' ? 'keypad' : lock.fixture;
  const label = open ? 'Opened lock' : look === 'keypad' ? 'Keypad' : look === 'keyhole' ? 'Keyhole' : look === 'padlock' ? 'Padlock' : look === 'screws' ? 'Screws' : 'Nailed lid';
  const art =
    look === 'keypad' ? (
      <g>
        <KeypadArt x={x} y={y} s={1.6} />
        {lock.kind === 'code' && lock.scheme.type === 'count' && (
          <g aria-hidden="true">
            {lock.scheme.colors.map((c, i) => (
              <text key={c} x={x - 30 + i * (60 / Math.max(1, lock.scheme.type === 'count' ? lock.scheme.colors.length - 1 : 1))} y={y - 54} text-anchor="middle" font-size="22" fill={colorDef(c).hex}>
                {colorDef(c).glyph}
              </text>
            ))}
          </g>
        )}
      </g>
    ) : look === 'padlock' ? (
      <Padlock x={x} y={y} s={2} />
    ) : (
      <Keyhole x={x} y={y} s={1.8} />
    );
  return (
    <g {...hot(label, onUse)}>
      <rect x={x - 85} y={y - 95} width="170" height="190" fill="transparent" />
      {look === 'screws' || look === 'nails' ? null : art}
      {open && (
        <g aria-hidden="true">
          <rect x={x - 34} y={y + 44} width="68" height="28" rx="4" fill={LAB.light} stroke={LAB.dark} stroke-width="3" />
          <text x={x} y={y + 64} text-anchor="middle" font-size="18" font-weight="700" fill={LAB.dark}>open</text>
        </g>
      )}
    </g>
  );
}

function Surface({ room, o, b }: { room: Room; o: RoomObject; b: Box }) {
  const clues = o.surface.map((id) => room.clues.find((c) => c.id === id)).filter((c): c is Clue => !!c);
  if (!clues.length) return null;
  if (o.kind === 'painting') {
    const c = clues[0];
    return c ? (
      <g>
        <rect x={b.x + b.w - 70} y={b.y + b.h - 62} width="54" height="48" fill={LAB.light} stroke={LAB.dark} stroke-width="3" />
        <ClueSvg clue={c} x={b.x + b.w - 43} y={b.y + b.h - 26} size={36} />
      </g>
    ) : null;
  }
  const carved = o.kind === 'desk' || o.kind === 'workbench';
  return (
    <g>
      {clues.map((c, i) => (
        <g key={c.id}>
          {!carved && <rect x={b.x + 20} y={b.y + 20 + i * 90} width={b.w - 40} height={c.kind === 'legend' ? b.h - 40 : 70} fill={LAB.light} />}
          <ClueSvg clue={c} x={b.x + b.w / 2} y={carved ? b.y - 24 - i * 40 : b.y + (c.kind === 'legend' ? 60 : 66) + i * 90} size={carved ? 30 : 40} />
        </g>
      ))}
    </g>
  );
}

function PropsOn({ room, o, b, line }: { room: Room; o: RoomObject; b: Box; line: number }) {
  const props = room.props.filter((p) => p.holderId === o.id);
  if (!props.length) return null;
  const scale = 1.6;
  const step = Math.min((PROP_W + 10) * scale, (b.w - 20) / props.length);
  const x0 = b.x + (b.w - step * props.length) / 2 + step / 2;
  return (
    <g>
      {props.map((p, i) => (
        <g key={p.id} transform={`translate(${x0 + i * step} ${line}) scale(${scale})`}>
          <PropArt color={p.color} x={0} y={0} />
        </g>
      ))}
    </g>
  );
}

export function CloseUp({ state, dispatch }: Props) {
  const { room, roomState: rs, ui } = state;
  const [keypad, setKeypad] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dispatch({ type: 'close-overlay' });
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);
  // A new message from the game replaces any local hint.
  useEffect(() => setHint(null), [ui.messageSeq]);
  // Each close-up starts fresh: a keypad opened on one object must never follow you to the next.
  const overlayKey = !ui.overlay ? '' : ui.overlay.kind === 'object' ? ui.overlay.objectId : ui.overlay.kind === 'connector' ? ui.overlay.connectorId : 'map';
  useEffect(() => {
    setKeypad(null);
    setHint(null);
  }, [overlayKey]);
  if (!room || !rs || !ui.overlay || ui.overlay.kind === 'map') return null;

  const play = (action: Parameters<typeof dispatch>[0] extends infer A ? (A extends { type: 'play'; action: infer P } ? P : never) : never) =>
    dispatch({ type: 'play', action });
  /**
   * One click on a lock does the obvious thing: a keypad opens for typing, and
   * a keyhole, screws or nailed lid is tried with whatever you carry that fits.
   */
  const useLock = (lock: Lock) => {
    if (rs.openedLocks.includes(lock.id)) return;
    if (lock.kind === 'code') {
      setKeypad(lock.id);
      return;
    }
    const fits = rs.inventory.find((id) => id === lock.itemId);
    if (fits) {
      play({ type: 'use-item', lockId: lock.id, itemId: fits });
      return;
    }
    const carrying = room.items.filter((i) => rs.inventory.includes(i.id));
    setHint(
      lock.fixture === 'screws'
        ? 'Four screws hold it shut. You need something to turn them.'
        : lock.fixture === 'nails'
          ? 'The lid is nailed down. You need something to pry it with.'
          : carrying.some((i) => i.kind === 'key')
            ? "None of your keys fit this lock."
            : 'Locked. It needs a key.',
    );
  };

  let title = '';
  let caption = '';
  let scene: preact.ComponentChildren = null;
  /** Locks on what this close-up shows; only these can open a keypad here. */
  let hereLocks: Lock[] = [];

  if (ui.overlay.kind === 'connector') {
    const id = ui.overlay.connectorId;
    const c = room.connectors.find((x) => x.id === id);
    if (!c) return null;
    const otherId = c.from === rs.currentArea ? c.to : c.from;
    const lock = c.lockId ? room.locks.find((l) => l.id === c.lockId) : undefined;
    const open = !lock || rs.openedLocks.includes(lock.id);
    hereLocks = lock ? [lock] : [];
    title = 'Door';
    caption = open ? 'The door is unlocked.' : 'A locked door.';
    scene = (
      <>
        <g {...hot(open ? 'Go through the door' : 'Locked door', () => (open ? play({ type: 'move', areaId: otherId }) : lock ? useLock(lock) : undefined))}>
          <rect x="330" y="40" width="340" height={FLOOR - 40} fill={open ? LAB.dark : LAB.mid} stroke={LAB.dark} stroke-width="6" />
          <circle cx="400" cy="330" r="14" fill={LAB.light} stroke={LAB.dark} stroke-width="4" />
        </g>
        {lock && <Fixture lock={lock} x={590} y={300} open={open} onUse={() => useLock(lock)} />}
      </>
    );
  } else {
    const o = objectById(room, ui.overlay.objectId);
    if (!o) return null;
    title = o.name.charAt(0).toUpperCase() + o.name.slice(1);
    caption = DESCRIPTIONS[o.kind];
    const locks = locksOn(room, o);
    hereLocks = locks;
    const opened = rs.openedContainers.includes(o.id);

    if (o.kind === 'exit-door') {
      const left = locks.filter((l) => !rs.openedLocks.includes(l.id)).length;
      caption = `A heavy steel door with ${locks.length} locks. ${left === 0 ? 'All open.' : `${left} still locked.`}`;
      scene = (
        <>
          <rect x="300" y="30" width="400" height={FLOOR - 30} fill={LAB.mid} stroke={LAB.dark} stroke-width="6" />
          <text x="500" y="90" text-anchor="middle" font-size="40" font-weight="700" fill={LAB.dark}>EXIT</text>
          {locks.map((l, i) => (
            <Fixture key={l.id} lock={l} x={i % 2 ? 600 : 400} y={190 + Math.floor(i / 2) * 170} open={rs.openedLocks.includes(l.id)} onUse={() => useLock(l)} />
          ))}
        </>
      );
    } else if (o.container) {
      const lock = locks[0];
      const b = fitBox(o.kind, 520, 460);
      const doorLabel = opened ? 'Open' : `Open the ${o.name}`;
      scene = (
        <>
          <g
            {...hot(doorLabel, () => {
              if (opened) return;
              if (lock && !rs.openedLocks.includes(lock.id)) useLock(lock);
              else play({ type: 'open', objectId: o.id });
            })}
          >
            {/* Screws and nails are drawn as part of the object; keypads and keyholes are their own fixtures. */}
            <ObjectArt kind={o.kind} box={b} open={opened} lock={lock?.kind === 'item' && (lock.fixture === 'screws' || lock.fixture === 'nails') ? lock.fixture : null} />
          </g>
          <PropsOn room={room} o={o} b={b} line={b.y} />
          {opened && <Pickups room={room} rs={rs} o={o} x={b.x + 12} y={b.y + b.h / 2} w={b.w - 24} dispatch={dispatch} />}
          {lock && !opened && (
            <Fixture
              lock={lock}
              x={lock.kind === 'item' && (lock.fixture === 'screws' || lock.fixture === 'nails') ? b.x + b.w / 2 : b.x + b.w - 50}
              y={lock.kind === 'item' && lock.fixture === 'nails' ? b.y + 20 : lock.kind === 'item' && lock.fixture === 'screws' ? b.y + b.h / 2 : b.y + b.h / 2}
              open={rs.openedLocks.includes(lock.id)}
              onUse={() => useLock(lock)}
            />
          )}
        </>
      );
    } else if (o.searchable) {
      const b = fitBox(o.kind, 560, 470);
      const parts = Array.from({ length: o.parts }, (_, p) => p);
      let partBoxes: Box[] = [];
      if (o.kind === 'desk' || o.kind === 'workbench') {
        const dw = 200;
        const top = b.y + 50;
        const dh = (b.h - 60) / o.parts;
        partBoxes = parts.map((p) => ({ x: b.x + b.w - dw - 30, y: top + p * dh, w: dw, h: dh - 8 }));
      } else if (o.kind === 'bookshelf') {
        partBoxes = parts.map((p) => ({ x: b.x + 10, y: b.y + 10 + (p * b.h) / o.parts, w: b.w - 20, h: b.h / o.parts - 20 }));
      } else {
        // The soil at the top of the pot.
        partBoxes = [{ x: b.x + b.w * 0.2, y: b.y + b.h * 0.5, w: b.w * 0.6, h: Math.max(70, b.h * 0.16) }];
      }
      const searchedAll = parts.every((p) => rs.searched.includes(partKey(o.id, p)));
      const what = o.kind === 'bookshelf' ? 'the shelves' : o.kind === 'plant' ? 'the pot' : 'the drawers';
      const drawers = o.kind === 'desk' || o.kind === 'workbench';
      scene = (
        <>
          {/* Shelves and pots are one big target. Drawers open one at a time, each a full-width target. */}
          <g {...(drawers ? {} : hot(searchedAll ? `${o.name}, searched` : `Search ${what}`, () => (searchedAll ? undefined : play({ type: 'search', objectId: o.id }))))}>
            <ObjectArt kind={o.kind} box={b} open={false} lock={null} searched={parts.map((p) => rs.searched.includes(partKey(o.id, p)))} />
            {parts.map((p) => {
              const pb = partBoxes[p] as Box;
              const done = rs.searched.includes(partKey(o.id, p));
              return (
                <g key={p}>
                  {/* Drawers show open (dark); shelves and the pot are drawn searched by the object art itself, exactly as in the room view. */}
                  {o.kind === 'desk' || o.kind === 'workbench' ? (
                    <rect x={pb.x} y={pb.y} width={pb.w} height={pb.h} fill={done ? LAB.dark : LAB.mid} stroke={LAB.dark} stroke-width="4" />
                  ) : (
                    <rect x={pb.x} y={pb.y} width={pb.w} height={pb.h} fill="transparent" />
                  )}
                  {!done && o.kind !== 'bookshelf' && o.kind !== 'plant' && <rect x={pb.x + pb.w / 2 - 24} y={pb.y + pb.h / 2 - 5} width="48" height="10" rx="5" fill={LAB.light} stroke={LAB.dark} stroke-width="3" />}
                </g>
              );
            })}
            <rect x={b.x - 20} y={b.y - 20} width={b.w + 40} height={b.h + 40} fill="transparent" />
          </g>
          {drawers &&
            parts.map((p) => {
              const pb = partBoxes[p] as Box;
              const done = rs.searched.includes(partKey(o.id, p));
              if (done) return null;
              return (
                <g key={`d${p}`} {...hot(`Open drawer ${p + 1}`, () => play({ type: 'search', objectId: o.id, part: p }))}>
                  <rect x={b.x} y={pb.y - 2} width={b.w} height={pb.h + 4} fill="transparent" />
                </g>
              );
            })}
          <PropsOn room={room} o={o} b={b} line={b.y} />
          <Surface room={room} o={o} b={b} />
          {parts.map((p) => {
            const pb = partBoxes[p] as Box;
            return rs.searched.includes(partKey(o.id, p)) ? <Pickups key={p} room={room} rs={rs} o={o} part={p} x={pb.x} y={pb.y + pb.h / 2} w={pb.w} dispatch={dispatch} /> : null;
          })}
        </>
      );
    } else {
      // Wall pieces and decor: look closely.
      const scale = o.kind === 'painting' ? (o.size ?? 100) / 130 : 1;
      const b = fitBox(o.kind, o.kind === 'wall-shelf' ? 700 : 560, o.kind === 'wall-shelf' ? 40 : 460, scale);
      scene = (
        <>
          <ObjectArt kind={o.kind} box={b} open={false} lock={null} frame={o.frame} />
          <Surface room={room} o={o} b={b} />
          <PropsOn room={room} o={o} b={b} line={b.y} />
        </>
      );
    }
    if (room.props.some((p) => p.holderId === o.id)) caption += ' Some containers stand on it.';
  }

  const keypadLock = keypad ? hereLocks.find((l): l is CodeLock => l.id === keypad && l.kind === 'code' && !rs.openedLocks.includes(l.id)) : undefined;
  const shake = ui.lastOutcome === 'wrong' && !state.settings.reducedMotion ? `shake-${ui.messageSeq % 2}` : '';

  return (
    <div class="overlay-scrim" onClick={(e) => e.target === e.currentTarget && dispatch({ type: 'close-overlay' })}>
      <div class={`overlay closeup ${shake}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button class="close" aria-label="Back to the room" onClick={() => dispatch({ type: 'close-overlay' })}>
            Back
          </button>
        </header>
        <svg class="closeup-scene" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Close-up of the ${title.toLowerCase()}`}>
          <rect x="0" y="0" width={W} height={FLOOR} fill={LAB.wall} />
          <rect x="0" y={FLOOR} width={W} height={H - FLOOR} fill={LAB.mid} />
          {scene}
        </svg>
        <p class="caption">{caption}</p>
        <div class="closeup-items">
          <span class="quiet">Your items:</span>
          <ItemButtons state={state} dispatch={dispatch} />
        </div>
        {keypadLock && <KeypadPanel lock={keypadLock} dispatch={dispatch} seq={ui.lastOutcome === 'wrong' ? ui.messageSeq : 0} onClose={() => setKeypad(null)} />}
        <p class="message" aria-live="polite">{hint ?? ui.message}</p>
      </div>
    </div>
  );
}
