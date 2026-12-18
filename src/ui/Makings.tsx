// The things of the v22 lines: a key cast from a spoon, a clockwork mouse and
// its hole, a tall clock that brings the night and a telescope to look at it
// with, a half-done painting and the stained glass it copies, a shutter worked
// by a bucket. Drawn in code, in the same painted style as the rest.

import type { ItemDef, Paint } from '../core/types';
import { LightDrawing } from './Fittings';
import { FingerDrawing, type Drawing } from './Household';
import type { Box } from './Systems';

/** The six paints as they look on canvas and in glass. */
export const PAINT_HEX: Record<Paint, string> = { red: '#B8322A', orange: '#D9772B', yellow: '#E3B93A', green: '#4E8A46', blue: '#2F66A8', purple: '#744A94' };

/** The parts of the little scene, in the order its code goes. */
export const SCENE_PARTS = ['sun', 'sky', 'hill', 'water'] as const;

/**
 * A small scene: a sun in the sky, a hill, water. The stained glass, the
 * canvas and the painting panel all draw it, so they always match. A part with
 * no color yet is bare canvas.
 */
export function LittleScene({ b, fills, line = '#3A2A18', lw = 2, onPart }: { b: Box; fills: (Paint | null)[]; line?: string; lw?: number; onPart?: (i: number) => Record<string, unknown> }) {
  const at = (fx: number, fy: number) => `${b.x + b.w * fx} ${b.y + b.h * fy}`;
  const fill = (i: number) => {
    const c = fills[i];
    return c ? PAINT_HEX[c] : '#EFE7D2';
  };
  const part = (i: number, d: preact.ComponentChildren) => (onPart ? <g key={i} {...onPart(i)}>{d}</g> : <g key={i}>{d}</g>);
  return (
    <g stroke={line} stroke-width={lw} stroke-linejoin="round">
      {part(1, <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={fill(1)} />)}
      {part(0, <circle cx={b.x + b.w * 0.3} cy={b.y + b.h * 0.28} r={Math.min(b.w, b.h) * 0.15} fill={fill(0)} />)}
      {part(2, <path d={`M${at(0, 0.66)} C${at(0.25, 0.5)} ${at(0.45, 0.62)} ${at(0.62, 0.42)} C${at(0.75, 0.3)} ${at(0.9, 0.42)} ${at(1, 0.5)} L${at(1, 0.74)} L${at(0, 0.74)} Z`} fill={fill(2)} />)}
      {part(3, <path d={`M${at(0, 0.74)} L${at(1, 0.74)} L${at(1, 1)} L${at(0, 1)} Z`} fill={fill(3)} />)}
      <path d={`M${at(0.12, 0.84)} q${b.w * 0.06} ${-b.h * 0.03} ${b.w * 0.12} 0 M${at(0.5, 0.9)} q${b.w * 0.06} ${-b.h * 0.03} ${b.w * 0.12} 0`} fill="none" pointer-events="none" />
    </g>
  );
}

/** A pointed window of stained glass, leaded; light behind it by day. */
export function StainedGlassArt({ b, colors, night }: { b: Box; colors: Paint[]; night?: boolean }) {
  const id = `glass-${Math.round(b.x)}-${Math.round(b.y)}-${Math.round(b.w)}`;
  const arch = `M${b.x} ${b.y + b.h} V${b.y + b.h * 0.3} Q${b.x + b.w * 0.06} ${b.y + b.h * 0.06} ${b.x + b.w / 2} ${b.y} Q${b.x + b.w * 0.94} ${b.y + b.h * 0.06} ${b.x + b.w} ${b.y + b.h * 0.3} V${b.y + b.h} Z`;
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={arch} />
        </clipPath>
      </defs>
      <g clip-path={`url(#${id})`}>
        <LittleScene b={b} fills={colors} line="#1E1A18" lw={5} />
        <path d={`M${b.x + b.w * 0.5} ${b.y} V${b.y + b.h} M${b.x} ${b.y + b.h * 0.5} H${b.x + b.w}`} stroke="#1E1A18" stroke-width="2.5" opacity="0.5" />
        <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={night ? '#050818' : '#FFFFFF'} opacity={night ? 0.45 : 0.1} />
      </g>
      <path d={arch} fill="none" stroke="#5E5A50" stroke-width="9" />
    </g>
  );
}

