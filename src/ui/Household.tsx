// The house at work: a stone sink and its tap, a cooking stove, a mirror that
// steam brings a drawing out on, a tall vase, a chimney breast with a ledge
// inside, and the fireplace things fall into. And the things that go with
// them: a kettle, matches, a broom, a tap handle. Drawn in code, in the same
// painted style as the rest.

import type { Dir, Motif } from '../core/types';
import { MotifIcon } from './Locks';
import type { Box } from './Systems';

/** A finger drawing on a mirror: pictures, arrows or numbers, side by side. */
export type Drawing = { motifs?: Motif[]; dirs?: Dir[]; digits?: string };

/** Where a thing that floats up shows: at the vase's neck. */
export function urnNeck(b: Box): Box {
  return { x: b.x + b.w * 0.2, y: b.y - b.h * 0.08, w: b.w * 0.6, h: b.h * 0.14 };
}

/** The hearth, where things land in the ash. */
export function hearthOf(b: Box): Box {
  return { x: b.x + b.w * 0.25, y: b.y + b.h * 0.62, w: b.w * 0.5, h: b.h * 0.2 };
}

/** A stone sink on brick legs, with a brass tap; its handle may be gone. Water runs once the tap is mended. */
export function SinkArt({ b, running, bare }: { b: Box; running: boolean; bare: boolean }) {
  const tapX = b.x + b.w * 0.5;
  const top = b.y + b.h * 0.42;
  return (
    <g>
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h + 3} rx={b.w * 0.5} ry={7} fill="#000" opacity="0.2" />
      {[0.1, 0.78].map((f) => <rect key={f} x={b.x + b.w * f} y={top + b.h * 0.22} width={b.w * 0.12} height={b.h * 0.36} fill="#9A4E34" stroke="#5A2E18" stroke-width="2" />)}
      <rect x={b.x} y={top} width={b.w} height={b.h * 0.24} rx="4" fill="#B9B3A6" stroke="#5E5A50" stroke-width="2.5" />
      <rect x={b.x + b.w * 0.08} y={top + 3} width={b.w * 0.84} height={b.h * 0.08} rx="3" fill="#6E6A60" />
      {/* The tap: a brass pipe out of the wall, curving down. */}
      <path d={`M${tapX} ${b.y} L${tapX} ${b.y + b.h * 0.14} Q${tapX} ${b.y + b.h * 0.2} ${tapX + b.w * 0.08} ${b.y + b.h * 0.2} L${tapX + b.w * 0.1} ${b.y + b.h * 0.3}`} fill="none" stroke="url(#g-brass)" stroke-width={b.w * 0.05} stroke-linecap="round" />
      <circle cx={tapX} cy={b.y + b.h * 0.08} r={b.w * 0.035} fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="1" />
      {bare ? (
        <rect x={tapX - 2} y={b.y + b.h * 0.08 - b.w * 0.07} width="4" height={b.w * 0.07} fill="#7A7468" />
      ) : (
        <path d={`M${tapX - b.w * 0.09} ${b.y + b.h * 0.0} L${tapX + b.w * 0.09} ${b.y + b.h * 0.0}`} stroke="url(#g-brass)" stroke-width={b.w * 0.035} stroke-linecap="round" />
      )}
      {running && <rect class="tap-run" x={tapX + b.w * 0.09} y={b.y + b.h * 0.3} width={b.w * 0.025} height={top - b.y - b.h * 0.3 + 4} fill="#9CC3D0" opacity="0.8" />}
    </g>
  );
}

