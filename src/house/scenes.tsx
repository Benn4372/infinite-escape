// The four rooms of the Clockmaker's House, each at every hour, and where to
// click in them. The art is only drawn from the state; `placesIn` lists every
// spot, so what can be clicked and what is drawn use the same numbers.

import { useRef } from 'preact/hooks';
import { Backdrop } from '../ui/Backdrop';
import { WALKWAY_DOOR } from '../ui/glitchArt';
import { Doorway } from '../ui/ObjectArt';
import type { ScenePicture } from '../ui/SceneGame';
import { CeilingHatch, Trapdoor } from '../ui/Passages';
import type { Box } from '../ui/Systems';
import { FLOOR_Y, STAGE_H, STAGE_W } from '../ui/theme';
import {
  burned, catAt, clockGoes, eclipse, EVENING, FLOWERS, hatchOpen, hersOut, hisOut, isAt, MIDNIGHT, MORNING, NOON, OPEN_AT, shadowRight, shows, tooDark, where,
  type HouseState, type Hour, type Move, type RoomId, type Spot,
} from './rules';
import { ArrowShape, BigCandle, Bloom, Bride, Cat, FLOWER_NAMES, Groom, HornShape, LanternShape, LensShape, MoonDisc, Painting, Plant } from './things';

/** Things she looks at up close. */
export type Look = 'clock' | 'door' | 'portrait' | 'stick' | 'cabinet' | 'cushion' | 'cupid' | 'bed' | 'gun';

export interface Place {
  label: string;
  box: Box;
  round?: boolean;
  /** Clicking looks closer. */
  look?: Look;
  /** Clicking touches this, with whatever is in her hand. */
  spot?: Spot;
  /** With nothing in her hand, clicking does this instead. */
  move?: Move;
  /** Only there when looking closer at this. */
  in?: Look;
}

// ---- Where things are ----

const DIAL = { x: 800, y: 235, r: 140 };
/** Sunrise left, sun top, sunset right, moon bottom: by hour. */
export const PICTURE_AT: Record<Hour, { x: number; y: number }> = { 0: { x: 800, y: 327 }, 1: { x: 708, y: 235 }, 2: { x: 800, y: 143 }, 3: { x: 892, y: 235 } };
const RAIL_Y = 440;
const WEIGHT = { x: 1095, w: 62, h: 92, y: [80, 210, 470, 722] };
const HATCH_X = 1240;
const RING = { x: HATCH_X, y: 410 };
const PAINTING = { x: 190, y: 190 };
const STICK = { x: 485, ring: 590 };
const FRONT = { x: 690, y: 484, w: 220, h: 336 };
const CABINET = { x: 200, y: 330, w: 260, h: 490 };
const PLATE = { x: 330, y: 622 };
const PLATE_AT = [{ x: -62, y: 0 }, { x: 0, y: -58 }, { x: 62, y: 0 }, { x: 0, y: 58 }];
const CUSHION = { x: 1240, y: 704 };
const CUPID = { x: 330, y: 640 };
const BED = { x: 560, y: 720, w: 470 };
const SUNDIAL = { x: 1270, y: 600 };
const PANELS = { x: 800, y: 170, size: 80, cols: 8, rows: 5 };
const THE_PANEL = { col: 6, row: 2 };
const HANGING = [{ x: 470, y: 250 }, { x: 560, y: 370 }, { x: 650, y: 250 }];

export const LOOKS: Record<Look, { room: RoomId; camera: Box; spot: Spot; plain: string }> = {
  clock: { room: 'hall', camera: { x: 390, y: 4, w: 820, h: 512.5 }, spot: 'dial', plain: 'The great clock.' },
  door: { room: 'hall', camera: { x: 464, y: 460, w: 672, h: 420 }, spot: 'door', plain: 'The front door.' },
  portrait: { room: 'hall', camera: { x: 86, y: 130, w: 448, h: 280 }, spot: 'portrait', plain: 'The wedding painting. The brass arrow is sticking out of the sky.' },
  stick: { room: 'hall', camera: { x: 85, y: 380, w: 800, h: 500 }, spot: 'stick', plain: 'The candle stands in the great iron candlestick.' },
  cabinet: { room: 'workshop', camera: { x: 0, y: 335, w: 896, h: 560 }, spot: 'cabinet', plain: 'The flowers on the cabinet are still set. It only wants a push.' },
  cushion: { room: 'workshop', camera: { x: 1000, y: 560, w: 480, h: 300 }, spot: 'cushion', plain: 'The cat has gone. It has left its dish behind, licked clean.' },
  cupid: { room: 'garden', camera: { x: 0, y: 330, w: 800, h: 500 }, spot: 'cupid', plain: 'A stone boy with a bow.' },
  bed: { room: 'garden', camera: { x: 490, y: 480, w: 610, h: 381 }, spot: 'bed', plain: 'A bed of flowers.' },
  gun: { room: 'garden', camera: { x: 1010, y: 350, w: 520, h: 325 }, spot: 'gun', plain: 'The sundial. The lens sits in its ring over the little cannon.' },
};

const around = (x: number, y: number, w: number, h = w): Box => ({ x: x - w / 2, y: y - h / 2, w, h });
const walk = (to: RoomId): Move => ({ type: 'go', to });

