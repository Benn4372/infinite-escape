// The small things of Next Door, drawn in code: the two neighbors, the pair of
// doorknobs, what the light from the hole shows, and everything they can carry.

import type { NextDoorState, Thing } from './rules';

export const ink = '#2A1A14';

type At = { x: number; y: number; s?: number };

/** An old brass doorknob; one of the pair still has a ribbon on it. */
export function Knob({ x, y, s = 1, ribbon }: At & { ribbon?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {ribbon && <path d="M-4 -22 C-26 -44 -40 -22 -16 -22 M4 -22 C26 -44 40 -22 16 -22 M-2 -20 l-12 20 M2 -20 l12 22" fill="none" stroke="#C2452E" stroke-width="6" stroke-linecap="round" />}
      <circle r="24" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      <circle r="17" fill="none" stroke="#8A6424" stroke-width="2.5" />
      <circle r="5" fill="#8A6424" />
      <path d="M-15 -11 A19 19 0 0 1 0 -19" fill="none" stroke="#FFF2C0" stroke-width="4" stroke-linecap="round" />
    </g>
  );
}

/** Her electric kettle, standing on (x, y). */
export function KettleArt({ x, y, s = 1, full, on }: At & { full: boolean; on: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} stroke-width="3.5" stroke-linejoin="round">
      <path d="M26 -52 q26 0 24 22 q-2 18 -24 18" fill="none" stroke-width="10" />
      <path d="M26 -52 q26 0 24 22 q-2 18 -24 18" fill="none" stroke="#3A4244" stroke-width="5" />
      <path d="M-28 0 L-24 -58 H24 L30 0 Z" fill="#D9E2E4" />
      <path d="M-24 -56 L-42 -46 L-27 -34 Z" fill="#D9E2E4" />
      <path d="M-18 -60 Q0 -74 18 -60 Z" fill="#3A4244" />
      <rect x="-7" y="-46" width="14" height="36" rx="5" fill="#8A9698" stroke-width="2.5" />
      {full && <rect x="-5" y="-36" width="10" height="24" rx="3" fill="#5E9ACC" stroke="none" />}
      <circle cx="20" cy="-7" r="5" fill={on ? '#FF9A3A' : '#5A3A3A'} stroke-width="2" />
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

/** Where the knob lies in the picture of his room, right way up (800 x 800). */
export const LEDGE_KNOB_AT = { x: 520, y: 176 };

/**
 * What the hole sees of his room, as it lands on her side: the far end, with his
 * red front door and the top of the ledge over it, upside down (800 x 800).
 */
export function HisRoomUpsideDown({ knob }: { knob: boolean }) {
  return (
    <g transform="rotate(180 400 400)" stroke={ink} stroke-width="7" stroke-linejoin="round">
      <rect width="800" height="650" fill="#E2CFA0" stroke="none" />
      <rect y="650" width="800" height="150" fill="#A8794C" />
      {/* The front door */}
      <rect x="250" y="270" width="300" height="400" fill="#5A3A26" />
      <rect x="272" y="292" width="256" height="378" fill="#B0453A" />
      <path d="M304 322 h84 v140 h-84 Z M412 322 h84 v140 h-84 Z M304 490 h84 v80 h-84 Z M412 490 h84 v80 h-84 Z" fill="none" stroke-width="6" opacity="0.6" />
      <rect x="352" y="596" width="96" height="62" fill="#2A1A14" stroke="#C9A24A" stroke-width="9" />
      <circle cx="504" cy="476" r="12" fill="#E0B84E" />
      {/* The ledge, and what is on it */}
      <path d="M190 206 H610 V252 H190 Z" fill="#A87A4C" />
      <path d="M210 252 l20 34 M590 252 l-20 34" />
      <rect x="236" y="140" width="110" height="66" fill="#B8A07A" />
      <path d="M236 164 H346 M291 140 V206" stroke="#8A6E48" />
      {knob && (
        <g>
          <circle cx={LEDGE_KNOB_AT.x} cy={LEDGE_KNOB_AT.y} r="78" fill="#FFF2B0" opacity="0.7" stroke="none" />
          <Knob x={LEDGE_KNOB_AT.x} y={LEDGE_KNOB_AT.y - 8} s={1.6} ribbon />
        </g>
      )}
      {/* Wall lamps and a coat, so it reads as a room */}
      <path d="M80 300 h70 l20 190 h-110 Z M115 280 v20" fill="#4E7A78" />
      <path d="M660 320 h90 v120 h-90 Z" fill="#8FC0D8" />
      <path d="M660 410 q24 -30 46 -4 t44 -6 v40 h-90 Z" fill="#6E9A5A" />
    </g>
  );
}

/** A thing in one of their bags, drawn about the origin in a 120 x 80 space. */
export function NextDoorThing({ thing, s }: { thing: string; s: NextDoorState }) {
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
        </g>
      );
    case 'kettle':
      return <KettleArt x={-2} y={34} s={1.0} full={s.flags.includes('full')} on={false} />;
    case 'wool':
      return <WoolBall x={0} y={0} s={1.25} />;
    case 'ledge-knob':
      return <Knob x={0} y={6} s={1.2} ribbon />;
    case 'shelf-knob':
      return <Knob x={0} y={0} s={1.35} />;
    default:
      return null;
  }
}
