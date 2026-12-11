// Close-up view: clicking an object zooms in on it, and everything is done by
// touching what you see. Pull a drawer, pick up what is inside, choose a key
// for a keyhole, lift a crooked painting, push furniture with drag marks
// beside it, pull off a loose handle. Nothing is labelled with instructions.

import { useEffect, useState } from 'preact/hooks';
import { locksOn, objectById, partKey, type PlayAction } from '../core/play';
import type { GameAction, GameState } from '../core/state';
import type { CodeLock, Lock, ObjectKind, Room, RoomObject } from '../core/types';
import { artStateFor, doorFixture, variantFor } from './artState';
import { ScenePainting } from './AreaPicture';
import { Backdrop, schemeFor } from './Backdrop';
import { ClueSvg } from './ClueView';
import { fitRect, pieceFor, WALKWAY_DOOR } from './glitchArt';
import { PuzzlePanel } from './Puzzles';
import { Doorway, lockPoint, loosePoint, ObjectArt, partBoxes, plaqueFor, shapeOf, SHAPES, type Box, type Shape } from './ObjectArt';
import { pickupSpots } from './pickups';
import { PropArt, PROP_W } from './Props';
import { Keyhole, Padlock } from './Locks';
import { slotCenter, STAGE_W } from './theme';
import { ItemArt, NoteArt } from './Things';

const W = 1000;
const H = 625; // 16:10, the same shape as the room view
const FLOOR = 530; // leaves the bottom strip for what she carries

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
function fitBox(kind: ObjectKind, maxW: number, maxH: number, shape: Shape = SHAPES[kind]): Box {
  const s = shape;
  const k = Math.min(maxW / s.w, maxH / Math.max(s.h, 60));
  const w = s.w * k;
  const h = Math.max(s.h, kind === 'wall-shelf' ? 24 : s.h) * k;
  const y = s.wall ? (H - h) / 2 - 20 : FLOOR - h;
  return { x: (W - w) / 2, y, w, h };
}


