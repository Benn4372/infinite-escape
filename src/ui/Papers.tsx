// Papers she carries that show the house itself: an old photograph torn in
// pieces, and a folded plan with an X on it. Drawn from the room's own data,
// so the photo shows the real room and the plan the real layout.

import type { Clue, Room } from '../core/types';
import { AreaPicture } from './AreaPicture';
import { boxFor } from './ObjectArt';
import { slotCenter, STAGE_H, STAGE_W } from './theme';

type PhotoClue = Extract<Clue, { kind: 'photo' }>;
type MapClue = Extract<Clue, { kind: 'map' }>;

/** The jagged swing of a torn edge either side of where it runs. */
const SWING = 40;

/**
 * Where each tear runs across the photo: evenly spaced, except that no tear
 * cuts through the circle, so the circle is whole on exactly one piece.
 */
export function tearLines(of: number, circle?: { from: number; to: number }): number[] {
  const tears = Array.from({ length: of + 1 }, (_, k) => (STAGE_W * k) / of);
  if (!circle) return tears;
  const a = circle.from - SWING;
  const b = circle.to + SWING;
  for (let k = 1; k < of; k++) {
    const t = tears[k] as number;
    if (t > a && t < b) tears[k] = t - a < b - t ? a : b;
  }
  return tears;
}

/** The x of a torn edge at height y: a ragged line, the same every time for edge k. */
function edgeX(tears: number[], k: number, y: number): number {
  const base = tears[k] as number;
  if (k <= 0 || k >= tears.length - 1) return base;
  return base + Math.sin(y / 60 + k * 2.1) * 26 + Math.sin(y / 23 + k) * 10;
}

function piecePath(tears: number[], i: number): string {
  const of = tears.length - 1;
  const ys = Array.from({ length: 21 }, (_, j) => (STAGE_H * j) / 20);
  const left = ys.map((y) => `${edgeX(tears, i, y).toFixed(1)} ${y.toFixed(1)}`);
  const right = [...ys].reverse().map((y) => `${(edgeX(tears, i + 1, y) - (i + 1 < of ? 8 : 0)).toFixed(1)} ${y.toFixed(1)}`);
  return `M${left.join(' L')} L${right.join(' L')} Z`;
}

/** The circle drawn round the marked thing, in stage units. */
export function photoCircle(room: Room, clue: PhotoClue) {
  const mark = room.objects.find((o) => o.id === clue.markId);
  if (!mark) return undefined;
  const mb = boxFor(mark, slotCenter(mark.slot));
  return { cx: mb.x + mb.w / 2, cy: mb.y + mb.h / 2, rx: mb.w * 0.72, ry: mb.h * 0.72 };
}

/** Which piece of the photo has the circle on it. */
export function circledPiece(room: Room, clue: PhotoClue): number | undefined {
  const c = photoCircle(room, clue);
  if (!c) return undefined;
  const tears = tearLines(clue.of, { from: c.cx - c.rx, to: c.cx + c.rx });
  return tears.findIndex((t, k) => k > 0 && c.cx < t) - 1;
}

/**
 * The pieces she has, laid side by side where they belong: an old sepia
 * photograph of one room, with one thing in it circled in ink. Missing
 * pieces leave gaps.
 */
export function PhotoView({ room, pieces, x, y, w }: { room: Room; pieces: PhotoClue[]; x: number; y: number; w: number }) {
  const first = pieces[0];
  if (!first) return null;
  const h = (w * STAGE_H) / STAGE_W;
  const c = photoCircle(room, first);
  const tears = tearLines(first.of, c ? { from: c.cx - c.rx, to: c.cx + c.rx } : undefined);
  const missing = Array.from({ length: first.of }, (_, k) => k).filter((k) => !pieces.some((p) => p.piece === k));
  const id = `photo-${first.areaId}-${pieces.map((p) => p.piece).join('')}`;
  return (
    <svg x={x} y={y} width={w} height={h} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} aria-hidden="true">
      <defs>
        <clipPath id={`${id}-clip`}>
          {pieces.map((p) => (
            <path key={p.piece} d={piecePath(tears, p.piece)} />
          ))}
        </clipPath>
      </defs>
      {/* Where a piece is still missing: an empty torn outline, so she knows there is more to find. */}
      {missing.map((k) => (
        <path key={`gap${k}`} d={piecePath(tears, k)} fill="#000" fill-opacity="0.25" stroke="#F3EAD2" stroke-width="6" stroke-dasharray="26 18" opacity="0.7" />
      ))}
      <g clip-path={`url(#${id}-clip)`}>
        <AreaPicture room={room} areaId={first.areaId} id={id} depth={1} />
        {/* Old print: faded to brown, darker at the corners. */}
        <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="#8A6A3A" opacity="0.45" style={{ mixBlendMode: 'color' }} />
        <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="#C9A66B" opacity="0.25" />
        <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="url(#g-in-side)" opacity="0.4" />
        {c && <ellipse cx={c.cx} cy={c.cy} rx={c.rx} ry={c.ry} fill="none" stroke="#9E1F18" stroke-width="16" stroke-dasharray="80 10" opacity="0.85" />}
      </g>
      {pieces.map((p) => (
        <path key={p.piece} d={piecePath(tears, p.piece)} fill="none" stroke="#F3EAD2" stroke-width="10" />
      ))}
    </svg>
  );
}

