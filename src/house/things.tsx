// The small things of the Clockmaker's House, drawn in code: flowers, the cat,
// the clock's two figures, the candle, the wedding painting, and everything
// she can carry.

import { FLOWERS, type Flower, type Thing } from './rules';

const ink = '#24140C';

type At = { x: number; y: number; s?: number };

const PETALS: Record<Flower, [string, string, string]> = {
  tulip: ['#DE7440', '#A84A20', '#F2D48A'],
  trumpet: ['#3F6FC4', '#2A4C94', '#F4F0DC'],
  daisy: ['#D8559A', '#9A2E68', '#F2D48A'],
  poppy: ['#C9302A', '#8E1C1A', '#241410'],
  bell: ['#8A5FB0', '#5F3E82', '#E8DCF2'],
  primrose: ['#FFE84A', '#C9A21E', '#D98A1E'],
  moonflower: ['#F8F6EC', '#CFCDBE', '#E6E2A8'],
};

export const FLOWER_NAMES: Record<Flower, string> = { tulip: 'orange tulip', trumpet: 'blue trumpet', daisy: 'pink daisy', poppy: 'red poppy', bell: 'violet bells', primrose: 'yellow primrose', moonflower: 'white moonflower' };

/** An open flower, seen from the front, about 60 across. */
export function Bloom({ kind, x, y, s = 1 }: At & { kind: Flower }) {
  const [a, b, c] = PETALS[kind];
  const ring = (n: number, d: string, fill = a) => Array.from({ length: n }, (_, i) => <path key={i} d={d} transform={`rotate(${(360 / n) * i})`} fill={fill} stroke={b} stroke-width="1.5" />);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {kind === 'tulip' && (
        <>
          <path d="M-20 18 C-30 -4 -22 -20 -16 -28 L-6 -12 L0 -30 L6 -12 L16 -28 C22 -20 30 -4 20 18 C10 28 -10 28 -20 18 Z" fill={a} stroke={b} stroke-width="2" />
          <path d="M-7 22 C-14 2 -8 -10 0 -18 C8 -10 14 2 7 22" fill="none" stroke={b} stroke-width="2" />
        </>
      )}
      {kind === 'trumpet' && (
        <>
          <path d="M0 -30 C16 -32 30 -20 28 -8 C34 8 24 24 12 26 C0 34 -16 30 -22 20 C-34 10 -32 -8 -24 -16 C-18 -28 -8 -32 0 -30 Z" fill={a} stroke={b} stroke-width="2" />
          {ring(5, 'M0 0 L-2.5 -27 L2.5 -27 Z', '#8FB0EA')}
          <circle r="8" fill={c} />
        </>
      )}
      {kind === 'daisy' && (
        <>
          {ring(14, 'M0 -8 C-6 -18 -5 -28 0 -31 C5 -28 6 -18 0 -8 Z')}
          <circle r="10" fill={c} stroke={b} stroke-width="1.5" />
        </>
      )}
      {kind === 'poppy' && (
        <>
          {ring(4, 'M0 0 C-26 -8 -24 -32 0 -31 C24 -32 26 -8 0 0 Z')}
          {ring(4, 'M0 -3 L-4 -13 L4 -13 Z', c)}
          <circle r="7" fill="#5E7042" stroke={c} stroke-width="2" />
        </>
      )}
      {kind === 'bell' && (
        <>
          <path d="M0 -30 V-12 M0 -24 C-12 -24 -18 -18 -18 -8 M0 -24 C12 -24 18 -18 18 -8" fill="none" stroke="#4E6A3E" stroke-width="3" />
          {[[-18, -8], [0, -2], [18, -8]].map(([bx = 0, by = 0]) => <path key={bx} d={`M${bx - 5} ${by} C${bx - 8} ${by + 14} ${bx - 11} ${by + 20} ${bx - 13} ${by + 26} L${bx - 4} ${by + 23} L${bx} ${by + 29} L${bx + 4} ${by + 23} L${bx + 13} ${by + 26} C${bx + 11} ${by + 20} ${bx + 8} ${by + 14} ${bx + 5} ${by} Z`} fill={a} stroke={b} stroke-width="1.5" />)}
        </>
      )}
      {kind === 'primrose' && (
        <>
          {ring(5, 'M0 0 C-18 -10 -19 -26 -8 -30 L0 -25 L8 -30 C19 -26 18 -10 0 0 Z')}
          <circle r="7" fill={c} />
        </>
      )}
      {kind === 'moonflower' && (
        <>
          <circle r="32" fill={a} stroke={b} stroke-width="2" />
          {ring(5, 'M0 -4 L-5 -14 L0 -31 L5 -14 Z', c)}
          <circle r="5" fill="#B9BE7A" />
        </>
      )}
    </g>
  );
}

