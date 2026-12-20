// The small things of the Darkroom, drawn in code: the two photographers, what
// is on every plate and print, the shapes and letters, and all she can carry.

import { type DarkroomState, SHAPES, TRAIL, type Shape, type Thing } from './rules';

export const ink = '#241812';

type At = { x: number; y: number; s?: number };

/** One of the two photographers, standing on (x, y), about 330 tall. */
export function Sitter({ who, x, y, s = 1, face = 1 }: At & { who: 'her' | 'him'; face?: 1 | -1 }) {
  const skin = who === 'her' ? '#F2D3B4' : '#E3BE98';
  return (
    <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`} stroke={ink} stroke-width="3" stroke-linejoin="round">
      {who === 'her' ? (
        <g>
          <path d="M-62 0 Q-40 -110 -22 -170 H22 Q40 -110 62 0 Q0 14 -62 0 Z" fill="#2C2730" />
          <path d="M-34 -10 Q-18 -90 -8 -160 M30 -10 Q16 -90 8 -160" fill="none" stroke="#54495C" />
          <path d="M-28 -166 L-34 -240 Q0 -258 34 -240 L28 -166 Q0 -158 -28 -166 Z" fill="#2C2730" />
          <path d="M-14 -246 L0 -206 L14 -246 Z" fill="#F4EEE0" />
          <path d="M-33 -238 L-56 -176 L-18 -150 L-12 -162 L-38 -182 L-22 -216 Z M33 -238 L56 -176 L18 -150 L12 -162 L38 -182 L22 -216 Z" fill="#2C2730" />
          <circle cx="0" cy="-152" r="12" fill={skin} />
          <rect x="-8" y="-264" width="16" height="20" fill={skin} />
          <path d="M-30 -282 Q-36 -318 0 -320 Q36 -318 30 -282 Q34 -262 20 -258 H-20 Q-34 -262 -30 -282 Z" fill="#5E3A20" />
          <ellipse cx="0" cy="-284" rx="23" ry="26" fill={skin} />
          <path d="M-54 -306 Q0 -326 54 -306 Q0 -292 -54 -306 Z" fill="#8A3A4A" />
          <path d="M-28 -310 Q-24 -344 0 -344 Q24 -344 28 -310 Q0 -302 -28 -310 Z" fill="#8A3A4A" />
          <circle cx="24" cy="-322" r="10" fill="#F0D070" />
          <circle cx="36" cy="-314" r="7" fill="#F4EEE0" />
        </g>
      ) : (
        <g>
          <path d="M-30 -150 H30 L28 -8 H6 L0 -112 L-6 -8 H-28 Z" fill="#D9CDB4" />
          <path d="M-38 2 Q-34 -14 -6 -12 V2 Z M6 2 V-12 Q34 -14 40 2 Z" fill="#4A3424" />
          <path d="M-42 -112 L-36 -238 Q0 -256 36 -238 L42 -112 Q0 -102 -42 -112 Z" fill="#E6DCC6" />
          <path d="M-14 -246 L0 -196 L14 -246 Z" fill="#FBF8EE" />
          <path d="M0 -196 V-112" />
          <path d="M-13 -236 L0 -228 L13 -236 V-220 L0 -228 L-13 -220 Z" fill="#3A5A7A" />
          <path d="M-35 -236 L-58 -170 L-52 -118 L-36 -120 L-40 -166 L-24 -212 Z M35 -236 L58 -170 L52 -118 L36 -120 L40 -166 L24 -212 Z" fill="#E6DCC6" />
          <circle cx="-44" cy="-112" r="10" fill={skin} />
          <circle cx="44" cy="-112" r="10" fill={skin} />
          <rect x="-9" y="-264" width="18" height="20" fill={skin} />
          <ellipse cx="0" cy="-288" rx="25" ry="29" fill={skin} />
          <path d="M-27 -292 Q-34 -328 2 -328 Q36 -326 27 -290 Q22 -308 0 -308 Q-18 -308 -27 -292 Z" fill="#1E1612" />
          <path d="M-19 -272 Q-10 -282 0 -275 Q10 -282 19 -272 Q8 -266 0 -270 Q-8 -266 -19 -272 Z" fill="#1E1612" />
        </g>
      )}
      <g stroke="none" fill={ink}>
        <circle cx="-9" cy="-289" r="3.4" />
        <circle cx="9" cy="-289" r="3.4" />
      </g>
      {who === 'her' && <path d="M-8 -270 q8 8 16 0" fill="none" stroke="#A84A4A" stroke-width="3.5" stroke-linecap="round" />}
    </g>
  );
}

// ---- The word on the wall, half behind her and half behind him ----

/** Each letter as strokes in a 60 x 90 box; true means the stroke is on her picture. */
const STROKES: [string, boolean][][] = [
  [['M6 0 V90', true], ['M6 2 H54', false], ['M6 45 H46', true], ['M6 88 H54', false]],
  [['M6 0 V90', false], ['M6 88 H54', true]],
  [['M6 6 V84', true], ['M54 6 V84', false], ['M8 2 H52', false], ['M8 88 H52', true]],
  [['M6 0 V90', false], ['M6 2 H50', true], ['M52 4 V44', false], ['M6 46 H50', true]],
  [['M6 0 V90', true], ['M6 2 H54', true], ['M6 45 H46', false], ['M6 88 H54', false]],
];

export function Strokes({ x, y, s = 1, whose }: At & { whose: 'her' | 'him' | 'both' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#FBF8EE" stroke-width="11" stroke-linecap="round">
      {STROKES.map((letter, i) => letter.filter(([, hers]) => whose === 'both' || (whose === 'her') === hers).map(([d], k) => <path key={`${i}${k}`} d={d} transform={`translate(${i * 92} 0)`} />))}
    </g>
  );
}

/** The picture one of them took of the other, or the two together: 600 x 600. */
export function WallPicture({ whose, negative }: { whose: 'her' | 'him' | 'both'; negative?: boolean }) {
  return (
    <g style={{ filter: negative ? 'grayscale(1) invert(1)' : 'grayscale(1) sepia(0.55)' }}>
      <rect width="600" height="600" fill="#5E5A56" />
      <rect y="510" width="600" height="90" fill="#8A8076" />
      <Strokes x={88} y={44} whose={whose} />
      {whose !== 'him' && <Sitter who="her" x={180} y={560} s={1.12} />}
      {whose !== 'her' && <Sitter who="him" x={420} y={560} s={1.12} face={-1} />}
    </g>
  );
}

// ---- The eight shapes, and the birdie's one long line ----

/** Each in a 60 x 60 box, as a line that starts at the left and ends at the right, low down. */
const OUTLINE: Record<Shape, string> = {
  fish: 'M4 46 L18 30 L4 14 V46 M18 30 Q34 6 56 30 Q34 54 18 30',
  star: 'M14 56 L30 4 L46 56 L4 24 H56 Z',
  house: 'M8 56 V28 L30 6 L52 28 V56 Z M24 56 V38 H36 V56',
  heart: 'M30 54 C-8 28 8 2 30 18 C52 2 68 28 30 54 Z',
  boat: 'M4 38 H56 L46 54 H14 Z M30 38 V6 L50 32 H30',
  key: 'M22 30 H56 V42 M46 30 V40 M22 30 a9 9 0 1 1 -18 0 a9 9 0 1 1 18 0',
  moon: 'M38 6 A25 25 0 1 0 54 44 A21 21 0 0 1 38 6 Z',
  bird: 'M4 28 Q18 10 30 30 Q42 10 56 28',
};

export function ShapeIcon({ shape, x, y, s = 1, color = ink, width = 5 }: At & { shape: Shape; color?: string; width?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(-30 -30)`}>
      <path d={OUTLINE[shape]} fill="none" stroke={color} stroke-width={width} stroke-linecap="round" stroke-linejoin="round" />
    </g>
  );
}