/** A hole gnawed in the skirting, just big enough for a mouse. */
export function MouseHoleArt({ b }: { b: Box }) {
  const y = b.y + b.h;
  return (
    <g>
      <rect x={b.x} y={y - 46} width={b.w} height="46" fill="#4A2E1C" stroke="#24140C" stroke-width="1.5" />
      <line x1={b.x} y1={y - 38} x2={b.x + b.w} y2={y - 38} stroke="#7A5034" stroke-width="2" />
      <path d={`M${b.x + b.w * 0.3} ${y} v-18 q${b.w * 0.2} -26 ${b.w * 0.4} 0 v18 Z`} fill="#0C0806" stroke="#1E1008" stroke-width="2" />
      {[0.24, 0.34, 0.68, 0.76].map((f) => <path key={f} d={`M${b.x + b.w * f} ${y} l3 -4 l3 4 Z`} fill="#C9A878" />)}
    </g>
  );
}

/** A key lying on the floorboards. */
export function FloorKeyArt({ b }: { b: Box }) {
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  return (
    <g>
      <ellipse cx={cx} cy={cy + 8} rx="34" ry="6" fill="#000" opacity="0.25" />
      <path d={`M${cx - 12} ${cy} H${cx + 32} m-9 0 v9 m7 -9 v7`} stroke="#4A3410" stroke-width="9" stroke-linecap="round" fill="none" />
      <path d={`M${cx - 12} ${cy} H${cx + 32} m-9 0 v9 m7 -9 v7`} stroke="#E0B84E" stroke-width="5.5" stroke-linecap="round" fill="none" />
      <ellipse cx={cx - 22} cy={cy} rx="13" ry="9" fill="none" stroke="#4A3410" stroke-width="9" />
      <ellipse cx={cx - 22} cy={cy} rx="13" ry="9" fill="none" stroke="#E0B84E" stroke-width="5.5" />
      <circle class="glint" cx={cx + 8} cy={cy - 3} r="4" fill="#FFF4C8" />
    </g>
  );
}

/** A tall clock. Its case stands open and empty until the pendulum hangs in it. */
export function TallClockArt({ b, swing, time, night }: { b: Box; swing: boolean; time?: { hour: number; minute: number }; night: boolean }) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h * 0.2;
  const r = b.w * 0.32;
  const t = time ?? { hour: 6, minute: 0 };
  const hand = (deg: number, len: number, w: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return <line x1={cx} y1={cy} x2={cx + Math.cos(a) * len} y2={cy + Math.sin(a) * len} stroke="#2B2118" stroke-width={w} stroke-linecap="round" />;
  };
  const caseBox = { x: b.x + b.w * 0.24, y: b.y + b.h * 0.4, w: b.w * 0.52, h: b.h * 0.42 };
  return (
    <g>
      <ellipse cx={cx} cy={b.y + b.h + 3} rx={b.w * 0.55} ry="7" fill="#000" opacity="0.2" />
      <path d={`M${b.x} ${b.y + b.h * 0.06} Q${cx} ${b.y - b.h * 0.06} ${b.x + b.w} ${b.y + b.h * 0.06} V${b.y + b.h * 0.36} H${b.x} Z`} fill="#5A3420" stroke="#24140C" stroke-width="2.5" />
      <rect x={b.x + b.w * 0.1} y={b.y + b.h * 0.36} width={b.w * 0.8} height={b.h * 0.5} fill="#5A3420" stroke="#24140C" stroke-width="2.5" />
      <rect x={b.x - b.w * 0.03} y={b.y + b.h * 0.86} width={b.w * 1.06} height={b.h * 0.14} fill="#4A2A18" stroke="#24140C" stroke-width="2.5" />
      <circle cx={cx} cy={cy} r={r + 5} fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
      <circle cx={cx} cy={cy} r={r} fill={night ? '#22305A' : '#F6F0DE'} />
      {night && <path d={`M${cx + r * 0.1} ${cy - r * 0.8} a${r * 0.3} ${r * 0.3} 0 1 0 ${r * 0.28} ${r * 0.48} a${r * 0.24} ${r * 0.24} 0 1 1 ${-r * 0.28} ${-r * 0.48}`} fill="#F3E9B8" />}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return <circle key={i} cx={cx + Math.cos(a) * r * 0.86} cy={cy + Math.sin(a) * r * 0.86} r={i % 3 ? 1.6 : 3} fill={night ? '#F3E9B8' : '#4A3410'} />;
      })}
      <g style={night ? { filter: 'invert(0.9)' } : undefined}>
        {hand((t.hour % 12) * 30 + t.minute / 2, r * 0.5, 5)}
        {hand(t.minute * 6, r * 0.76, 3.2)}
      </g>
      <rect x={caseBox.x} y={caseBox.y} width={caseBox.w} height={caseBox.h} rx="4" fill="#150D08" stroke="url(#g-brass-dark)" stroke-width="4" />
      <path d={`M${cx - 6} ${caseBox.y + 6} h12 v7 h-12 Z`} fill="url(#g-steel)" />
      {swing && (
        <g class="pendulum" style={{ transformOrigin: `${cx}px ${caseBox.y + 10}px` }}>
          <line x1={cx} y1={caseBox.y + 10} x2={cx} y2={caseBox.y + caseBox.h * 0.8} stroke="#D9B45A" stroke-width="4" />
          <circle cx={cx} cy={caseBox.y + caseBox.h * 0.8} r={caseBox.w * 0.24} fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
        </g>
      )}
    </g>
  );
}

