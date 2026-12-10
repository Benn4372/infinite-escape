// Colored props for count puzzles. Each color has its own shape (round flask,
// square jar, tall bottle, star tin) so color is never the only cue.

import { colorDef } from '../core/markers';
import type { PropColor } from '../core/types';
import { LAB } from './theme';

export const PROP_W = 36;
export const PROP_H = 50;

const outline = { stroke: LAB.dark, 'stroke-width': 3, 'stroke-linejoin': 'round' } as const;

/** Draws one prop standing on the line y, centred at x. */
export function PropArt({ color, x, y }: { color: PropColor; x: number; y: number }) {
  const fill = colorDef(color).hex;
  switch (color) {
    case 'red':
      return (
        <g aria-hidden="true">
          <rect x={x - 5} y={y - PROP_H} width="10" height="18" fill={LAB.light} {...outline} />
          <circle cx={x} cy={y - 16} r="16" fill={fill} {...outline} />
        </g>
      );
    case 'blue':
      return (
        <g aria-hidden="true">
          <rect x={x - 14} y={y - 40} width="28" height="40" rx="3" fill={fill} {...outline} />
          <rect x={x - 16} y={y - 46} width="32" height="8" fill={LAB.dark} />
        </g>
      );
    case 'green':
      return (
        <g aria-hidden="true">
          <path d={`M${x - 11} ${y} v-30 l7 -10 v-10 h8 v10 l7 10 v30 z`} fill={fill} {...outline} />
        </g>
      );
    case 'yellow':
      return (
        <g aria-hidden="true">
          <rect x={x - 15} y={y - 30} width="30" height="30" rx="2" fill={fill} {...outline} />
          <text x={x} y={y - 8} text-anchor="middle" font-size="18" fill={LAB.light}>{'★'}</text>
        </g>
      );
  }
}