/** Everything the birdie does, as one line without a break: 360 x 100. */
export const TRAIL_PATH = 'M4 76 L22 50 L4 26 V76 L22 50 Q42 18 74 50 Q42 82 22 50 Q60 96 96 86 L114 18 L134 86 L88 42 H140 L96 86 Q140 100 172 86 V50 L200 22 L228 50 V86 H172 Q216 100 270 84 C218 52 240 12 270 36 C300 12 322 52 270 84 Q320 100 356 70';

// ---- What comes out of the trays ----

/** The drawing on the plain sheet that only a plate can see: 200 x 240. */
export function WritingPicture() {
  return (
    <g>
      <rect width="200" height="240" fill="#E9E2D2" />
      <g fill="none" stroke="#4A4038" stroke-width="4" stroke-linecap="round">
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${16 + i * 24} 70 V190`} />)}
        <path d="M16 70 H184 M16 190 H184" />
      </g>
      <path d="M124 146 C104 132 112 116 124 125 C136 116 144 132 124 146 Z" fill="#4A4038" />
    </g>
  );
}

export function TrailPicture() {
  return (
    <g>
      <rect width="200" height="240" fill="#17130F" />
      <g transform="translate(10 92) scale(0.5)">
        <path d={TRAIL_PATH} fill="none" stroke="#FFF2C0" stroke-width="13" opacity="0.35" stroke-linejoin="round" stroke-linecap="round" />
        <path d={TRAIL_PATH} fill="none" stroke="#FFFBEA" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" />
      </g>
    </g>
  );
}

export function DogPicture() {
  return (
    <g style={{ filter: 'grayscale(1) sepia(0.6)' }}>
      <rect width="200" height="240" fill="#B9AF9C" />
      <rect y="186" width="200" height="54" fill="#8A7E6C" />
      <path d="M10 196 Q60 150 118 176 T194 150 Q150 190 100 190 T14 212 Z" fill="#F6F2E8" opacity="0.9" />
      <path d="M20 204 Q80 168 190 162" fill="none" stroke="#fff" stroke-width="9" opacity="0.7" stroke-linecap="round" />
      <g stroke={ink} stroke-width="3" stroke-linejoin="round">
        <path d="M76 200 L86 120 H114 L124 200 Z" fill="#F4EEE0" />
        <path d="M72 112 Q70 66 100 64 Q130 66 128 112 Z" fill="#5E4A34" />
        <ellipse cx="100" cy="94" rx="18" ry="20" fill="#E8CBA8" />
        <path d="M93 92 v2 M107 92 v2 M94 103 q6 5 12 0" stroke-linecap="round" />
      </g>
    </g>
  );
}

export function FrecklesPicture() {
  const man = (x: number, spots: boolean) => (
    <g transform={`translate(${x} 0)`} stroke={ink} stroke-width="3" stroke-linejoin="round">
      <path d="M8 222 Q12 168 46 164 Q80 168 84 222 Z" fill={spots ? '#4A4A4A' : '#3A5A7A'} />
      <path d="M36 170 L46 190 L56 170 Z" fill="#F4EEE0" />
      <ellipse cx="46" cy="122" rx="30" ry="36" fill={spots ? '#CFC8BC' : '#F4CDB0'} />
      <path d="M14 116 Q10 70 48 72 Q84 72 78 116 Q70 94 46 94 Q24 94 14 116 Z" fill={spots ? '#3A3632' : '#B5632E'} />
      <circle cx="36" cy="120" r="3.4" fill={ink} stroke="none" />
      <circle cx="57" cy="120" r="3.4" fill={ink} stroke="none" />
      <path d="M36 142 q10 6 20 0" fill="none" />
      {spots ? (
        <g fill="#5A524A" stroke="none">
          {[[26, 126], [32, 132], [24, 136], [38, 130], [60, 130], [66, 126], [68, 136], [62, 138], [46, 128], [30, 108], [60, 108], [46, 104], [34, 142], [58, 146]].map(([a = 0, b = 0]) => <circle key={`${a}${b}`} cx={a} cy={b} r="2.6" />)}
        </g>
      ) : (
        <g fill="#E8907A" opacity="0.7" stroke="none">
          <circle cx="28" cy="132" r="7" />
          <circle cx="65" cy="132" r="7" />
        </g>
      )}
    </g>
  );
  return (
    <g>
      <rect width="200" height="240" fill="#EFE6D2" />
      <rect x="8" y="50" width="90" height="176" fill="#D9E2D0" stroke="#8A7A5E" stroke-width="2" />
      <rect x="104" y="50" width="90" height="176" fill="#A8A296" stroke="#8A7A5E" stroke-width="2" />
      {man(7, false)}
      {man(103, true)}
    </g>
  );
}

export function BreakfastPicture() {
  return (
    <g style={{ filter: 'sepia(0.9) saturate(1.4)' }}>
      <rect width="200" height="240" fill="#B08A5A" />
      <path d="M0 186 H200 V240 H0 Z" fill="#7A5430" />
      <g transform="translate(100 250) scale(0.62)">
        <Sitter who="him" x={0} y={0} />
      </g>
      <path d="M14 170 H56 L50 206 H20 Z M56 178 q16 2 12 14 q-4 8 -14 6" fill="#F4E6C8" stroke={ink} stroke-width="3" />
    </g>
  );
}

/** A thing in her bag, drawn about the origin in a 120 x 80 space. */
export function DarkroomThing({ thing, s }: { thing: string; s: DarkroomState }) {
  const key = (k: number, bow: string) => (
    <g transform={`scale(${k})`} fill="none" stroke-linecap="round">
      <path d="M-14 0 H40 M30 0 V14 M40 0 V16" stroke={ink} stroke-width="11" />
      <circle cx="-28" cy="0" r="14" stroke={ink} stroke-width="11" />
      <path d="M-14 0 H40 M30 0 V14 M40 0 V16" stroke={bow} stroke-width="6" />
      <circle cx="-28" cy="0" r="14" stroke={bow} stroke-width="6" />
    </g>
  );
  switch (thing as Thing) {
    case 'coffee':
      return <CoffeePot x={0} y={34} s={0.92} />;
    case 'dark-key':
      return (
        <g>
          {key(0.8, '#C9D1D6')}
          <path d="M-40 8 L-52 30 L-26 36 L-18 14 Z" fill="#F4ECD6" stroke={ink} stroke-width="2.5" />
        </g>
      );
    case 'winder':
      return (
        <g stroke={ink} stroke-width="3">
          <path d="M-6 -6 H38 V6 H-6 Z" fill="#E0B84E" />
          <path d="M-8 0 C-40 -38 -54 -10 -34 0 C-54 10 -40 38 -8 0 Z" fill="#E0B84E" />
        </g>
      );
    case 'knife':
      return (
        <g transform="rotate(-18)" stroke={ink} stroke-width="2.5" stroke-linejoin="round">
          <rect x="-48" y="-7" width="46" height="14" rx="5" fill="#6A4426" />
          <path d="M-2 -8 H42 Q54 -4 50 8 H-2 Z" fill="#DCE2E4" />
        </g>
      );
    case 'soda':
      return (
        <g stroke={ink} stroke-width="3">
          <path d="M-26 -22 H26 V34 H-26 Z" fill="#7AA8B8" />
          <rect x="-30" y="-34" width="60" height="14" rx="4" fill="#DCE2E4" />
          <rect x="-19" y="-10" width="38" height="28" fill="#F4ECD6" />
          <path d="M-12 -2 H12 M-12 6 H8" />
        </g>
      );
    case 'holder':
      return <HolderArt x={0} y={0} s={0.9} plate={s.plate} />;
    case 'lens':
      return <LensArt x={0} y={0} s={1.15} />;
    case 'neg-her':
    case 'neg-him':
      return (
        <g transform="translate(-35 -38) scale(0.125)">
          <WallPicture whose={thing === 'neg-her' ? 'her' : 'him'} negative />
          <rect width="600" height="600" fill="none" stroke={ink} stroke-width="22" />
        </g>
      );
    case 'paper':
    case 'print':
      return (
        <g stroke={ink} stroke-width="2.5">
          <path d="M-28 -36 H28 V36 H-28 Z" fill="#FBF8EE" />
          <path d="M28 36 L10 36 L28 18 Z" fill="#E2DAC4" />
        </g>
      );
    case 'front-key':
      return key(1.1, '#A8794C');
    default:
      return null;
  }
}

export function CoffeePot({ x, y, s = 1 }: At) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} stroke-width="3.5" stroke-linejoin="round">
      <path d="M26 -50 q24 2 20 22 q-4 16 -22 14" fill="none" stroke-width="9" />
      <path d="M26 -50 q24 2 20 22 q-4 16 -22 14" fill="none" stroke="#3E5A7A" stroke-width="4.5" />
      <path d="M-30 0 L-20 -60 H20 L30 0 Z" fill="#3E5A7A" />
      <path d="M-21 -54 L-44 -60 L-27 -28 Z" fill="#3E5A7A" />
      <path d="M-20 -60 Q0 -78 20 -60 Z" fill="#2C4058" />
      <circle cx="0" cy="-73" r="5" fill="#E0B84E" />
      <path d="M-16 -44 L-21 -12" stroke="#8AA6C4" stroke-width="5" stroke-linecap="round" />
    </g>
  );
}

export function LensArt({ x, y, s = 1 }: At) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="32" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      <circle r="25" fill="#3A2A14" stroke="#8A6424" stroke-width="3" />
      <circle r="19" fill="#5E86A0" stroke="#1E2A34" stroke-width="3" />
      <path d="M-11 -6 A13 13 0 0 1 2 -13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" />
    </g>
  );
}

/** The flat wooden holder a glass plate travels in, with its tag. */
export function HolderArt({ x, y, s = 1, plate }: At & { plate: DarkroomState['plate'] }) {
  const tag = plate === 'empty' ? null : plate === 'fresh' ? 'READY' : 'USED';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} stroke-width="3">
      <rect x="-34" y="-40" width="68" height="80" rx="3" fill="#6A4426" />
      <rect x="-25" y="-30" width="50" height="60" fill={plate === 'empty' ? '#2A1A10' : '#3A3A40'} />
      <rect x="-12" y="-48" width="24" height="10" rx="3" fill="#C9A24A" />
      {tag && (
        <g>
          <rect x="-24" y="-9" width="48" height="19" fill="#F4ECD6" stroke-width="2" />
          <text x="0" y="6" text-anchor="middle" font-size="14" font-weight="700" fill={tag === 'USED' ? '#8A2A1E' : '#2E5A34'} stroke="none">{tag}</text>
        </g>
      )}
    </g>
  );
}

export { SHAPES, TRAIL };