/** Stars over a dark sky, for windows and the telescope's view. */
export function NightSky({ b }: { b: Box }) {
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#131C3C" />
      {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={b.x + b.w * (((i * 37) % 97) / 97)} cy={b.y + b.h * (((i * 53) % 89) / 110)} r={i % 4 ? 1.4 : 2.4} fill="#F3EFD0" />)}
    </g>
  );
}

/** What she sees through the telescope: round, over the instrument. */
export function starsOf(b: Box): Box {
  return { x: b.x + b.w / 2 - 130, y: b.y - 60, w: 260, h: 260 };
}

/** A telescope on a tripod before a high window. Without its eyepiece the end is an open tube. */
export function TelescopeArt({ b, eye, night, stars }: { b: Box; eye: boolean; night: boolean; stars?: Drawing }) {
  const win = { x: b.x + b.w * 0.12, y: b.y, w: b.w * 0.76, h: b.h * 0.34 };
  const hub = { x: b.x + b.w * 0.5, y: b.y + b.h * 0.56 };
  const v = starsOf(b);
  return (
    <g>
      {night ? <NightSky b={win} /> : <rect x={win.x} y={win.y} width={win.w} height={win.h} fill="#BFE0EA" />}
      <path d={`M${win.x + win.w / 2} ${win.y} v${win.h} M${win.x} ${win.y + win.h / 2} h${win.w}`} stroke="#5A4430" stroke-width="5" />
      <rect x={win.x} y={win.y} width={win.w} height={win.h} fill="none" stroke="#5A4430" stroke-width="8" />
      <ellipse cx={hub.x} cy={b.y + b.h + 2} rx={b.w * 0.36} ry="7" fill="#000" opacity="0.2" />
      {[-0.3, 0.02, 0.32].map((f) => <line key={f} x1={hub.x} y1={hub.y} x2={hub.x + b.w * f} y2={b.y + b.h - 2} stroke="#5A3A20" stroke-width="8" stroke-linecap="round" />)}
      <g transform={`rotate(-38 ${hub.x} ${hub.y})`}>
        <rect x={hub.x - b.w * 0.42} y={hub.y - 13} width={b.w * 0.44} height="26" rx="3" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="2" />
        <rect x={hub.x} y={hub.y - 18} width={b.w * 0.5} height="36" rx="4" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
        <rect x={hub.x + b.w * 0.47} y={hub.y - 22} width="12" height="44" rx="3" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="2" />
        {eye ? <rect x={hub.x - b.w * 0.42 - 17} y={hub.y - 9} width="19" height="18" rx="4" fill="#2A2624" stroke="#111" stroke-width="2" /> : <ellipse cx={hub.x - b.w * 0.42} cy={hub.y} rx="4" ry="12" fill="#120C08" />}
      </g>
      <circle cx={hub.x} cy={hub.y} r="9" fill="#3A2A18" />
      {stars && (
        <g class="steam-in">
          <circle cx={v.x + v.w / 2} cy={v.y + v.h / 2} r={v.w / 2} fill="#0B1230" stroke="#3A2A18" stroke-width="10" />
          {Array.from({ length: 26 }, (_, i) => {
            const a = i * 2.4;
            const q = (v.w / 2 - 18) * Math.sqrt((i + 1) / 27);
            return <circle key={i} cx={v.x + v.w / 2 + Math.cos(a) * q} cy={v.y + v.h / 2 + Math.sin(a) * q} r={i % 5 ? 1.3 : 2.4} fill="#C9D4F0" />;
          })}
          <LightDrawing d={stars} r={{ x: v.x + v.w * 0.12, y: v.y + v.h * 0.28, w: v.w * 0.76, h: v.h * 0.44 }} />
        </g>
      )}
    </g>
  );
}

