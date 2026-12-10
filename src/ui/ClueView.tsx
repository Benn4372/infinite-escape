import { marker } from '../core/markers';
import type { Clue } from '../core/types';
import { LAB } from './theme';

/** A clue as HTML: marker glyph, marker name and digit for each entry. */
export function ClueText({ clue }: { clue: Clue }) {
  if (clue.kind === 'herring') return <span class="clue herring">{clue.text}</span>;
  return (
    <span class="clue">
      {clue.entries.map((e) => {
        const m = marker(clue.family, e.slot);
        return (
          <span class="clue-entry" key={e.slot}>
            <span class="glyph" style={{ color: m.color ?? LAB.dark }} aria-hidden="true">
              {m.glyph}
            </span>
            {m.name !== m.glyph && <span class="marker-name">{m.name}</span>}
            <span class="digit">{e.digit}</span>
          </span>
        );
      })}
    </span>
  );
}

/** A clue drawn inside the SVG stage, centred at (x, y). */
export function ClueSvg({ clue, x, y, size = 30 }: { clue: Clue; x: number; y: number; size?: number }) {
  if (clue.kind === 'herring') {
    return (
      <text x={x} y={y} text-anchor="middle" font-size={size * 0.8} fill={LAB.dark} class="svg-clue">
        {clue.text}
      </text>
    );
  }
  const gap = size * 1.9;
  const x0 = x - ((clue.entries.length - 1) * gap) / 2;
  return (
    <g class="svg-clue">
      {clue.entries.map((e, i) => {
        const m = marker(clue.family, e.slot);
        return (
          <g key={e.slot}>
            <text x={x0 + i * gap - size * 0.45} y={y} text-anchor="middle" font-size={size} fill={m.color ?? LAB.dark}>
              {m.glyph}
            </text>
            <text x={x0 + i * gap + size * 0.45} y={y} text-anchor="middle" font-size={size} font-weight="700" fill={LAB.dark}>
              {e.digit}
            </text>
          </g>
        );
      })}
    </g>
  );
}