/** A black iron stove with a firebox door; lit, the door glows. */
export function StoveArt({ b, lit }: { b: Box; lit: boolean }) {
  return (
    <g>
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h + 3} rx={b.w * 0.5} ry={7} fill="#000" opacity="0.22" />
      <rect x={b.x + b.w * 0.42} y={b.y} width={b.w * 0.12} height={b.h * 0.3} fill="#2A2624" stroke="#111" stroke-width="2" />
      <rect x={b.x} y={b.y + b.h * 0.28} width={b.w} height={b.h * 0.62} rx="4" fill="#33302C" stroke="#111" stroke-width="2.5" />
      <rect x={b.x - b.w * 0.03} y={b.y + b.h * 0.26} width={b.w * 1.06} height={b.h * 0.06} rx="2" fill="#4A4642" stroke="#111" stroke-width="2" />
      {[0.25, 0.7].map((f) => <ellipse key={f} cx={b.x + b.w * f} cy={b.y + b.h * 0.29} rx={b.w * 0.11} ry={b.h * 0.015} fill="#1C1A18" />)}
      {/* The firebox door, with a grille. */}
      <rect x={b.x + b.w * 0.2} y={b.y + b.h * 0.46} width={b.w * 0.6} height={b.h * 0.3} rx="3" fill={lit ? '#E2742A' : '#24201E'} stroke="#8A7A5A" stroke-width="2" />
      {lit && <rect class="fire-flicker" x={b.x + b.w * 0.22} y={b.y + b.h * 0.48} width={b.w * 0.56} height={b.h * 0.26} fill="#FFC05A" opacity="0.6" />}
      {[0.32, 0.44, 0.56, 0.68].map((f) => <line key={f} x1={b.x + b.w * f} y1={b.y + b.h * 0.47} x2={b.x + b.w * f} y2={b.y + b.h * 0.75} stroke="#8A7A5A" stroke-width="2" />)}
      {[0.08, 0.86].map((f) => <rect key={f} x={b.x + b.w * f} y={b.y + b.h * 0.9} width={b.w * 0.06} height={b.h * 0.1} fill="#1C1A18" />)}
    </g>
  );
}

/** What a finger drew: pictures, arrows or numbers in a row. */
export function FingerDrawing({ d, x, y, w, h, ink = '#4E6A74' }: { d: Drawing; x: number; y: number; w: number; h: number; ink?: string }) {
  // Wiped through the mist: the dark glass shows where the finger went.
  const items: ('m' | 'd' | 'n')[] = d.motifs ? d.motifs.map(() => 'm') : d.dirs ? d.dirs.map(() => 'd') : (d.digits ?? '').split('').map(() => 'n');
  const n = items.length || 1;
  const step = w / n;
  const r = Math.min(step, h) * 0.36;
  const angle: Record<Dir, number> = { U: -90, R: 0, D: 90, L: 180 };
  return (
    <g aria-hidden="true" opacity="0.9">
      {items.map((_, i) => {
        const cx = x + step * (i + 0.5);
        const cy = y + h / 2 + (i % 2 ? r * 0.15 : -r * 0.1);
        if (d.motifs) return <MotifIcon key={i} motif={d.motifs[i] as Motif} x={cx} y={cy} r={r} color={ink} />;
        if (d.dirs) {
          const a = angle[d.dirs[i] as Dir];
          return (
            <g key={i} transform={`rotate(${a} ${cx} ${cy})`}>
              <path d={`M${cx - r} ${cy} L${cx + r * 0.7} ${cy} M${cx + r * 0.2} ${cy - r * 0.5} L${cx + r} ${cy} L${cx + r * 0.2} ${cy + r * 0.5}`} fill="none" stroke={ink} stroke-width={r * 0.22} stroke-linecap="round" stroke-linejoin="round" />
            </g>
          );
        }
        return (
          <text key={i} x={cx} y={cy + r * 0.45} text-anchor="middle" font-size={r * 1.5} font-family="'Comic Sans MS', 'Segoe Print', cursive" fill={ink}>
            {d.digits?.[i]}
          </text>
        );
      })}
    </g>
  );
}

/**
 * A mirror in a carved frame. Most of the time just glass, with a few faint
 * smudges; in steam it clouds over, and the drawing a finger left shows clear.
 */
