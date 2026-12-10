import { ORDER_RULE_TEXT } from '../core/markers';
import type { Clue, Room } from '../core/types';
import { LAB } from './theme';

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];

/** A clue as HTML, for close-ups and the notes tray. */
export function ClueText({ clue, room }: { clue: Clue; room: Room }) {
  switch (clue.kind) {
    case 'herring':
      return <span class="clue herring">{clue.text}</span>;
    case 'digit':
      return <span class="clue"><span class="digit">{clue.digit}</span></span>;
    case 'symbols':
      return (
        <span class="clue symbols" aria-label={`Symbols: ${clue.symbols.join(' ')}`}>
          {clue.symbols.map((s, i) => <span key={i} class="symbol">{s}</span>)}
        </span>
      );
    case 'legend':
      return (
        <span class="clue legend">
          {clue.pairs.map((p) => (
            <span key={p.symbol} class="legend-pair">
              <span class="symbol">{p.symbol}</span>
              <span class="eq">=</span>
              <span class="digit">{p.digit}</span>
            </span>
          ))}
        </span>
      );
    case 'order': {
      const area = room.areas.find((a) => a.id === clue.areaId);
      return (
        <span class="clue order-note">
          "Read the {NUMBER_WORDS.at(clue.count) ?? clue.count} paintings in the {area?.name.toLowerCase() ?? 'room'} {ORDER_RULE_TEXT[clue.rule]}."
        </span>
      );
    }
  }
}

/** A clue drawn inside the SVG stage, centred at (x, y). */
export function ClueSvg({ clue, x, y, size = 30 }: { clue: Clue; x: number; y: number; size?: number }) {
  switch (clue.kind) {
    case 'herring':
      return <text x={x} y={y} text-anchor="middle" font-size={size * 0.8} fill={LAB.dark}>{clue.text}</text>;
    case 'digit':
      return <text x={x} y={y} text-anchor="middle" font-size={size} font-weight="700" fill={LAB.dark}>{clue.digit}</text>;
    case 'symbols':
      return <text x={x} y={y} text-anchor="middle" font-size={size} fill={LAB.dark} letter-spacing="6">{clue.symbols.join(' ')}</text>;
    case 'legend': {
      // Two columns of "symbol = digit".
      const rows = Math.ceil(clue.pairs.length / 2);
      return (
        <g>
          {clue.pairs.map((p, i) => {
            const col = Math.floor(i / rows);
            const row = i % rows;
            return (
              <text key={p.symbol} x={x - 48 + col * 96} y={y + row * (size * 0.95)} text-anchor="middle" font-size={size * 0.8} fill={LAB.dark}>
                {p.symbol} = {p.digit}
              </text>
            );
          })}
        </g>
      );
    }
    case 'order':
      return <text x={x} y={y} text-anchor="middle" font-size={size * 0.6} fill={LAB.dark}>a note</text>;
  }
}
