// The small things of Next Door, drawn in code: the two neighbors, the knobs,
// the two walls nobody sees, and everything they can carry.

import type { NextDoorState, Thing } from './rules';

export const ink = '#2A1A14';

type At = { x: number; y: number; s?: number };

/** A brass knob, with a lily or a star on it. */
export function Knob({ x, y, s = 1, sign, ribbon }: At & { sign: 'lily' | 'star'; ribbon?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {ribbon && <path d="M-4 -22 C-26 -44 -40 -22 -16 -22 M4 -22 C26 -44 40 -22 16 -22 M-2 -20 l-12 20 M2 -20 l12 22" fill="none" stroke="#C2452E" stroke-width="6" stroke-linecap="round" />}
      <circle r="24" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      <circle r="18" fill="none" stroke="#8A6424" stroke-width="2" />
      <Sign sign={sign} s={0.62} />
      <path d="M-15 -11 A19 19 0 0 1 0 -19" fill="none" stroke="#FFF2C0" stroke-width="4" stroke-linecap="round" />
    </g>
  );
}

export function Sign({ sign, s = 1 }: { sign: 'lily' | 'star'; s?: number }) {
  return (
    <g transform={`scale(${s})`} fill="#5A3E10" stroke="#5A3E10" stroke-width="2" stroke-linejoin="round">
      {sign === 'star' ? <path d="M0 -20 L5.5 -7 L19 -6 L8.5 3 L12 17 L0 9 L-12 17 L-8.5 3 L-19 -6 L-5.5 -7 Z" /> : <path d="M0 -21 Q8 -10 4 4 Q12 -4 19 -9 Q20 4 8 9 H-8 Q-20 4 -19 -9 Q-12 -4 -4 4 Q-8 -10 0 -21 Z M-9 11 H9 M0 11 V21" />}
    </g>
  );
}

export function WoolBall({ x, y, s = 1 }: At) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="24" fill="#C2554A" stroke={ink} stroke-width="3" />
      <path d="M-20 -10 Q0 -22 20 -8 M-23 2 Q0 -10 23 4 M-18 14 Q2 2 20 14 M-8 -22 Q-16 0 -6 22 M8 -22 Q18 0 8 22" fill="none" stroke="#8A2E28" stroke-width="2.5" />
      <path d="M20 12 q16 2 12 16 q-6 8 -14 0" fill="none" stroke="#C2554A" stroke-width="4" stroke-linecap="round" />
    </g>
  );
}

