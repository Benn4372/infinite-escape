// The small things of the Last Act, drawn in code: the two marionettes, the
// paper vine, the mirror, the weather, and everything she can carry.

import type { Thing, TheatreState } from './rules';

export const ink = '#24140C';
const wood = '#D9AE7A';
const woodDark = '#9A6C3E';

type At = { x: number; y: number; s?: number };

export function HeartShape({ x, y, s = 1, mark, hollow }: At & { mark?: 'anchor' | 'lamp'; hollow?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 26 C-34 4 -30 -24 -13 -24 C-5 -24 0 -18 0 -12 C0 -18 5 -24 13 -24 C30 -24 34 4 0 26 Z" fill={hollow ? '#2A160C' : '#C2452E'} stroke={hollow ? woodDark : '#6A1E12'} stroke-width="2.5" />
      {mark === 'anchor' && <path d="M0 -10 V14 M-7 -4 H7 M-11 5 Q-9 15 0 15 Q9 15 11 5" fill="none" stroke="#F6DDB8" stroke-width="3" stroke-linecap="round" />}
      {mark === 'lamp' && <path d="M-6 -6 H6 L8 8 H-8 Z M-4 -6 Q0 -14 4 -6 M-9 11 H9 M0 -2 V5" fill="none" stroke="#F6DDB8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />}
    </g>
  );
}

interface PuppetProps extends At {
  who: 'sailor' | 'lamplighter';
  heart: boolean;
  /** Strings going up out of sight. */
  strings: boolean;
  sitting?: boolean;
  /** Which way they face: 1 right, -1 left. */
  face?: 1 | -1;
  /** Holding a hand out. */
  reaching?: boolean;
}

/** One of the two marionettes, standing (or sitting) on (x, y), about 250 tall. */
export function Puppet({ who, x, y, s = 1, heart, strings, sitting, face = 1, reaching }: PuppetProps) {
  const he = who === 'sailor';
  const coat = he ? '#2E4E7E' : '#8A3A4E';
  const coatDark = he ? '#1C3458' : '#5E2234';
  const up = -y / s;
  const line = (px: number, py: number) => <path d={`M${px} ${py} V${up}`} stroke="#F0E8D4" stroke-width={1.8 / s} opacity="0.85" />;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`}>
      {strings && (
        <g>
          {line(-34, sitting ? -62 : -104)}
          {line(reaching ? 74 : 38, sitting ? -62 : reaching ? -132 : -104)}
          {line(0, sitting ? -190 : -246)}
        </g>
      )}
      <g transform={sitting ? 'translate(0 58)' : undefined}>
        {/* Legs, jointed at the knee */}
        {sitting ? (
          <g stroke={ink} stroke-width="2">
            <path d="M-14 -92 L42 -84 L46 -58 H64 V-66 L56 -100 L-10 -112 Z" fill="#33333E" />
            <path d="M44 -60 H72 V-50 H40 Z" fill="#5A3420" />
          </g>
        ) : (
          <g stroke={ink} stroke-width="2">
            {[-13, 13].map((k) => (
              <g key={k}>
                <rect x={k - 9} y="-98" width="18" height="46" rx="6" fill={he ? '#33333E' : wood} />
                <rect x={k - 8} y="-54" width="16" height="46" rx="6" fill={he ? '#33333E' : wood} />
                <circle cx={k} cy="-53" r="4" fill={woodDark} stroke="none" />
                <path d={`M${k - 10} -10 H${k + 10} Q${k + 20} -6 ${k + 18} 0 H${k - 10} Z`} fill="#5A3420" />
              </g>
            ))}
          </g>
        )}
        {/* Body */}
        {he ? <path d="M-30 -92 L-26 -176 Q0 -188 26 -176 L30 -92 Z" fill={coat} stroke={ink} stroke-width="2.5" /> : <path d={sitting ? 'M-34 -90 L-24 -176 Q0 -188 24 -176 L34 -90 Z' : 'M-44 -52 L-24 -176 Q0 -188 24 -176 L44 -52 Q0 -42 -44 -52 Z'} fill="#E2B04A" stroke={ink} stroke-width="2.5" />}
        {!he && <path d={sitting ? 'M-24 -176 Q0 -188 24 -176 L46 -100 L22 -108 L14 -164 H-14 L-22 -108 L-46 -100 Z' : 'M-24 -176 Q0 -188 24 -176 L54 -84 L26 -92 L14 -164 H-14 L-26 -92 L-54 -84 Z'} fill={coat} stroke={coatDark} stroke-width="2.5" />}
        {he && <path d="M-24 -176 L0 -150 L24 -176 L18 -182 H-18 Z" fill="#F2EEE0" stroke={ink} stroke-width="1.5" />}
        {/* The hollow, with the other one's sign carved in it */}
        <g transform={`translate(0 -134) scale(${face} 1)`}>
          <HeartShape x={0} y={0} s={heart ? 0.7 : 0.86} hollow={!heart} mark={he ? 'lamp' : 'anchor'} />
        </g>
        {/* Arms */}
        <g stroke={ink} stroke-width="2">
          <path d="M-26 -172 L-42 -132 L-30 -128 L-18 -160 Z" fill={coat} />
          <path d="M-42 -134 L-38 -100 L-26 -102 L-30 -130 Z" fill={coat} />
          <circle cx="-33" cy="-96" r="7.5" fill={wood} />
          {reaching ? (
            <g>
              <path d="M22 -174 L50 -152 L44 -140 L16 -158 Z" fill={coat} />
              <path d="M46 -154 L76 -142 L72 -128 L42 -140 Z" fill={coat} />
              <circle cx="80" cy="-133" r="7.5" fill={wood} />
            </g>
          ) : (
            <g>
              <path d="M26 -172 L42 -132 L30 -128 L18 -160 Z" fill={coat} />
              <path d="M42 -134 L42 -100 L30 -102 L30 -130 Z" fill={coat} />
              <circle cx="37" cy="-96" r="7.5" fill={wood} />
            </g>
          )}
        </g>
        {/* Head */}
        <rect x="-6" y="-192" width="12" height="14" fill={woodDark} />
        {!he && <path d="M-27 -216 C-34 -256 34 -258 28 -214 C32 -190 26 -180 18 -178 L16 -220 H-16 L-18 -178 C-28 -182 -30 -198 -27 -216 Z" fill="#4A2A1A" stroke={ink} stroke-width="1.5" />}
        <ellipse cx="0" cy="-212" rx="21" ry="24" fill={wood} stroke={ink} stroke-width="2.5" />
        <path d="M-12 -192 V-196 M12 -192 V-196" stroke={woodDark} stroke-width="2" />
        {heart ? (
          <g>
            <circle cx="2" cy="-215" r="3" fill={ink} />
            <circle cx="14" cy="-215" r="3" fill={ink} />
            <path d="M2 -202 q6 5 12 0" fill="none" stroke={ink} stroke-width="2" stroke-linecap="round" />
          </g>
        ) : (
          <path d="M-1 -214 h7 M11 -214 h7 M4 -201 h8" stroke={ink} stroke-width="2" stroke-linecap="round" />
        )}
        <circle cx="-2" cy="-206" r="4" fill="#D98A6A" opacity="0.6" />
        <circle cx="17" cy="-206" r="3.5" fill="#D98A6A" opacity="0.6" />
        {he ? (
          <g stroke={ink} stroke-width="2">
            <path d="M-25 -224 Q0 -234 25 -224 L22 -234 Q0 -258 -22 -234 Z" fill="#F2EEE0" />
            <path d="M-25 -224 Q0 -234 25 -224 L24 -217 Q0 -227 -24 -217 Z" fill="#2E4E7E" />
          </g>
        ) : (
          <path d="M-22 -222 Q-14 -240 4 -238 Q22 -236 22 -220 Q10 -232 -6 -230 Z" fill="#4A2A1A" />
        )}
      </g>
    </g>
  );
}

/** The paper vine in its pot, standing on (x, y); grown, its top is at `top`. */
export function Vine({ x, y, grown, top = 190 }: { x: number; y: number; grown: boolean; top?: number }) {
  const h = y - 50 - top;
  const n = 14;
  return (
    <g>
      {grown ? (
        <g class="vine-up" style={{ transformOrigin: `${x}px ${y - 40}px` }}>
          {[-13, 13].map((k) => <path key={k} d={Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'}${x + (i % 2 ? k : k * 0.35)} ${y - 46 - (h * i) / n}`).join(' ')} fill="none" stroke="#3E6E3A" stroke-width="13" stroke-linejoin="round" />)}
          {[-13, 13].map((k) => <path key={k} d={Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'}${x + (i % 2 ? k : k * 0.35)} ${y - 46 - (h * i) / n}`).join(' ')} fill="none" stroke="#7DB06A" stroke-width="7" stroke-linejoin="round" />)}
          {Array.from({ length: n }, (_, i) => {
            const side = i % 2 ? 1 : -1;
            const ly = y - 60 - (h * i) / n;
            return <path key={i} d={`M${x + side * 12} ${ly} l${side * 26} -22 l${side * 28} 6 l${side * -20} 20 Z M${x + side * 12} ${ly} l${side * 54} -16`} fill={i % 3 ? '#8CC07A' : '#A6D092'} stroke="#3E6E3A" stroke-width="2" stroke-linejoin="round" />;
          })}
        </g>
      ) : (
        <path d={`M${x - 20} ${y - 46} l8 -18 l8 12 l6 -20 l7 18 l8 -12 l4 20 Z`} fill="#8CC07A" stroke="#3E6E3A" stroke-width="2.5" stroke-linejoin="round" />
      )}
      <ellipse cx={x} cy={y + 2} rx="40" ry="7" fill="#000" opacity="0.25" />
      <path d={`M${x - 32} ${y - 50} H${x + 32} L${x + 24} ${y} H${x - 24} Z`} fill="#B5603A" stroke={ink} stroke-width="3" />
      <rect x={x - 36} y={y - 56} width="72" height="13" rx="3" fill="#C9744A" stroke={ink} stroke-width="2.5" />
    </g>
  );
}

