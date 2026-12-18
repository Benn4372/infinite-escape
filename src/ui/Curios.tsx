// Small things about the house: a music box on its stand, with its little
// winding key; a wilted plant in a pot, and the watering can that brings it
// back. Drawn in code, in the same painted style as the rest.

import { colorDef } from '../core/markers';
import type { PropColor } from '../core/types';
import type { Box } from './Systems';

/** Where the music box's cylinder shows once the lid is up, in a box drawn in `b`. */
export function cylinderOf(b: Box): Box {
  return { x: b.x + b.w * 0.16, y: b.y + b.h * 0.34, w: b.w * 0.68, h: b.h * 0.16 };
}

/** The winding hole on the music box's right side. */
export function winderPoint(b: Box): { x: number; y: number } {
  return { x: b.x + b.w * 0.92, y: b.y + b.h * 0.47 };
}

/**
 * A brass cylinder with pins, and the steel comb in front of it. Each pin
 * stands across from the comb tooth it plucks: long, low teeth on the left,
 * short, high ones on the right. The cylinder turns towards the comb, so the
 * row of pins nearest the comb plays first, then the next row up.
 */
export function Cylinder({ c, notes }: { c: Box; notes: number[] }) {
  const teeth = 12;
  const tw = c.w / teeth;
  const rows = Math.max(1, notes.length);
  return (
    <g aria-hidden="true">
      <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={c.h * 0.2} fill="url(#g-brass)" stroke="#4A3410" stroke-width={c.h * 0.05} />
      {/* Light along the top of the drum, so it reads as round. */}
      <rect x={c.x + c.w * 0.02} y={c.y + c.h * 0.12} width={c.w * 0.96} height={c.h * 0.14} rx={c.h * 0.07} fill="#FFF4C8" opacity="0.35" />
      {notes.map((n, i) => (
        <circle key={i} cx={c.x + tw * (n + 0.5)} cy={c.y + c.h * (0.86 - (0.72 * i) / Math.max(1, rows - 1 || 1))} r={c.h * 0.11} fill="#E8E6E0" stroke="#3E4648" stroke-width={c.h * 0.025} />
      ))}
      {/* The comb: one tooth per pin position, longest at the left. */}
      <rect x={c.x} y={c.y + c.h * 1.02} width={c.w} height={c.h * 0.16} fill="url(#g-steel)" stroke="#3E4648" stroke-width={c.h * 0.03} />
      {Array.from({ length: teeth }, (_, t) => (
        <rect key={t} x={c.x + tw * t + tw * 0.2} y={c.y + c.h * 1.16} width={tw * 0.6} height={c.h * (0.75 - (0.45 * t) / (teeth - 1))} fill="url(#g-steel)" stroke="#3E4648" stroke-width={c.h * 0.02} />
      ))}
    </g>
  );
}