/** A flower on its stem, growing up from (x, y). Shut, they all look much the same. */
export function Plant({ kind, x, y, h, open }: { kind: Flower; x: number; y: number; h: number; open: boolean }) {
  const top = y - h;
  return (
    <g>
      <path d={`M${x} ${y} C${x - 6} ${y - h * 0.4} ${x + 6} ${y - h * 0.7} ${x} ${top}`} fill="none" stroke="#4A6B3A" stroke-width="6" />
      {[-1, 1].map((k) => <path key={k} d={`M${x} ${y - h * 0.3} q${k * 30} -10 ${k * 40} -42 q${k * -32} 4 ${k * -40} 42 Z`} fill="#5E8148" stroke="#38522C" stroke-width="1.5" />)}
      {open ? (
        <Bloom kind={kind} x={x} y={top} s={kind === 'moonflower' ? 1.35 : 1.1} />
      ) : (
        <g>
          <path d={`M${x - 11} ${top + 8} C${x - 14} ${top - 12} ${x - 4} ${top - 24} ${x} ${top - 30} C${x + 4} ${top - 24} ${x + 14} ${top - 12} ${x + 11} ${top + 8} Z`} fill="#6E9150" stroke="#38522C" stroke-width="2" />
          <path d={`M${x} ${top - 30} L${x - 4} ${top - 18} H${x + 4} Z`} fill={PETALS[kind][0]} />
        </g>
      )}
    </g>
  );
}

const fur = '#8C9096';
const furDark = '#5E6268';