/** Everything there is to click in the room she is in. Later ones lie on top. */
export function placesIn(s: HouseState): Place[] {
  if (s.room === 'hall') {
    const moon = where(s, 'moon');
    const disc = moon === 'night' ? PICTURE_AT[0] : moon === 'sun' ? PICTURE_AT[2] : null;
    const goes = clockGoes(s);
    // A picture the hand already points to is touched instead of turned to: that is how the moon is picked up.
    const hour = (to: Hour): Move | undefined => (goes && s.hour !== to ? { type: 'hour', to } : undefined);
    const open = hatchOpen(s);
    return [
      { label: 'Doorway to the workshop', box: { x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }, move: walk('workshop') },
      { label: 'Doorway to the winter garden', box: { x: STAGE_W - 140, y: FLOOR_Y - 300, w: 130, h: 300 }, move: walk('garden') },
      { label: 'The front door', box: FRONT, look: 'door' },
      { label: 'The great clock', box: { x: 560, y: 66, w: 480, h: 392 }, look: 'clock' },
      { label: 'A painting of a wedding', box: { x: PAINTING.x - 14, y: PAINTING.y - 14, w: 268, h: 208 }, look: 'portrait' },
      { label: 'An iron candlestick', box: { x: STICK.x - 60, y: isAt(s, 'candle', 'stick') ? 410 : 540, w: 120, h: isAt(s, 'candle', 'stick') ? 410 : 280 }, look: 'stick' },
      { label: where(s, 'lantern') === 'start' ? 'A lantern on a hook' : 'An empty hook', box: around(250, 520, 90, 110), spot: 'lantern' },
      { label: 'A window', box: { x: 1330, y: 230, w: 110, h: 210 }, spot: 'hall-window' },
      open ? { label: 'A ladder up to the attic', box: { x: HATCH_X - 90, y: 0, w: 180, h: FLOOR_Y }, move: walk('attic') } : { label: 'A ring hanging from a hatch in the ceiling', box: { x: RING.x - 55, y: 60, w: 110, h: 400 }, spot: 'ring' },
      { label: 'An iron weight on a chain', box: { x: WEIGHT.x - 44, y: WEIGHT.y[s.hour]! - 10, w: 88, h: WEIGHT.h + 20 }, spot: 'weight' },
      ...(catAt(s) === 'on-clock' ? [{ label: 'The cat', box: around(800, 34, 130, 68), spot: 'cat' as Spot }] : []),
      // Up close: the clock.
      { in: 'clock', label: goes ? 'The hand of the clock' : 'A bare square pin in the middle of the dial', box: around(DIAL.x, DIAL.y, 100), round: true, spot: 'dial' },
      { in: 'clock', label: 'A sunrise', box: around(PICTURE_AT[1].x, PICTURE_AT[1].y, 78), round: true, spot: 'dial', move: hour(MORNING) },
      { in: 'clock', label: moon === 'sun' ? 'The silver disc, over the sun' : 'A sun', box: around(PICTURE_AT[2].x, PICTURE_AT[2].y, 78), round: true, spot: 'sun-picture', move: hour(NOON) },
      { in: 'clock', label: 'A sunset', box: around(PICTURE_AT[3].x, PICTURE_AT[3].y, 78), round: true, spot: 'dial', move: hour(EVENING) },
      { in: 'clock', label: moon === 'night' ? 'A sleeping moon' : 'A round, empty hollow', box: around(PICTURE_AT[0].x, PICTURE_AT[0].y, 78), round: true, spot: 'moon-hollow', move: hour(MIDNIGHT) },
      ...(disc ? [{ in: 'clock' as Look, label: 'A small notch at the edge of the disc', box: around(disc.x + 34, disc.y + 32, 46), round: true, spot: 'notch' as Spot }] : []),
      { in: 'clock', label: 'A little door with a moon on it', box: { x: 566, y: 350, w: 150, h: 96 }, spot: 'rail-his' },
      { in: 'clock', label: 'A little door with a sun on it', box: { x: 884, y: 350, w: 150, h: 96 }, spot: 'rail-hers' },
      { in: 'door', label: 'The front door', box: { x: 600, y: FRONT.y, w: 400, h: FRONT.h }, spot: 'door' },
      { in: 'portrait', label: 'The wedding painting', box: { x: PAINTING.x - 14, y: PAINTING.y - 14, w: 290, h: 208 }, spot: 'portrait' },
      { in: 'stick', label: isAt(s, 'candle', 'stick') ? 'The candle' : 'The empty ring of the candlestick', box: { x: STICK.x - 80, y: 400, w: 160, h: 420 }, spot: 'stick' },
    ];
  }
  if (s.room === 'workshop') {
    const back: Place = { label: 'Doorway to the hall', box: { x: STAGE_W - 140, y: FLOOR_Y - 300, w: 130, h: 300 }, move: walk('hall') };
    if (tooDark(s)) return [{ label: 'Darkness', box: { x: 0, y: 0, w: STAGE_W, h: STAGE_H }, spot: 'bench' }, back];
    const side = ['left', 'top', 'right', 'bottom'];
    return [
      back,
      { label: 'A cabinet with a glass door', box: CABINET, look: 'cabinet' },
      { label: 'A wall of clocks', box: { x: 540, y: 110, w: 460, h: 270 }, spot: 'clocks' },
      { label: 'A workbench', box: { x: 550, y: 560, w: 450, h: 260 }, spot: 'bench' },
      { label: where(s, 'horn') === 'start' ? 'A little horn on a nail' : 'An empty nail', box: around(1080, 440, 110, 90), spot: 'horn' },
      { label: { curled: 'A cat asleep on a cushion', drinking: 'A cat at its dish', 'on-clock': 'A cushion', 'in-garden': 'A cushion' }[catAt(s)], box: around(CUSHION.x, 730, 240, 190), look: 'cushion' },
      { in: 'cabinet', label: 'The cabinet', box: CABINET, spot: 'cabinet' },
      ...PLATE_AT.map((p, i): Place => ({ in: 'cabinet', label: `Enamel flower at the ${side[i]}: ${FLOWER_NAMES[FLOWERS[s.dials[i]!]!]}`, box: around(PLATE.x + p.x, PLATE.y + p.y, 52), round: true, move: { type: 'dial', i } })),
      ...(shows(s, 'upper') && where(s, 'lens') === 'start' ? [{ in: 'cabinet' as Look, label: 'A lens in a brass ring', box: around(330, 478, 80), spot: 'lens' as Spot }] : []),
      ...(shows(s, 'lower') && where(s, 'turps') === 'start' ? [{ in: 'cabinet' as Look, label: 'A bottle with a rag in its neck', box: around(330, 752, 170, 90), spot: 'turps' as Spot }] : []),
      { in: 'cushion', label: 'The cushion', box: around(CUSHION.x, 700, 230, 190), spot: 'cushion' },
    ];
  }
  if (s.room === 'garden') {
    const armed = !shows(s, 'shot');
    return [
      { label: 'The glass roof', box: { x: 0, y: 0, w: STAGE_W, h: 250 }, spot: 'glass-roof' },
      { label: 'Doorway to the hall', box: { x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }, move: walk('hall') },
      { label: 'A stone boy with a bow', box: { x: 200, y: 370, w: 230, h: 450 }, look: 'cupid' },
      { label: 'A bed of flowers', box: { x: BED.x, y: 540, w: BED.w, h: 280 }, look: 'bed' },
      ...(s.hour === MIDNIGHT ? [{ label: 'The cat, on the garden wall', box: around(1092, 650, 90, 110), spot: 'night-cat' as Spot }] : []),
      { label: 'A sundial', box: { x: 1150, y: 400, w: 240, h: 420 }, look: 'gun' },
      { in: 'cupid', label: 'The stone boy', box: { x: 250, y: 390, w: 170, h: 430 }, spot: 'cupid' },
      ...(armed ? [{ in: 'cupid' as Look, label: 'A brass arrow on the string', box: { x: 130, y: 470, w: 190, h: 44 }, spot: 'arrow' as Spot }] : []),
      ...(where(s, 'string') === 'start' ? [{ in: 'cupid' as Look, label: armed ? 'The bowstring, drawn tight' : 'The bowstring, hanging slack', box: armed ? { x: 222, y: 400, w: 90, h: 66 } : { x: 205, y: 400, w: 50, h: 190 }, spot: 'string' as Spot }] : []),
      { in: 'cupid', label: 'A stone finger, holding the string', box: around(330, 490, 46), round: true, spot: 'finger' },
      { in: 'bed', label: 'The flower bed', box: { x: BED.x, y: 540, w: BED.w, h: 280 }, spot: 'bed' },
      { in: 'gun', label: 'The sundial', box: { x: 1140, y: 560, w: 260, h: 110 }, spot: 'gun' },
      { in: 'gun', label: 'A little brass cannon', box: { x: 1200, y: 524, w: 140, h: 56 }, spot: 'touch-hole' },
      { in: 'gun', label: isAt(s, 'lens', 'gun') ? 'The lens, in its ring' : 'An empty ring on a brass arm', box: around(SUNDIAL.x, 438, 84), round: true, spot: 'lens-arm' },
    ];
  }
  const panel = (col: number, row: number): Box => ({ x: PANELS.x + col * PANELS.size, y: PANELS.y + row * PANELS.size, w: PANELS.size, h: PANELS.size });
  const panels: Place[] = [];
  for (let row = 0; row < PANELS.rows; row++)
    for (let col = 0; col < PANELS.cols; col++) {
      const right = col === THE_PANEL.col && row === THE_PANEL.row;
      panels.push({ label: `Wooden panel, row ${row + 1}, number ${col + 1}`, box: panel(col, row), spot: right ? (shows(s, 'panel') && where(s, 'candle') === 'start' ? 'candle' : 'panel') : 'wrong-panel' });
    }
  return [
    { label: 'The ladder down to the hall', box: { x: 180, y: FLOOR_Y + 22, w: 240, h: 120 }, move: walk('hall') },
    { label: 'A round window', box: around(200, 330, 200), round: true, spot: 'round-window' },
    ...panels,
    { label: 'A plaster mold and a pot', box: { x: 560, y: 660, w: 210, h: 170 }, spot: 'mold' },
    { label: 'A dress under a sheet', box: { x: 1440, y: 440, w: 150, h: 390 }, spot: 'dress' },
    ...['A bent spring with a cog in it, on a thread', 'A bell, on a thread', 'A long thin clock hand, on a thread'].map((label, i): Place => ({ label, box: around(HANGING[i]!.x, HANGING[i]!.y, 96, 120), move: { type: 'turn', i } })),
  ];
}

// ---- Light ----

/** The color of the light at each hour, laid over everything. */
export function lightOf(s: HouseState): string {
  if (eclipse(s)) return '#7C70B4';
  return { 0: '#7484C4', 1: '#D8E6F6', 2: '#FFFDF2', 3: '#FBD2A2' }[s.hour];
}
const SKY: Record<Hour, [string, string]> = { 0: ['#0B1230', '#26325E'], 1: ['#A8C8E4', '#F6E2CC'], 2: ['#5FA8DC', '#CDE8F4'], 3: ['#6A5A8E', '#F59A4E'] };
const skyOf = (s: HouseState): [string, string] => (eclipse(s) ? ['#070A1E', '#3A2E4E'] : SKY[s.hour]);

const Stars = ({ b, n = 30 }: { b: Box; n?: number }) => (
  <g fill="#F3EFD0">
    {Array.from({ length: n }, (_, i) => <circle key={i} cx={b.x + b.w * (((i * 37) % 97) / 97)} cy={b.y + b.h * (((i * 53) % 89) / 89)} r={i % 4 ? 1.6 : 3} />)}
  </g>
);