/** Where the little drawer under the canvas is. */
export function easelDrawer(b: Box): Box {
  return { x: b.x + b.w * 0.24, y: b.y + b.h * 0.66, w: b.w * 0.52, h: b.h * 0.1 };
}

/** An easel with a picture drawn in but not painted; its palette, and a drawer that opens once it is done. */
export function EaselArt({ b, fills, paints, brush, open }: { b: Box; fills: (Paint | null)[]; paints: boolean; brush: boolean; open: boolean }) {
  const c = { x: b.x + b.w * 0.1, y: b.y + b.h * 0.06, w: b.w * 0.8, h: b.h * 0.52 };
  const d = easelDrawer(b);
  return (
    <g>
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h + 2} rx={b.w * 0.5} ry="7" fill="#000" opacity="0.2" />
      {[[0.5, 0, 0.5, 0.95], [0.42, 0.02, 0.06, 1], [0.58, 0.02, 0.94, 1]].map(([x1 = 0, y1 = 0, x2 = 0, y2 = 0]) => <line key={x2} x1={b.x + b.w * x1} y1={b.y + b.h * y1} x2={b.x + b.w * x2} y2={b.y + b.h * y2} stroke="#8A6238" stroke-width="9" stroke-linecap="round" />)}
      <LittleScene b={c} fills={fills} line="#6A5A44" lw={2.5} />
      <rect x={c.x} y={c.y} width={c.w} height={c.h} fill="none" stroke="#C9B48A" stroke-width="5" />
      <rect x={b.x + b.w * 0.04} y={b.y + b.h * 0.59} width={b.w * 0.92} height={b.h * 0.05} rx="2" fill="#A87A48" stroke="#5A3A1C" stroke-width="2" />
      {/* The drawer, shut flush or pulled out. */}
      <rect x={d.x} y={d.y - 3} width={d.w} height={d.h} fill={open ? '#2A1A0E' : '#8A6238'} stroke="#5A3A1C" stroke-width="2" />
      {open ? <rect x={d.x - 3} y={d.y + d.h * 0.62} width={d.w + 6} height={d.h * 0.6} fill="#A87A48" stroke="#5A3A1C" stroke-width="2" /> : null}
      {paints && (
        <g>
          <path d={`M${b.x + b.w * 0.7} ${b.y + b.h * 0.57} q${b.w * 0.2} ${-b.h * 0.07} ${b.w * 0.3} ${b.h * 0.01} q${-b.w * 0.02} ${b.h * 0.05} ${-b.w * 0.16} ${b.h * 0.03} Z`} fill="#C99A5E" stroke="#5A3A1C" stroke-width="1.5" />
          {(['red', 'yellow', 'blue'] as const).map((p, i) => <circle key={p} cx={b.x + b.w * (0.79 + i * 0.065)} cy={b.y + b.h * 0.555} r="4.5" fill={PAINT_HEX[p]} />)}
        </g>
      )}
      {brush && <path d={`M${b.x + b.w * 0.08} ${b.y + b.h * 0.58} l${b.w * 0.34} ${-b.h * 0.012}`} stroke="#3A2A18" stroke-width="4" stroke-linecap="round" />}
    </g>
  );
}