export function MirrorArt({ b, steam, drawing }: { b: Box; steam: boolean; drawing?: Drawing }) {
  const g = { x: b.x + b.w * 0.12, y: b.y + b.h * 0.1, w: b.w * 0.76, h: b.h * 0.8 };
  return (
    <g>
      <rect x={b.x + 3} y={b.y + 4} width={b.w} height={b.h} rx={b.w * 0.2} fill="#000" opacity="0.15" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={b.w * 0.2} fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="3" />
      <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={b.w * 0.12} fill="#C9D6DA" />
      <path d={`M${g.x + g.w * 0.15} ${g.y + g.h * 0.2} L${g.x + g.w * 0.35} ${g.y + g.h * 0.05} M${g.x + g.w * 0.12} ${g.y + g.h * 0.36} L${g.x + g.w * 0.48} ${g.y + g.h * 0.08}`} stroke="#FFFFFF" stroke-width="3" opacity="0.5" />
      {steam ? (
        <g class="steam-in">
          <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={b.w * 0.12} fill="#E8EEF0" opacity="0.88" />
          {drawing && (
            <g>
              {/* Where the finger went, the glass shows clear and dark through the mist. */}
              <FingerDrawing d={drawing} x={g.x + g.w * 0.06} y={g.y + g.h * 0.25} w={g.w * 0.88} h={g.h * 0.5} />
            </g>
          )}
        </g>
      ) : (
        // Faint smudges: someone drew here once.
        <g opacity="0.16">
          {[0.25, 0.5, 0.75].map((f) => <path key={f} d={`M${g.x + g.w * (f - 0.1)} ${g.y + g.h * 0.45} q${g.w * 0.05} -${g.h * 0.08} ${g.w * 0.1} 0 t${g.w * 0.08} ${g.h * 0.06}`} fill="none" stroke="#7A8A90" stroke-width="3" stroke-linecap="round" />)}
        </g>
      )}
    </g>
  );
}

/** A tall glazed vase with a narrow neck. Filled, water shows at the neck. */
export function UrnArt({ b, full }: { b: Box; full: boolean }) {
  const cx = b.x + b.w / 2;
  const neckW = b.w * 0.22;
  return (
    <g>
      <ellipse cx={cx} cy={b.y + b.h + 3} rx={b.w * 0.4} ry={6} fill="#000" opacity="0.2" />
      <path
        d={`M${cx - neckW} ${b.y} L${cx - neckW} ${b.y + b.h * 0.18} C${cx - b.w * 0.55} ${b.y + b.h * 0.3} ${cx - b.w * 0.55} ${b.y + b.h * 0.85} ${cx - b.w * 0.25} ${b.y + b.h} L${cx + b.w * 0.25} ${b.y + b.h} C${cx + b.w * 0.55} ${b.y + b.h * 0.85} ${cx + b.w * 0.55} ${b.y + b.h * 0.3} ${cx + neckW} ${b.y + b.h * 0.18} L${cx + neckW} ${b.y} Z`}
        fill="#2F5A6A"
        stroke="#16303A"
        stroke-width="2.5"
      />
      <path d={`M${cx - b.w * 0.34} ${b.y + b.h * 0.5} Q${cx} ${b.y + b.h * 0.58} ${cx + b.w * 0.34} ${b.y + b.h * 0.5}`} fill="none" stroke="#C9A66B" stroke-width="3" />
      <path d={`M${cx - b.w * 0.3} ${b.y + b.h * 0.42} Q${cx - b.w * 0.36} ${b.y + b.h * 0.6} ${cx - b.w * 0.26} ${b.y + b.h * 0.78}`} fill="none" stroke="#FFFFFF" stroke-width="4" opacity="0.25" />
      <ellipse cx={cx} cy={b.y} rx={neckW + 3} ry={b.h * 0.025} fill="#16303A" />
      {full && <ellipse cx={cx} cy={b.y + 2} rx={neckW - 2} ry={b.h * 0.015} fill="#7FA8B4" />}
    </g>
  );
}

/**
 * A chimney breast: plastered brick from the floor up, with a small dark
 * opening where an old stove pipe went in, and a brick ledge inside it.
 * Something may lie on the ledge.
 */