/** The mirror on its stand: turned away, tipped back, or facing out. */
export function StandMirror({ x, y, s = 1, turn, lit }: At & { turn: 0 | 1 | 2; lit?: boolean }) {
  const w = [17, 34, 40][turn] ?? 40;
  const h = [40, 20, 40][turn] ?? 40;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="2" rx="34" ry="6" fill="#000" opacity="0.25" />
      <path d="M-28 0 Q0 -16 28 0 Z" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2.5" />
      <path d="M0 -8 V-34 M-44 -78 Q-46 -34 0 -34 Q46 -34 44 -78" fill="none" stroke="#4A3410" stroke-width="10" />
      <path d="M0 -8 V-34 M-44 -78 Q-46 -34 0 -34 Q46 -34 44 -78" fill="none" stroke="#C9A24A" stroke-width="5" />
      <ellipse cx="0" cy="-80" rx={w + 5} ry={h + 5} fill="url(#g-brass)" stroke="#4A3410" stroke-width="2.5" />
      <ellipse cx="0" cy="-80" rx={w} ry={h} fill={lit ? '#FFFDE8' : turn === 0 ? '#6E5A3A' : '#C6DCE2'} />
      {turn !== 0 && <path d={`M${-w * 0.5} ${-80 - h * 0.2} L${-w * 0.1} ${-80 - h * 0.65}`} stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.8" />}
    </g>
  );
}

