// Walls and floors, painted in code: patterned wallpaper with paper grain and
// age stains, wooden wainscoting with raised panels, and plank floors with
// wood grain. Each area of a room gets its own scheme, so walking from one
// area to the next feels like entering a different room of the same house.

export interface Scheme {
  /** Wallpaper base, pattern ink and highlight. */
  paper: [string, string, string];
  pattern: 'damask' | 'stripe' | 'trellis' | 'sprig';
  /** Wainscot wood: base, light edge, dark edge. */
  wood: [string, string, string];
  /** Floor planks: base, joint line, grain ink. */
  floor: [string, string, string];
}

export const SCHEMES: Scheme[] = [
  { paper: ['#D6D8C2', '#B9BEA0', '#E6E7D6'], pattern: 'damask', wood: ['#6B4426', '#8A5E38', '#43291A'], floor: ['#8C6239', '#4E3420', '#5E3E22'] },
  { paper: ['#D9C3BC', '#C4A79F', '#E8D8D2'], pattern: 'stripe', wood: ['#E9E2D2', '#FBF7EC', '#B9B09C'], floor: ['#6A4428', '#3A2414', '#4A2E1A'] },
  { paper: ['#BFCBD0', '#A3B3BA', '#D3DCE0'], pattern: 'trellis', wood: ['#5A3424', '#7A4C36', '#38200F'], floor: ['#A07A4C', '#5C4224', '#7A5A34'] },
  { paper: ['#E3D6B4', '#C9B88E', '#F0E6CC'], pattern: 'sprig', wood: ['#4E5B4C', '#6A7A66', '#323C31'], floor: ['#7B5534', '#43301C', '#5A3D22'] },
];

/** Areas off the ground floor (a cellar, an attic) take a scheme apart from the rooms beside them. */
export function schemeFor(roomNumber: number, column: number, floor = 0): number {
  return (roomNumber * 3 + column + (floor === 0 ? 0 : 2)) % SCHEMES.length;
}

function PatternTile({ s, k }: { s: Scheme; k: number }) {
  const [, ink, hi] = s.paper;
  if (s.pattern === 'stripe') {
    return (
      <>
        <rect x="0" y="0" width={28 * k} height={40 * k} fill={ink} opacity="0.55" />
        <rect x={30 * k} y="0" width={2 * k} height={40 * k} fill={ink} opacity="0.7" />
        <rect x={56 * k} y="0" width={2 * k} height={40 * k} fill={hi} opacity="0.8" />
      </>
    );
  }
  if (s.pattern === 'trellis') {
    const w = 60 * k;
    const h = 60 * k;
    return (
      <>
        <path d={`M0 ${h / 2} L${w / 2} 0 L${w} ${h / 2} L${w / 2} ${h} Z`} fill="none" stroke={ink} stroke-width={2.2 * k} />
        <circle cx={w / 2} cy={h / 2} r={4 * k} fill={ink} />
        <circle cx="0" cy="0" r={3 * k} fill={hi} />
        <circle cx={w} cy="0" r={3 * k} fill={hi} />
        <circle cx="0" cy={h} r={3 * k} fill={hi} />
        <circle cx={w} cy={h} r={3 * k} fill={hi} />
      </>
    );
  }
  if (s.pattern === 'sprig') {
    const sprig = (x: number, y: number, flip: number) => (
      <g transform={`translate(${x} ${y}) scale(${k * flip} ${k})`}>
        <path d="M0 10 C2 0 6 -6 10 -12" fill="none" stroke={ink} stroke-width="1.6" />
        <ellipse cx="4" cy="2" rx="4" ry="2" transform="rotate(-40 4 2)" fill={ink} />
        <ellipse cx="9" cy="-7" rx="3.5" ry="1.8" transform="rotate(30 9 -7)" fill={ink} />
        <circle cx="10" cy="-13" r="3" fill={hi} stroke={ink} stroke-width="0.8" />
      </g>
    );
    return (
      <>
        {sprig(20 * k, 30 * k, 1)}
        {sprig(70 * k, 80 * k, -1)}
      </>
    );
  }
  // Damask: a mirrored flourish, half-dropped so the repeat is not obvious.
  const motif = (x: number, y: number) => (
    <g transform={`translate(${x} ${y}) scale(${k})`} fill={ink}>
      <path d="M0 -34 C10 -22 18 -10 8 2 C16 0 22 10 14 18 C8 24 2 20 0 30 C-2 20 -8 24 -14 18 C-22 10 -16 0 -8 2 C-18 -10 -10 -22 0 -34 Z" />
      <path d="M0 -20 C5 -12 5 -4 0 4 C-5 -4 -5 -12 0 -20 Z" fill={hi} />
      <circle cx="0" cy="38" r="3" />
    </g>
  );
  return (
    <>
      {motif(45 * k, 40 * k)}
      {motif(0, 100 * k)}
      {motif(90 * k, 100 * k)}
      {motif(0, -20 * k)}
      {motif(90 * k, -20 * k)}
    </>
  );
}

