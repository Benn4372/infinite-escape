// The studio: the backdrops, the chair, the brass birdie, and the big camera.

import { Backdrop } from '../ui/Backdrop';
import { WALKWAY_DOOR } from '../ui/glitchArt';
import { Doorway } from '../ui/ObjectArt';
import type { ScenePlace } from '../ui/SceneGame';
import type { Box } from '../ui/Systems';
import { FLOOR_Y, STAGE_H, STAGE_W } from '../ui/theme';
import { has, where, type DarkroomState } from './rules';
import { around, SwitchArt, switchPlace } from './shop';
import { HolderArt, ink, LensArt, TRAIL_PATH } from './things';

const DROP: Box = { x: 250, y: 108, w: 500, h: 700 };
const PERCH = { x: 850, y: 470 };
/** Where the birdie flies: its line is drawn in a 360 x 100 box from here. */
const FLIGHT = { x: 400, y: 270 };
const BODY: Box = { x: 1000, y: 408, w: 168, h: 156 };
const LENS = { x: 958, y: 486 };
const SLOT: Box = { x: 1172, y: 416, w: 74, h: 140 };
const LEVER = { x: 1084, y: 388 };
const BULB = { x: 1010, y: 668 };
const NOTICE: Box = { x: 1268, y: 150, w: 168, h: 190 };
const DARK_DOOR: Box = { x: 1462, y: 470, w: 128, h: 350 };
const BOARDS = { x: 262, y: 846, w: 132, h: 112, n: 7 };
/** The one with the heart on it, in the picture only a plate can see. */
const LOOSE = 4;
const SWITCH = { x: 1366, y: 520 };

export const STUDIO_LOOKS = {
  camera: { room: 'studio' as const, camera: { x: 830, y: 352, w: 560, h: 350 }, spot: 'camera' as const, plain: 'The studio camera.' },
};

export function studioPlaces(s: DarkroomState): ScenePlace[] {
  return [
    { label: 'Doorway to the shop', box: { x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }, move: { type: 'go', to: 'shop' } },
    { label: { garden: 'A painted garden', moon: 'A paper moon', plain: 'A plain white sheet' }[s.drop], box: DROP, spot: 'backdrop' },
    { label: 'The sitter’s chair', box: { x: 430, y: 560, w: 140, h: 240 }, spot: 'chair' },
    { label: 'A cord, to change the backdrop', box: { x: 762, y: 110, w: 56, h: 290 }, spot: 'roll' },
    { label: s.birdie ? 'The birdie, flying' : 'A brass birdie on a perch', box: { x: 794, y: 408, w: 112, h: 400 }, spot: 'birdie' },
    { label: 'The studio camera', box: { x: 920, y: 366, w: 330, h: 440 }, look: 'camera' },
    { label: 'A notice for sitters', box: NOTICE, spot: 'notice' },
    has(s, 'dark-door') ? { label: 'The door to the darkroom', box: DARK_DOOR, move: { type: 'go', to: 'dark' } } : { label: 'The door of the darkroom, shut', box: DARK_DOOR, spot: 'dark-door' },
    ...Array.from({ length: BOARDS.n }, (_, i): ScenePlace => ({ label: `Floorboard ${i + 1} of ${BOARDS.n}`, box: { x: BOARDS.x + i * BOARDS.w, y: BOARDS.y, w: BOARDS.w, h: BOARDS.h }, spot: i === LOOSE ? 'board' : 'wrong-board' })),
    switchPlace(s, SWITCH.x, SWITCH.y),
    // Looking closer
    { in: 'camera', label: 'The camera', box: { x: BODY.x, y: BODY.y + 20, w: BODY.w, h: BODY.h - 20 }, spot: 'camera' },
    { in: 'camera', label: where(s, 'lens') === 'camera' ? 'The lens' : 'A hole for the lens', box: around(LENS.x, LENS.y, 88), round: true, spot: 'lens' },
    { in: 'camera', label: where(s, 'holder') === 'camera' ? 'The plate holder, at the back' : 'A slot for a plate holder', box: SLOT, spot: 'holder' },
    { in: 'camera', label: `The lever: ${s.long ? 'LONG' : 'BLINK'}`, box: around(LEVER.x, LEVER.y - 14, 150, 72), spot: 'timer' },
    { in: 'camera', label: 'The rubber bulb, to open the shutter', box: around(BULB.x, BULB.y - 18, 92, 100), spot: 'shutter' },
  ];
}

