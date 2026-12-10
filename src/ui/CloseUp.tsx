// Close-up view: clicking an object zooms in on it, and everything is done by
// touching what you see. Pull a drawer, pick up what is inside, choose a key
// for a keyhole, lift a crooked painting, push furniture with drag marks
// beside it, pull off a loose handle. Nothing is labelled with instructions.

import { useEffect, useState } from 'preact/hooks';
import { colorDef } from '../core/markers';
import { locksOn, objectById, partKey, type PlayAction } from '../core/play';
import type { GameAction, GameState } from '../core/state';
import type { CodeLock, Lock, ObjectKind, Room, RoomObject } from '../core/types';
import { artStateFor, doorFixture, lookOf, variantFor } from './artState';
import { Backdrop, schemeFor } from './Backdrop';
import { ClueSvg } from './ClueView';
import { fitRect, pieceFor, WALKWAY_DOOR } from './glitchArt';
import { ItemButtons } from './Items';
import { ClockIcon, MotifIcon } from './Locks';
import { Doorway, lockPoint, loosePoint, ObjectArt, partBoxes, plaqueFor, SHAPES, type Box } from './ObjectArt';
import { pickupSpots } from './pickups';
import { PropArt, PROP_W } from './Props';
import { ItemArt, NoteArt } from './Things';

const W = 1000;
const H = 620;
const FLOOR = 560;

interface Props {
  state: GameState;
  dispatch: (a: GameAction) => void;
}

const DESCRIPTIONS: Record<ObjectKind, string> = {
  'exit-door': 'A heavy wooden door. The way out.',
  cabinet: 'A wooden cabinet with two doors.',
  desk: 'A desk with deep drawers.',
  locker: 'A tall mahogany cabinet.',
  safe: 'A mahogany strongbox.',
  toolbox: 'A small white cupboard.',
  painting: 'A small framed painting.',
  poster: 'A notice, curling at the corners.',
  clock: 'A wall clock. It stopped long ago and nobody wound it again.',
  whiteboard: 'A chalk board.',
  plant: 'A vase of pale roses.',
  bookshelf: 'A bookcase.',
  crate: 'An old barrel with a wooden lid.',
  'specimen-tank': 'A cast-iron wood stove, long gone cold.',
  workbench: 'A small side table with one drawer.',
  'filing-cabinet': 'A tall white cabinet.',
  'wall-shelf': 'A wooden shelf on the wall.',
  'wall-panel': 'A steel cabinet fixed to the wall.',
};

/** Heavy furniture can be pushed; only pieces with drag marks actually move. */
const PUSHABLE: ObjectKind[] = ['bookshelf', 'desk', 'cabinet', 'locker', 'filing-cabinet', 'specimen-tank', 'workbench'];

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
function fitBox(kind: ObjectKind, maxW: number, maxH: number): Box {
  const s = SHAPES[kind];
  const k = Math.min(maxW / s.w, maxH / Math.max(s.h, 60));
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
  const s = lock.scheme;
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
        {s.type === 'clock' && (
          <svg width="34" height="34" viewBox="0 0 34 34" role="img" aria-label="A small clock is engraved on the keypad">
            <ClockIcon x={17} y={17} r={14} />
          </svg>
        )}
        {Array.from({ length: lock.code.length }, (_, slot) => (
          <div class="slot" key={slot}>
            {s.type === 'count' &&
              (() => {
                const c = colorDef(s.colors.at(slot) ?? 'red');
                return (
                  <span class="glyph" style={{ color: c.hex }} aria-label={c.name}>
                    {c.glyph}
                  </span>
                );
              })()}
            {s.type === 'picture' && (
              <svg width="26" height="26" viewBox="0 0 26 26" role="img" aria-label={s.motifs.at(slot)}>
                <MotifIcon motif={s.motifs.at(slot) ?? 'sun'} x={13} y={13} r={10} />
              </svg>
            )}
            {s.type === 'clock' && <span class="glyph">&nbsp;</span>}
            <span class="slot-digit">{digits.charAt(slot) || '–'}</span>
          </div>
        ))}
      </div>
      <div class="keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
          <button key={d} onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button onClick={() => setDigits((c) => c.slice(0, -1))}>Delete</button>
        <button onClick={onClose}>Step back</button>
        <button class="wide primary" disabled={digits.length !== lock.code.length} onClick={submit}>
          Enter
        </button>
      </div>
    </div>
  );
}