/** The sun, the moon, or the one in front of the other. */
function SkyLight({ s, x, y, r }: { s: HouseState; x: number; y: number; r: number }) {
  if (eclipse(s))
    return (
      <g>
        <circle cx={x} cy={y} r={r * 1.9} fill="#FFE2A0" opacity="0.18" />
        <circle cx={x} cy={y} r={r * 1.16} fill="#FFE9B0" />
        <circle cx={x} cy={y} r={r} fill="#05060E" />
      </g>
    );
  if (s.hour === MIDNIGHT) return <circle cx={x} cy={y} r={r * 0.9} fill="#F3F0DC" />;
  return (
    <g>
      <circle cx={x} cy={y} r={r * 1.7} fill="#FFF2C0" opacity="0.3" />
      <circle cx={x} cy={y} r={r} fill={s.hour === EVENING ? '#FFB24A' : '#FFF4C8'} />
    </g>
  );
}

// ---- The hall ----

function GreatClock({ s, id, angle, meet }: { s: HouseState; id: string; angle: number; meet: boolean }) {
  const moon = where(s, 'moon');
  const his = hisOut(s);
  const hers = hersOut(s);
  const bride = where(s, 'bride') === 'rail';
  const little = (x: number, open: boolean, sun: boolean) => (
    <g>
      <rect x={x - 26} y={RAIL_Y - 80} width="52" height="78" rx="4" fill="#120B07" stroke="#8A6A2E" stroke-width="3" />
      {!open && (
        <g>
          <rect x={x - 23} y={RAIL_Y - 77} width="46" height="73" fill="#6A4426" stroke={'#24140C'} stroke-width="1.5" />
          {sun ? <circle cx={x} cy={RAIL_Y - 42} r="10" fill="#E8B23A" /> : <path d={`M${x + 4} ${RAIL_Y - 54} a12 12 0 1 0 4 22 a10 10 0 1 1 -4 -22`} fill="#D3DADC" />}
        </g>
      )}
      {open && <rect x={sun ? x + 24 : x - 34} y={RAIL_Y - 77} width="10" height="73" fill="#6A4426" stroke={'#24140C'} stroke-width="1.5" />}
    </g>
  );
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3E6EA8" />
          <stop offset="0.6" stop-color="#E3B884" />
          <stop offset="0.75" stop-color="#1E2A54" />
        </linearGradient>
      </defs>
      <path d="M560 100 Q600 60 700 72 Q760 40 800 62 Q840 40 900 72 Q1000 60 1040 100 V458 H560 Z" fill="#5A3420" stroke="#24140C" stroke-width="4" />
      <path d="M576 108 Q610 78 704 88 Q764 60 800 78 Q836 60 896 88 Q990 78 1024 108" fill="none" stroke="#8A5E38" stroke-width="5" />
      {[590, 1010].map((x) => <path key={x} d={`M${x} 140 C${x - 14} 170 ${x + 14} 200 ${x} 230 C${x - 14} 260 ${x + 14} 290 ${x} 320`} fill="none" stroke="#C9A24A" stroke-width="5" opacity="0.7" />)}
      <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r + 11} fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r} fill={`url(#${id}-sky)`} stroke="#4A3410" stroke-width="2" />
      <circle cx={DIAL.x} cy={DIAL.y} r="50" fill="#F2E6C8" stroke="#4A3410" stroke-width="2" />
      {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={DIAL.x + Math.cos(0.35 + i * 0.22) * 128} cy={DIAL.y + Math.sin(0.35 + i * 0.22) * 128} r={i % 3 ? 2 : 3.2} fill="#F3EFD0" />)}
      {/* Sunrise */}
      <g>
        <circle cx={PICTURE_AT[1].x} cy={PICTURE_AT[1].y} r="34" fill="#F2C9A4" stroke="#4A3410" stroke-width="2" />
        <path d={`M${PICTURE_AT[1].x - 18} ${PICTURE_AT[1].y + 8} a18 18 0 0 1 36 0 Z`} fill="#F5E08A" stroke="#B8843A" stroke-width="1.5" />
        <path d={`M${PICTURE_AT[1].x - 32} ${PICTURE_AT[1].y + 8} h64 a34 34 0 0 1 -64 0 Z`} fill="#6E9A74" />
        <path d={`M${PICTURE_AT[1].x} ${PICTURE_AT[1].y - 14} v-12 M${PICTURE_AT[1].x - 16} ${PICTURE_AT[1].y - 8} l-8 -9 M${PICTURE_AT[1].x + 16} ${PICTURE_AT[1].y - 8} l8 -9`} stroke="#F5E08A" stroke-width="3" />
      </g>
      {/* Sun */}
      <g transform={`translate(${PICTURE_AT[2].x} ${PICTURE_AT[2].y})`}>
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M-5 -28 L0 -39 L5 -28 Z" transform={`rotate(${i * 30})`} fill="#E8B23A" stroke="#8A5E1E" stroke-width="1" />)}
        <circle r="30" fill="#F5C94A" stroke="#8A5E1E" stroke-width="2" />
        <circle cx="-9" cy="-4" r="2.5" fill="#5A3A12" />
        <circle cx="9" cy="-4" r="2.5" fill="#5A3A12" />
        <path d="M-12 8 q12 11 24 0" fill="none" stroke="#5A3A12" stroke-width="2.5" stroke-linecap="round" />
      </g>
      {/* Sunset */}
      <g>
        <circle cx={PICTURE_AT[3].x} cy={PICTURE_AT[3].y} r="34" fill="#C8603A" stroke="#4A3410" stroke-width="2" />
        <path d={`M${PICTURE_AT[3].x - 18} ${PICTURE_AT[3].y + 8} a18 18 0 0 1 36 0 Z`} fill="#F09A3A" stroke="#8A3A1A" stroke-width="1.5" />
        <path d={`M${PICTURE_AT[3].x - 33} ${PICTURE_AT[3].y + 6} h66 a34 34 0 0 1 -66 0 Z`} fill="#2E4A6A" />
        <path d={`M${PICTURE_AT[3].x - 14} ${PICTURE_AT[3].y + 15} h28 M${PICTURE_AT[3].x - 8} ${PICTURE_AT[3].y + 22} h16`} stroke="#F09A3A" stroke-width="2.5" />
      </g>
      {/* The hollow, where the moon goes */}
      <circle cx={PICTURE_AT[0].x} cy={PICTURE_AT[0].y} r="35" fill="#0C0806" stroke="#8A6A2E" stroke-width="3" />
      <path d={`M${PICTURE_AT[0].x - 26} ${PICTURE_AT[0].y - 18} A32 32 0 0 1 ${PICTURE_AT[0].x + 20} ${PICTURE_AT[0].y - 24}`} fill="none" stroke="#000" stroke-width="6" opacity="0.6" />
      {moon === 'night' && <MoonDisc x={PICTURE_AT[0].x} y={PICTURE_AT[0].y} r={34} />}
      {moon === 'sun' && <MoonDisc x={PICTURE_AT[2].x} y={PICTURE_AT[2].y} r={34} />}
      {clockGoes(s) ? (
        <g class="clock-hand" style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${DIAL.x}px ${DIAL.y}px` }}>
          <g transform={`rotate(-90 ${DIAL.x} ${DIAL.y})`}>
            <ArrowShape x={DIAL.x} y={DIAL.y} s={0.98} />
          </g>
        </g>
      ) : (
        <rect x={DIAL.x - 7} y={DIAL.y - 7} width="14" height="14" fill="url(#g-steel)" stroke="#24140C" stroke-width="2" />
      )}
      {/* The rail and its two little doors */}
      {little(603, his, false)}
      {little(997, hers, true)}
      <rect x="572" y={RAIL_Y} width="456" height="11" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="1.5" />
      {his && (
        <g class="figure" style={{ transform: `translateX(${meet ? 168 : eclipse(s) ? 118 : 46}px)` }}>
          <Groom x={603} y={RAIL_Y} s={1.1} />
        </g>
      )}
      {hers && (
        <g class="figure" style={{ transform: `translateX(${meet ? -168 : -46}px)` }}>
          {bride ? <Bride x={997} y={RAIL_Y} s={1.1} /> : <path d={`M997 ${RAIL_Y} v-16`} stroke="#E0B84E" stroke-width="5" />}
          <ellipse cx="997" cy={RAIL_Y} rx="17" ry="4" fill="url(#g-brass)" stroke="#4A3410" />
        </g>
      )}
      {meet && <path class="heart" d="M800 352 C784 334 762 346 776 366 L800 388 L824 366 C838 346 816 334 800 352 Z" fill="#C9302A" stroke="#6A1410" stroke-width="2" style={{ transformOrigin: '800px 366px' }} />}
    </g>
  );
}

function FrontDoor({ s, open }: { s: HouseState; open: boolean }) {
  const f = FRONT;
  const left = hisOut(s);
  const right = hersOut(s) && where(s, 'bride') === 'rail';
  const bolt = (x: number, drawn: boolean, side: number) => (
    <g>
      <rect x={x - 44} y="636" width="88" height="34" rx="4" fill="#3A3230" stroke="#120C0A" stroke-width="2" />
      <rect class="bolt" x={x - 46} y="644" width="92" height="18" rx="5" fill="url(#g-steel)" stroke="#24282A" stroke-width="2" style={{ transform: `translateX(${drawn ? side * 44 : side * -4}px)` }} />
    </g>
  );
  return (
    <g>
      {/* Rods from the bolts up into the clock */}
      {[[603, 650], [997, 950]].map(([x = 0, to = 0]) => <path key={x} d={`M${x} 456 V653 H${to}`} fill="none" stroke="#2E3234" stroke-width="10" />)}
      {[[603, 650], [997, 950]].map(([x = 0, to = 0]) => <path key={x} d={`M${x} 456 V653 H${to}`} fill="none" stroke="#7A8588" stroke-width="5" />)}
      <path d={`M${f.x - 20} ${f.y + f.h} V${f.y - 14} H${f.x + f.w + 20} V${f.y + f.h} Z`} fill="#43291A" stroke="#1E1008" stroke-width="3" />
      <rect x={f.x} y={f.y} width={f.w} height={f.h} fill="#0B1230" />
      {open && (
        <g>
          <Stars b={{ x: f.x + 10, y: f.y + 8, w: f.w - 20, h: f.h * 0.5 }} n={22} />
          <SkyLight s={s} x={f.x + f.w * 0.5} y={f.y + 80} r={26} />
          <path d={`M${f.x} ${f.y + f.h * 0.7} Q${f.x + f.w / 2} ${f.y + f.h * 0.56} ${f.x + f.w} ${f.y + f.h * 0.68} V${f.y + f.h} H${f.x} Z`} fill="#1E3A2A" />
          <path d={`M${f.x + f.w * 0.4} ${f.y + f.h} Q${f.x + f.w * 0.5} ${f.y + f.h * 0.8} ${f.x + f.w * 0.56} ${f.y + f.h * 0.64} Q${f.x + f.w * 0.58} ${f.y + f.h * 0.8} ${f.x + f.w * 0.7} ${f.y + f.h} Z`} fill="#8A8468" />
        </g>
      )}
      <g class="front-door" style={{ transformOrigin: `${f.x}px 0px`, transform: open ? 'scaleX(0.12)' : 'none' }}>
        <rect x={f.x} y={f.y} width={f.w} height={f.h} fill="#6E2A22" stroke="#24100C" stroke-width="3" />
        {[0, 1].map((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={f.x + 24 + c * 94} y={f.y + 24 + r * 190} width="78" height={r ? 102 : 124} fill="#7E342A" stroke="#4A1A14" stroke-width="4" />))}
        <rect x={f.x} y={f.y} width={f.w} height={f.h} fill="url(#g-grain)" opacity="0.35" />
      </g>
      {bolt(f.x - 4, left, -1)}
      {bolt(f.x + f.w + 4, right, 1)}
    </g>
  );
}

function Hall({ s, id, angle, finale }: SceneProps) {
  const weightY = WEIGHT.y[s.hour]!;
  const open = hatchOpen(s);
  const tiedW = shows(s, 'tieWeight');
  const tiedR = shows(s, 'tieRing');
  const ringY = open ? 560 : RING.y;
  const candle = isAt(s, 'candle', 'stick');
  const [skyTop, skyLow] = skyOf(s);
  const win = { x: 1335, y: 235, w: 100, h: 200 };
  // The light from the window, lying where the hour puts it.
  const patch = s.hour === MORNING ? [1120, 1270, 60] : s.hour === NOON ? [1320, 1440, 10] : s.hour === EVENING ? [760, 980, 110] : [1200, 1320, 30];
  return (
    <g>
      <Backdrop id={id} scheme={0} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      <path d={`M${patch[0]} ${FLOOR_Y + 22} H${patch[1]} L${patch[1]! - patch[2]!} ${FLOOR_Y + 140} H${patch[0]! - patch[2]!} Z`} fill="#FFF4C8" opacity={s.hour === MIDNIGHT || eclipse(s) ? 0.14 : 0.32} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }} open right={false} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: STAGE_W - 140, y: FLOOR_Y - 300, w: 130, h: 300 }} open right />
      <defs>
        <linearGradient id={`${id}-win`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={skyTop} />
          <stop offset="1" stop-color={skyLow} />
        </linearGradient>
      </defs>
      <rect x={win.x - 10} y={win.y - 10} width={win.w + 20} height={win.h + 20} fill="#5A4430" stroke="#24140C" stroke-width="2" />
      <rect x={win.x} y={win.y} width={win.w} height={win.h} fill={`url(#${id}-win)`} />
      {(s.hour === MIDNIGHT || eclipse(s)) && <Stars b={{ ...win, h: win.h * 0.7 }} n={14} />}
      <SkyLight s={s} x={win.x + (s.hour === MORNING ? 24 : s.hour === EVENING ? 72 : 50)} y={win.y + (s.hour === NOON ? 34 : s.hour === MIDNIGHT ? 44 : 138)} r={15} />
      <path d={`M${win.x} ${win.y + 160} q50 -22 100 0 V${win.y + win.h} H${win.x} Z`} fill={s.hour === MIDNIGHT || eclipse(s) ? '#18261E' : '#5E8A5A'} />
      <path d={`M${win.x + win.w / 2} ${win.y} V${win.y + win.h} M${win.x} ${win.y + win.h / 2} H${win.x + win.w}`} stroke="#5A4430" stroke-width="6" />

      <Painting x={PAINTING.x} y={PAINTING.y} arrow={where(s, 'arrow') === 'portrait'} hole={shows(s, 'shot')} clean={shows(s, 'clean')} ridge={s.hour === EVENING} />
      <path d="M250 474 q14 0 14 14" fill="none" stroke="#3E4648" stroke-width="5" />
      {where(s, 'lantern') === 'start' && <LanternShape x={256} y={532} s={1.1} lit={false} />}

      {/* The clock's weight, on its chain */}
      <path d={`M${WEIGHT.x} 60 V${weightY}`} stroke="#2E3234" stroke-width="7" stroke-dasharray="9 5" />
      <path d="M1036 96 H1104 V62" fill="none" stroke="#5A3420" stroke-width="12" />
      <FrontDoor s={s} open={finale === 2} />
      <GreatClock s={s} id={id} angle={angle} meet={finale > 0} />
      {catAt(s) === 'on-clock' && <Cat pose="puffed" x={800} y={68} s={0.62} />}

      {/* The hatch, its ring, and perhaps a string between ring and weight */}
      <CeilingHatch cx={HATCH_X} w={220} top={0} floorY={FLOOR_Y + 14} open={open} ladder={open} />
      <path d={`M${RING.x} 42 V${ringY}`} stroke="#8A6A44" stroke-width="5" />
      <circle cx={RING.x} cy={ringY + 18} r="18" fill="none" stroke="#3E4648" stroke-width="7" />
      <g>
        <path d={`M${WEIGHT.x - 12} ${weightY} q12 -22 24 0`} fill="none" stroke="#3E4648" stroke-width="6" />
        <path d={`M${WEIGHT.x - WEIGHT.w / 2 + 6} ${weightY} H${WEIGHT.x + WEIGHT.w / 2 - 6} L${WEIGHT.x + WEIGHT.w / 2} ${weightY + WEIGHT.h} H${WEIGHT.x - WEIGHT.w / 2} Z`} fill="#4E585A" stroke="#1E2426" stroke-width="3" />
        <path d={`M${WEIGHT.x - 16} ${weightY + 12} L${WEIGHT.x - 20} ${weightY + 78}`} stroke="#8A9698" stroke-width="5" opacity="0.6" />
      </g>
      {tiedW && tiedR && <path d={`M${WEIGHT.x} ${weightY - 4} Q${(WEIGHT.x + RING.x) / 2} ${Math.max(weightY, ringY) + 30} ${RING.x} ${ringY + 34}`} fill="none" stroke="#C9A878" stroke-width="5" />}
      {tiedW && !tiedR && <path d={`M${WEIGHT.x} ${weightY - 4} q50 40 30 150`} fill="none" stroke="#C9A878" stroke-width="5" />}
      {tiedR && !tiedW && <path d={`M${RING.x} ${ringY + 34} q-24 70 4 170`} fill="none" stroke="#C9A878" stroke-width="5" />}

      {/* The great candlestick */}
      <ellipse cx={STICK.x} cy={FLOOR_Y + 8} rx="62" ry="10" fill="#000" opacity="0.28" />
      <path d={`M${STICK.x - 52} ${FLOOR_Y + 6} Q${STICK.x} ${FLOOR_Y - 46} ${STICK.x + 52} ${FLOOR_Y + 6} M${STICK.x} ${FLOOR_Y - 20} V${STICK.ring}`} fill="none" stroke="#24282A" stroke-width="13" stroke-linecap="round" />
      <path d={`M${STICK.x} ${FLOOR_Y - 30} V${STICK.ring}`} stroke="#5E686A" stroke-width="4" />
      {candle && <BigCandle x={STICK.x} y={STICK.ring} gone={burned(s)} burning={shows(s, 'burn')} taken={where(s, 'bride') !== 'start'} />}
      <path d={`M${STICK.x - 46} ${STICK.ring - 12} Q${STICK.x} ${STICK.ring + 22} ${STICK.x + 46} ${STICK.ring - 12} L${STICK.x + 38} ${STICK.ring + 8} Q${STICK.x} ${STICK.ring + 26} ${STICK.x - 38} ${STICK.ring + 8} Z`} fill="#3A4244" stroke="#14181A" stroke-width="2.5" />
    </g>
  );
}

// ---- The workshop ----

function Workshop({ s, id }: SceneProps) {
  const upper = shows(s, 'upper');
  const lower = shows(s, 'lower');
  const c = CABINET;
  const dark = tooDark(s);
  const hand = { 0: 180, 1: 270, 2: 0, 3: 90 }[s.hour];
  const pose = catAt(s);
  const dish = where(s, 'moon') === 'start' && s.hour !== MIDNIGHT;
  const free = dish && pose === 'on-clock' && s.hour >= NOON;
  return (
    <g>
      <Backdrop id={id} scheme={3} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: STAGE_W - 140, y: FLOOR_Y - 300, w: 130, h: 300 }} open right />
      {/* The cabinet */}
      <ellipse cx={c.x + c.w / 2} cy={FLOOR_Y + 6} rx={c.w * 0.56} ry="11" fill="#000" opacity="0.25" />
      <path d={`M${c.x - 14} ${c.y + 4} L${c.x + c.w / 2} ${c.y - 44} L${c.x + c.w + 14} ${c.y + 4} Z`} fill="#5A3420" stroke="#24140C" stroke-width="3" />
      <rect x={c.x} y={c.y} width={c.w} height={c.h} fill="#6E4428" stroke="#24140C" stroke-width="3" />
      <rect x={c.x} y={c.y} width={c.w} height={c.h} fill="url(#g-grain)" opacity="0.4" />
      <rect x={c.x + 24} y={c.y + 22} width={c.w - 48} height="178" fill="#1E120A" stroke="#24140C" stroke-width="3" />
      <rect x={c.x + 30} y={c.y + 184} width={c.w - 60} height="12" fill="#8A5E38" />
      {where(s, 'lens') === 'start' && <LensShape x={330} y={478} s={1.35} />}
      {upper ? (
        <path d={`M${c.x + 24} ${c.y + 22} L${c.x - 66} ${c.y + 48} V${c.y + 226} L${c.x + 24} ${c.y + 200} Z`} fill="#BFD8DC" fill-opacity="0.35" stroke="#5A3420" stroke-width="9" />
      ) : (
        <g>
          <rect x={c.x + 28} y={c.y + 26} width={c.w - 56} height="170" fill="#BFD8DC" opacity="0.28" />
          <path d={`M${c.x + 60} ${c.y + 180} L${c.x + 130} ${c.y + 34} M${c.x + 84} ${c.y + 184} L${c.x + 150} ${c.y + 44}`} stroke="#fff" stroke-width="5" opacity="0.35" />
          <rect x={c.x + 24} y={c.y + 22} width={c.w - 48} height="178" fill="none" stroke="#5A3420" stroke-width="9" />
        </g>
      )}
      <circle cx={PLATE.x} cy={PLATE.y} r="102" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="3" />
      <circle cx={PLATE.x} cy={PLATE.y} r="12" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
      {PLATE_AT.map((p, i) => (
        <g key={i}>
          <circle cx={PLATE.x + p.x} cy={PLATE.y + p.y} r="31" fill="#EFE7D2" stroke="#4A3410" stroke-width="2.5" />
          <Bloom kind={FLOWERS[s.dials[i]!]!} x={PLATE.x + p.x} y={PLATE.y + p.y} s={0.76} />
        </g>
      ))}
      <rect x={c.x + 26} y="742" width={c.w - 52} height="62" fill={lower ? '#120B07' : '#7A4C2C'} stroke="#24140C" stroke-width="3" />
      {lower && (
        <g>
          <path d={`M${c.x + 12} 766 H${c.x + c.w - 12} V826 H${c.x + 12} Z`} fill="#7A4C2C" stroke="#24140C" stroke-width="3" />
          {where(s, 'turps') === 'start' && (
            <g transform="translate(330 752) scale(0.95) rotate(8)">
              <path d="M-16 14 V-4 Q-16 -14 -6 -16 V-24 H6 V-16 Q16 -14 16 -4 V14 Z" fill="#5E7A5A" stroke="#24140C" stroke-width="2" />
              <path d="M-5 -22 C-20 -34 -6 -40 2 -32 C14 -42 26 -28 12 -26 L22 -14 L6 -20 Z" fill="#D8C9B4" stroke="#8A7A5E" stroke-width="1.5" />
            </g>
          )}
        </g>
      )}

      {/* A wall of clocks, all at the hour of the great one */}
      {[[600, 180, 46], [712, 150, 34], [812, 196, 52], [930, 160, 40], [652, 302, 38], [752, 310, 30], [870, 318, 44], [966, 290, 30]].map(([x = 0, y = 0, r = 0], i) => (
        <g key={i}>
          {i % 3 === 0 ? <rect x={x - r - 10} y={y - r - 10} width={r * 2 + 20} height={r * 2 + 20} rx="6" fill="#5A3420" stroke="#24140C" stroke-width="2.5" /> : <circle cx={x} cy={y} r={r + 8} fill={i % 2 ? 'url(#g-brass)' : '#43291A'} stroke="#24140C" stroke-width="2" />}
          <circle cx={x} cy={y} r={r} fill="#F6F0DE" stroke="#4A3410" stroke-width="1.5" />
          {[0, 90, 180, 270].map((a) => <path key={a} d={`M${x} ${y - r * 0.92} v${r * 0.2}`} transform={`rotate(${a} ${x} ${y})`} stroke="#4A3410" stroke-width="3" />)}
          <path d={`M${x} ${y + r * 0.2} V${y - r * 0.66}`} transform={`rotate(${hand} ${x} ${y})`} stroke="#2B2118" stroke-width="4" stroke-linecap="round" />
          <circle cx={x} cy={y} r="3.5" fill="#2B2118" />
        </g>
      ))}

      {/* The bench */}
      <ellipse cx="775" cy={FLOOR_Y + 6} rx="236" ry="11" fill="#000" opacity="0.25" />
      <path d="M580 660 V822 M970 660 V822" stroke="#4A2E1A" stroke-width="26" />
      <rect x="600" y="700" width="350" height="18" fill="#5A3A22" />
      <rect x="550" y="632" width="450" height="32" rx="3" fill="#8A5E38" stroke="#24140C" stroke-width="3" />
      <rect x="550" y="632" width="450" height="32" fill="url(#g-grain)" opacity="0.4" />
      <path d="M620 632 V592 H700 V632 M628 600 H692" fill="none" stroke="#5E686A" stroke-width="7" />
      <path d="M740 630 l46 -18 m-46 18 l-6 2 M800 630 h52" stroke="#C9A24A" stroke-width="6" stroke-linecap="round" />
      {[[888, 612, 18], [922, 618, 12]].map(([x = 0, y = 0, r = 0]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="none" stroke="#C9A24A" stroke-width="6" />
          <circle cx={x} cy={y} r={r + 4} fill="none" stroke="#C9A24A" stroke-width="4" stroke-dasharray="4 4" />
        </g>
      ))}

      {/* The horn on its nail */}
      <circle cx="1080" cy="402" r="5" fill="#2E3234" />
      {where(s, 'horn') === 'start' && <HornShape x={1076} y={438} s={1.1} />}

      {/* The cat's cushion, on a low chest */}
      <ellipse cx={CUSHION.x} cy={FLOOR_Y + 6} rx="130" ry="10" fill="#000" opacity="0.25" />
      <rect x={CUSHION.x - 112} y="738" width="224" height="84" fill="#5E3A24" stroke="#24140C" stroke-width="3" />
      <path d={`M${CUSHION.x} 742 V820 M${CUSHION.x - 100} 780 H${CUSHION.x + 100}`} stroke="#3A2414" stroke-width="3" />
      <path d={`M${CUSHION.x - 108} 740 Q${CUSHION.x - 124} 716 ${CUSHION.x - 100} 708 Q${CUSHION.x} 694 ${CUSHION.x + 100} 708 Q${CUSHION.x + 124} 716 ${CUSHION.x + 108} 740 Z`} fill="#8A3A44" stroke="#4A1A22" stroke-width="3" />
      {dish && !free && (
        <g>
          <ellipse cx={CUSHION.x - (pose === 'curled' ? 0 : 42)} cy="704" rx={pose === 'curled' ? 62 : 44} ry={pose === 'curled' ? 16 : 12} fill="#DCE2E4" stroke="#59636A" stroke-width="2.5" />
          {pose !== 'curled' && <ellipse cx={CUSHION.x - 42} cy="702" rx="37" ry="8" fill="#FBF8EE" />}
        </g>
      )}
      {free && (
        <g transform={`translate(${CUSHION.x} 692) scale(1 0.62)`}>
          <MoonDisc x={0} y={0} r={46} />
        </g>
      )}
      {pose === 'curled' && <Cat pose="curled" x={CUSHION.x} y={702} s={0.92} />}
      {pose === 'drinking' && <Cat pose="drinking" x={CUSHION.x - 6} y={706} s={0.95} />}
      {dark && <rect width={STAGE_W} height={STAGE_H} fill="#020308" opacity="0.94" />}
    </g>
  );
}