// ---- The drawing ----

function Painted({ s }: { s: DarkroomState }) {
  const d = DROP;
  if (s.drop === 'plain') return <rect x={d.x} y={d.y} width={d.w} height={d.h} fill="#F6F2E8" stroke={ink} stroke-width="4" />;
  if (s.drop === 'garden')
    return (
      <g stroke-linejoin="round">
        <rect x={d.x} y={d.y} width={d.w} height={d.h} fill="#BFD8DC" stroke={ink} stroke-width="4" />
        <path d={`M${d.x} ${d.y + 400} q120 -90 250 -30 t250 -20 V${d.y + d.h} H${d.x} Z`} fill="#8FAE7A" />
        <path d={`M${d.x + 170} ${d.y + 560} V${d.y + 250} Q${d.x + 250} ${d.y + 160} ${d.x + 330} ${d.y + 250} V${d.y + 560}`} fill="none" stroke="#F4EEE0" stroke-width="20" />
        <path d={`M${d.x + 190} ${d.y + 300} H${d.x + 310} M${d.x + 190} ${d.y + 400} H${d.x + 310} ${[0, 1, 2, 3, 4].map((i) => `M${d.x + 198 + i * 26} ${d.y + 250} V${d.y + 560}`).join(' ')}`} stroke="#F4EEE0" stroke-width="7" />
        {[[40, 470, 1.1], [100, 540, 1.3], [400, 520, 1.3], [462, 450, 1], [60, 620, 1.4], [430, 630, 1.4]].map(([x = 0, y = 0, k = 1]) => (
          <g key={`${x}${y}`}>
            <circle cx={d.x + x} cy={d.y + y} r={44 * k} fill="#6E9460" stroke="#4E6E44" stroke-width="3" />
            {[[-16, -14], [14, -18], [-2, 10], [20, 12], [-22, 14]].map(([a = 0, b = 0]) => <circle key={`${a}${b}`} cx={d.x + x + a * k} cy={d.y + y + b * k} r={8 * k} fill="#D98A8A" stroke="#A85A5E" stroke-width="2" />)}
          </g>
        ))}
        <path d={`M${d.x + 340} ${d.y + 90} q20 -40 60 -20 q50 -20 60 20 Z`} fill="#F6F2E8" />
      </g>
    );
  return (
    <g stroke-linejoin="round">
      <rect x={d.x} y={d.y} width={d.w} height={d.h} fill="#2E3A5E" stroke={ink} stroke-width="4" />
      {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${d.x + 20 + ((i * 173) % 460)} ${d.y + 20 + ((i * 97) % 300)} l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 Z`} fill="#F4E2A8" opacity={i % 3 ? 0.6 : 1} />)}
      <path d={`M${d.x + 190} ${d.y + 70} A120 120 0 1 0 ${d.x + 290} ${d.y + 262} A96 96 0 0 1 ${d.x + 190} ${d.y + 70} Z`} fill="#F4E2A8" stroke={ink} stroke-width="4" />
      <path d={`M${d.x + 112} ${d.y + 168} q8 8 18 0 M${d.x + 120} ${d.y + 214} q12 10 26 2`} fill="none" stroke={ink} stroke-width="4" stroke-linecap="round" />
      {/* The painted house, and what is left of some chalk on its wall */}
      <path d={`M${d.x} ${d.y + 380} H${d.x + d.w} V${d.y + d.h} H${d.x} Z`} fill="#6E6660" />
      <path d={`M${d.x} ${d.y + 380} H${d.x + d.w}`} stroke="#4A4440" stroke-width="9" />
      {[[40, 420, 0], [86, 440, 60], [132, 412, 20], [190, 446, 80], [236, 420, 10], [282, 438, 100], [330, 414, 45], [372, 444, 5], [420, 424, 75], [456, 446, 30]].map(([x = 0, y = 0, a = 0]) => <path key={x} d={`M${d.x + x} ${d.y + y} h30`} transform={`rotate(${a} ${d.x + x} ${d.y + y})`} stroke="#E9E2D2" stroke-width="7" stroke-linecap="round" opacity="0.4" stroke-dasharray="13 8" />)}
    </g>
  );
}

function Bird({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} stroke-width="3" stroke-linejoin="round">
      <path d="M-30 4 Q-22 -24 4 -22 Q22 -34 30 -16 L44 -12 L30 -6 Q26 18 -2 18 Q-16 18 -30 4 Z M-30 4 L-52 -6 L-48 14 Z" fill="url(#g-brass)" />
      <path d="M-10 -6 Q4 -24 14 -4 Q4 10 -10 -6 Z" fill="#C2452E" />
      <circle cx="22" cy="-18" r="3" fill={ink} stroke="none" />
      <circle cx="46" cy="-12" r="5" fill="#FFE98A" />
    </g>
  );
}

export function Studio({ s, id }: { s: DarkroomState; id: string }) {
  const b = BODY;
  const cx = b.x + b.w / 2;
  return (
    <g>
      <Backdrop id={id} scheme={1} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }} open right={false} />
      {/* The backdrops, on their roller */}
      <path d="M232 84 V52 M768 84 V52" stroke={ink} stroke-width="9" />
      <Painted s={s} />
      <rect x="222" y="78" width="556" height="36" rx="16" fill="#8A5E38" stroke={ink} stroke-width="4" />
      <circle cx="790" cy="96" r="17" fill="url(#g-brass)" stroke={ink} stroke-width="3.5" />
      <path class="cord" d="M790 112 V336" stroke="#C9A878" stroke-width="7" />
      <path d="M778 336 h24 l7 38 h-38 Z" fill="#8A3A44" stroke={ink} stroke-width="3.5" />
      {/* The chair */}
      <ellipse cx="500" cy="806" rx="82" ry="10" fill="#000" opacity="0.22" />
      <path d="M452 804 V700 M548 804 V700 M462 804 L470 712 M538 804 L530 712" stroke="#4A2C18" stroke-width="11" stroke-linecap="round" />
      <path d="M446 700 V584 Q500 556 554 584 V700" fill="none" stroke="#6A4426" stroke-width="13" />
      <path d="M462 606 Q500 588 538 606 V676 H462 Z" fill="#8A3A44" stroke={ink} stroke-width="3.5" />
      <path d="M436 690 H564 L572 716 H428 Z" fill="#A84A54" stroke={ink} stroke-width="4" />
      <path d="M500 590 V528 M480 534 q20 -18 40 0" fill="none" stroke="#5E666A" stroke-width="7" stroke-linecap="round" />

      {/* The birdie on its wire */}
      <ellipse cx={PERCH.x} cy="808" rx="46" ry="8" fill="#000" opacity="0.22" />
      <path d={`M${PERCH.x} 800 V${PERCH.y + 40} M${PERCH.x - 34} 806 Q${PERCH.x} 776 ${PERCH.x + 34} 806`} fill="none" stroke={ink} stroke-width="11" stroke-linecap="round" />
      <path d={`M${PERCH.x} 798 V${PERCH.y + 42}`} stroke="#C9A24A" stroke-width="5" />
      <rect x={PERCH.x - 26} y={PERCH.y + 18} width="52" height="32" rx="6" fill="#6A4426" stroke={ink} stroke-width="3.5" />
      {has(s, 'winder-in') ? <path d={`M${PERCH.x + 26} ${PERCH.y + 34} h14 m0 0 q16 -18 18 0 q-2 18 -18 0`} fill="#E0B84E" stroke={ink} stroke-width="3" /> : <rect x={PERCH.x + 10} y={PERCH.y + 29} width="9" height="9" fill="#120A06" />}
      {!s.birdie && <path d={`M${PERCH.x} ${PERCH.y + 18} V${PERCH.y - 2}`} stroke={ink} stroke-width="4" />}
      {!s.birdie && <Bird x={PERCH.x} y={PERCH.y - 14} />}
      {s.birdie && (
        <g>
          <path class="wire" d={`M${PERCH.x} ${PERCH.y + 18} Q${PERCH.x - 30} 330 ${FLIGHT.x + 200} ${FLIGHT.y + 50}`} fill="none" stroke={ink} stroke-width="3" opacity="0.5" />
          <g transform={`translate(${FLIGHT.x} ${FLIGHT.y})`}>
            <g opacity="0.75">
              <animateMotion dur="0.9s" repeatCount="indefinite" {...{ path: TRAIL_PATH }} />
              <Bird x={-46} y={12} s={0.8} />
            </g>
          </g>
        </g>
      )}

      {/* The camera, on its stand */}
      <ellipse cx={cx} cy="810" rx="130" ry="11" fill="#000" opacity="0.25" />
      <path d={`M${cx} 590 L${cx - 96} 806 M${cx} 590 L${cx + 96} 806 M${cx} 590 V800 M${cx - 62} 730 H${cx + 62}`} stroke={ink} stroke-width="17" stroke-linecap="round" />
      <path d={`M${cx} 590 L${cx - 96} 806 M${cx} 590 L${cx + 96} 806 M${cx} 590 V800 M${cx - 62} 730 H${cx + 62}`} stroke="#8A5E38" stroke-width="9" stroke-linecap="round" />
      <rect x={b.x - 22} y={b.y + b.h} width={b.w + 44} height="24" rx="5" fill="#6A4426" stroke={ink} stroke-width="4" />
      {/* Bellows, front board and back */}
      <path d={`M${b.x + 14} ${b.y + 22} ${Array.from({ length: 7 }, (_, i) => `L${b.x + 24 + i * 18} ${b.y + (i % 2 ? 26 : 8) - i * 0.5}`).join(' ')} L${b.x + b.w} ${b.y} V${b.y + b.h} ${Array.from({ length: 7 }, (_, i) => `L${b.x + 132 - i * 18} ${b.y + b.h - (i % 2 ? 26 : 8)}`).join(' ')} L${b.x + 14} ${b.y + b.h - 22} Z`} fill="#4A2A2E" stroke={ink} stroke-width="4" stroke-linejoin="round" />
      {Array.from({ length: 4 }, (_, i) => <path key={i} d={`M${b.x + 42 + i * 36} ${b.y + 28} V${b.y + b.h - 28}`} stroke="#2E181C" stroke-width="5" />)}
      <rect x={b.x - 18} y={b.y + 10} width="34" height={b.h - 10} rx="3" fill="#8A5E38" stroke={ink} stroke-width="4" />
      <rect x={b.x + b.w - 12} y={b.y - 8} width="26" height={b.h + 12} rx="3" fill="#8A5E38" stroke={ink} stroke-width="4" />
      {/* Lens */}
      {where(s, 'lens') === 'camera' ? (
        <g>
          <path d={`M${b.x - 18} ${LENS.y - 26} H${LENS.x + 4} V${LENS.y + 26} H${b.x - 18} Z`} fill="url(#g-brass-dark)" stroke={ink} stroke-width="4" />
          <LensArt x={LENS.x} y={LENS.y} s={1.05} />
        </g>
      ) : (
        <ellipse cx={b.x - 8} cy={LENS.y} rx="13" ry="26" fill="#120A06" stroke="#C9A24A" stroke-width="5" />
      )}
      {/* Plate holder */}
      {where(s, 'holder') === 'camera' ? <HolderArt x={SLOT.x + 44} y={SLOT.y + 72} s={1.18} plate={s.plate} /> : <path d={`M${SLOT.x + 10} ${SLOT.y + 12} h22 v112 h-22 Z`} fill="#120A06" stroke="#C9A24A" stroke-width="4" />}
      {/* The lever, between BLINK and LONG */}
      <rect x={LEVER.x - 64} y={LEVER.y - 14} width="128" height="28" rx="6" fill="#F6F0DE" stroke={ink} stroke-width="3.5" />
      <text x={LEVER.x - 34} y={LEVER.y + 6} text-anchor="middle" font-size="16" font-weight="700" fill={s.long ? '#A89E8A' : '#8A2A1E'}>BLINK</text>
      <text x={LEVER.x + 36} y={LEVER.y + 6} text-anchor="middle" font-size="16" font-weight="700" fill={s.long ? '#8A2A1E' : '#A89E8A'}>LONG</text>
      <g class="knob" style={{ transform: `rotate(${s.long ? 52 : -52}deg)`, transformOrigin: `${LEVER.x}px ${LEVER.y - 13}px` }}>
        <path d={`M${LEVER.x} ${LEVER.y - 13} V${LEVER.y - 40}`} stroke={ink} stroke-width="11" stroke-linecap="round" />
        <circle cx={LEVER.x} cy={LEVER.y - 42} r="10" fill="#C2452E" stroke={ink} stroke-width="3.5" />
      </g>
      {/* The bulb that opens the shutter */}
      <path d={`M${b.x - 6} ${b.y + b.h - 4} Q${b.x - 40} 610 ${BULB.x} ${BULB.y - 30}`} fill="none" stroke={ink} stroke-width="8" />
      <ellipse cx={BULB.x} cy={BULB.y - 4} rx="25" ry="31" fill="#B5432E" stroke={ink} stroke-width="4" />
      <path d={`M${BULB.x - 10} ${BULB.y - 18} q-6 12 -2 24`} fill="none" stroke="#E8907A" stroke-width="5" stroke-linecap="round" />

      {/* A notice for sitters */}
      <rect x={NOTICE.x} y={NOTICE.y} width={NOTICE.w} height={NOTICE.h} fill="#FBF6E6" stroke={ink} stroke-width="4" />
      <text x={NOTICE.x + NOTICE.w / 2} y={NOTICE.y + 46} text-anchor="middle" font-size="27" font-weight="700" fill={ink}>KEEP</text>
      <text x={NOTICE.x + NOTICE.w / 2} y={NOTICE.y + 78} text-anchor="middle" font-size="27" font-weight="700" fill={ink}>STILL</text>
      <path d={`M${NOTICE.x + 22} ${NOTICE.y + 104} h124 M${NOTICE.x + 22} ${NOTICE.y + 122} h112 M${NOTICE.x + 22} ${NOTICE.y + 140} h124 M${NOTICE.x + 22} ${NOTICE.y + 158} h86`} stroke="#7A6E5A" stroke-width="4" />

      <SwitchArt s={s} x={SWITCH.x} y={SWITCH.y} />

      {/* The darkroom door */}
      {has(s, 'dark-door') ? (
        <Doorway piece={WALKWAY_DOOR} b={{ x: STAGE_W - 140, y: FLOOR_Y - 300, w: 130, h: 300 }} open right />
      ) : (
        <g>
          <rect x={DARK_DOOR.x - 8} y={DARK_DOOR.y + 24} width={DARK_DOOR.w + 12} height={DARK_DOOR.h - 24} fill="#3A2A22" stroke={ink} stroke-width="4" />
          <rect x={DARK_DOOR.x + 2} y={DARK_DOOR.y + 34} width={DARK_DOOR.w - 8} height={DARK_DOOR.h - 34} fill="#4A4A52" stroke={ink} stroke-width="4" />
          <rect x={DARK_DOOR.x + 20} y={DARK_DOOR.y + 66} width="84" height="72" fill="#F6F0DE" stroke={ink} stroke-width="3" />
          <text x={DARK_DOOR.x + 62} y={DARK_DOOR.y + 94} text-anchor="middle" font-size="18" font-weight="700" fill={ink}>RED</text>
          <text x={DARK_DOOR.x + 62} y={DARK_DOOR.y + 114} text-anchor="middle" font-size="14" font-weight="700" fill={ink}>LIGHT</text>
          <text x={DARK_DOOR.x + 62} y={DARK_DOOR.y + 131} text-anchor="middle" font-size="14" font-weight="700" fill={ink}>ONLY</text>
          <circle cx={DARK_DOOR.x + 22} cy={DARK_DOOR.y + 206} r="10" fill="url(#g-brass)" stroke={ink} stroke-width="3" />
          <path d={`M${DARK_DOOR.x + 22} ${DARK_DOOR.y + 226} a6 6 0 0 1 3 11 l3 11 h-12 l3 -11 a6 6 0 0 1 3 -11 Z`} fill="#120A06" />
        </g>
      )}
      <circle cx="1526" cy="462" r="19" fill={s.light === 'red' ? '#FF5A3A' : '#8A2A1E'} stroke={ink} stroke-width="4" />

      {/* The low stage in front: seven boards, side by side */}
      <path d={`M${BOARDS.x - 12} ${BOARDS.y - 8} H${BOARDS.x + BOARDS.n * BOARDS.w + 12} V${BOARDS.y + BOARDS.h + 14} H${BOARDS.x - 12} Z`} fill="#5E3C22" stroke={ink} stroke-width="4" />
      {Array.from({ length: BOARDS.n }, (_, i) => {
        const x = BOARDS.x + i * BOARDS.w;
        const up = i === LOOSE && has(s, 'board');
        return (
          <g key={i}>
            <rect x={x + 3} y={BOARDS.y} width={BOARDS.w - 6} height={BOARDS.h} fill={up ? '#140C08' : i % 2 ? '#B5895A' : '#BD9262'} stroke={ink} stroke-width="3.5" />
            {!up && <path d={`M${x + 24} ${BOARDS.y + 8} q8 44 -2 96 M${x + 66} ${BOARDS.y + 8} q-10 50 4 96 M${x + 104} ${BOARDS.y + 8} q8 40 0 96`} fill="none" stroke="#96703F" stroke-width="3" />}
            {!up && [[14, 14], [118, 14], [14, 98], [118, 98]].map(([a = 0, c = 0]) => <circle key={`${a}${c}`} cx={x + a} cy={BOARDS.y + c} r="3.5" fill="#4A3424" />)}
            {up && <path d={`M${x + 20} ${BOARDS.y - 30} L${x + 128} ${BOARDS.y - 10} L${x + 122} ${BOARDS.y + 18} L${x + 12} ${BOARDS.y - 2} Z`} fill="#BD9262" stroke={ink} stroke-width="3.5" />}
          </g>
        );
      })}
    </g>
  );
}

/** In the dark, nothing is to be seen of the birdie but the lamp in its beak. */
export function BirdieLight({ s }: { s: DarkroomState }) {
  if (!s.birdie || s.light !== 'out') return null;
  return (
    <g transform={`translate(${FLIGHT.x} ${FLIGHT.y})`}>
      <g>
        <animateMotion dur="0.9s" repeatCount="indefinite" {...{ path: TRAIL_PATH }} />
        <circle r="20" fill="#FFE98A" opacity="0.28" />
        <circle r="7" fill="#FFF8D0" />
      </g>
    </g>
  );
}