export function ChimneyArt({ b, ledge }: { b: Box; ledge: boolean }) {
  // The breast runs from the floor up out of sight; the opening is at about eye height.
  const top = b.y - 1000;
  const hole = { x: b.x + b.w * 0.22, y: b.y + b.h * 0.12, w: b.w * 0.56, h: b.h * 0.13 };
  return (
    <g>
      <rect x={b.x} y={top} width={b.w} height={b.y + b.h - top} fill="#CDBEA2" stroke="#7A6646" stroke-width="2" />
      <rect x={b.x + b.w - 10} y={top} width="10" height={b.y + b.h - top} fill="#000" opacity="0.08" />
      <rect x={b.x - 4} y={b.y + b.h - 18} width={b.w + 8} height="18" fill="#6B4226" stroke="#24140C" stroke-width="2" />
      <rect x={hole.x - 8} y={hole.y - 8} width={hole.w + 16} height={hole.h + 16} rx="4" fill="#8A4A32" stroke="#5A2E18" stroke-width="2" />
      <rect x={hole.x} y={hole.y} width={hole.w} height={hole.h} fill="#140E0A" />
      {/* The ledge inside, and what lies on it. */}
      <rect x={hole.x + 4} y={hole.y + hole.h * 0.72} width={hole.w - 8} height={hole.h * 0.12} fill="#5A3020" />
      {ledge && (
        <g>
          <rect x={hole.x + hole.w * 0.55} y={hole.y + hole.h * 0.5} width={hole.w * 0.22} height={hole.h * 0.22} rx="3" fill="#B08A3C" />
          <circle class="glint" cx={hole.x + hole.w * 0.62} cy={hole.y + hole.h * 0.55} r={hole.h * 0.07} fill="#FFF4C8" />
        </g>
      )}
    </g>
  );
}

/** A brick fireplace with an iron grate: grey ash, a fire burning in it, or the black coals of one put out. */
export function FireplaceArt({ b, fire, glow }: { b: Box; fire?: 'burning' | 'out'; glow?: boolean }) {
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#9A4E34" stroke="#5A2E18" stroke-width="2.5" />
      {Array.from({ length: 6 }, (_, r) => (
        <line key={r} x1={b.x} y1={b.y + (r + 1) * b.h * 0.14} x2={b.x + b.w} y2={b.y + (r + 1) * b.h * 0.14} stroke="#7A3A24" stroke-width="1.5" opacity="0.6" />
      ))}
      <rect x={b.x - b.w * 0.06} y={b.y - b.h * 0.06} width={b.w * 1.12} height={b.h * 0.1} rx="3" fill="#6B4226" stroke="#24140C" stroke-width="2" />
      <path d={`M${b.x + b.w * 0.18} ${b.y + b.h} L${b.x + b.w * 0.18} ${b.y + b.h * 0.42} Q${b.x + b.w * 0.5} ${b.y + b.h * 0.18} ${b.x + b.w * 0.82} ${b.y + b.h * 0.42} L${b.x + b.w * 0.82} ${b.y + b.h} Z`} fill="#140E0A" />
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h * 0.92} rx={b.w * 0.28} ry={b.h * 0.06} fill="#8A8680" />
      {fire && [0.34, 0.44, 0.54, 0.64].map((f, n) => <circle key={`c${f}`} cx={b.x + b.w * f} cy={b.y + b.h * (n % 2 ? 0.86 : 0.83)} r={b.w * 0.05} fill={fire === 'burning' ? '#B8401E' : '#2A2624'} stroke="#1C1410" stroke-width="1.5" />)}
      {fire === 'burning' &&
        [1, 0.62].map((k) => (
          <g key={k} class={k < 1 ? 'fire-flicker' : undefined}>
            {[[0.36, 0.26], [0.5, 0.38], [0.64, 0.28]].map(([f = 0, full = 0]) => {
              const h = full * k;
              const w = 0.075 * k;
              return <path key={f} d={`M${b.x + b.w * (f - w)} ${b.y + b.h * 0.84} Q${b.x + b.w * (f - w)} ${b.y + b.h * (0.84 - h * 0.6)} ${b.x + b.w * f} ${b.y + b.h * (0.84 - h)} Q${b.x + b.w * (f + w)} ${b.y + b.h * (0.84 - h * 0.6)} ${b.x + b.w * (f + w)} ${b.y + b.h * 0.84} Z`} fill={k < 1 ? '#FFE08A' : '#F07A1E'} />;
            })}
          </g>
        ))}
      {glow && <circle class="glint" cx={b.x + b.w * 0.52} cy={b.y + b.h * 0.8} r="6" fill="#FFF4C8" />}
      {[0.3, 0.4, 0.5, 0.6, 0.7].map((f) => <line key={f} x1={b.x + b.w * f} y1={b.y + b.h * 0.7} x2={b.x + b.w * f} y2={b.y + b.h * 0.88} stroke="#2A2624" stroke-width="3" />)}
      <line x1={b.x + b.w * 0.26} y1={b.y + b.h * 0.72} x2={b.x + b.w * 0.74} y2={b.y + b.h * 0.72} stroke="#2A2624" stroke-width="3" />
    </g>
  );
}