// ---- The winter garden ----

function Garden({ s, id }: SceneProps) {
  const [top, low] = skyOf(s);
  const night = s.hour === MIDNIGHT || eclipse(s);
  const shot = shows(s, 'shot');
  const lens = isAt(s, 'lens', 'gun');
  const sun = { 0: { x: 1120, y: 130 }, 1: { x: 420, y: 400 }, 2: { x: SUNDIAL.x, y: 78 }, 3: { x: 1490, y: 430 } }[s.hour];
  const open = eclipse(s) ? [OPEN_AT[0]] : [OPEN_AT[s.hour]];
  const heights = [92, 120, 84, 130, 98, 112, 124];
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={top} />
          <stop offset="1" stop-color={low} />
        </linearGradient>
      </defs>
      <rect width={STAGE_W} height={FLOOR_Y} fill={`url(#${id}-sky)`} />
      {night && <Stars b={{ x: 0, y: 0, w: STAGE_W, h: 440 }} n={70} />}
      <SkyLight s={s} x={sun.x} y={sun.y} r={44} />
      <path d="M0 560 Q300 440 640 530 T1200 500 T1600 540 V820 H0 Z" fill={night ? '#16241E' : '#86A878'} />
      <path d="M0 640 Q240 580 560 620 T1120 610 T1600 630 V820 H0 Z" fill={night ? '#101A16' : '#5E8A5A'} />
      {[180, 470, 1080, 1450].map((x, i) => <path key={x} d={`M${x} 640 V560 M${x - 40} 580 Q${x - 30} 490 ${x} 480 Q${x + 34} 496 ${x + 40} 580 Z`} fill={night ? '#0E1814' : i % 2 ? '#4E7A4C' : '#6A8E54'} stroke={night ? '#0E1814' : '#4A3420'} stroke-width="7" />)}
      {/* Iron and glass */}
      <g fill="none" stroke="#E6E4D6" stroke-width="9">
        <path d="M0 250 H1600 M0 700 H1600" />
        {[160, 420, 680, 940, 1200, 1460].map((x) => <path key={x} d={`M${x} 250 V820 M${x} 250 L${800 + (x - 800) * 0.55} 0`} />)}
        <path d="M0 120 H1600" stroke-width="5" />
        <path d="M0 470 H1600" stroke-width="5" />
      </g>
      <path d="M40 820 L360 250 M700 820 L1000 250 M1210 820 L1470 250" stroke="#fff" stroke-width="22" opacity="0.07" />
      <rect y="704" width={STAGE_W} height="116" fill="#A89C88" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 190 - (i % 2) * 40} 704 V820`} stroke="#7E7464" stroke-width="3" />)}
      <path d="M0 704 H1600 M0 762 H1600" stroke="#7E7464" stroke-width="4" />
      {s.hour === MIDNIGHT && (
        <g>
          <Cat pose="sitting" x={1092} y={706} s={0.85} />
        </g>
      )}
      {/* Flagstones */}
      <rect y={FLOOR_Y} width={STAGE_W} height={STAGE_H - FLOOR_Y} fill="#9A9080" />
      {[0, 1, 2].map((r) => <path key={r} d={`M0 ${FLOOR_Y + 4 + r * 62} H1600`} stroke="#6E6658" stroke-width="4" />)}
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 145 + 30} ${FLOOR_Y + 4} l${(i - 6) * 8} 62 M${i * 145 + 90 + (i - 6) * 10} ${FLOOR_Y + 66} l${(i - 6) * 10} 120`} stroke="#6E6658" stroke-width="3" />)}
      {/* Noon pours straight down; evening comes in low */}
      {s.hour === NOON && !eclipse(s) && <path d="M1150 0 H1390 L1440 820 H1100 Z" fill="#FFF8D0" opacity="0.26" />}
      <Doorway piece={WALKWAY_DOOR} b={{ x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }} open right={false} />

      {/* The stone boy, aiming at the door */}
      <ellipse cx={CUPID.x} cy={FLOOR_Y + 8} rx="90" ry="11" fill="#000" opacity="0.25" />
      <path d={`M${CUPID.x - 70} ${FLOOR_Y + 6} V${FLOOR_Y - 20} H${CUPID.x - 54} V${CUPID.y + 26} H${CUPID.x - 64} V${CUPID.y} H${CUPID.x + 64} V${CUPID.y + 26} H${CUPID.x + 54} V${FLOOR_Y - 20} H${CUPID.x + 70} V${FLOOR_Y + 6} Z`} fill="#B9B4A6" stroke="#5E5A50" stroke-width="3" />
      <g fill="#CFCABC" stroke="#6E6A5E" stroke-width="3" stroke-linejoin="round">
        <path d="M372 470 Q432 410 424 520 Q400 540 366 516 Z" />
        <path d="M372 500 Q420 490 408 552 Q384 556 366 530 Z" fill="#BDB8AA" />
        <path d="M322 568 L306 640 H332 L348 584 L368 640 H394 L374 566 Z" />
        <path d="M312 478 Q344 462 374 480 L380 572 Q346 590 314 572 Z" />
        <path d="M322 488 L232 484 L230 504 L322 512 Z" />
        <path d="M368 484 L392 506 L338 500 L336 484 Z" />
        <circle cx="342" cy="432" r="34" />
        <path d="M310 420 Q312 392 342 394 Q378 392 378 428 Q362 412 346 418 Q328 408 310 420 Z" fill="#B5AF9E" />
      </g>
      <path d="M322 434 q5 -3 9 0 M320 448 q7 4 13 1" fill="none" stroke="#6E6A5E" stroke-width="3" />
      <path d="M246 398 Q196 440 226 494 Q196 548 246 590" fill="none" stroke="#4A3410" stroke-width="14" />
      <path d="M246 398 Q196 440 226 494 Q196 548 246 590" fill="none" stroke="#C9A24A" stroke-width="8" />
      {where(s, 'string') === 'start' && <path d={shot ? 'M246 398 Q238 500 246 590' : 'M246 398 L330 494 L246 590'} fill="none" stroke="#E6D3A8" stroke-width="3.5" />}
      {!shot && <ArrowShape x={258} y={494} s={1.38} flip />}
      <path d={shot ? 'M336 504 q-10 12 0 18' : 'M344 478 q-16 4 -16 22'} fill="none" stroke="#6E6A5E" stroke-width="12" stroke-linecap="round" />
      <path d={shot ? 'M336 504 q-10 12 0 18' : 'M344 478 q-16 4 -16 22'} fill="none" stroke="#E0DBCD" stroke-width="7" stroke-linecap="round" />

      {/* The flower bed */}
      {FLOWERS.map((f, i) => <Plant key={f} kind={f} x={BED.x + 46 + i * 63} y={742} h={heights[i]!} open={open.includes(i)} />)}
      <ellipse cx={BED.x + BED.w / 2} cy={FLOOR_Y + 8} rx={BED.w * 0.54} ry="11" fill="#000" opacity="0.25" />
      <path d={`M${BED.x + 10} 744 Q${BED.x + BED.w / 2} 724 ${BED.x + BED.w - 10} 744 Z`} fill="#4A3220" />
      <rect x={BED.x} y="742" width={BED.w} height="82" rx="6" fill="#B9B4A6" stroke="#5E5A50" stroke-width="3" />
      <path d={`M${BED.x + 16} 760 H${BED.x + BED.w - 16} V806 H${BED.x + 16} Z`} fill="none" stroke="#8E897A" stroke-width="3" />

      {/* The sundial with its noon gun */}
      <ellipse cx={SUNDIAL.x} cy={FLOOR_Y + 8} rx="100" ry="11" fill="#000" opacity="0.25" />
      <path d={`M${SUNDIAL.x - 74} ${FLOOR_Y + 6} V${FLOOR_Y - 22} H${SUNDIAL.x - 40} L${SUNDIAL.x - 30} 636 H${SUNDIAL.x + 30} L${SUNDIAL.x + 40} ${FLOOR_Y - 22} H${SUNDIAL.x + 74} V${FLOOR_Y + 6} Z`} fill="#B9B4A6" stroke="#5E5A50" stroke-width="3" />
      <ellipse cx={SUNDIAL.x} cy="612" rx="118" ry="30" fill="#A49E8E" stroke="#5E5A50" stroke-width="3" />
      <ellipse cx={SUNDIAL.x} cy="600" rx="118" ry="30" fill="#CFCABC" stroke="#5E5A50" stroke-width="3" />
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI + (i * Math.PI) / 8;
        return <path key={i} d={`M${SUNDIAL.x + Math.cos(a) * 92} ${602 - Math.sin(a) * 22} L${SUNDIAL.x + Math.cos(a) * 108} ${602 - Math.sin(a) * 26}`} stroke="#5E5A50" stroke-width="3" />;
      })}
      <path d={`M${SUNDIAL.x - 112} 596 Q${SUNDIAL.x - 100} 438 ${SUNDIAL.x} 438`} fill="none" stroke="#4A3410" stroke-width="11" />
      <path d={`M${SUNDIAL.x - 112} 596 Q${SUNDIAL.x - 100} 438 ${SUNDIAL.x} 438`} fill="none" stroke="#C9A24A" stroke-width="6" />
      {lens ? <LensShape x={SUNDIAL.x} y={438} s={1.3} /> : <circle cx={SUNDIAL.x} cy="438" r="27" fill="none" stroke="#C9A24A" stroke-width="7" />}
      {lens && !eclipse(s) && s.hour !== MIDNIGHT && (
        <g>
          {s.hour === NOON && <path d={`M${SUNDIAL.x - 22} 450 L${SUNDIAL.x} 546 L${SUNDIAL.x + 22} 450 Z`} fill="#FFF4B0" opacity="0.6" />}
          <circle cx={SUNDIAL.x + (s.hour === NOON ? 0 : s.hour === MORNING ? 88 : -84)} cy={s.hour === NOON ? 546 : 600} r="6" fill="#FFFBE0" />
        </g>
      )}
      <path d={`M${SUNDIAL.x - 34} 584 h70 l8 12 h-86 Z`} fill="#5A3420" stroke="#24140C" stroke-width="2" />
      <path d={`M${SUNDIAL.x - 44} 558 Q${SUNDIAL.x - 52} 572 ${SUNDIAL.x - 40} 584 L${SUNDIAL.x + 60} 566 L${SUNDIAL.x + 56} 548 Z`} fill="url(#g-brass)" stroke="#4A3410" stroke-width="2.5" />
      <path d={`M${SUNDIAL.x + 52} 546 l12 -3 l5 25 l-12 3 Z`} fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
      <ellipse cx={SUNDIAL.x} cy="554" rx="7" ry="3.5" fill={shows(s, 'powder') && !shows(s, 'fired') ? '#3A3A3A' : '#0C0806'} stroke="#4A3410" stroke-width="1.5" />
      {shows(s, 'powder') && !shows(s, 'fired') && <path d={`M${SUNDIAL.x - 8} 553 q8 -9 16 0 Z`} fill="#1E1E1E" />}
      {[-18, 22].map((k) => (
        <g key={k}>
          <circle cx={SUNDIAL.x + k} cy="588" r="13" fill="#6A4426" stroke="#24140C" stroke-width="2.5" />
          <circle cx={SUNDIAL.x + k} cy="588" r="3" fill="#24140C" />
        </g>
      ))}
      {shows(s, 'fired') && s.hour === NOON && <path class="smoke" d={`M${SUNDIAL.x + 70} 540 q30 -30 10 -60 q-20 -34 20 -70`} fill="none" stroke="#E6E4DC" stroke-width="14" stroke-linecap="round" opacity="0.5" />}
      {/* Lemon trees in tubs, to close the corner */}
      {[1500].map((x) => (
        <g key={x}>
          <path d={`M${x} 760 V560`} stroke="#6A4A2C" stroke-width="14" />
          <circle cx={x} cy="500" r="88" fill="#4E7A46" stroke="#32522C" stroke-width="3" />
          {[[-40, -20], [30, -44], [46, 24], [-14, 40], [0, -8]].map(([a = 0, b = 0]) => <ellipse key={a} cx={x + a} cy={500 + b} rx="11" ry="14" fill="#EBCB46" stroke="#A8862A" stroke-width="2" />)}
          <path d={`M${x - 58} 744 H${x + 58} L${x + 46} 824 H${x - 46} Z`} fill="#B0623E" stroke="#5A2A18" stroke-width="3" />
        </g>
      ))}
    </g>
  );
}