/** The alcove behind the shutter. */
export function alcoveOf(b: Box): Box {
  return { x: b.x + b.w * 0.04, y: b.y + b.h * 0.56, w: b.w * 0.56, h: b.h * 0.36 };
}

/** An iron shutter over an alcove; its rope runs up over a pulley and down to a hook. A full bucket on the hook lifts it. */
export function ShutterArt({ b, hung, up }: { b: Box; hung: boolean; up: boolean }) {
  const a = alcoveOf(b);
  const wheel = { x: b.x + b.w * 0.58, y: b.y + b.h * 0.07, r: b.w * 0.1 };
  const left = a.x + a.w / 2;
  const right = wheel.x + wheel.r + (left < wheel.x ? b.w * 0.14 : 0);
  const lift = up ? a.h * 0.86 : 0;
  const hook = b.y + b.h * (up ? 0.72 : hung ? 0.4 : 0.36);
  return (
    <g>
      <rect x={a.x - 9} y={a.y - 9} width={a.w + 18} height={a.h + 18} fill="#8A8478" stroke="#4A463E" stroke-width="3" />
      <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="#14100C" />
      <g class={up ? 'shutter-up' : undefined}>
        <rect x={a.x} y={a.y - lift} width={a.w} height={a.h} fill="#4E5456" stroke="#24282A" stroke-width="2.5" />
        {[0.2, 0.4, 0.6, 0.8].map((f) => <line key={f} x1={a.x} y1={a.y - lift + a.h * f} x2={a.x + a.w} y2={a.y - lift + a.h * f} stroke="#2E3436" stroke-width="3" />)}
        <circle cx={left} cy={a.y - lift + 7} r="6" fill="none" stroke="#24282A" stroke-width="3" />
      </g>
      <path d={`M${left} ${a.y - lift + 4} V${wheel.y + 10} Q${left} ${wheel.y - wheel.r} ${wheel.x} ${wheel.y - wheel.r} T${right} ${wheel.y + 10} V${hook}`} fill="none" stroke="#A88A5A" stroke-width="5" />
      <circle cx={wheel.x} cy={wheel.y} r={wheel.r} fill="url(#g-steel)" stroke="#3E4648" stroke-width="3" />
      <circle cx={wheel.x} cy={wheel.y} r="4" fill="#2A2624" />
      <path d={`M${right} ${hook} v8 q0 12 -9 12 q-8 0 -8 -8`} fill="none" stroke="#3E4648" stroke-width="5" stroke-linecap="round" />
      {hung && <BucketShape x={right - 4} y={hook + 46} s={0.95} water={up} />}
    </g>
  );
}

/** A wooden bucket with iron hoops; a hole near the bottom, or none. */
export function BucketShape({ x, y, s = 1, hole = false, water = false }: { x: number; y: number; s?: number; hole?: boolean; water?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <path d="M-22 -18 C-22 -42 22 -42 22 -18" fill="none" stroke="#3E4648" stroke-width="3.5" />
      <path d="M-24 -18 L-18 28 H18 L24 -18 Z" fill="#9A6E3E" stroke="#4A3018" stroke-width="2" />
      {[-9, 8].map((lx) => <line key={lx} x1={lx * 1.2} y1="-18" x2={lx} y2="28" stroke="#6A4826" stroke-width="1.5" />)}
      <path d="M-23 -8 H23 M-20 16 H20" stroke="#4E5456" stroke-width="5" />
      <ellipse cx="0" cy="-18" rx="24" ry="6" fill={water ? '#7FA8B4' : '#3A2614'} stroke="#4A3018" stroke-width="2" />
      {hole && <ellipse cx="6" cy="4" rx="5.5" ry="4.5" fill="#1A100A" stroke="#4A3018" stroke-width="1" />}
    </g>
  );
}