/** The gray cat. (x, y) is the middle of whatever it sits on. */
export function Cat({ pose, x, y, s = 1 }: At & { pose: 'curled' | 'drinking' | 'puffed' | 'sitting' }) {
  const head = (hx: number, hy: number, eyes: boolean) => (
    <g>
      <path d={`M${hx - 22} ${hy - 8} L${hx - 20} ${hy - 32} L${hx - 6} ${hy - 20} H${hx + 6} L${hx + 20} ${hy - 32} L${hx + 22} ${hy - 8} Z`} fill={fur} stroke={furDark} stroke-width="2" />
      <ellipse cx={hx} cy={hy} rx="25" ry="20" fill={fur} stroke={furDark} stroke-width="2" />
      {eyes ? (
        [-9, 9].map((k) => (
          <g key={k}>
            <circle cx={hx + k} cy={hy - 3} r="6" fill="#E8D25A" stroke={ink} stroke-width="1" />
            <ellipse cx={hx + k} cy={hy - 3} rx="1.8" ry="5" fill={ink} />
          </g>
        ))
      ) : (
        <path d={`M${hx - 14} ${hy - 2} q5 5 10 0 M${hx + 4} ${hy - 2} q5 5 10 0`} fill="none" stroke={ink} stroke-width="2" />
      )}
      <path d={`M${hx - 3} ${hy + 5} h6 l-3 4 Z`} fill="#C98A8A" />
      <path d={`M${hx - 12} ${hy + 8} l-20 -3 M${hx - 12} ${hy + 11} l-19 4 M${hx + 12} ${hy + 8} l20 -3 M${hx + 12} ${hy + 11} l19 4`} stroke="#E8E6E0" stroke-width="1" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {pose === 'curled' && (
        <>
          <ellipse cx="0" cy="-24" rx="70" ry="34" fill={fur} stroke={furDark} stroke-width="2.5" />
          {[-30, -12, 6, 24].map((k) => <path key={k} d={`M${k} -56 q6 12 2 24`} fill="none" stroke={furDark} stroke-width="4" opacity="0.6" />)}
          {head(-38, -20, false)}
          <path d="M66 -22 C70 6 10 10 -22 2" fill="none" stroke={furDark} stroke-width="15" stroke-linecap="round" />
          <path d="M66 -22 C70 6 10 10 -22 2" fill="none" stroke={fur} stroke-width="11" stroke-linecap="round" />
        </>
      )}
      {pose === 'drinking' && (
        <>
          <path d="M70 0 C100 -20 96 -60 78 -70" fill="none" stroke={fur} stroke-width="11" stroke-linecap="round" />
          <path d="M-10 -4 C-14 -46 20 -70 50 -60 C84 -48 84 -4 70 0 Z" fill={fur} stroke={furDark} stroke-width="2.5" />
          {[24, 40, 56].map((k) => <path key={k} d={`M${k} -60 q6 12 2 24`} fill="none" stroke={furDark} stroke-width="4" opacity="0.6" />)}
          {head(-22, -26, false)}
        </>
      )}
      {(pose === 'puffed' || pose === 'sitting') && (
        <>
          <path d="M34 0 C70 -10 66 -50 50 -62" fill="none" stroke={furDark} stroke-width={pose === 'puffed' ? 26 : 13} stroke-linecap="round" />
          <path d="M34 0 C70 -10 66 -50 50 -62" fill="none" stroke={fur} stroke-width={pose === 'puffed' ? 21 : 9} stroke-linecap="round" stroke-dasharray={pose === 'puffed' ? '3 3' : undefined} />
          <path d="M-34 0 C-38 -40 -20 -62 0 -62 C20 -62 40 -40 36 0 Z" fill={fur} stroke={furDark} stroke-width="2.5" />
          {pose === 'puffed' && <path d="M-36 -8 l-10 -4 l9 -6 l-8 -8 l11 -3 M36 -8 l9 -6 l-9 -5 l7 -9 l-10 -2" fill="none" stroke={furDark} stroke-width="3" />}
          {head(0, -66, true)}
        </>
      )}
    </g>
  );
}

/** The clock's two figures, standing on (x, y), about 60 tall. They hold a hand out to each other. */
export function Groom({ x, y, s = 1 }: At) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-9 -22 V-2 H-2 V-18 H2 V-2 H9 V-22 Z" fill="#3A3A44" stroke={ink} stroke-width="1" />
      <path d="M-11 -18 L-9 -42 Q0 -47 9 -42 L12 -18 Z" fill="#2F56A0" stroke={ink} stroke-width="1" />
      <path d="M7 -38 L25 -31" stroke="#2F56A0" stroke-width="6" stroke-linecap="round" />
      <circle cx="27" cy="-30" r="3" fill="#F0D2B8" />
      <circle cx="0" cy="-51" r="8" fill="#F0D2B8" stroke={ink} stroke-width="0.8" />
      <path d="M-8 -53 Q-6 -62 2 -60 Q9 -59 8 -52 Q2 -57 -8 -53 Z" fill="#4A2E1C" />
      <circle cx="4" cy="-51" r="1.1" fill={ink} />
      <path d="M-3 -42 L0 -37 L3 -42 Z" fill="#F8F4E6" />
    </g>
  );
}
export function Bride({ x, y, s = 1, asleep }: At & { asleep?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-17 0 Q-12 -20 -6 -32 H6 Q12 -20 17 0 Q0 5 -17 0 Z" fill="#F2DC86" stroke={ink} stroke-width="1" />
      <path d="M-11 -2 Q-7 -16 -3 -28 M4 -2 Q4 -16 2 -28" fill="none" stroke="#C9A94E" stroke-width="1.2" />
      <path d="M-7 -30 Q-8 -43 0 -44 Q8 -43 7 -30 Z" fill="#F2DC86" stroke={ink} stroke-width="1" />
      <path d="M-6 -39 L-25 -31" stroke="#F5E3CF" stroke-width="5" stroke-linecap="round" />
      <path d="M-9 -50 Q-12 -62 0 -62 Q12 -62 10 -46 Q12 -38 7 -36 Q7 -46 4 -52 Z" fill="#7A4526" />
      <circle cx="0" cy="-51" r="7.5" fill="#F5E3CF" stroke={ink} stroke-width="0.8" />
      <path d="M-9 -54 Q-4 -62 7 -57 Q0 -57 -9 -54 Z" fill="#7A4526" />
      {asleep ? <path d="M-6 -51 q2 2 4 0" stroke={ink} stroke-width="1" fill="none" /> : <circle cx="-4" cy="-51" r="1.1" fill={ink} />}
      <circle cx="3" cy="-60" r="2.5" fill="#C9302A" />
      <circle cx="-2" cy="-62" r="2.5" fill="#F8F6EC" />
    </g>
  );
}