/** A small music box on a turned stand. Shut, a dark winding hole on its side; wound, the lid is up and the cylinder shows. */
export function MusicBoxArt({ b, open, pins, fresh }: { b: Box; open: boolean; pins?: number[]; fresh?: boolean }) {
  const wood = '#6B4226';
  const top = b.y + b.h * 0.3;
  const boxH = b.h * 0.34;
  const w = winderPoint(b);
  return (
    <g>
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h + 3} rx={b.w * 0.36} ry={6} fill="#000" opacity="0.2" />
      {/* The stand: a round top on a turned leg, three feet. */}
      <rect x={b.x + b.w * 0.46} y={top + boxH} width={b.w * 0.08} height={b.h - (top - b.y) - boxH - b.h * 0.06} fill="#4A2C1C" />
      <path d={`M${b.x + b.w * 0.3} ${b.y + b.h} L${b.x + b.w * 0.5} ${b.y + b.h * 0.9} L${b.x + b.w * 0.7} ${b.y + b.h}`} fill="none" stroke="#4A2C1C" stroke-width={b.w * 0.04} stroke-linecap="round" />
      <ellipse cx={b.x + b.w / 2} cy={top + boxH + 2} rx={b.w * 0.44} ry={b.h * 0.03} fill="#5A3624" stroke="#24140C" stroke-width="1.5" />
      {/* The box. */}
      <rect x={b.x + b.w * 0.1} y={top} width={b.w * 0.8} height={boxH} rx="3" fill={wood} stroke="#24140C" stroke-width="2" />
      <rect x={b.x + b.w * 0.1} y={top} width={b.w * 0.8} height={boxH} filter="url(#g-grain)" opacity="0.35" />
      <rect x={b.x + b.w * 0.18} y={top + boxH * 0.55} width={b.w * 0.64} height={boxH * 0.28} rx="2" fill="none" stroke="#C9A66B" stroke-width="1.5" opacity="0.7" />
      {/* The winding hole: a brass ring with nothing in it until the key turns there. */}
      <circle cx={w.x} cy={w.y} r={b.w * 0.035} fill="url(#g-brass)" stroke="#4A3410" stroke-width="1" />
      <circle cx={w.x} cy={w.y} r={b.w * 0.014} fill="#1E1410" />
      {open ? (
        <g class={fresh ? 'anim-swing' : undefined} style={fresh ? ({ '--from': 'rotate(70deg)', transformOrigin: `${b.x + b.w * 0.1}px ${top}px` } as Record<string, string>) : undefined}>
          {/* The inside: the cylinder and comb, a felt tray, and the lid thrown back. */}
          <rect x={b.x + b.w * 0.13} y={top + 3} width={b.w * 0.74} height={boxH * 0.5} fill="#5A1E22" />
          {pins && <Cylinder c={cylinderOf(b)} notes={pins} />}
          <path d={`M${b.x + b.w * 0.1} ${top} L${b.x + b.w * 0.14} ${top - b.h * 0.26} L${b.x + b.w * 0.86} ${top - b.h * 0.26} L${b.x + b.w * 0.9} ${top} Z`} fill="#7A4C2C" stroke="#24140C" stroke-width="2" />
          <rect x={b.x + b.w * 0.2} y={top - b.h * 0.22} width={b.w * 0.6} height={b.h * 0.16} fill="#A8B4B8" opacity="0.55" stroke="#C9A66B" stroke-width="1.5" />
        </g>
      ) : (
        <g>
          <rect x={b.x + b.w * 0.08} y={top - b.h * 0.06} width={b.w * 0.84} height={b.h * 0.08} rx="3" fill="#7A4C2C" stroke="#24140C" stroke-width="2" />
          <circle cx={b.x + b.w / 2} cy={top - b.h * 0.02} r={b.w * 0.03} fill="url(#g-brass)" />
        </g>
      )}
    </g>
  );
}

