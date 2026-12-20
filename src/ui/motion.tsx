// Motion: the camera that flies into the room to look closer, and the little
// sequence when a lock opens (the lock does its thing first, then the door,
// lid or hatch it held moves).

import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'preact/hooks';
import type { RefObject } from 'preact';
import { locksOn } from '../core/play';
import type { AreaId, Lock, LockId, Room, RoomState } from '../core/types';
import { lookOf, variantFor } from './artState';
import { fitRect, pieceFor } from './glitchArt';
import { HandleArt, Padlock } from './Locks';
import { boxFor, doorBox, lockPoint, type Box } from './ObjectArt';
import { passagesIn } from './Passages';
import { slotCenter, STAGE_H, STAGE_W } from './theme';

export const FULL: Box = { x: 0, y: 0, w: STAGE_W, h: STAGE_H };

/** How long a lock's own animation plays before what it held moves. */
const UNLOCK_MS = 1150;
/** How long newly opened things keep their opening animation class. */
const FRESH_MS = 1500;

/**
 * Where the camera goes to look at a box: the box with some room around it,
 * in the stage's 16:10 shape, kept inside the stage. A painting fills the view
 * with wall; a trapdoor with floor.
 */
export function cameraFor(b: Box, pad = 1.5): Box {
  let h = Math.max(b.h, b.w / 1.6) * pad;
  let w = h * 1.6;
  if (w > STAGE_W || h > STAGE_H) {
    w = STAGE_W;
    h = STAGE_H;
  }
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return {
    x: Math.min(Math.max(cx - w / 2, 0), STAGE_W - w),
    y: Math.min(Math.max(cy - h / 2, 0), STAGE_H - h),
    w,
    h,
  };
}

const same = (a: Box, b: Box) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

/** How long the camera takes to fly in or out. */
const CAMERA_MS = 850;