// ---- The attic ----

/** How wide a hanging thing looks, and how far it swings aside, at each quarter it is turned. */
const TURN_W = [1, 0.28, -1, -0.28];
const TURN_X = [0, 84, 46, -70];

/** The three hanging pieces as they look from the room: edge on when their shadow is full. */
function Scrap({ i, turn }: { i: number; turn: number }) {
  const p = HANGING[i]!;
  const w = [0.42, 1, -0.42, -1][turn]!;
  return (
    <g>
      <path d={`M${p.x} 88 V${p.y - 34}`} stroke="#D8CDB4" stroke-width="2" />
      <g class="scrap" style={{ transform: `scaleX(${w})`, transformOrigin: `${p.x}px ${p.y}px` }}>
        <g transform={`translate(${p.x} ${p.y})`} stroke-linecap="round">
          {i === 0 && (
            <g>
              <path d="M-8 -34 C-40 -30 -44 10 -20 24 C-36 30 -38 44 -28 50" fill="none" stroke="#7A8588" stroke-width="7" />
              <circle r="20" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
              <circle r="24" fill="none" stroke="#C9A24A" stroke-width="6" stroke-dasharray="6 6" />
              <path d="M20 0 l10 5 l-10 4" fill="#C9A24A" />
            </g>
          )}
          {i === 1 && <path d="M-10 -34 H10 C12 0 24 20 40 44 H-48 C-26 20 -12 0 -10 -34 Z" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="2.5" />}
          {i === 2 && <path d="M-36 -30 L-30 -38 L40 34 L44 46 L32 42 Z" fill="#4E585A" stroke="#1E2426" stroke-width="2" />}
        </g>
      </g>
    </g>
  );
}