/** A mouse of painted tin, on wheels. */
function Mouse({ wound = false, magnet = false }: { wound?: boolean; magnet?: boolean }) {
  return (
    <g>
      <path d="M-26 8 q-16 -2 -14 -16" fill="none" stroke="#6A4A3A" stroke-width="3" />
      <path d="M-28 10 C-28 -18 6 -22 30 6 L30 10 Z" fill="#8A929A" stroke="#3E4648" stroke-width="2" />
      <circle cx="4" cy="-13" r="7" fill="#A8B0B8" stroke="#3E4648" stroke-width="2" />
      <circle cx="18" cy="-2" r="2.2" fill="#1A1410" />
      {[-16, 14].map((wx) => <circle key={wx} cx={wx} cy="12" r="5" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />)}
      {wound ? <path d="M-8 -2 m-7 -6 a5 5 0 1 0 7 6 a5 5 0 1 0 7 -6" fill="none" stroke="#D9B45A" stroke-width="3.5" /> : <rect x="-11" y="-4" width="6" height="6" fill="#1A1410" />}
      {magnet && <path d="M42 -8 H36 A9 9 0 0 0 36 12 H42" fill="none" stroke="#B3261E" stroke-width="6" />}
    </g>
  );
}

function Ladle({ fill }: { fill?: 'spoon' | 'metal' }) {
  return (
    <g>
      <line x1="-2" y1="4" x2="42" y2="-18" stroke="#24282A" stroke-width="7" stroke-linecap="round" />
      <line x1="-2" y1="4" x2="42" y2="-18" stroke="#6E787C" stroke-width="4" stroke-linecap="round" />
      <path d="M-36 0 a17 15 0 0 0 34 0 Z" fill="#4E5456" stroke="#24282A" stroke-width="2" />
      <ellipse cx="-19" cy="0" rx="17" ry="5" fill={fill === 'metal' ? '#E8EEF2' : '#24282A'} stroke="#24282A" stroke-width="2" />
      {fill === 'spoon' && <path d="M-28 -2 l8 -16 q4 -8 8 -2 q2 6 -5 8 l-6 12" fill="#B8BEC0" stroke="#5E6668" stroke-width="1.5" />}
      {fill === 'metal' && <ellipse class="glint" cx="-22" cy="0" rx="8" ry="2.2" fill="#FFFFFF" />}
    </g>
  );
}

function Soap({ metal = false }: { metal?: boolean }) {
  return (
    <g>
      <rect x="-32" y="-18" width="64" height="38" rx="9" fill="#DCC9A0" stroke="#8A7448" stroke-width="2" />
      <path d="M-32 8 q32 12 64 0" fill="none" stroke="#B8A274" stroke-width="2" />
      <g fill="none" stroke={metal ? '#EAF0F2' : '#A68E5E'} stroke-linecap="round">
        <circle cx="-15" cy="-2" r="6.5" stroke-width="5" />
        <path d="M-8 -2 H20 m-6 0 v7 m6 -7 v6" stroke-width="5" />
      </g>
    </g>
  );
}