/** The silver dish, which is the moon. */
export function MoonDisc({ x, y, r, milk }: { x: number; y: number; r: number; milk?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 34})`}>
      <path d="M14 28 L34 40 Q44 42 42 32 L28 14 Z" fill="#C9D1D6" stroke="#59636A" stroke-width="2" />
      <circle cx="34" cy="32" r="3.5" fill="#59636A" />
      <circle r="34" fill="#DCE2E4" stroke="#59636A" stroke-width="2" />
      <circle r="29" fill={milk ? '#FBF8EE' : '#C9D1D6'} stroke="#9AA4AA" stroke-width="1" />
      {!milk && (
        <g fill="none" stroke="#59636A" stroke-width="2" stroke-linecap="round">
          <path d="M-17 -4 q6 6 12 0 M5 -4 q6 6 12 0" />
          <path d="M0 -2 q-4 8 1 9" />
          <path d="M-11 13 q11 9 22 0" />
        </g>
      )}
      <path d="M-20 -18 A27 27 0 0 1 2 -27" stroke="#FFFFFF" stroke-width="3" fill="none" opacity="0.8" stroke-linecap="round" />
    </g>
  );
}

/** The big candle, standing on (x, y). `gone` hours of it have burned away, and with them the hiding place. */
export function BigCandle({ x, y, s = 1, gone = 0, burning, taken }: At & { gone?: number; burning?: boolean; taken?: boolean }) {
  const h = [170, 104, 62, 10][gone] ?? 170;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {gone > 0 && !taken && <Bride x={0} y={-8} s={1.95} asleep />}
      <path d={`M-30 0 V${-h} Q-20 ${-h - 10} -8 ${-h + 3} Q4 ${-h + 10} 14 ${-h} Q24 ${-h - 8} 30 ${-h + 6} V0 Z`} fill="#F4ECD6" stroke="#B9AC88" stroke-width="2" opacity={gone > 0 && gone < 3 ? 0.97 : 1} />
      {gone > 0 && <path d="M-44 2 Q-40 -14 -22 -12 Q0 -18 24 -12 Q42 -14 46 2 Z" fill="#F4ECD6" stroke="#B9AC88" stroke-width="2" />}
      {gone < 3 && [-24, -9, 22].map((k, i) => <path key={k} d={`M${k} ${-h + 8} v${22 + i * 9}`} stroke="#FFFDF2" stroke-width="5" stroke-linecap="round" />)}
      {gone === 0 && <ellipse cx="2" cy={-h + 26} rx="12" ry="15" fill="#D9C7A8" opacity="0.45" />}
      {gone < 3 && <path d={`M${gone ? -24 : 0} ${-h + 2} v-12`} stroke={ink} stroke-width="3" />}
      {burning && gone < 3 && (
        <g class="flicker" style={{ transformOrigin: `${gone ? -24 : 0}px ${-h - 8}px` }}>
          <circle cx={gone ? -24 : 0} cy={-h - 22} r="46" fill="#FFD27A" opacity="0.22" />
          <path d={`M${gone ? -24 : 0} ${-h - 46} q13 22 0 38 q-13 -16 0 -38 Z`} fill="#FFC24A" stroke="#E8842A" stroke-width="1.5" />
        </g>
      )}
    </g>
  );
}

/** The wedding painting, 240 x 180, its top left at (x, y). */
export function Painting({ x, y, arrow, hole, clean, ridge }: At & { arrow: boolean; hole: boolean; clean: boolean; ridge: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-14" y="-14" width="268" height="208" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      <rect width="240" height="180" fill={clean ? '#10142C' : '#7FAFD0'} stroke="#4A3410" stroke-width="2" />
      {clean ? (
        <>
          {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={8 + ((i * 47) % 226)} cy={6 + ((i * 31) % 94)} r={i % 4 ? 1.2 : 2} fill="#F3EFD0" />)}
          <circle cx="120" cy="42" r="32" fill="#F0B040" opacity="0.28" />
          <circle cx="120" cy="42" r="24" fill="#FFD97A" />
          <circle cx="120" cy="42" r="20.5" fill="#05060E" />
        </>
      ) : (
        <>
          <path d="M8 30 h60 M90 16 h80 M150 66 h74 M20 78 h50" stroke="#95C0DC" stroke-width="7" stroke-linecap="round" opacity="0.7" />
          {ridge && <circle cx="120" cy="42" r="22" fill="none" stroke="#5E8FB4" stroke-width="3" />}
          {ridge && <path d="M100 32 A22 22 0 0 1 132 23" fill="none" stroke="#D3E8F2" stroke-width="2.5" />}
        </>
      )}
      <path d="M0 120 Q60 100 120 112 T240 108 V180 H0 Z" fill={clean ? '#24402E' : '#7C9C5A'} />
      <path d="M26 116 V82 L58 58 L90 82 V116 Z" fill={clean ? '#6A5A4E' : '#D8C39A'} stroke="#3A2A1A" stroke-width="1.5" />
      <path d="M22 84 L58 55 L94 84" fill="none" stroke="#6A3424" stroke-width="5" />
      <rect x="50" y="92" width="15" height="24" fill="#4A2E1C" />
      <circle cx="58" cy="78" r="6" fill="#F6F0DE" stroke="#3A2A1A" />
      <Groom x={128} y={168} s={1.15} />
      <Bride x={188} y={168} s={1.15} />
      {clean && (
        <>
          <Bloom kind="moonflower" x={222} y={152} s={0.3} />
          <Bloom kind="poppy" x={102} y={154} s={0.3} />
        </>
      )}
      {hole && !clean && (
        <g>
          <path d="M196 34 l9 -7 l9 6 l4 9 l-9 8 l-11 -4 Z" fill="#10142C" stroke="#5E8FB4" stroke-width="1" />
          <circle cx="207" cy="38" r="2" fill="#F3EFD0" />
        </g>
      )}
      {arrow && (
        <g transform="translate(206 38) rotate(-14)">
          <ArrowShape x={48} y={0} s={0.9} flip />
        </g>
      )}
    </g>
  );
}

/** The brass arrow, lying along x; flip points it left. */
export function ArrowShape({ x, y, s = 1, flip }: At & { flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M-48 0 H36" stroke="#4A3410" stroke-width="8" />
      <path d="M-48 0 H36" stroke="#E0B84E" stroke-width="5" />
      <path d="M32 -11 L54 0 L32 11 L38 0 Z" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <path d="M-30 -2 L-44 -13 H-58 L-46 0 L-58 13 H-44 L-30 2 Z" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <rect x="-9" y="-9" width="18" height="18" rx="2" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <rect x="-4" y="-4" width="8" height="8" fill={ink} />
    </g>
  );
}

export function LanternShape({ x, y, s = 1, lit }: At & { lit: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {lit && <circle r="46" fill="#FFD27A" opacity="0.3" />}
      <path d="M-14 -24 Q0 -52 14 -24" fill="none" stroke="#3E4648" stroke-width="3.5" />
      <path d="M-18 -16 L-10 -28 H10 L18 -16 Z" fill="#4E585A" stroke={ink} stroke-width="1.5" />
      <rect x="-15" y="-16" width="30" height="38" fill={lit ? '#FFE9A8' : '#B9CCD0'} opacity="0.85" stroke={ink} stroke-width="1.5" />
      {lit ? <path d="M0 -10 q9 14 0 24 q-9 -10 0 -24 Z" fill="#F59A2E" /> : <path d="M0 6 v10" stroke={ink} stroke-width="2.5" />}
      <path d="M-5 -16 V22 M5 -16 V22" stroke="#4E585A" stroke-width="1.5" />
      <rect x="-19" y="22" width="38" height="9" rx="2" fill="#4E585A" stroke={ink} stroke-width="1.5" />
    </g>
  );
}

export function LensShape({ x, y, s = 1 }: At) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="23" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
      <circle r="17" fill="#CFE6EA" stroke="#4A3410" stroke-width="1.5" />
      <path d="M-10 -6 A12 12 0 0 1 2 -12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" />
    </g>
  );
}

export function HornShape({ x, y, s = 1 }: At) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-34 -16 C-30 16 4 28 38 14 L34 4 C10 12 -10 4 -14 -18 Z" fill="#D8C9A4" stroke="#5A4426" stroke-width="2" />
      <path d="M-30 -6 C-20 14 6 20 34 9" fill="none" stroke="#A88F5E" stroke-width="3" />
      <ellipse cx="-24" cy="-18" rx="12" ry="5" fill="#6A4426" stroke={ink} stroke-width="1.5" />
      <rect x="35" y="3" width="10" height="11" rx="2" fill="#6A4426" stroke={ink} stroke-width="1.5" transform="rotate(-14 40 8)" />
      <path d="M-24 -22 C-10 -44 24 -34 36 2" fill="none" stroke="#7A3A24" stroke-width="2.5" />
    </g>
  );
}

/** A thing in her bag, drawn about the origin in a 120 x 80 space. */
export function ThingArt({ thing, lit }: { thing: Thing; lit: boolean }) {
  switch (thing) {
    case 'arrow':
      return <ArrowShape x={0} y={0} s={0.95} />;
    case 'string':
      return <path d="M-40 10 C-30 -26 6 -28 4 0 C2 24 -28 20 -18 -2 C-8 -24 30 -22 24 4 C20 22 2 16 10 2 C18 -12 34 -8 42 12" fill="none" stroke="#C9A878" stroke-width="4" stroke-linecap="round" />;
    case 'horn':
      return <HornShape x={0} y={4} />;
    case 'lens':
      return <LensShape x={0} y={0} s={1.3} />;
    case 'lantern':
      return <LanternShape x={0} y={5} s={0.9} lit={lit} />;
    case 'moon':
      return <MoonDisc x={0} y={0} r={34} />;
    case 'candle':
      return <BigCandle x={0} y={36} s={0.4} />;
    case 'turps':
      return (
        <g>
          <path d="M-16 34 V-4 Q-16 -14 -6 -16 V-24 H6 V-16 Q16 -14 16 -4 V34 Z" fill="#5E7A5A" stroke={ink} stroke-width="2" />
          <rect x="-12" y="4" width="24" height="18" fill="#EFE4C4" />
          <path d="M-5 -22 C-20 -34 -6 -40 2 -32 C14 -42 26 -28 12 -26 L22 -14 L6 -20 Z" fill="#D8C9B4" stroke="#8A7A5E" stroke-width="1.5" />
          <path d="M8 -30 l8 4" stroke="#7FAFD0" stroke-width="4" />
        </g>
      );
    case 'bride':
      return <Bride x={0} y={34} s={1.12} />;
  }
}

export { FLOWERS };