/** Choosing which key to try: the keys are drawn, so their bows can be compared with the lock plate. */
/** Looking closely at a keyhole or padlock: its shape large, and the keys she carries to try. */
function KeyPicker({ room, state, lock, play }: { room: Room; state: GameState; lock: Lock; play: (a: PlayAction) => void }) {
  const keys = room.items.filter((i) => i.kind === 'key' && state.roomState?.inventory.includes(i.id));
  const emblem = lock.kind === 'item' ? lock.emblem : undefined;
  const pad = lock.kind === 'item' && lock.fixture === 'padlock';
  const step = Math.min(220, 900 / Math.max(1, keys.length));
  const x0 = 500 - (step * (keys.length - 1)) / 2;
  return (
    <svg class="puzzle-svg" viewBox="0 0 1000 625" role="group" aria-label="The lock, close up, and your keys">
      {pad ? <Padlock x={500} y={190} s={6} emblem={emblem} /> : <Keyhole x={500} y={230} s={6} emblem={emblem} />}
      {keys.map((k, i) => (
        <g key={k.id} {...hot(`Try the ${k.name}`, () => play({ type: 'use-item', lockId: lock.id, itemId: k.id }))}>
          <rect x={x0 + i * step - step * 0.42} y={450} width={step * 0.84} height={120} rx={14} fill="#F6F0DE" stroke="#6B5A3A" stroke-width="4" />
          <ItemArt item={k} x={x0 + i * step} y={510} s={2.2} />
        </g>
      ))}
    </svg>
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
          <g key={sp.id} {...hot(item ? `Take the ${item.name}` : clue?.kind === 'slide' ? 'Take the glass slide' : 'Take the card', () => play({ type: 'take', contentId: sp.id }))}>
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
  // Back steps out one level: from a lock to the object, from the object to the room.
  const back = () => {
    if (keypad || picker) {
      setKeypad(null);
      setPicker(null);
    } else dispatch({ type: 'close-overlay' });
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && back();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch, keypad, picker]);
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
    // A lock that has just been worked steps back to the object, so one Back returns to the room.
    setPicker(null);
    setKeypad(null);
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
    caption = o.caption ?? DESCRIPTIONS[o.kind];
    const locks = locksOn(room, o);
    hereLocks = locks;
    const art = artStateFor(room, rs, o);
    const v = variantFor(room, o);
    // A painting of a room is shown big enough to make out what is in it.
    const b = o.scene
      ? fitBox(o.kind, 820, 470, shapeOf(o))
      : fitBox(o.kind, o.kind === 'wall-shelf' ? 700 : 560, o.kind === 'wall-shelf' ? 40 : o.kind === 'painting' ? 300 : 460);
    const moved = rs.moved.includes(o.id);
    const piece = pieceFor(o.kind, v);
    const pr = piece ? fitRect(piece, b) : b;
    // Furniture slid aside: the hiding place is where it stood; the furniture sits to the right.
    const shiftX = moved && o.scuff ? pr.w * 0.55 : 0;

    layers.push(<ObjectArt key="art" kind={o.kind} box={b} {...art} />);
    if (o.scene) layers.push(<ScenePainting key="scene" room={room} o={o} b={b} />);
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
          <g key={`x${l.id}`} {...hot(l.kind === 'code' ? 'Puzzle lock' : 'Lock', () => useLock(l))}>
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
          <g key="search" {...hot(o.kind === 'bookshelf' ? 'Search the shelves' : o.kind === 'specimen-tank' ? 'Open the stove' : 'Look in the vase', () => play({ type: 'search', objectId: o.id }))}>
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
        <g key="lock" {...hot(lock.kind === 'code' ? 'Puzzle lock' : 'Lock', () => useLock(lock))}>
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

  // Zoom in from where the thing stands in the room.
  let origin = '50% 50%';
  if (ui.overlay.kind === 'object') {
    const o = objectById(room, ui.overlay.objectId);
    if (o) origin = `${(slotCenter(o.slot) / STAGE_W) * 100}% ${SHAPES[o.kind].wall ? 35 : 70}%`;
  } else if (ui.overlay.kind === 'connector') {
    const id = ui.overlay.connectorId;
    const c = room.connectors.find((x) => x.id === id);
    const other = c ? room.areas.find((a) => a.id === (c.from === rs.currentArea ? c.to : c.from)) : undefined;
    const here = room.areas.find((a) => a.id === rs.currentArea);
    origin = `${(other?.column ?? 0) > (here?.column ?? 0) ? 94 : 6}% 60%`;
  }
  const line = hint ?? ui.message;

  return (
    <div class={`closeup-layer ${shake}`} style={{ transformOrigin: origin }} role="dialog" aria-label={title}>
      <svg class="closeup-scene" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Close-up of the ${title.toLowerCase()}`} onClick={back}>
        <Backdrop id="close" scheme={schemeFor(room.roomNumber, room.areas.find((a) => a.id === rs.currentArea)?.column ?? 0)} x={-W} w={W * 3} floorY={FLOOR} h={H} k={1.4} />
        {layers}
      </svg>
      {(keypadLock || pickerLock) && (
        <div class="lock-zoom" onClick={(e) => e.target === e.currentTarget && back()}>
          {keypadLock && <PuzzlePanel key={keypadLock.id} lock={keypadLock} onSolved={(code) => play({ type: 'enter-code', lockId: keypadLock.id, code })} onClose={back} />}
          {pickerLock && <KeyPicker room={room} state={state} lock={pickerLock} play={play} />}
        </div>
      )}
      <button class="closeup-back" aria-label={keypadLock || pickerLock ? 'Step back from the lock' : 'Back to the room'} onClick={back}>
        Back
      </button>
      <p class="closeup-caption" aria-live="polite">
        {line ? <strong>{line}</strong> : caption}
      </p>
    </div>
  );
}