/** The mark that goes with each color, so a flower is never told by color alone. */
export function Glyph({ color, x, y, r }: { color: PropColor; x: number; y: number; r: number }) {
  const ink = '#F6F0DE';
  if (color === 'red') return <circle cx={x} cy={y} r={r} fill={ink} />;
  if (color === 'blue') return <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={ink} />;
  if (color === 'green') return <path d={`M${x} ${y - r * 1.1} L${x + r} ${y + r * 0.8} L${x - r} ${y + r * 0.8} Z`} fill={ink} />;
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r * 1.1;
    return `${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
  });
  return <path d={`M${pts.join(' L')} Z`} fill={ink} />;
}

/** One flower: five petals in its color around a center carrying its mark. */
export function Flower({ color, x, y, r }: { color: PropColor; x: number; y: number; r: number }) {
  const hex = colorDef(color).hex;
  return (
    <g>
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        return <ellipse key={i} cx={x + Math.cos(a) * r * 0.62} cy={y + Math.sin(a) * r * 0.62} rx={r * 0.48} ry={r * 0.36} transform={`rotate(${(a * 180) / Math.PI} ${x + Math.cos(a) * r * 0.62} ${y + Math.sin(a) * r * 0.62})`} fill={hex} stroke="#2B2118" stroke-width={r * 0.05} />;
      })}
      <circle cx={x} cy={y} r={r * 0.4} fill="#3A2A18" />
      <Glyph color={color} x={x} y={y} r={r * 0.22} />
    </g>
  );
}

/**
 * A plant in a clay pot. Dry, its stems hang over the rim, brown and limp;
 * watered, they stand up green and each puts out one flower, left to right.
 */
export function FlowerpotArt({ b, stems, bloom, fresh }: { b: Box; stems: number; bloom?: PropColor[]; fresh?: boolean }) {
  const potTop = b.y + b.h * 0.62;
  const n = Math.max(1, stems);
  const xs = Array.from({ length: n }, (_, i) => b.x + b.w * (0.16 + (0.68 * (i + 0.5)) / n));
  // Flowers never touch: smaller when there are more, and every other one set higher.
  const fr = Math.min(b.w * 0.1, ((b.w * 0.68) / n) * 0.5);
  return (
    <g>
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h + 3} rx={b.w * 0.34} ry={6} fill="#000" opacity="0.2" />
      {bloom ? (
        <g class={fresh ? 'bloom-rise' : undefined}>
          {xs.map((x, i) => {
            const fy = b.y + b.h * (0.08 + (i % 2) * 0.16);
            const c = bloom[i];
            return (
              <g key={i}>
                <path d={`M${x} ${potTop} C${x - b.w * 0.04} ${potTop - b.h * 0.2} ${x + b.w * 0.04} ${fy + b.h * 0.2} ${x} ${fy}`} fill="none" stroke="#3F7A3A" stroke-width={b.w * 0.03} />
                <ellipse cx={x + b.w * 0.06} cy={(potTop + fy) / 2} rx={b.w * 0.06} ry={b.w * 0.025} transform={`rotate(-30 ${x + b.w * 0.06} ${(potTop + fy) / 2})`} fill="#4E8C46" />
                {c && <Flower color={c} x={x} y={fy} r={fr} />}
              </g>
            );
          })}
        </g>
      ) : (
        xs.map((x, i) => {
          // Limp: up a little, then over and down, brown and dry.
          const dir = i < n / 2 ? -1 : 1;
          const tipX = x + dir * b.w * 0.2;
          return (
            <g key={i}>
              <path d={`M${x} ${potTop} C${x} ${potTop - b.h * 0.28} ${tipX} ${potTop - b.h * 0.3} ${tipX} ${potTop - b.h * 0.05}`} fill="none" stroke="#7A6440" stroke-width={b.w * 0.025} />
              <path d={`M${tipX} ${potTop - b.h * 0.05} l${dir * b.w * 0.03} ${b.h * 0.05}`} stroke="#6A5434" stroke-width={b.w * 0.04} stroke-linecap="round" />
            </g>
          );
        })
      )}
      {/* The pot, and the soil: cracked and pale while dry, dark once watered. */}
      <path d={`M${b.x + b.w * 0.18} ${potTop} L${b.x + b.w * 0.82} ${potTop} L${b.x + b.w * 0.72} ${b.y + b.h} L${b.x + b.w * 0.28} ${b.y + b.h} Z`} fill="#B5643A" stroke="#5A2E18" stroke-width="2" />
      <rect x={b.x + b.w * 0.14} y={potTop - b.h * 0.02} width={b.w * 0.72} height={b.h * 0.07} rx="3" fill="#C8784A" stroke="#5A2E18" stroke-width="2" />
      <ellipse cx={b.x + b.w / 2} cy={potTop - b.h * 0.015} rx={b.w * 0.33} ry={b.h * 0.02} fill={bloom ? '#3A2A1C' : '#A08A6A'} />
      {!bloom && <path d={`M${b.x + b.w * 0.38} ${potTop - b.h * 0.015} l${b.w * 0.06} ${b.h * 0.012} l${b.w * 0.05} -${b.h * 0.01}`} fill="none" stroke="#6A5434" stroke-width="1.2" />}
    </g>
  );
}

/** A little brass winding key: a square shank and a butterfly bow. */
export function WinderShape({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <path d="M-26 -14 C-34 -22 -34 6 -26 -2 L-8 -6 L-8 -2 L-26 2 C-34 10 -34 -18 -26 -14 Z" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <path d="M-26 -12 C-31 -16 -31 -2 -26 -6 M-26 4 C-31 8 -31 -6 -26 -2" fill="none" stroke="#4A3410" stroke-width="1" opacity="0.6" />
      <rect x="-9" y="-8" width="10" height="10" rx="2" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <rect x="1" y="-5" width="24" height="5" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="1.2" />
    </g>
  );
}

/** A tin watering can with a long spout and a rose on the end. */
export function CanShape({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <path d="M-24 -10 L-22 18 L14 18 L16 -10 Z" fill="#7E9AA0" stroke="#3E4648" stroke-width="2" />
      <ellipse cx="-4" cy="-10" rx="20" ry="4" fill="#9FB6BA" stroke="#3E4648" stroke-width="1.5" />
      <path d="M-20 -12 C-20 -30 10 -30 10 -12" fill="none" stroke="#3E4648" stroke-width="3" />
      <path d="M14 10 L34 -14" stroke="#3E4648" stroke-width="5" stroke-linecap="round" />
      <path d="M14 10 L34 -14" stroke="#7E9AA0" stroke-width="3" stroke-linecap="round" />
      <ellipse cx="36" cy="-16" rx="5" ry="3" transform="rotate(-50 36 -16)" fill="#9FB6BA" stroke="#3E4648" stroke-width="1.5" />
    </g>
  );
}