/**
 * A plan of the whole house, floor by floor: each room a box where it sits,
 * doors as gaps, hatches as small squares, the front door drawn as a swing.
 * No names: she has to work out which room is which. One X marks a spot.
 */
export function MapView({ room, clue, x, y, w }: { room: Room; clue: MapClue; x: number; y: number; w: number }) {
  const h = w * 0.7;
  const cols = Math.max(...room.areas.map((a) => a.column)) + 1;
  const top = Math.max(...room.areas.map((a) => a.floor));
  const bottom = Math.min(...room.areas.map((a) => a.floor));
  const floors = top - bottom + 1;
  const cw = Math.min(260, 900 / cols);
  const ch = Math.min(190, 580 / floors);
  const ox = 500 - (cw * cols) / 2;
  const oy = 350 - (ch * floors) / 2;
  const cell = (id: string) => {
    const a = room.areas.find((x) => x.id === id);
    return a ? { x: ox + a.column * cw, y: oy + (top - a.floor) * ch } : { x: 0, y: 0 };
  };
  const ink = '#2E4A6B';
  const exit = room.objects.find((o) => o.id === room.exitObjectId);
  const mark = clue.areaId !== undefined && clue.slot !== undefined ? { at: cell(clue.areaId), slot: clue.slot } : null;
  const tx = mark ? mark.at.x + (slotCenter(mark.slot) / STAGE_W) * cw : 0;
  const ty = mark ? mark.at.y + ch * 0.8 : 0;
  // A dotted route from room to room: a ring where it starts, an arrowhead where it ends.
  const route = clue.route;
  const centre = (id: string) => {
    const c = cell(id);
    return { x: c.x + cw / 2, y: c.y + ch * 0.45 };
  };
  const routePts: { x: number; y: number }[] = [];
  if (route) {
    let at = route.from;
    routePts.push(centre(at));
    for (const d of route.dirs) {
      const a = room.areas.find((x) => x.id === at);
      const next = a && room.areas.find((x) => (d === 'U' ? x.column === a.column && x.floor === a.floor + 1 : d === 'D' ? x.column === a.column && x.floor === a.floor - 1 : d === 'R' ? x.floor === a.floor && x.column === a.column + 1 : x.floor === a.floor && x.column === a.column - 1));
      if (!next) break;
      at = next.id;
      routePts.push(centre(at));
    }
  }
  const last = routePts.at(-1);
  const prev = routePts.at(-2);
  return (
    <svg x={x} y={y} width={w} height={h} viewBox="0 0 1000 700" aria-hidden="true">
      <rect x="0" y="0" width="1000" height="700" fill="#EFE6CC" stroke="#9C8A62" stroke-width="6" />
      <line x1="500" y1="0" x2="500" y2="700" stroke="#9C8A62" stroke-width="3" opacity="0.5" />
      <line x1="0" y1="350" x2="1000" y2="350" stroke="#9C8A62" stroke-width="2" opacity="0.35" />
      {room.areas.map((a) => {
        const c = cell(a.id);
        return <rect key={a.id} x={c.x + 6} y={c.y + 6} width={cw - 12} height={ch - 12} fill="none" stroke={ink} stroke-width="6" />;
      })}
      {room.connectors.map((c) => {
        const A = cell(c.from);
        const B = cell(c.to);
        if (c.kind === 'walkway') {
          // A gap in the shared wall, low down where the door is.
          const wx = Math.max(A.x, B.x);
          return <rect key={c.id} x={wx - 10} y={A.y + ch * 0.45} width="20" height={ch * 0.4} fill="#EFE6CC" />;
        }
        const hx = A.x + (slotCenter(c.slot ?? 3) / STAGE_W) * cw;
        const hy = A.y + ch;
        return (
          <g key={c.id}>
            <rect x={hx - 16} y={hy - 12} width="32" height="24" fill="#EFE6CC" stroke={ink} stroke-width="4" />
            <line x1={hx - 16} y1={hy} x2={hx + 16} y2={hy} stroke={ink} stroke-width="3" />
          </g>
        );
      })}
      {exit && (() => {
        const c = cell(exit.areaId);
        const dx = c.x + cw - 6;
        const dy = c.y + ch - 6;
        return <path d={`M${dx} ${dy} v${-ch * 0.35} a${ch * 0.35} ${ch * 0.35} 0 0 1 ${ch * 0.35} ${ch * 0.35}`} fill="none" stroke={ink} stroke-width="4" />;
      })()}
      {routePts.length > 1 && (
        <g fill="none" stroke="#7A4A16" stroke-width="7" stroke-linecap="round">
          <circle cx={routePts[0]?.x} cy={routePts[0]?.y} r="16" />
          <polyline points={routePts.map((p) => `${p.x},${p.y}`).join(' ')} stroke-dasharray="4 16" />
          {last && prev && (() => {
            const a = Math.atan2(last.y - prev.y, last.x - prev.x);
            const head = (da: number) => `${last.x - Math.cos(a + da) * 34},${last.y - Math.sin(a + da) * 34}`;
            return <polyline points={`${head(0.5)} ${last.x},${last.y} ${head(-0.5)}`} stroke-dasharray="none" />;
          })()}
        </g>
      )}
      {mark && (
        <g stroke="#9E1F18" stroke-width="9" stroke-linecap="round">
          <line x1={tx - 16} y1={ty - 16} x2={tx + 16} y2={ty + 16} />
          <line x1={tx + 16} y1={ty - 16} x2={tx - 16} y2={ty + 16} />
        </g>
      )}
    </svg>
  );
}