function tileSize(p: Scheme['pattern'], k: number): [number, number] {
  if (p === 'stripe') return [60 * k, 40 * k];
  if (p === 'trellis') return [60 * k, 60 * k];
  if (p === 'sprig') return [100 * k, 100 * k];
  return [90 * k, 120 * k];
}

interface Props {
  /** Unique per drawing, so the room view and a close-up can differ in scale. */
  id: string;
  scheme: number;
  x: number;
  w: number;
  floorY: number;
  h: number;
  /** Size of the patterns relative to the room view. */
  k?: number;
}

/**
 * The wall and floor behind the furniture. Textures come from SVG noise
 * filters, so nothing is a flat fill: paper grain and stains on the wall,
 * grain along each plank on the floor.
 */
export function Backdrop({ id, scheme, x, w, floorY, h, k = 1 }: Props) {
  const s = SCHEMES[scheme % SCHEMES.length]!;
  const [tw, th] = tileSize(s.pattern, k);
  const wainH = 230 * k;
  const wainY = floorY - wainH;
  const railH = 16 * k;
  const skirtH = 26 * k;
  const panelW = 210 * k;
  const panels = Math.ceil(w / panelW) + 1;
  const plankH = 30 * k;
  const plankW = 260 * k;
  const p = (n: string) => `${id}-${n}`;
  const [woodBase, woodLight, woodDark] = s.wood;
  const [floorBase, joint, grainInk] = s.floor;

  return (
    <g aria-hidden="true">
      <defs>
        <pattern id={p('paper')} patternUnits="userSpaceOnUse" width={tw} height={th}>
          <PatternTile s={s} k={k} />
        </pattern>
        <pattern id={p('planks')} patternUnits="userSpaceOnUse" width={plankW} height={plankH * 2} y={floorY}>
          <rect x="0" y="0" width={plankW} height={plankH * 2} fill={floorBase} />
          <rect x="0" y={plankH} width={plankW} height={plankH} fill="#000" opacity="0.07" />
          <rect x="0" y="0" width={plankW} height={1.6 * k} fill={joint} opacity="0.9" />
          <rect x="0" y={plankH} width={plankW} height={1.6 * k} fill={joint} opacity="0.9" />
          <rect x={plankW * 0.62} y="0" width={1.6 * k} height={plankH} fill={joint} />
          <rect x={plankW * 0.18} y={plankH} width={1.6 * k} height={plankH} fill={joint} />
          <circle cx={plankW * 0.6} cy={plankH * 0.5} r={1.4 * k} fill={joint} />
          <circle cx={plankW * 0.66} cy={plankH * 0.5} r={1.4 * k} fill={joint} />
          <circle cx={plankW * 0.16} cy={plankH * 1.5} r={1.4 * k} fill={joint} />
          <circle cx={plankW * 0.22} cy={plankH * 1.5} r={1.4 * k} fill={joint} />
        </pattern>
        {/* Fine paper grain. */}
        <filter id={p('grain')} x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency={0.9 / k} numOctaves="2" seed="3" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0 0.15  0.45 0 0 0 -0.12" />
        </filter>
        {/* Large soft stains: an old wall, not a printed one. */}
        <filter id={p('stain')} x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency={0.004 / k} numOctaves="3" seed="7" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.12  0.9 0 0 0 -0.42" />
        </filter>
        {/* Wood grain: long streaks along the boards. */}
        <filter id={p('wood')} x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency={`${0.003 / k} ${0.18 / k}`} numOctaves="3" seed="11" />
          <feColorMatrix type="matrix" values={`0 0 0 0 ${hexChannel(grainInk, 0)}  0 0 0 0 ${hexChannel(grainInk, 1)}  0 0 0 0 ${hexChannel(grainInk, 2)}  1.3 0 0 0 -0.45`} />
        </filter>
        <linearGradient id={p('light')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000" stop-opacity="0.22" />
          <stop offset="0.35" stop-color="#000" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity="0.06" />
        </linearGradient>
        <linearGradient id={p('floorShade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000" stop-opacity="0.35" />
          <stop offset="0.25" stop-color="#000" stop-opacity="0.08" />
          <stop offset="1" stop-color="#FFF" stop-opacity="0.06" />
        </linearGradient>
        <radialGradient id={p('vignette')} cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.6" stop-color="#000" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity="0.28" />
        </radialGradient>
      </defs>

      {/* Wallpaper */}
      <rect x={x} y="0" width={w} height={wainY} fill={s.paper[0]} />
      <rect x={x} y="0" width={w} height={wainY} fill={`url(#${p('paper')})`} />
      <rect x={x} y="0" width={w} height={wainY} filter={`url(#${p('stain')})`} />
      <rect x={x} y="0" width={w} height={wainY} filter={`url(#${p('grain')})`} />

      {/* Wainscot: raised panels between a rail and the skirting */}
      <rect x={x} y={wainY} width={w} height={wainH} fill={woodBase} />
      {Array.from({ length: panels }, (_, i) => {
        const px = x + i * panelW + 18 * k;
        const py = wainY + railH + 18 * k;
        const pw = panelW - 36 * k;
        const ph = wainH - railH - skirtH - 36 * k;
        return (
          <g key={i}>
            <rect x={px} y={py} width={pw} height={ph} fill={woodDark} opacity="0.35" />
            <rect x={px + 5 * k} y={py + 5 * k} width={pw - 10 * k} height={ph - 10 * k} fill={woodBase} />
            <path d={`M${px} ${py + ph} V${py} H${px + pw}`} fill="none" stroke={woodDark} stroke-width={3 * k} />
            <path d={`M${px} ${py + ph} H${px + pw} V${py}`} fill="none" stroke={woodLight} stroke-width={3 * k} />
          </g>
        );
      })}
      <rect x={x} y={wainY} width={w} height={wainH} filter={`url(#${p('wood')})`} opacity="0.3" />
      {/* Chair rail */}
      <rect x={x} y={wainY - 4 * k} width={w} height={railH} fill={woodLight} />
      <rect x={x} y={wainY - 4 * k} width={w} height={3 * k} fill="#FFF" opacity="0.25" />
      <rect x={x} y={wainY + railH - 7 * k} width={w} height={3 * k} fill={woodDark} />
      <rect x={x} y={wainY + railH - 4 * k} width={w} height={6 * k} fill="#000" opacity="0.15" />
      {/* Skirting board */}
      <rect x={x} y={floorY - skirtH} width={w} height={skirtH} fill={woodDark} />
      <rect x={x} y={floorY - skirtH} width={w} height={3 * k} fill={woodLight} />

      {/* Light falls from above; corners fall away */}
      <rect x={x} y="0" width={w} height={floorY} fill={`url(#${p('light')})`} />

      {/* Floor planks */}
      <rect x={x} y={floorY} width={w} height={h - floorY} fill={`url(#${p('planks')})`} />
      <rect x={x} y={floorY} width={w} height={h - floorY} filter={`url(#${p('wood')})`} opacity="0.7" />
      <rect x={x} y={floorY} width={w} height={h - floorY} fill={`url(#${p('floorShade')})`} />
      <rect x={x} y={floorY} width={w} height={4 * k} fill="#000" opacity="0.45" />

      <rect x={x} y="0" width={w} height={h} fill={`url(#${p('vignette')})`} />
    </g>
  );
}

/** One channel of a #RRGGBB color as 0..1, for filter matrices. */
function hexChannel(hex: string, i: number): string {
  return (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255).toFixed(3);
}