/** Their shadows on the paneling. Each is right at one turn; together they are a woman, reaching. */
function Shadows({ s }: { s: HouseState }) {
  const axis = [1030, 1030, 1060];
  const art = [
    // Head in profile, hair loose behind.
    <path key="h" d="M1034 204 C1010 198 990 214 992 240 C994 262 976 276 966 300 C990 300 1006 286 1012 272 L1016 292 H1046 V274 C1058 276 1064 270 1062 260 L1070 254 L1062 244 C1064 222 1054 208 1034 204 Z" />,
    // Waist and skirt, the train to one side.
    <path key="d" d="M1014 288 H1052 C1062 320 1058 352 1050 372 C1070 440 1104 500 1124 566 H900 C950 520 990 450 1012 372 C1004 350 1004 318 1014 288 Z" />,
    // One arm, out to a fingertip.
    <path key="a" d="M1042 296 L1060 292 L1180 344 L1246 350 L1290 366 L1318 372 L1290 378 L1242 372 L1170 366 L1046 326 Z" />,
  ];
  const right = shadowRight(s);
  return (
    <g fill="#1A0E08" opacity={right ? 0.72 : 0.6}>
      {art.map((a, i) => {
        const t = s.pieces[i]!;
        return (
          <g key={i} class="scrap" style={{ transform: `translateX(${TURN_X[t]}px) scaleX(${TURN_W[t]})`, transformOrigin: `${axis[i]}px 0px` }}>
            {a}
          </g>
        );
      })}
    </g>
  );
}