/** Choosing which key to try: the keys are drawn, so their bows can be compared with the lock plate. */
function KeyPicker({ room, state, lock, play, onClose }: { room: Room; state: GameState; lock: Lock; play: (a: PlayAction) => void; onClose: () => void }) {
  const keys = room.items.filter((i) => i.kind === 'key' && state.roomState?.inventory.includes(i.id));
  return (
    <div class="key-picker">
      <span class="quiet">Try which key?</span>
      {keys.map((k) => (
        <button key={k.id} class="key-choice" aria-label={`Try the ${k.name}`} onClick={() => play({ type: 'use-item', lockId: lock.id, itemId: k.id })}>
          <svg width="96" height="44" viewBox="-48 -22 96 44" aria-hidden="true">
            <ItemArt item={k} x={0} y={0} s={1} />
          </svg>
        </button>
      ))}
      <button onClick={onClose}>Step back</button>
    </div>
  );
}

function Pickups({ room, spots, play, shift }: { room: Room; spots: { id: string; x: number; y: number }[]; play: (a: PlayAction) => void; shift: number }) {
  return (
    <>
      {spots.map((sp) => {
        const item = room.items.find((i) => i.id === sp.id);
        const clue = room.clues.find((c) => c.id === sp.id);
        const x = sp.x + shift;
        return (
          <g key={sp.id} {...hot(item ? `Take the ${item.name}` : 'Take the card', () => play({ type: 'take', contentId: sp.id }))}>
            <rect x={x - 70} y={sp.y - 45} width="140" height="90" fill="transparent" />
            {item ? <ItemArt item={item} x={x} y={sp.y} s={1.2} /> : clue ? <NoteArt clue={clue} x={x} y={sp.y} s={1.2} /> : null}
          </g>
        );
      })}
    </>
  );
}

/** The number in a painting's corner, readable only up close. */
function PaintingNumber({ room, o, b, lifted }: { room: Room; o: RoomObject; b: Box; lifted: boolean }) {
  const card = o.surface.map((id) => room.clues.find((c) => c.id === id)).find((c) => c?.kind === 'card');
  if (!card || lifted) return null;
  const p = plaqueFor(o.kind, b);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return (
    <g transform={o.tilt ? `rotate(5 ${cx} ${cy})` : undefined}>
      <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="#F6F0DE" stroke="#4A3410" stroke-width="2" />
      <ClueSvg clue={card} x={p.x + p.w / 2} y={p.y + p.h * 0.78} size={p.h * 0.75} />
    </g>
  );
}

