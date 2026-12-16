// The house's own systems: the fuse box that brings back the lights, the
// valve board on its pipe, the basin it drains, and a drawing of the pipes.
// The valve board is drawn by one function for the room, the close-up and the
// lock itself, so the pipe she follows is the same everywhere.

import { colorDef } from '../core/markers';
import type { PropColor } from '../core/types';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Valve = { color: PropColor; x: number; y: number };

/** Where the fuse holder with no fuse is, on a fuse box drawn in `b`. */
export function fuseSlot(b: Box): { x: number; y: number } {
  return { x: b.x + b.w * 0.74, y: b.y + b.h * 0.44 };
}

/** A glass cartridge fuse: brass caps on a glass tube with a thin wire through it. */
export function FuseShape({ x, y, s = 1, angle = 0 }: { x: number; y: number; s?: number; angle?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`} aria-hidden="true">
      <rect x="-22" y="-8" width="44" height="16" rx="4" fill="#DDEEF0" fill-opacity="0.8" stroke="#7FA3A8" stroke-width="1.5" />
      <line x1="-16" y1="0" x2="16" y2="0" stroke="#5A4A33" stroke-width="1.2" />
      <rect x="-30" y="-9" width="11" height="18" rx="2" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <rect x="19" y="-9" width="11" height="18" rx="2" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <line x1="-14" y1="-4" x2="-4" y2="-4" stroke="#FFFFFF" stroke-width="1.5" opacity="0.8" />
    </g>
  );
}

/**
 * A steel fuse box with its door open: three porcelain fuse holders, one
 * empty with bare clips, and a lever. Mended, all three hold a fuse, the
 * lever is up and a little lamp glows.
 */
export function FuseBoxArt({ b, on, fresh }: { b: Box; on: boolean; fresh?: boolean }) {
  const s = b.w / 130;
  const inner = { x: b.x + b.w * 0.1, y: b.y + b.h * 0.2, w: b.w * 0.8, h: b.h * 0.72 };
  const holders = [0.26, 0.5, 0.74];
  const hy = b.y + b.h * 0.44;
  return (
    <g>
      <rect x={b.x + 4} y={b.y + 5} width={b.w} height={b.h} rx={6 * s} fill="#000" opacity="0.18" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={6 * s} fill="url(#g-steel)" stroke="#2B3133" stroke-width={3 * s} />
      {/* A warning plate: a yellow triangle with a lightning bolt. */}
      <path d={`M${b.x + b.w / 2} ${b.y + b.h * 0.03} l${12 * s} ${20 * s} h${-24 * s} z`} fill="#E3B23C" stroke="#2B2118" stroke-width={1.5 * s} />
      <path d={`M${b.x + b.w / 2 + 1 * s} ${b.y + b.h * 0.03 + 6 * s} l${-4 * s} ${7 * s} h${4 * s} l${-3 * s} ${6 * s}`} fill="none" stroke="#2B2118" stroke-width={1.6 * s} />
      <rect x={inner.x} y={inner.y} width={inner.w} height={inner.h} rx={3 * s} fill="#3A3F40" stroke="#1E2224" stroke-width={2 * s} />
      {holders.map((f, i) => {
        const x = b.x + b.w * f;
        const empty = i === 2 && !on;
        return (
          <g key={f}>
            <rect x={x - 13 * s} y={hy - 30 * s} width={26 * s} height={60 * s} rx={4 * s} fill="#EDE6D6" stroke="#8A7D5E" stroke-width={1.5 * s} />
            {/* The clips at each end. */}
            <rect x={x - 6 * s} y={hy - 26 * s} width={12 * s} height={7 * s} fill="url(#g-brass)" stroke="#4A3410" stroke-width={s} />
            <rect x={x - 6 * s} y={hy + 19 * s} width={12 * s} height={7 * s} fill="url(#g-brass)" stroke="#4A3410" stroke-width={s} />
            {!empty && (
              <g class={i === 2 && fresh ? 'anim-slide' : undefined} style={i === 2 && fresh ? ({ '--from': `translateX(${40 * s}px)` } as Record<string, string>) : undefined}>
                <FuseShape x={x} y={hy} s={0.62 * s} angle={90} />
              </g>
            )}
          </g>
        );
      })}
      {/* The main lever: down while the power is off, up once it is back. */}
      <rect x={b.x + b.w * 0.36} y={b.y + b.h * 0.72} width={b.w * 0.28} height={b.h * 0.14} rx={3 * s} fill="#2B2118" />
      <line x1={b.x + b.w / 2} y1={b.y + b.h * 0.79} x2={b.x + b.w / 2} y2={b.y + b.h * (on ? 0.66 : 0.92)} stroke="#A63A24" stroke-width={7 * s} stroke-linecap="round" />
      <circle cx={b.x + b.w * 0.82} cy={b.y + b.h * 0.79} r={6 * s} fill={on ? '#FFD86B' : '#5A4A33'} stroke="#2B2118" stroke-width={1.5 * s} />
      {on && <circle cx={b.x + b.w * 0.82} cy={b.y + b.h * 0.79} r={13 * s} fill="#FFD86B" opacity="0.35" />}
    </g>
  );
}

/** A run of straight pipe through `pts`, with rounded bends. */
function pipePath(pts: { x: number; y: number }[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
}

/**
 * The pipe's course across a board drawn in `b`: straight down from above
 * into the first valve, straight from valve to valve, and straight down from
 * the last one to the drain below. The valves zigzag up and down, so no run
 * ever passes over another valve.
 */
export function pipeCourse(b: Box, valves: Valve[]): { x: number; y: number }[] {
  const first = valves[0];
  const last = valves.at(-1);
  if (!first || !last) return [];
  return [{ x: b.x + b.w * first.x, y: b.y - b.h * 0.02 }, ...valves.map((v) => ({ x: b.x + b.w * v.x, y: b.y + b.h * v.y })), { x: b.x + b.w * last.x, y: b.y + b.h * 0.98 }];
}

/** A valve wheel: a colored rim on spokes, its color's shape on the hub. A turned wheel sits a quarter turn round. */
export function ValveWheel({ x, y, r, color, turned }: { x: number; y: number; r: number; color: PropColor; turned?: boolean }) {
  const c = colorDef(color);
  return (
    <g>
      <circle cx={x + r * 0.08} cy={y + r * 0.12} r={r} fill="#000" opacity="0.2" />
      <g transform={`rotate(${turned ? 45 : 0} ${x} ${y})`} style={{ transition: 'transform 300ms ease-out' }}>
        {[0, 60, 120].map((a) => (
          <line key={a} x1={x - Math.cos((a * Math.PI) / 180) * r} y1={y - Math.sin((a * Math.PI) / 180) * r} x2={x + Math.cos((a * Math.PI) / 180) * r} y2={y + Math.sin((a * Math.PI) / 180) * r} stroke="#2B2118" stroke-width={r * 0.18} />
        ))}
        <circle cx={x} cy={y} r={r * 0.88} fill="none" stroke={c.hex} stroke-width={r * 0.28} />
        <circle cx={x} cy={y} r={r * 1.02} fill="none" stroke="#2B2118" stroke-width={r * 0.06} />
      </g>
      <circle cx={x} cy={y} r={r * 0.36} fill="#F6F0DE" stroke="#2B2118" stroke-width={r * 0.06} />
      <text x={x} y={y + r * 0.16} text-anchor="middle" font-size={r * 0.45} fill={c.hex}>
        {c.glyph}
      </text>
    </g>
  );
}

/**
 * A board on the wall with a pipe winding across it from valve to valve:
 * water comes in from above on the left and leaves for the drain at the
 * bottom right. Boxed in, wooden casing hides where the pipe runs; only the
 * valves stick out of it.
 */
export function ValveBoardArt({ b, valves, boxed, turned = [], onValve }: { b: Box; valves: Valve[]; boxed?: boolean; turned?: boolean[]; onValve?: (i: number) => void }) {
  const s = b.w / 190;
  const r = 19 * s;
  const course = pipeCourse(b, valves);
  const d = pipePath(course);
  // Boxed in, the pipe goes into the casing at its top left corner and out at the bottom right, and where it runs inside is hidden.
  const start = boxed ? { x: b.x + b.w * 0.1, y: b.y } : course[0];
  const end = boxed ? { x: b.x + b.w * 0.9, y: b.y + b.h * 0.98 } : course.at(-1);
  return (
    <g>
      <rect x={b.x + 4} y={b.y + 5} width={b.w} height={b.h} rx={5 * s} fill="#000" opacity="0.15" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={5 * s} fill="#8A6238" stroke="#3A2414" stroke-width={3 * s} />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={5 * s} filter="url(#g-grain)" opacity="0.4" />
      {/* Where the water comes in, and the drain it leaves by. */}
      {start && <line x1={start.x} y1={b.y - 90 * s} x2={start.x} y2={start.y} stroke="#2B3133" stroke-width={14 * s} />}
      {start && <line x1={start.x} y1={b.y - 90 * s} x2={start.x} y2={start.y} stroke="#8A9496" stroke-width={9 * s} />}
      {end && <rect x={end.x - 18 * s} y={end.y + 2 * s} width={36 * s} height={9 * s} rx={2 * s} fill="#2B3133" />}
      {end && [0, 1, 2, 3].map((i) => <line key={i} x1={end.x - 13 * s + i * 8.5 * s} y1={end.y + 3 * s} x2={end.x - 13 * s + i * 8.5 * s} y2={end.y + 10 * s} stroke="#8A9496" stroke-width={2 * s} />)}
      {boxed ? (
        <g>
          {/* Casing over the pipe: boards with screws, the pipe going in and coming out. */}
          {start && <line x1={start.x} y1={start.y} x2={start.x} y2={b.y + b.h * 0.14} stroke="#2B3133" stroke-width={14 * s} />}
          {start && <line x1={start.x} y1={start.y} x2={start.x} y2={b.y + b.h * 0.14} stroke="#8A9496" stroke-width={9 * s} />}
          {end && <line x1={end.x} y1={b.y + b.h * 0.86} x2={end.x} y2={end.y} stroke="#2B3133" stroke-width={14 * s} />}
          {end && <line x1={end.x} y1={b.y + b.h * 0.86} x2={end.x} y2={end.y} stroke="#8A9496" stroke-width={9 * s} />}
          <rect x={b.x + b.w * 0.04} y={b.y + b.h * 0.12} width={b.w * 0.92} height={b.h * 0.76} rx={3 * s} fill="#6B4426" stroke="#3A2414" stroke-width={2.5 * s} />
          {[0.37, 0.62].map((f) => (
            <line key={f} x1={b.x + b.w * 0.04} y1={b.y + b.h * f} x2={b.x + b.w * 0.96} y2={b.y + b.h * f} stroke="#3A2414" stroke-width={1.5 * s} opacity="0.6" />
          ))}
          {[
            [0.08, 0.16],
            [0.92, 0.16],
            [0.08, 0.84],
            [0.92, 0.84],
          ].map(([fx = 0, fy = 0]) => (
            <circle key={`${fx}${fy}`} cx={b.x + b.w * fx} cy={b.y + b.h * fy} r={2.5 * s} fill="url(#g-steel)" />
          ))}
        </g>
      ) : (
        <g>
          <path d={d} fill="none" stroke="#2B3133" stroke-width={14 * s} stroke-linecap="round" stroke-linejoin="round" />
          <path d={d} fill="none" stroke="#8A9496" stroke-width={9 * s} stroke-linecap="round" stroke-linejoin="round" />
          <path d={d} fill="none" stroke="#C9D1D3" stroke-width={2.5 * s} stroke-linecap="round" opacity="0.6" transform={`translate(${-2 * s} ${-2 * s})`} />
        </g>
      )}
      {valves.map((v, i) => {
        const x = b.x + b.w * v.x;
        const y = b.y + b.h * v.y;
        const wheel = <ValveWheel x={x} y={y} r={r} color={v.color} turned={turned[i]} />;
        if (!onValve) return <g key={i}>{wheel}</g>;
        return (
          <g
            key={i}
            class="hotspot"
            role="button"
            tabIndex={0}
            aria-label={`${v.color} valve${turned[i] ? ', turned' : ''}. Turn it.`}
            onClick={(e) => {
              e.stopPropagation();
              onValve(i);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onValve(i);
              }
            }}
          >
            <circle cx={x} cy={y} r={r * 1.6} fill="transparent" />
            {wheel}
          </g>
        );
      })}
    </g>
  );
}

/** The basin's bowl, seen from a little above: the water, or the bottom once drained. */
export function bowlOf(b: Box): Box {
  return { x: b.x + b.w * 0.1, y: b.y + b.h * 0.06, w: b.w * 0.8, h: b.h * 0.32 };
}

/**
 * A stone basin on a pedestal, full of murky water with something glinting
 * at the bottom. Drained, the bowl is empty but for what lay in it, and a
 * dark plughole. A pipe runs from its foot down into the floor.
 */
export function BasinArt({ b, drained, fresh }: { b: Box; drained: boolean; fresh?: boolean }) {
  const bowl = bowlOf(b);
  const cx = b.x + b.w / 2;
  const top = bowl.y + bowl.h / 2;
  return (
    <g>
      <ellipse cx={cx} cy={b.y + b.h + 4} rx={b.w * 0.32} ry={7} fill="#000" opacity="0.18" />
      {/* The drain pipe from the foot into the floor. */}
      <rect x={cx + b.w * 0.14} y={b.y + b.h * 0.55} width={b.w * 0.06} height={b.h * 0.5} fill="#5A6264" stroke="#2B3133" stroke-width="2" />
      {/* Pedestal and bowl. */}
      <path d={`M${cx - b.w * 0.12} ${b.y + b.h * 0.6} L${cx - b.w * 0.16} ${b.y + b.h} H${cx + b.w * 0.16} L${cx + b.w * 0.12} ${b.y + b.h * 0.6} Z`} fill="#A39B8C" stroke="#4E4A42" stroke-width="2" />
      <path d={`M${bowl.x} ${top} Q${bowl.x + bowl.w * 0.06} ${b.y + b.h * 0.66} ${cx} ${b.y + b.h * 0.66} Q${bowl.x + bowl.w * 0.94} ${b.y + b.h * 0.66} ${bowl.x + bowl.w} ${top} Z`} fill="#B8B0A0" stroke="#4E4A42" stroke-width="2.5" />
      <path d={`M${bowl.x + bowl.w * 0.1} ${top + bowl.h * 0.6} Q${cx} ${b.y + b.h * 0.6} ${bowl.x + bowl.w * 0.9} ${top + bowl.h * 0.6}`} fill="none" stroke="#8A8274" stroke-width="2" opacity="0.6" />
      <ellipse cx={cx} cy={top} rx={bowl.w / 2} ry={bowl.h / 2} fill="#CFC8B8" stroke="#4E4A42" stroke-width="2.5" />
      <ellipse cx={cx} cy={top + 2} rx={bowl.w / 2 - 7} ry={bowl.h / 2 - 5} fill="#6E6658" />
      {drained ? (
        <g class={fresh ? 'basin-drain' : undefined}>
          <ellipse cx={cx} cy={top + 4} rx={bowl.w / 2 - 12} ry={bowl.h / 2 - 9} fill="#4E4840" />
          <ellipse cx={cx - bowl.w * 0.18} cy={top + 4} rx={5} ry={3} fill="#1E1C18" />
          {/* A ring where the water stood. */}
          <ellipse cx={cx} cy={top + 3} rx={bowl.w / 2 - 9} ry={bowl.h / 2 - 7} fill="none" stroke="#7A8A5E" stroke-width="2" opacity="0.5" />
        </g>
      ) : (
        <g>
          <ellipse cx={cx} cy={top + 3} rx={bowl.w / 2 - 9} ry={bowl.h / 2 - 7} fill="#4A5236" />
          <ellipse cx={cx} cy={top + 3} rx={bowl.w / 2 - 9} ry={bowl.h / 2 - 7} fill="#6B7A4E" opacity="0.5" />
          <path d={`M${cx - bowl.w * 0.3} ${top} q${bowl.w * 0.08} -3 ${bowl.w * 0.16} 0 M${cx + bowl.w * 0.05} ${top + 5} q${bowl.w * 0.08} -3 ${bowl.w * 0.16} 0`} fill="none" stroke="#A8B48A" stroke-width="1.5" opacity="0.7" />
          {/* Something catches the light, deep down. */}
          <g class="glint">
            <path d={`M${cx + bowl.w * 0.12} ${top - 1} l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 z`} fill="#FFF4C8" opacity="0.85" />
          </g>
        </g>
      )}
    </g>
  );
}

/**
 * A drawing of the pipes behind a valve board, in ink on paper: the basin
 * where the water comes from, the pipe going through each valve (each its
 * color and shape), and the drain where it goes.
 */
export function PipesDrawing({ valves, x, y, w }: { valves: Valve[]; x: number; y: number; w: number }) {
  const h = w * 0.75;
  const b = { x: x + w * 0.12, y: y + h * 0.18, w: w * 0.76, h: h * 0.66 };
  const course = pipeCourse(b, valves);
  const d = pipePath(course);
  const start = course[0];
  const end = course.at(-1);
  const r = w * 0.045;
  return (
    <g aria-hidden="true">
      <rect x={x + w * 0.01} y={y + h * 0.02} width={w} height={h} fill="#000" opacity="0.12" />
      <rect x={x} y={y} width={w} height={h} fill="#EFE6CC" stroke="#9C8A62" stroke-width={w * 0.008} />
      {start && (
        <g>
          {/* The basin, with a wavy line of water. */}
          <path d={`M${start.x - w * 0.07} ${y + h * 0.06} Q${start.x} ${y + h * 0.2} ${start.x + w * 0.07} ${y + h * 0.06}`} fill="none" stroke="#2B3A4C" stroke-width={w * 0.008} />
          <path d={`M${start.x - w * 0.05} ${y + h * 0.085} q${w * 0.025} ${-h * 0.02} ${w * 0.05} 0 t${w * 0.05} 0`} fill="none" stroke="#3A5A7A" stroke-width={w * 0.006} />
          <line x1={start.x} y1={y + h * 0.15} x2={start.x} y2={start.y} stroke="#2B3A4C" stroke-width={w * 0.012} />
        </g>
      )}
      <path d={d} fill="none" stroke="#2B3A4C" stroke-width={w * 0.012} stroke-linecap="round" />
      {end && (
        <g>
          <rect x={end.x - w * 0.05} y={end.y} width={w * 0.1} height={h * 0.05} fill="none" stroke="#2B3A4C" stroke-width={w * 0.008} />
          {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={end.x - w * 0.05 + w * 0.1 * f} y1={end.y} x2={end.x - w * 0.05 + w * 0.1 * f} y2={end.y + h * 0.05} stroke="#2B3A4C" stroke-width={w * 0.005} />)}
        </g>
      )}
      {valves.map((v, i) => {
        const c = colorDef(v.color);
        const cx = b.x + b.w * v.x;
        const cy = b.y + b.h * v.y;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill="#EFE6CC" stroke={c.hex} stroke-width={r * 0.35} />
            <text x={cx} y={cy + r * 0.38} text-anchor="middle" font-size={r * 1.05} fill={c.hex}>
              {c.glyph}
            </text>
          </g>
        );
      })}
    </g>
  );
}