export function OarShape({ x, y, s = 1, angle = 0 }: At & { angle?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}>
      <rect x="-5" y="-130" width="10" height="200" rx="4" fill="#B98A54" stroke={ink} stroke-width="2.5" />
      <path d="M-15 66 Q-17 130 0 134 Q17 130 15 66 Q0 56 -15 66 Z" fill="#B98A54" stroke={ink} stroke-width="2.5" />
      <path d="M0 74 V124" stroke="#8A5E30" stroke-width="2.5" />
      <rect x="-15" y="84" width="30" height="9" fill="#B03A2E" />
    </g>
  );
}

export function JarShape({ x, y, s = 1, glow }: At & { glow: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-24" y="-20" width="48" height="44" rx="9" fill={glow ? '#E9F2B4' : '#DCE8EA'} stroke={ink} stroke-width="2.5" opacity="0.95" />
      <rect x="-27" y="-32" width="54" height="14" rx="4" fill="#D9A0B0" stroke={ink} stroke-width="2.5" />
      {[-12, 0, 12].map((k) => <circle key={k} cx={k} cy="-25" r="2" fill={ink} />)}
      {glow && [[-12, -6], [8, -10], [0, 6], [14, 10], [-14, 13]].map(([a = 0, b = 0]) => <circle key={`${a}${b}`} cx={a} cy={b} r="4" fill="#FFF27A" stroke="#B8A82A" stroke-width="1" />)}
      {!glow && <path d="M-16 -10 v22" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.8" />}
    </g>
  );
}

export function AcornShape({ x, y, s = 1, angle = 0 }: At & { angle?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}>
      <path d="M-10 -2 Q-10 16 0 20 Q10 16 10 -2 Z" fill="#C08A42" stroke={ink} stroke-width="2" />
      <path d="M-13 -1 Q-12 -13 0 -13 Q12 -13 13 -1 Q0 5 -13 -1 Z" fill="#7A5230" stroke={ink} stroke-width="2" />
      <path d="M0 -13 v-7" stroke={ink} stroke-width="3" />
    </g>
  );
}