function Attic({ s, id }: SceneProps) {
  const [top, low] = skyOf(s);
  const p = PANELS;
  const evening = s.hour === EVENING;
  const tx = p.x + THE_PANEL.col * p.size;
  const ty = p.y + THE_PANEL.row * p.size;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={top} />
          <stop offset="1" stop-color={low} />
        </linearGradient>
        <clipPath id={`${id}-wall`}>
          <rect x={p.x} y={p.y} width={p.size * p.cols} height={p.size * p.rows} />
        </clipPath>
      </defs>
      <Backdrop id={id} scheme={2} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      {/* The slope of the roof */}
      <path d="M0 0 H1600 V250 L1290 40 H330 L0 250 Z" fill="#4E3420" stroke="#24140C" stroke-width="4" />
      {[200, 480, 760, 1040, 1320].map((x) => <path key={x} d={`M${x} 0 L${800 + (x - 800) * 0.92} 60`} stroke="#33200F" stroke-width="20" />)}
      <rect x="330" y="52" width="1000" height="36" fill="#6A4426" stroke="#24140C" stroke-width="3" />
      {/* The paneled wall */}
      <rect x={p.x - 14} y={p.y - 14} width={p.size * p.cols + 28} height={p.size * p.rows + 28} fill="#5E3A22" stroke="#24140C" stroke-width="3" />
      {Array.from({ length: p.cols * p.rows }, (_, i) => {
        const x = p.x + (i % p.cols) * p.size;
        const y = p.y + Math.floor(i / p.cols) * p.size;
        return (
          <g key={i}>
            <rect x={x + 3} y={y + 3} width={p.size - 6} height={p.size - 6} fill={i % 3 ? '#9A6C42' : '#93663E'} stroke="#4A2E1A" stroke-width="3" />
            <path d={`M${x + 12} ${y + 68} V${y + 12} H${x + 68}`} fill="none" stroke="#B5875A" stroke-width="3" />
          </g>
        );
      })}
      {evening && (
        <g clip-path={`url(#${id}-wall)`}>
          <rect x={p.x} y={p.y} width={p.size * p.cols} height={p.size * p.rows} fill="#FFB860" opacity="0.3" />
          <Shadows s={s} />
        </g>
      )}
      {shows(s, 'panel') && (
        <g>
          <rect x={tx + 3} y={ty + 3} width="74" height="74" fill="#0E0805" stroke="#4A2E1A" stroke-width="3" />
          <path d={`M${tx + 77} ${ty + 3} l18 10 v58 l-18 6 Z`} fill="#7A5230" stroke="#24140C" stroke-width="2" />
          {where(s, 'candle') === 'start' && <BigCandle x={tx + 38} y={ty + 72} s={0.38} />}
        </g>
      )}
      {/* The round window and its beam */}
      <circle cx="200" cy="330" r="100" fill="#5A4430" stroke="#24140C" stroke-width="4" />
      <circle cx="200" cy="330" r="84" fill={`url(#${id}-sky)`} />
      {(s.hour === MIDNIGHT || eclipse(s)) && <Stars b={{ x: 140, y: 270, w: 120, h: 110 }} n={12} />}
      {evening && <SkyLight s={s} x={200} y={338} r={34} />}
      <path d="M200 246 V414 M116 330 H284" stroke="#5A4430" stroke-width="9" />
      {evening && <path d="M240 258 L800 170 V570 L240 402 Z" fill="#FFC878" opacity="0.2" />}
      {[0, 1, 2].map((i) => <Scrap key={i} i={i} turn={s.pieces[i]!} />)}
      {/* The plaster mold, the wax pot and his note */}
      <ellipse cx="664" cy={FLOOR_Y + 8} rx="116" ry="10" fill="#000" opacity="0.25" />
      <path d="M576 824 V674 Q600 660 624 674 V824 Z" fill="#E8E2D2" stroke="#8E897A" stroke-width="3" />
      <path d="M588 812 V700 Q600 678 612 700 V812 Z" fill="#B9B2A0" />
      <path d="M634 824 L642 676 Q664 664 684 680 L680 824 Z" fill="#DCD5C4" stroke="#8E897A" stroke-width="3" />
      <path d="M700 770 H764 L756 824 H708 Z" fill="#3E4648" stroke="#14181A" stroke-width="3" />
      <path d="M696 770 q14 16 18 34 q8 -24 18 -30 q12 14 16 20 q6 -18 20 -24 Z" fill="#F4ECD6" stroke="#B9AC88" stroke-width="1.5" />
      <path d="M636 722 l36 -6 l4 46 l-37 5 Z" fill="#F6F0DE" stroke="#8E7A4E" stroke-width="1.5" />
      <path d="M643 730 l24 -4 M644 739 l25 -4 M645 748 l20 -3" stroke="#6A5A3A" stroke-width="2" />
      {/* Her dress, under its sheet */}
      <ellipse cx="1512" cy={FLOOR_Y + 8} rx="76" ry="10" fill="#000" opacity="0.25" />
      <path d="M1512 824 V600" stroke="#5A3A22" stroke-width="12" />
      <path d="M1486 470 Q1512 452 1538 470 Q1548 520 1536 570 Q1576 690 1590 806 H1436 Q1448 690 1488 570 Q1476 520 1486 470 Z" fill="#F0E6CC" stroke="#A89C7A" stroke-width="3" />
      <path d="M1472 452 Q1512 420 1552 452 Q1578 540 1566 640 Q1530 600 1500 650 Q1474 620 1452 660 Q1448 540 1472 452 Z" fill="#E4E2DA" stroke="#A8A698" stroke-width="3" opacity="0.94" />
      <Bloom kind="moonflower" x={1500} y={690} s={0.42} />
      <Bloom kind="poppy" x={1530} y={700} s={0.42} />
      <path d="M1514 712 q-6 30 4 54" stroke="#4A6B3A" stroke-width="4" fill="none" />
      <Trapdoor b={{ x: 180, y: FLOOR_Y + 42, w: 240, h: 100 }} open padlock={false} />
    </g>
  );
}

interface SceneProps {
  s: HouseState;
  /** Unique per picture on the page: patterns are defined by id. */
  id: string;
  /** Which way the clock's hand points, in degrees, counting every turn it has made. */
  angle: number;
  /** The ending: 0 not yet, 1 the two of them meet, 2 the door opens. */
  finale: number;
}

const HAND_AT: Record<Hour, number> = { 0: 180, 1: 270, 2: 0, 3: 90 };

/** The room she is in, at the hour it is. */
export function HouseScene({ s, id, finale }: ScenePicture<HouseState>) {
  // The hand always goes forward, the way a clock does.
  const turned = useRef({ hour: s.hour, angle: HAND_AT[s.hour] });
  if (turned.current.hour !== s.hour) {
    const on = (((HAND_AT[s.hour] - turned.current.angle) % 360) + 360) % 360;
    turned.current = { hour: s.hour, angle: turned.current.angle + on };
  }
  const Room = { hall: Hall, workshop: Workshop, garden: Garden, attic: Attic }[s.room];
  return <Room s={s} id={id} finale={finale} angle={turned.current.angle} />;
}