/** The small things of these lines, drawn about 70 across, centred. */
const THINGS: Partial<Record<ItemDef['kind'], () => preact.JSX.Element>> = {
  soap: () => <Soap />,
  mould: () => <Soap metal />,
  spoon: () => (
    <g>
      <line x1="-4" y1="4" x2="34" y2="-14" stroke="#5E6668" stroke-width="7" stroke-linecap="round" />
      <line x1="-4" y1="4" x2="34" y2="-14" stroke="#C4CACC" stroke-width="4" stroke-linecap="round" />
      <ellipse cx="-18" cy="10" rx="17" ry="10" transform="rotate(-25 -18 10)" fill="#C4CACC" stroke="#5E6668" stroke-width="2" />
      <ellipse cx="-18" cy="9" rx="10" ry="5" transform="rotate(-25 -18 9)" fill="#9AA2A4" />
    </g>
  ),
  ladle: () => <Ladle />,
  'ladle-spoon': () => <Ladle fill="spoon" />,
  molten: () => <Ladle fill="metal" />,
  mouse: () => <Mouse />,
  'mouse-wound': () => <Mouse wound />,
  'mouse-magnet': () => <Mouse wound magnet />,
  newspaper: () => (
    <g>
      <path d="M-34 -10 L26 -18 L36 12 L-24 20 Z" fill="#E6E0CE" stroke="#8A8470" stroke-width="2" />
      <path d="M-28 -6 L22 -13" stroke="#3A342A" stroke-width="5" />
      {[0, 6, 12].map((d) => <path key={d} d={`M${-25 + d * 0.3} ${1 + d} L${-1 + d * 0.3} ${-2 + d} M${4 + d * 0.3} ${-3 + d} L${26 + d * 0.3} ${-6 + d}`} stroke="#8A8470" stroke-width="2" />)}
    </g>
  ),
  needle: () => (
    <g>
      <line x1="-36" y1="14" x2="32" y2="-14" stroke="#4A5254" stroke-width="5.5" stroke-linecap="round" />
      <line x1="-36" y1="14" x2="32" y2="-14" stroke="#C9D0D2" stroke-width="3" stroke-linecap="round" />
      <circle cx="33" cy="-15" r="6" fill="#8E2F22" stroke="#4A1810" stroke-width="1.5" />
    </g>
  ),
  letter: () => (
    <g>
      <rect x="-34" y="-20" width="68" height="42" fill="#EFE6CC" stroke="#8A7A54" stroke-width="2" />
      <path d="M-34 -20 L0 6 L34 -20" fill="none" stroke="#B8A67A" stroke-width="2" />
      <circle cx="0" cy="5" r="9" fill="#9E1F18" stroke="#5A100C" stroke-width="2" />
      <circle cx="0" cy="5" r="4" fill="none" stroke="#5A100C" stroke-width="1.5" />
    </g>
  ),
  'letter-blank': () => (
    <g>
      <path d="M-30 -22 H30 V22 H-30 Z" fill="#F3ECD6" stroke="#B9A57A" stroke-width="2" />
      <path d="M-10 -22 V22 M10 -22 V22" stroke="#DCD0AE" stroke-width="1.5" />
    </g>
  ),
  pendulum: () => (
    <g>
      <line x1="-38" y1="-6" x2="16" y2="2" stroke="#7A5C1C" stroke-width="6" stroke-linecap="round" />
      <line x1="-38" y1="-6" x2="16" y2="2" stroke="#D9B45A" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="25" cy="4" r="16" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
      <circle cx="25" cy="4" r="9" fill="none" stroke="#4A3410" stroke-width="1" opacity="0.6" />
    </g>
  ),
  eyepiece: () => (
    <g>
      <rect x="-20" y="-11" width="26" height="22" rx="3" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
      <rect x="6" y="-15" width="16" height="30" rx="5" fill="#2A2624" stroke="#111" stroke-width="2" />
      <ellipse cx="22" cy="0" rx="4" ry="11" fill="#BFD8E0" stroke="#111" stroke-width="1.5" />
      {[-15, -10, -5].map((lx) => <line key={lx} x1={lx} y1="-10" x2={lx} y2="10" stroke="#7A5C1C" stroke-width="1.5" />)}
    </g>
  ),
  paintbox: () => (
    <g>
      <path d="M-34 -8 L-28 -26 H30 L34 -8 Z" fill="#7A5030" stroke="#3A2414" stroke-width="2" />
      <rect x="-36" y="-8" width="72" height="26" rx="3" fill="#8A6238" stroke="#3A2414" stroke-width="2" />
      <rect x="-30" y="-4" width="60" height="16" fill="#E9DFC8" />
      {(['red', 'yellow', 'blue'] as const).map((p, i) => <rect key={p} x={-26 + i * 19} y="-1" width="14" height="10" rx="2" fill={PAINT_HEX[p]} stroke="#3A2414" stroke-width="1" />)}
    </g>
  ),
  brush: () => (
    <g>
      <line x1="-36" y1="12" x2="12" y2="-6" stroke="#8E2F22" stroke-width="5" stroke-linecap="round" />
      <line x1="10" y1="-5" x2="20" y2="-9" stroke="#C9D0D2" stroke-width="7" />
      <path d="M19 -14 Q34 -20 38 -16 Q34 -8 22 -5 Z" fill="#5A3A20" stroke="#2A1A0E" stroke-width="1.5" />
    </g>
  ),
  bucket: () => <BucketShape x={0} y={2} s={0.9} hole />,
  'bucket-sound': () => <BucketShape x={0} y={2} s={0.9} />,
  candle: () => (
    <g>
      <path d="M-12 18 V-6 q3 -7 8 -3 q6 -5 9 2 q6 -1 6 4 V18 Z" fill="#EFE3BE" stroke="#A8925E" stroke-width="2" />
      <path d="M2 -8 q-1 -8 3 -12" fill="none" stroke="#2A2018" stroke-width="2.5" />
      <path d="M-18 18 H18 q-2 6 -18 6 t-18 -6" fill="#E0D2A4" stroke="#A8925E" stroke-width="1.5" />
    </g>
  ),
};