export function SandbagShape({ x, y, s = 1, full }: At & { full: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={full ? 'M-12 -30 C-40 -12 -38 34 0 36 C38 34 40 -12 12 -30 Z' : 'M-10 -30 C-18 -8 -16 18 -20 34 L4 30 L18 36 C14 14 16 -10 10 -30 Z'} fill="#B59A6C" stroke={ink} stroke-width="2.5" />
      <path d="M-15 -28 H15" stroke="#6A4A24" stroke-width="6" stroke-linecap="round" />
      <path d="M0 -30 v-10" stroke="#5E686A" stroke-width="5" />
      {full && <path d="M-18 4 q18 12 36 0" fill="none" stroke="#8A7048" stroke-width="2.5" />}
    </g>
  );
}

export function GrooveWheel({ x, y, s = 1 }: At) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="24" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      <circle r="17" fill="none" stroke="#4A3410" stroke-width="2.5" />
      <circle r="5" fill={ink} />
      {[0, 90, 180, 270].map((a) => <circle key={a} cx="0" cy="-11" r="3" fill="#4A3410" transform={`rotate(${a})`} />)}
    </g>
  );
}

/** A thing in her bag, drawn about the origin in a 120 x 80 space. */
export function TheatreThing({ thing, s }: { thing: string; s: TheatreState }) {
  switch (thing as Thing) {
    case 'sandbag':
      return <SandbagShape x={0} y={2} s={0.95} full={s.flags.includes('sand')} />;
    case 'acorns':
      return (
        <g>
          <AcornShape x={-20} y={8} s={1.1} angle={-24} />
          <AcornShape x={22} y={8} s={1.1} angle={30} />
          <AcornShape x={0} y={-4} s={1.25} />
        </g>
      );
    case 'wheel':
      return <GrooveWheel x={0} y={0} s={1.25} />;
    case 'brush':
      return (
        <g transform="rotate(-28)">
          <rect x="-46" y="-5" width="58" height="10" rx="4" fill="#A8482E" stroke={ink} stroke-width="2" />
          <rect x="10" y="-8" width="14" height="16" fill="#AEB6BC" stroke={ink} stroke-width="2" />
          <path d="M24 -10 Q40 -12 52 0 Q40 12 24 10 Z" fill="#F0C430" stroke={ink} stroke-width="2" />
          <path d="M34 8 q2 12 -2 14 q-5 -2 -2 -13" fill="#F0C430" />
        </g>
      );
    case 'silk':
      return (
        <g>
          <path d="M-44 -18 Q-20 -34 4 -20 T46 -20 L40 20 Q18 34 -4 20 T-40 24 Z" fill="#3E62B4" stroke="#1E2E66" stroke-width="2.5" opacity="0.92" />
          <path d="M-34 -14 Q-12 -22 8 -8 T40 -8 M-36 6 Q-14 -2 6 10 T38 8" fill="none" stroke="#8AA6E2" stroke-width="3" />
        </g>
      );
    case 'jar':
      return <JarShape x={0} y={4} s={1.05} glow={s.flags.includes('fireflies')} />;
    case 'mirror':
      return <StandMirror x={0} y={37} s={0.62} turn={2} />;
    case 'oar':
      return <OarShape x={0} y={0} s={0.42} angle={62} />;
    case 'pot':
      return (
        <g transform="scale(0.85) translate(0 34)">
          <Vine x={0} y={0} grown={false} />
        </g>
      );
    case 'scissors':
      return (
        <g transform="rotate(-20)" fill="none" stroke-linecap="round">
          <path d="M-12 -8 L44 16 M-12 8 L44 -16" stroke={ink} stroke-width="11" />
          <path d="M-12 -8 L44 16 M-12 8 L44 -16" stroke="#DCE2E4" stroke-width="7" />
          <ellipse cx="-27" cy="-15" rx="14" ry="10" stroke={ink} stroke-width="9" transform="rotate(20 -27 -15)" />
          <ellipse cx="-27" cy="15" rx="14" ry="10" stroke={ink} stroke-width="9" transform="rotate(-20 -27 15)" />
          <ellipse cx="-27" cy="-15" rx="14" ry="10" stroke="#C9D1D6" stroke-width="5" transform="rotate(20 -27 -15)" />
          <ellipse cx="-27" cy="15" rx="14" ry="10" stroke="#C9D1D6" stroke-width="5" transform="rotate(-20 -27 15)" />
          <circle cx="8" cy="0" r="3" fill={ink} stroke="none" />
        </g>
      );
    case 'anchor-heart':
      return <HeartShape x={0} y={0} s={1.3} mark="anchor" />;
    case 'lamp-heart':
      return <HeartShape x={0} y={0} s={1.3} mark="lamp" />;
    case 'snow':
      return (
        <g fill="#FBF8EE" stroke="#9AA0A8" stroke-width="1.5">
          {[[-30, 12, 10], [-12, 18, -14], [8, 14, 22], [28, 16, -8], [-20, -4, 30], [2, -4, 6], [22, -2, -24], [-6, -20, 16], [12, -22, -30]].map(([a = 0, b = 0, r = 0]) => (
            <g key={`${a}${b}`} transform={`translate(${a} ${b}) rotate(${r})`}>
              <rect x="-10" y="-7" width="20" height="14" />
              <path d="M-6 -2 h9 M-6 2 h12" stroke="#6A6E76" />
            </g>
          ))}
        </g>
      );
    default:
      return null;
  }
}