/** One of the two neighbors, standing on (x, y), about 300 tall. */
export function Neighbor({ who, x, y, s = 1, face = 1, reaching }: At & { who: 'her' | 'him'; face?: 1 | -1; reaching?: boolean }) {
  const her = who === 'her';
  const skin = her ? '#F0CBA8' : '#B9825A';
  const top = her ? '#C2554A' : '#4E7A78';
  return (
    <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`} stroke={ink} stroke-width="3" stroke-linejoin="round">
      {her ? (
        <g>
          <path d="M-26 -6 V-70 H-6 V-6 Z M6 -6 V-70 H26 V-6 Z" fill={skin} />
          <path d="M-32 0 Q-30 -14 -6 -12 V0 Z M6 0 V-12 Q30 -14 32 0 Z" fill="#E8B84A" />
          <path d="M-32 -160 H32 L50 -58 Q0 -42 -50 -58 Z" fill="#3E4E7A" />
        </g>
      ) : (
        <g>
          <path d="M-32 -150 H32 L30 -8 H6 L0 -110 L-6 -8 H-30 Z" fill="#54483E" />
          <path d="M-36 0 Q-34 -14 -6 -12 V0 Z M6 0 V-12 Q34 -14 38 0 Z" fill="#8A5A3A" />
        </g>
      )}
      <path d="M-38 -150 L-34 -226 Q0 -244 34 -226 L38 -150 Q0 -140 -38 -150 Z" fill={top} />
      {!her && <path d="M-20 -232 V-146 M20 -232 V-146" stroke="#E6D9BC" stroke-width="8" />}
      {!her && <path d="M-12 -200 q8 -8 14 2 M4 -176 q10 -4 12 6" stroke="#E8B84A" stroke-width="6" fill="none" />}
      <path d="M-33 -224 L-54 -164 L-46 -128 L-34 -132 L-38 -162 L-22 -206 Z" fill={top} />
      <circle cx="-41" cy="-124" r="9" fill={skin} />
      {reaching ? (
        <g>
          <path d="M32 -224 L64 -190 L92 -178 L88 -162 L56 -172 L22 -200 Z" fill={top} />
          <circle cx="97" cy="-169" r="9" fill={skin} />
        </g>
      ) : (
        <g>
          <path d="M33 -224 L54 -164 L46 -128 L34 -132 L38 -162 L22 -206 Z" fill={top} />
          <circle cx="41" cy="-124" r="9" fill={skin} />
        </g>
      )}
      <rect x="-9" y="-252" width="18" height="20" fill={skin} />
      {her && <path d="M-34 -288 C-44 -330 44 -332 36 -286 C40 -262 34 -246 24 -242 L22 -282 H-22 L-24 -242 C-36 -246 -38 -264 -34 -288 Z" fill="#8A3E22" />}
      <ellipse cx="0" cy="-278" rx="27" ry="30" fill={skin} />
      {her ? <path d="M-28 -290 Q-18 -316 6 -312 Q28 -310 28 -288 Q12 -302 -6 -300 Z" fill="#8A3E22" /> : <path d="M-29 -282 Q-36 -318 0 -318 Q36 -318 29 -282 Q24 -300 0 -300 Q-22 -300 -29 -282 Z" fill="#241A18" />}
      <g stroke="none" fill={ink}>
        <circle cx="4" cy="-282" r="3.6" />
        <circle cx="18" cy="-282" r="3.6" />
      </g>
      {!her && <path d="M-4 -282 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M12 -282 h2 M14 -282 a7 8 0 1 0 14 0 a7 8 0 1 0 -14 0" fill="none" stroke-width="2.5" />}
      <path d="M4 -264 q8 8 15 0" fill="none" stroke-linecap="round" />
      <circle cx="-4" cy="-270" r="5" fill="#D9705A" opacity="0.4" stroke="none" />
    </g>
  );
}

/**
 * The wall behind him: the one that is never on screen, drawn 800 x 800 the
 * right way up. His wardrobe, and what is on top of it.
 */
export function WallBehindHim({ knob }: { knob: boolean }) {
  return (
    <g stroke={ink} stroke-width="6" stroke-linejoin="round">
      <rect width="800" height="640" fill="#E2CFA0" stroke="none" />
      <rect y="640" width="800" height="160" fill="#A8794C" />
      {/* Rain on the window */}
      <rect x="40" y="110" width="200" height="270" fill="#4E6A8E" />
      <path d="M140 110 V380 M40 245 H240" stroke="#F4ECD6" stroke-width="13" />
      <path d="M70 140 l-12 44 M110 180 l-12 44 M190 150 l-12 44 M220 270 l-12 44 M90 290 l-12 44 M170 310 l-12 44" stroke="#BCD4EA" stroke-width="6" />
      {/* Wardrobe */}
      <path d="M330 190 H690 V690 H330 Z" fill="#8A5A36" />
      <path d="M356 236 H500 V664 H356 Z M520 236 H664 V664 H520 Z" fill="#9E6C44" />
      <circle cx="486" cy="450" r="10" fill="#E0B84E" />
      <circle cx="534" cy="450" r="10" fill="#E0B84E" />
      <path d="M310 160 H710 V200 H310 Z" fill="#6E4426" />
      <rect x="352" y="84" width="128" height="76" fill="#B8A07A" />
      <path d="M352 110 H480" stroke="#8A6E48" />
      {knob && (
        <g>
          <circle cx="590" cy="130" r="60" fill="#FFF2B0" opacity="0.5" stroke="none" />
          <Knob x={590} y={132} s={1.45} sign="lily" ribbon />
          <path class="glint" d="M590 62 v-30 M540 84 l-20 -22 M640 84 l20 -22" stroke="#FFF2B0" stroke-width="9" stroke-linecap="round" />
        </g>
      )}
      {/* A coat on a hook, and paint pots */}
      <path d="M100 440 h80 l26 170 h-132 Z M140 420 v20" fill="#4E7A78" />
      <path d="M716 600 h56 v70 h-56 Z" fill="#C2452E" />
      <path d="M738 600 l14 -90" stroke="#E0B84E" stroke-width="10" />
    </g>
  );
}

/** The wall behind her: an armchair, a lamp, and her knitting. */
export function WallBehindHer({ wool }: { wool: boolean }) {
  return (
    <g stroke={ink} stroke-width="6" stroke-linejoin="round">
      <rect width="800" height="640" fill="#BFD4CC" stroke="none" />
      <rect y="640" width="800" height="160" fill="#A8794C" />
      <rect x="560" y="110" width="200" height="270" fill="#4E6A8E" />
      <path d="M660 110 V380 M560 245 H760" stroke="#F4ECD6" stroke-width="13" />
      <path d="M590 140 l-12 44 M630 180 l-12 44 M710 150 l-12 44 M740 270 l-12 44 M610 290 l-12 44 M690 310 l-12 44" stroke="#BCD4EA" stroke-width="6" />
      {/* Books */}
      <path d="M50 120 H330 V360 H50 Z" fill="#8A5A36" />
      <path d="M66 136 H314 V230 H66 Z M66 250 H314 V344 H66 Z" fill="#4A2E1C" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${74 + i * 26} 230 v${-66 - (i % 3) * 10} h20 v${66 + (i % 3) * 10} Z M${74 + i * 26} 344 v${-70 + (i % 2) * 14} h20 v${70 - (i % 2) * 14} Z`} fill={['#C2554A', '#3E4E7A', '#E8B84A', '#5E8A54'][i % 4]} stroke-width="4" />)}
      {/* Armchair */}
      <path d="M190 690 V500 Q190 410 290 400 H470 Q570 410 570 500 V690 Z" fill="#C98A4E" />
      <path d="M150 700 V560 Q150 520 200 520 Q240 520 240 560 V620 H520 V560 Q520 520 560 520 Q610 520 610 560 V700 Z" fill="#D99C5E" />
      <path d="M240 620 H520 V662 H240 Z" fill="#E6B478" />
      {/* The knitting basket on it */}
      <path d="M296 620 L310 552 H450 L464 620 Z" fill="#B98A54" />
      <path d="M306 574 H456 M302 596 H460" stroke="#7A5230" stroke-width="5" />
      <path d="M320 552 L290 460 M440 552 L474 456" stroke="#AEB6BC" stroke-width="10" stroke-linecap="round" />
      {wool && (
        <g>
          <circle cx="380" cy="528" r="66" fill="#FFF2B0" opacity="0.5" stroke="none" />
          <WoolBall x={380} y={528} s={1.8} />
        </g>
      )}
    </g>
  );
}