/** The CSS transform that shows `cam` while the svg still shows the whole stage. */
function transformFor(cam: Box): string {
  const k = STAGE_W / cam.w;
  return `scale(${k}) translate(${(-cam.x / STAGE_W) * 100}%, ${(-cam.y / STAGE_H) * 100}%)`;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * The camera part way from one view to another. The middle of the view runs
 * along a straight line, and the zoom changes evenly (by ratio, not by size),
 * so it reads as one smooth move straight in rather than a slide then a zoom.
 */
export function between(a: Box, b: Box, t: number): Box {
  const cx = a.x + a.w / 2 + (b.x + b.w / 2 - a.x - a.w / 2) * t;
  const cy = a.y + a.h / 2 + (b.y + b.h / 2 - a.y - a.h / 2) * t;
  const w = a.w * Math.pow(b.w / a.w, t);
  const h = w / 1.6;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/**
 * The camera. Settled, the svg's viewBox is the camera, so everything is drawn
 * crisp at that size. Moving, the svg shows the whole stage and a CSS transform,
 * set every frame, flies from one camera to the next; at the end the viewBox
 * takes over.
 */
export function useCamera(svg: RefObject<SVGSVGElement | null>, target: Box, reduced: boolean): Box {
  const [cam, setCam] = useState<Box>(target);
  const [move, setMove] = useState<{ from: Box; to: Box } | null>(null);
  /** Where the camera is right now, so a new move can start from mid-flight. */
  const now = useRef<Box>(target);
  useEffect(() => {
    if (same(target, move ? move.to : cam)) return;
    if (reduced) {
      setMove(null);
      setCam(target);
      now.current = target;
    } else setMove({ from: move ? now.current : cam, to: target });
  }, [target.x, target.y, target.w, target.h, reduced]);
  useLayoutEffect(() => {
    const el = svg.current;
    if (!move || !el) return;
    el.style.transformOrigin = '0 0';
    el.style.willChange = 'transform';
    const t0 = performance.now();
    let frame = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(frame);
      el.style.transform = '';
      el.style.willChange = '';
      now.current = move.to;
      setCam(move.to);
      setMove(null);
    };
    const step = () => {
      const t = Math.min(1, (performance.now() - t0) / CAMERA_MS);
      now.current = between(move.from, move.to, ease(t));
      el.style.transform = transformFor(now.current);
      if (t < 1) frame = requestAnimationFrame(step);
      else finish();
    };
    step();
    // Frames do not come while the page is hidden: a timer finishes the move anyway.
    const timer = setTimeout(finish, CAMERA_MS + 150);
    return () => {
      done = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [move]);
  return move ? FULL : cam;
}

/**
 * A small shake when nothing comes of a click, or a hard one for a bang. Played
 * on the element itself, so it never disturbs the slide a room comes in with.
 */
export function useShake(el: RefObject<SVGSVGElement | null>, key: string | null, hard = false): void {
  useEffect(() => {
    if (!key) return;
    const by = hard ? [9, -8, 6, -4, 2] : [5, -4, 2];
    el.current?.animate?.({ translate: ['0px 0px', ...by.map((x, i) => `${x}px ${hard ? (i % 2 ? -4 : 4) : 0}px`), '0px 0px'] }, { duration: hard ? 600 : 200 });
  }, [key]);
}

/** Puts a lock back as it was before it opened, with whatever it held still shut. */
function rollback(room: Room, rs: RoomState, ids: LockId[]): RoomState {
  let s: RoomState = { ...rs, openedLocks: rs.openedLocks.filter((id) => !ids.includes(id)) };
  for (const id of ids) {
    const lock = room.locks.find((l) => l.id === id);
    if (lock?.guard.type === 'container' || (lock?.guard.type === 'remote' && lock.guard.objectId)) {
      const oid = lock.guard.objectId ?? '';
      const o = room.objects.find((x) => x.id === oid);
      const inside = (o?.container?.contents ?? []).map((c) => c.id);
      s = { ...s, openedContainers: s.openedContainers.filter((x) => x !== oid), revealed: s.revealed.filter((x) => !inside.includes(x)) };
    }
    if (lock?.guard.type === 'exit') s = { ...s, escaped: false };
  }
  return s;
}

/** What changed between two looks at the room, as keys: open:obj, part:obj:p, moved:obj, conn:id, escaped. */
function changes(room: Room, before: RoomState, after: RoomState): string[] {
  const out: string[] = [];
  for (const id of after.openedContainers) if (!before.openedContainers.includes(id)) out.push(`open:${id}`);
  for (const k of after.searched) if (!before.searched.includes(k)) out.push(`part:${k}`);
  for (const id of after.moved) if (!before.moved.includes(id)) out.push(`moved:${id}`);
  for (const c of room.connectors) if (c.lockId && after.openedLocks.includes(c.lockId) && !before.openedLocks.includes(c.lockId)) out.push(`conn:${c.id}`);
  if (after.escaped && !before.escaped) out.push('escaped');
  return out;
}

export interface Motion {
  /** The room as it should be drawn right now: a lock that just opened still holds for a moment. */
  rs: RoomState;
  /** Things that have just opened, moved or been pulled out: they animate. */
  fresh: Set<string>;
  /** Locks playing their opening animation. */
  unlocking: Lock[];
}

/** Drives the unlock sequence: the lock animates, then what it held opens. */
export function useMotion(room: Room, rs: RoomState, reduced: boolean): Motion {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const last = useRef<{ room: Room; rs: RoomState } | null>(null);
  const pending = useRef<{ ids: LockId[]; until: number } | null>(null);
  const shown = useRef<RoomState | null>(null);
  const fresh = useRef<Map<string, number>>(new Map());
  const now = Date.now();

  if (!last.current || last.current.room !== room) {
    pending.current = null;
    shown.current = rs;
    fresh.current = new Map();
  } else if (!reduced) {
    const added = rs.openedLocks.filter((id) => !last.current?.rs.openedLocks.includes(id));
    if (added.length) pending.current = { ids: [...(pending.current?.ids ?? []), ...added], until: now + UNLOCK_MS };
  }
  last.current = { room, rs };
  if (pending.current && pending.current.until <= now) pending.current = null;
  const display = pending.current ? rollback(room, rs, pending.current.ids) : rs;
  if (shown.current) for (const k of changes(room, shown.current, display)) fresh.current.set(k, now + FRESH_MS);
  shown.current = display;
  for (const [k, t] of fresh.current) if (t <= now) fresh.current.delete(k);

  // Wake up when the lock's moment is over and when animations have played.
  const wake = Math.min(pending.current?.until ?? Infinity, ...fresh.current.values());
  useEffect(() => {
    if (!Number.isFinite(wake)) return;
    const t = setTimeout(rerender, Math.max(0, wake - Date.now()) + 10);
    return () => clearTimeout(t);
  }, [wake]);

  const unlocking = (pending.current?.ids ?? []).flatMap((id) => room.locks.filter((l) => l.id === id));
  return { rs: display, fresh: new Set(fresh.current.keys()), unlocking };
}

/** Where a lock is drawn in an area, and how big, for its opening animation. */
export function lockSpot(room: Room, rs: RoomState, areaId: AreaId, lock: Lock): { x: number; y: number; s: number; door?: Box } | null {
  const g = lock.guard;
  if (g.type === 'connector') {
    const p = passagesIn(room, rs, areaId).find((x) => x.connector.id === g.connectorId);
    if (!p) return null;
    const b = p.box;
    if (p.way === 'down') return { x: b.x + b.w / 2, y: b.y + b.h * 0.82, s: (1.6 * b.w) / 240 };
    if (p.way === 'up') return { x: b.x + b.w / 2, y: 60, s: 1 };
    const right = p.way === 'right';
    return { x: b.x + b.w * (right ? 0.29 : 0.73), y: b.y + b.h * 0.48, s: (b.w / 230) * 1.3 };
  }
  const o = room.objects.find((x) => x.id === (g.type === 'remote' ? g.panelId : g.objectId));
  if (!o || o.areaId !== areaId) return null;
  const box = boxFor(o, slotCenter(o.slot));
  const v = variantFor(room, o);
  const piece = pieceFor(o.kind, v);
  const b = piece ? fitRect(piece, box) : box;
  const s = Math.max(0.6, Math.min(1.6, b.h / 220));
  if (o.kind === 'exit-door') {
    const i = locksOn(room, o).findIndex((l) => l.id === lock.id);
    return { x: b.x + b.w * (i % 2 ? 0.66 : 0.38), y: b.y + b.h * (0.3 + Math.floor(i / 2) * 0.26), s: s * 0.75 };
  }
  const p = lockPoint(o.kind, box, v);
  return { x: p.x, y: p.y, s, door: doorBox(o.kind, box, v) };
}

/**
 * A lock opening: a padlock's shackle springs and it drops away, a key slides
 * in and turns, screws spin out and fall, nails pop, a handle winds round, and
 * a puzzle lock gives a bright click.
 */
export function UnlockEffect({ lock, x, y, s, door }: { lock: Lock; x: number; y: number; s: number; door?: Box }) {
  const look = lookOf(lock);
  const origin = { transformOrigin: `${x}px ${y}px` };
  if (look === 'padlock') {
    return (
      <g class="fx fx-drop" style={origin} aria-hidden="true">
        <Padlock x={x} y={y} s={s} />
      </g>
    );
  }
  if (look === 'keyhole') {
    return (
      <g class="fx fx-key" style={origin} aria-hidden="true">
        <g transform={`translate(${x} ${y}) scale(${s * 0.55})`}>
          <path d="M-60 0 H0" stroke="#4A3410" stroke-width="8" stroke-linecap="round" />
          <path d="M-60 0 H0" stroke="url(#g-brass)" stroke-width="5" stroke-linecap="round" />
          <circle cx="-72" cy="0" r="12" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
        </g>
      </g>
    );
  }
  if (look === 'screws' && door) {
    const pts = [
      [door.x + 10 * s, door.y + 10 * s],
      [door.x + door.w - 10 * s, door.y + 10 * s],
      [door.x + 10 * s, door.y + door.h - 10 * s],
      [door.x + door.w - 10 * s, door.y + door.h - 10 * s],
    ];
    return (
      <g aria-hidden="true">
        {pts.map(([px = 0, py = 0], i) => (
          <g key={i} class="fx fx-screw" style={{ transformOrigin: `${px}px ${py}px`, animationDelay: `${i * 70}ms` }}>
            <circle cx={px} cy={py} r={5 * s} fill="url(#g-steel)" stroke="#3E4648" stroke-width={1.2 * s} />
            <line x1={px - 3.5 * s} y1={py} x2={px + 3.5 * s} y2={py} stroke="#3E4648" stroke-width={1.4 * s} />
          </g>
        ))}
      </g>
    );
  }
  if (look === 'nails' && door) {
    return (
      <g aria-hidden="true">
        {[0.25, 0.5, 0.75].map((f, i) => {
          const px = door.x + door.w * f;
          const py = door.y + door.h * 0.4;
          return (
            <g key={f} class="fx fx-nail" style={{ transformOrigin: `${px}px ${py}px`, animationDelay: `${i * 90}ms` }}>
              <line x1={px} y1={py} x2={px} y2={py - 14 * s} stroke="#6E777A" stroke-width={2.5 * s} />
              <circle cx={px} cy={py - 14 * s} r={4 * s} fill="url(#g-steel)" />
            </g>
          );
        })}
      </g>
    );
  }
  if (look === 'socket') {
    return (
      <g class="fx fx-wind" style={origin} aria-hidden="true">
        <HandleArt x={x} y={y} s={s * 1.3} angle={0} />
      </g>
    );
  }
  if (look === 'ladder') return null;
  // Puzzle locks: a bright ring spreads from the lock as it clicks.
  return (
    <g aria-hidden="true">
      <circle class="fx fx-ring" style={origin} cx={x} cy={y} r={22 * s} fill="none" stroke="#FFF4C8" stroke-width={5 * s} />
      <circle class="fx fx-glint" style={origin} cx={x} cy={y} r={14 * s} fill="#FFF4C8" />
    </g>
  );
}