/** Wind, rain or snow over the whole stage. Each is one tall sheet, sliding for ever. */
export function WeatherArt({ weather }: { weather: 'calm' | 'wind' | 'rain' | 'snow' }) {
  if (weather === 'calm') return null;
  const spread = (n: number) => Array.from({ length: n }, (_, i) => ({ x: 1680 * ((i * 0.754877666) % 1), y: 1000 * ((i * 0.569840291) % 1), k: (i * 7) % 5 }));
  if (weather === 'rain')
    return (
      <g class="weather-rain" stroke="#DCE8F4" stroke-width="3" stroke-linecap="round" opacity="0.6">
        {[0, -1000].map((dy) => spread(110).map(({ x, y, k }, i) => <path key={`${dy}${i}`} d={`M${x} ${y + dy} l-9 ${34 + k * 6}`} />))}
      </g>
    );
  if (weather === 'snow')
    return (
      <g class="weather-snow" fill="#FFFFFF">
        {[0, -1000].map((dy) => spread(120).map(({ x, y, k }, i) => <rect key={`${dy}${i}`} x={x} y={y + dy} width={8 + k * 2} height={6 + k} transform={`rotate(${i * 37} ${x} ${y + dy})`} opacity={0.75 + (i % 3) * 0.1} />))}
      </g>
    );
  return (
    <g class="weather-wind" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.5">
      {[0, -1700].map((dx) => spread(14).map(({ x, y, k }, i) => <path key={`${dx}${i}`} d={`M${x + dx} ${60 + y * 0.75} h${120 + k * 40} q40 0 40 -22 q0 -20 -20 -18 q-14 2 -12 14`} />))}
    </g>
  );
}