/** One of these things, or nothing if it is not one of them. */
export function madeThing(item: ItemDef, x: number, y: number, s: number): preact.JSX.Element | null {
  const draw = THINGS[item.kind];
  return draw ? (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      {draw()}
    </g>
  ) : null;
}

/** A page with a drawing browned onto it, in lemon juice. */
export function WarmedPage({ d, x, y, w }: { d: Drawing; x: number; y: number; w: number }) {
  const h = w * 0.66;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#EFE2BE" stroke="#A8925E" stroke-width={w * 0.008} />
      <rect x={x + w * 0.05} y={y + h * 0.08} width={w * 0.9} height={h * 0.84} fill="#D9B878" opacity="0.25" />
      <FingerDrawing d={d} x={x + w * 0.07} y={y + h * 0.15} w={w * 0.86} h={h * 0.7} ink="#8A4E1E" />
    </g>
  );
}

/** A page of an almanac: the moon coming up over a hill, and under it a clock face with the hour. */
export function AlmanacPage({ hour, minute, x, y, w }: { hour: number; minute: number; x: number; y: number; w: number }) {
  const h = w * 0.72;
  const [cx, cy, r] = [x + w * 0.7, y + h * 0.5, h * 0.34];
  const hand = (deg: number, len: number, sw: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return <line x1={cx} y1={cy} x2={cx + Math.cos(a) * len} y2={cy + Math.sin(a) * len} stroke="#2B2118" stroke-width={sw} stroke-linecap="round" />;
  };
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#F3ECD6" stroke="#B9A57A" stroke-width={w * 0.008} />
      <rect x={x + w * 0.07} y={y + h * 0.16} width={w * 0.34} height={h * 0.68} fill="#24305C" stroke="#3A2E1E" stroke-width={w * 0.006} />
      <circle cx={x + w * 0.24} cy={y + h * 0.58} r={w * 0.085} fill="#F3E9B8" />
      <path d={`M${x + w * 0.07} ${y + h * 0.72} Q${x + w * 0.2} ${y + h * 0.56} ${x + w * 0.41} ${y + h * 0.7} V${y + h * 0.84} H${x + w * 0.07} Z`} fill="#141A30" />
      {[[0.13, 0.26], [0.31, 0.22], [0.36, 0.38], [0.12, 0.44]].map(([fx = 0, fy = 0]) => <circle key={fx} cx={x + w * fx} cy={y + h * fy} r={w * 0.007} fill="#F3E9B8" />)}
      <path d={`M${x + w * 0.24} ${y + h * 0.42} v${-h * 0.12} m${-w * 0.025} ${h * 0.045} l${w * 0.025} ${-h * 0.045} l${w * 0.025} ${h * 0.045}`} fill="none" stroke="#F3E9B8" stroke-width={w * 0.01} />
      <circle cx={cx} cy={cy} r={r} fill="#FFFDF4" stroke="#3A2E1E" stroke-width={w * 0.01} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return <circle key={i} cx={cx + Math.cos(a) * r * 0.84} cy={cy + Math.sin(a) * r * 0.84} r={w * (i % 3 ? 0.005 : 0.01)} fill="#3A2E1E" />;
      })}
      {hand((hour % 12) * 30 + minute / 2, r * 0.48, w * 0.02)}
      {hand(minute * 6, r * 0.74, w * 0.012)}
    </g>
  );
}