/** A copper kettle; full, a drip on the spout. */
export function KettleShape({ x, y, s = 1, full = false }: { x: number; y: number; s?: number; full?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <path d="M-22 16 C-28 -6 -16 -16 0 -16 C16 -16 28 -6 22 16 Z" fill="#B8683A" stroke="#5A2E18" stroke-width="2" />
      <path d="M20 4 L34 -10" stroke="#5A2E18" stroke-width="6" stroke-linecap="round" />
      <path d="M20 4 L34 -10" stroke="#B8683A" stroke-width="3.5" stroke-linecap="round" />
      <path d="M-12 -16 C-12 -30 12 -30 12 -16" fill="none" stroke="#2A2624" stroke-width="3.5" />
      <ellipse cx="0" cy="-16" rx="9" ry="3" fill="#8A4A2A" />
      {full && <circle cx="36" cy="-4" r="2.6" fill="#9CC3D0" />}
    </g>
  );
}

/** A small box of matches, slid half open. */
export function MatchesShape({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <rect x="-24" y="-10" width="40" height="22" rx="2" fill="#C9A66B" stroke="#4A3410" stroke-width="2" />
      <rect x="-8" y="-14" width="34" height="20" rx="2" fill="#E9DFC8" stroke="#4A3410" stroke-width="1.5" />
      {[-2, 6, 14].map((mx) => (
        <g key={mx}>
          <line x1={mx} y1="-12" x2={mx + 10} y2="-12" stroke="#E2C9A0" stroke-width="2.5" />
          <circle cx={mx + 11} cy="-12" r="2.2" fill="#A63A24" />
        </g>
      ))}
    </g>
  );
}

/** A long-handled broom, lying across. */
export function BroomShape({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-20)`} aria-hidden="true">
      <line x1="-40" y1="0" x2="22" y2="0" stroke="#8A6238" stroke-width="4" stroke-linecap="round" />
      <path d="M20 -10 L40 -14 L40 14 L20 10 Z" fill="#C9A66B" stroke="#7A6646" stroke-width="1.5" />
      {[-8, -3, 2, 7].map((dy) => <line key={dy} x1="26" y1={dy} x2="40" y2={dy * 1.3} stroke="#7A6646" stroke-width="1" />)}
    </g>
  );
}

/** A brass cross-handle off a tap, with a square hole. */
export function TapHandleShape({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <path d="M-24 -4 L24 -4 L24 4 L-24 4 Z" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <path d="M-4 -20 L4 -20 L4 20 L-4 20 Z" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <circle cx="0" cy="0" r="8" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="1.5" />
      <rect x="-3" y="-3" width="6" height="6" fill="#1E1410" />
    </g>
  );
}