/** A thing in one of their bags, drawn about the origin in a 120 x 80 space. */
export function NextDoorThing({ thing }: { thing: string; s: NextDoorState }) {
  switch (thing as Thing) {
    case 'hammer':
      return (
        <g transform="rotate(-32)" stroke={ink} stroke-width="2.5">
          <rect x="-46" y="-5" width="72" height="11" rx="4" fill="#B98A54" />
          <path d="M20 -22 H40 V22 H20 Q26 0 20 -22 Z M40 -12 h8 v24 h-8 Z" fill="#8A9698" />
        </g>
      );
    case 'nail':
      return (
        <g transform="rotate(-18)" stroke={ink} stroke-width="2">
          <path d="M-46 -4 H40 L54 0 L40 4 H-46 Z" fill="#AEB6BC" />
          <rect x="-53" y="-12" width="8" height="24" rx="2" fill="#8A9698" />
        </g>
      );
    case 'sheet':
      return (
        <g stroke={ink} stroke-width="2.5">
          <path d="M-42 -20 Q0 -30 42 -20 V14 Q0 4 -42 14 Z" fill="#F8F6EE" />
          <path d="M-42 -6 Q0 -16 42 -6 M-42 14 Q0 4 42 14 V26 Q0 16 -42 26 Z" fill="#E6E9EC" />
          <path d="M-22 30 q-5 8 0 9 q5 -1 0 -9 M18 27 q-5 8 0 9 q5 -1 0 -9" fill="#6EA4CC" stroke="none" />
        </g>
      );
    case 'canvas':
      return (
        <g stroke={ink} stroke-width="2.5">
          <rect x="-34" y="-34" width="68" height="68" fill="#FBF9F0" />
          <path d="M-34 -34 H34 V34 H-34 Z M-27 -27 H27 V27 H-27 Z" fill="#D9BE90" fill-rule="evenodd" />
        </g>
      );
    case 'wool':
      return <WoolBall x={0} y={0} s={1.25} />;
    case 'lily-knob':
      return <Knob x={0} y={4} s={1.2} sign="lily" ribbon />;
    case 'star-knob':
      return <Knob x={0} y={0} s={1.35} sign="star" />;
    default:
      return null;
  }
}