function Notice({ room, o, b }: { room: Room; o: RoomObject; b: Box }) {
  const texts = o.surface.flatMap((id) => {
    const c = room.clues.find((x) => x.id === id);
    return c?.kind === 'herring' ? [c] : [];
  });
  const board = o.kind === 'whiteboard';
  return (
    <g>
      {texts.map((c, i) => (
        <text key={c.id} x={b.x + b.w / 2} y={b.y + b.h * 0.42 + i * 40} text-anchor="middle" font-size="34" font-family="'Segoe Print', 'Bradley Hand', cursive" fill={board ? '#E6EADF' : '#3A2E1E'}>
          {c.text}
        </text>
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
  const [picker, setPicker] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dispatch({ type: 'close-overlay' });
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);
  useEffect(() => setHint(null), [ui.messageSeq]);
  // Each close-up starts fresh: a keypad or key choice never follows you to the next object.
  const overlayKey = !ui.overlay ? '' : ui.overlay.kind === 'object' ? ui.overlay.objectId : ui.overlay.kind === 'connector' ? ui.overlay.connectorId : 'map';
  useEffect(() => {
    setKeypad(null);
    setPicker(null);
    setHint(null);
  }, [overlayKey]);
  if (!room || !rs || !ui.overlay || ui.overlay.kind === 'map') return null;

  const play = (action: PlayAction) => {
    setPicker(null);
    dispatch({ type: 'play', action });
  };

  /**
   * One click on a lock: a keypad opens for typing; a keyhole or padlock asks
   * which key to try; screws, nails and an empty handle socket take the tool
   * you carry, if you have the right one.
   */
  const useLock = (lock: Lock) => {
    if (rs.openedLocks.includes(lock.id)) return;
    if (lock.kind === 'code') {
      setKeypad(lock.id);
      return;
    }
    if (lock.fixture === 'keyhole' || lock.fixture === 'padlock') {
      const keys = room.items.filter((i) => i.kind === 'key' && rs.inventory.includes(i.id));
      if (!keys.length) setHint('Locked. It needs a key.');
      else setPicker(lock.id);
      return;
    }
    const tool = rs.inventory.find((id) => id === lock.itemId);
    if (tool) {
      play({ type: 'use-item', lockId: lock.id, itemId: tool });
      return;
    }
    setHint(lock.fixture === 'screws' ? 'Four screws hold it shut.' : lock.fixture === 'nails' ? 'The lid is nailed down.' : 'The latch has no handle. A bare spindle sticks out where one should turn it.');
  };

  let title = '';
  let caption = '';
  const layers: preact.ComponentChildren[] = [];
  let hereLocks: Lock[] = [];

  if (ui.overlay.kind === 'connector') {
    const id = ui.overlay.connectorId;
    const c = room.connectors.find((x) => x.id === id);
    if (!c) return null;
    const otherId = c.from === rs.currentArea ? c.to : c.from;
    const here = room.areas.find((a) => a.id === rs.currentArea);
    const there = room.areas.find((a) => a.id === otherId);
    const right = (there?.column ?? 0) > (here?.column ?? 0);
    const lock = c.lockId ? room.locks.find((l) => l.id === c.lockId) : undefined;
    const open = !lock || rs.openedLocks.includes(lock.id);
    hereLocks = lock ? [lock] : [];
    title = 'Door';
    caption = open ? 'The door stands open.' : 'A closed door.';
    const b: Box = { x: 340, y: 50, w: 320, h: FLOOR - 50 };
    layers.push(
      <g key="door" {...hot(open ? 'Go through the door' : 'Closed door', () => (open ? play({ type: 'move', areaId: otherId }) : lock ? useLock(lock) : undefined))}>
        <Doorway piece={WALKWAY_DOOR} b={b} open={open} right={right} fixture={doorFixture(room, c.lockId)} />
      </g>,
    );
  } else {
    const o = objectById(room, ui.overlay.objectId);
    if (!o) return null;
    title = o.name.charAt(0).toUpperCase() + o.name.slice(1);
    caption = DESCRIPTIONS[o.kind];
    const locks = locksOn(room, o);
    hereLocks = locks;
    const art = artStateFor(room, rs, o);
    const v = variantFor(room, o);
    const b = fitBox(o.kind, o.kind === 'wall-shelf' ? 700 : 560, o.kind === 'wall-shelf' ? 40 : o.kind === 'painting' ? 300 : 460);
    const moved = rs.moved.includes(o.id);
    const piece = pieceFor(o.kind, v);
    const pr = piece ? fitRect(piece, b) : b;
    // Furniture slid aside: the hiding place is where it stood; the furniture sits to the right.
    const shiftX = moved && o.scuff ? pr.w * 0.55 : 0;

    layers.push(<ObjectArt key="art" kind={o.kind} box={b} {...art} />);
    layers.push(
      <g key="props" transform={`translate(${shiftX} 0)`}>
        <PropsOn room={room} o={o} b={b} line={o.kind === 'wall-shelf' ? b.y + b.h * 0.62 : b.y} />
      </g>,
    );
    if (o.kind === 'painting') {
      layers.push(<PaintingNumber key="num" room={room} o={o} b={b} lifted={moved} />);
      if (!moved) {
        layers.push(
          <g key="lift" {...hot('Lift the painting', () => play({ type: 'reveal', objectId: o.id }))}>
            <rect x={b.x - 20} y={b.y - 20} width={b.w + 40} height={b.h + 40} fill="transparent" />
          </g>,
        );
      }
    } else if (o.kind === 'poster' || o.kind === 'whiteboard') {
      layers.push(<Notice key="notice" room={room} o={o} b={b} />);
    }
    // Containers: clicking anywhere tries its lock, or opens it.
    if (o.container && !art.open) {
      const lock = locks[0];
      layers.push(
        <g key="open" {...hot(`Open the ${o.name}`, () => (lock && !rs.openedLocks.includes(lock.id) ? useLock(lock) : play({ type: 'open', objectId: o.id })))}>
          <rect x={pr.x} y={pr.y} width={pr.w} height={pr.h} fill="transparent" />
        </g>,
      );
    }
    // Exit door: each lock is its own target, where it is drawn.
    if (o.kind === 'exit-door') {
      const left = locks.filter((l) => !rs.openedLocks.includes(l.id)).length;
      caption = `A heavy wooden door with ${locks.length} locks. ${left === 0 ? 'All open.' : `${left} still locked.`}`;
      locks.forEach((l, i) => {
        const x = pr.x + pr.w * (i % 2 ? 0.66 : 0.38);
        const y = pr.y + pr.h * (0.3 + Math.floor(i / 2) * 0.26);
        layers.push(
          <g key={`x${l.id}`} {...hot(lookOf(l) === 'keypad' ? 'Keypad' : 'Lock', () => useLock(l))}>
            <rect x={x - 55} y={y - 60} width="110" height="120" fill="transparent" />
          </g>,
        );
      });
    }
    // Searching: drawers one at a time; shelves and the vase in one go.
    if (o.searchable) {
      const parts = partBoxes(o.kind, b, o.parts, v);
      const drawers = o.kind === 'desk' || o.kind === 'workbench';
      if (drawers) {
        parts.forEach((pb, p) => {
          if (rs.searched.includes(partKey(o.id, p))) return;
          layers.push(
            <g key={`d${p}`} {...hot(`Open drawer ${p + 1}`, () => play({ type: 'search', objectId: o.id, part: p }))}>
              <rect x={pb.x + shiftX - 10} y={pb.y - 10} width={pb.w + 20} height={pb.h + 20} fill="transparent" />
            </g>,
          );
        });
      } else if (parts.some((_, p) => !rs.searched.includes(partKey(o.id, p)))) {
        layers.push(
          <g key="search" {...hot(o.kind === 'bookshelf' ? 'Search the shelves' : 'Look in the vase', () => play({ type: 'search', objectId: o.id }))}>
            <rect x={pr.x + shiftX + pr.w * 0.15} y={pr.y} width={pr.w * 0.7} height={pr.h} fill="transparent" />
          </g>,
        );
      }
    }
    // Heavy furniture can be pushed from its sides; only pieces with drag marks move.
    if (PUSHABLE.includes(o.kind) && !moved) {
      layers.push(
        <g key="push" {...hot(`Push the ${o.name}`, () => play({ type: 'reveal', objectId: o.id }))}>
          <rect x={pr.x - 40} y={pr.y} width={pr.w * 0.15 + 40} height={pr.h} fill="transparent" />
          <rect x={pr.x + pr.w * 0.85} y={pr.y} width={pr.w * 0.15 + 40} height={pr.h} fill="transparent" />
        </g>,
      );
    }
    // Locks are drawn on the furniture; their own targets sit on top so they win.
    if (o.container && !art.open && locks[0]) {
      const lock = locks[0];
      const p = lockPoint(o.kind, b, v);
      layers.push(
        <g key="lock" {...hot(lookOf(lock) === 'keypad' ? 'Keypad' : 'Lock', () => useLock(lock))}>
          <rect x={p.x - 60} y={p.y - 70} width="120" height="140" fill="transparent" />
        </g>,
      );
    }
    // A loose handle sticking out: pull it off.
    if (art.loose && o.loose?.[0]) {
      const p = loosePoint(o.kind, b, v);
      const id = o.loose[0].id;
      layers.push(
        <g key="loose" {...hot('Pull off the loose handle', () => play({ type: 'take', contentId: id }))}>
          <rect x={p.x + shiftX - 50} y={p.y - 45} width="100" height="90" fill="transparent" />
        </g>,
      );
    }
    layers.push(<Pickups key="pick" room={room} spots={pickupSpots(room, rs, o, b)} play={play} shift={0} />);
    if (o.tilt && !moved) caption = 'A small framed painting. It hangs a little crooked.';
    if (o.scuff && !moved) caption += ' There are drag marks on the floor beside it.';
    if (room.props.some((p) => p.holderId === o.id)) caption += ' A few bottles and jars stand on it.';
  }

  const keypadLock = keypad ? hereLocks.find((l): l is CodeLock => l.id === keypad && l.kind === 'code' && !rs.openedLocks.includes(l.id)) : undefined;
  const pickerLock = picker ? hereLocks.find((l) => l.id === picker && !rs.openedLocks.includes(l.id)) : undefined;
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
          <Backdrop id="close" scheme={schemeFor(room.roomNumber, room.areas.find((a) => a.id === rs.currentArea)?.column ?? 0)} x={-W} w={W * 3} floorY={FLOOR} h={H} k={1.4} />
          {layers}
        </svg>
        <p class="caption">{caption}</p>
        <div class="closeup-items">
          <span class="quiet">Your items:</span>
          <ItemButtons state={state} dispatch={dispatch} />
        </div>
        {keypadLock && <KeypadPanel lock={keypadLock} dispatch={dispatch} seq={ui.lastOutcome === 'wrong' ? ui.messageSeq : 0} onClose={() => setKeypad(null)} />}
        {pickerLock && <KeyPicker room={room} state={state} lock={pickerLock} play={play} onClose={() => setPicker(null)} />}
        <p class="message" aria-live="polite">{hint ?? ui.message}</p>
      </div>
    </div>
  );
}
