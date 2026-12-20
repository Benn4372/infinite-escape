// Next Door, drawn: two apartments cut open side by side, each facing the same
// wall from its own side. So whatever goes through the wall at x on the left
// comes out at 1600 - x on the right (`mirror`), and both use the same numbers.

import type { ScenePicture, ScenePlace } from '../ui/SceneGame';
import type { Box } from '../ui/Systems';
import { STAGE_H, STAGE_W } from '../ui/theme';
import { Cat } from '../house/things';
import { asleep, canvasPicture, catLoad, fanRuns, fogged, has, heldRound, hot, onFloor, playing, sheetPicture, steaming, where, type NextDoorState, type Side, type Spot } from './rules';
import { ink, Knob, Neighbor, Sign, WallBehindHer, WallBehindHim, WoolBall } from './things';

const FLOOR = 820;
const mirror = (b: Box): Box => ({ x: STAGE_W - b.x - b.w, y: b.y, w: b.w, h: b.h });
const around = (x: number, y: number, w: number, h = w): Box => ({ x: x - w / 2, y: y - h / 2, w, h });

// Everything in the wall, as seen from her side.
const DOOR: Box = { x: 330, y: 332, w: 140, h: 488 };
const HOLE = { x: 215, y: 250 };
const VENT: Box = { x: 582, y: 122, w: 76, h: 62 };
const RADIATOR: Box = { x: 512, y: 646, w: 176, h: 146 };
const VALVE = { x: 718, y: 752 };
const FUSE: Box = { x: 704, y: 372, w: 62, h: 96 };
const KNOB = { x: 440, y: 586 };
// What hangs in front of it, to catch the light from the hole.
const SHEET: Box = { x: 262, y: 100, w: 208, h: 208 };
const CANVAS = mirror(SHEET);
const PIANO: Box = { x: 106, y: 560, w: 214, h: 264 };
const TABLE = mirror({ x: 110, y: 560, w: 206, h: 264 });
const SHELF_Y = 420;
const TOOLBOX: Box = { x: 846, y: 852, w: 130, h: 84 };

/** Where a spot on the wall behind (800 x 800, right way up) shows on what hangs here: upside down, back to front. */
const inPicture = (b: Box, x: number, y: number): { x: number; y: number } => ({ x: b.x + b.w * (1 - x / 800), y: b.y + b.h * (1 - y / 800) });
const LILY_AT = inPicture(SHEET, 590, 130);
const WOOL_AT = inPicture(CANVAS, 380, 528);

export const LOOKS: Record<string, { room: 'both'; camera: Box; spot: Spot; plain: string }> = {
  sheet: { room: 'both', camera: { x: 126, y: 78, w: 480, h: 300 }, spot: 'sheet-face', plain: 'A sheet on a clothesline.' },
  canvas: { room: 'both', camera: { x: 994, y: 78, w: 480, h: 300 }, spot: 'canvas-face', plain: 'An empty canvas.' },
  records: { room: 'both', camera: { x: 1096, y: 530, w: 504, h: 315 }, spot: 'table', plain: 'The record player.' },
};

export function placesIn(s: NextDoorState): ScenePlace[] {
  const on = (side: Side, label: string, box: Box, spot: Spot, round = false): ScenePlace => ({ label, box, spot, side, round });
  /** The same thing on both sides of the wall. */
  const both = (label: (her: boolean) => string, box: Box, hers: Spot, his: Spot, round = false): ScenePlace[] => [on('hers', label(true), box, hers, round), on('his', label(false), mirror(box), his, round)];
  const whose = (her: boolean) => (her ? 'her side' : 'his side');
  const cloth = where(s, 'sheet') === 'line';
  const hung = where(s, 'canvas') === 'hook';
  const fallenHers = onFloor(s, 'hers');
  const fallenHis = onFloor(s, 'his');
  return [
    ...both((h) => `The front door, on ${whose(h)}`, { x: 22, y: 300, w: 74, h: 570 }, 'hall-hers', 'hall-his'),
    ...both((h) => `The wallpaper in the middle of the wall, on ${whose(h)}`, DOOR, 'strip-hers', 'strip-his'),
    ...both((h) => `A vent, on ${whose(h)}`, { ...VENT, x: VENT.x - 8, y: VENT.y - 10, w: VENT.w + 16, h: VENT.h + 20 }, 'vent-hers', 'vent-his'),
    ...both((h) => `The fuse box, on ${whose(h)}`, FUSE, 'fuse-hers', 'fuse-his'),
    ...both((h) => `The radiator, on ${whose(h)}`, RADIATOR, 'radiator-hers', 'radiator-his'),
    ...both((h) => `The radiator valve, on ${whose(h)}`, around(VALVE.x, VALVE.y, 62, 80), 'valve-hers', 'valve-his'),
    // Her side
    on('hers', 'A piano', PIANO, 'piano'),
    on('hers', has(s, 'hole') ? 'A tiny hole in the wall' : has(s, 'nail-in') ? 'Something sharp, sticking out of the wall' : 'The wall above the piano', around(HOLE.x - 22, HOLE.y + 6, 108, 120), 'hole-hers'),
    on('hers', 'A shelf, high up', { x: 496, y: 318, w: 200, h: 124 }, 'shelf'),
    on('hers', 'A fan on a bracket', around(728, 190, 92, 120), 'fan'),
    cloth ? { label: 'A sheet on a clothesline', box: SHEET, look: 'sheet', side: 'hers' } : on('hers', 'An empty clothesline', { x: 250, y: 74, w: 230, h: 150 }, 'line'),
    on('hers', has(s, 'snake') ? 'A gap under the wall, on her side' : 'A stuffed snake along the wall', { x: 316, y: 800, w: 168, h: 50 }, 'gap-hers'),
    ...(s.cat === 'hers' ? [on('hers', asleep(s) ? 'A cat, asleep' : 'A cat', around(600, 612, 150, 84), 'cat-hers')] : []),
    ...(fallenHers ? [on('hers', 'Something on the floor, on her side', around(400, 872, 90, 70), 'fallen-hers')] : []),
    // His side
    { label: 'A record player and two records', box: TABLE, look: 'records', side: 'his' },
    on('his', has(s, 'hole') ? 'A tiny hole, on his side' : where(s, 'nail') === 'wall' ? 'A nail, standing in the wall' : has(s, 'nail-in') ? 'The head of a nail' : 'A pencil cross on the wall', around(STAGE_W - HOLE.x + 22, HOLE.y + 6, 108, 120), 'hole-his'),
    on('his', 'A mirror', mirror({ x: 516, y: 300, w: 168, h: 226 }), 'mirror'),
    hung ? { label: 'The empty canvas, hanging from the ceiling', box: CANVAS, look: 'canvas', side: 'his' } : on('his', 'A hook in the ceiling', { x: 1174, y: 44, w: 120, h: 120 }, 'hook'),
    ...(where(s, 'canvas') === 'start' ? [on('his', 'An empty canvas on the floor', { x: 1290, y: 846, w: 200, h: 100 }, 'canvas')] : []),
    on('his', 'A toolbox', TOOLBOX, 'toolbox'),
    on('his', 'A gap under the wall, on his side, with some small things in front of it', { x: 1116, y: 800, w: 168, h: 50 }, 'gap-his'),
    ...(s.cat === 'his' ? [on('his', asleep(s) ? 'A cat, asleep' : 'A cat', around(1000, 612, 150, 84), 'cat-his')] : []),
    ...(fallenHis ? [on('his', 'Something on the floor, on his side', around(1200, 872, 90, 70), 'fallen-his')] : []),
    // Looking closer
    ...(cloth
      ? [
          { ...on('hers', sheetPicture(s) ? 'The picture on the sheet' : 'The sheet', { ...SHEET, y: SHEET.y + 22, h: SHEET.h - 22 }, sheetPicture(s) ? 'sheet-face' : 'sheet'), in: 'sheet' },
          { ...on('hers', 'The pegs that hold the sheet', { x: SHEET.x - 6, y: 84, w: SHEET.w + 12, h: 38 }, 'sheet'), in: 'sheet' },
          ...(sheetPicture(s) && where(s, 'lily-knob') === 'start' ? [{ ...on('his', 'Something shining, upside down', around(LILY_AT.x, LILY_AT.y, 48), 'in-sheet', true), in: 'sheet' }] : []),
        ]
      : []),
    ...(hung
      ? [
          { ...on('his', canvasPicture(s) ? 'The picture on the canvas' : 'The canvas', { ...CANVAS, y: CANVAS.y + 22, h: CANVAS.h - 22 }, canvasPicture(s) ? 'canvas-face' : 'canvas'), in: 'canvas' },
          { ...on('his', 'The cord that holds the canvas', { x: CANVAS.x - 6, y: 78, w: CANVAS.w + 12, h: 44 }, 'canvas'), in: 'canvas' },
          ...(canvasPicture(s) && where(s, 'wool') === 'start' ? [{ ...on('hers', 'A ball of wool, upside down', around(WOOL_AT.x, WOOL_AT.y, 48), 'in-canvas', true), in: 'canvas' }] : []),
        ]
      : []),
    { ...on('his', 'The record player', { x: 1290, y: 548, w: 196, h: 76 }, 'table'), in: 'records' },
    { ...on('his', s.music === 'lullaby' ? '“Cradle Song”, on the record player: take it off' : '“Cradle Song”', { x: 1300, y: 664, w: 84, h: 92 }, 'lullaby'), in: 'records' },
    { ...on('his', s.music === 'march' ? '“The Elephants’ March”, on the record player: take it off' : '“The Elephants’ March”', { x: 1396, y: 664, w: 84, h: 92 }, 'march'), in: 'records' },
  ];
}

// ---- The building ----

/** Flowered paper, the same pattern on both sides of the wall; only the colors have aged apart. */
function Paper({ id, hers }: { id: string; hers: boolean }) {
  const [base, stem, petal] = hers ? ['#BFD4CC', '#8FB0A4', '#E9B8AE'] : ['#E2CFA0', '#B8A066', '#D98A6A'];
  const tile = (name: string, dy: number) => (
    <pattern id={`${id}-${name}`} patternUnits="userSpaceOnUse" width="70" height="78" y={dy}>
      <rect width="70" height="78" fill={base} />
      <path d="M35 76 Q26 56 35 40 M35 60 q-14 -2 -16 -14 q14 0 16 14 M35 66 q12 -4 14 -15 q-13 1 -14 15" fill={stem} stroke={stem} stroke-width="2.5" />
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="35" cy="22" rx="7" ry="11" fill={petal} transform={`rotate(${a} 35 32)`} />)}
      <circle cx="35" cy="32" r="5" fill="#F4E2A8" />
    </pattern>
  );
  return (
    <defs>
      {tile('paper', 0)}
      {/* The strip that was put up in a hurry: a hand too low. */}
      {tile('strip', 34)}
    </defs>
  );
}

function HiddenDoor({ s, x, id, finale }: { s: NextDoorState; x: Side; id: string; finale: number }) {
  const her = x === 'hers';
  const b = her ? DOOR : mirror(DOOR);
  const k = her ? KNOB.x : STAGE_W - KNOB.x;
  const peeled = has(s, `peeled-${x}`);
  const loose = has(s, `loose-${x}`);
  const fitted = where(s, her ? 'lily-knob' : 'star-knob') === 'door';
  if (finale)
    return (
      <g>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={her ? '#E2CFA0' : '#BFD4CC'} stroke={ink} stroke-width="6" />
        <rect x={b.x} y={FLOOR - 60} width={b.w} height="60" fill="#A8794C" />
        <path d={her ? `M${b.x} ${b.y} L${b.x - 44} ${b.y - 18} V${FLOOR + 26} L${b.x} ${FLOOR} Z` : `M${b.x + b.w} ${b.y} L${b.x + b.w + 44} ${b.y - 18} V${FLOOR + 26} L${b.x + b.w} ${FLOOR} Z`} fill="#A86E44" stroke={ink} stroke-width="5" />
        {finale === 1 && <Neighbor who={her ? 'him' : 'her'} x={b.x + b.w / 2} y={FLOOR - 4} s={1.18} face={her ? 1 : -1} />}
      </g>
    );
  return (
    <g>
      {peeled ? (
        <g>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#A86E44" stroke={ink} stroke-width="5" />
          <path d={`M${b.x + 18} ${b.y + 22} h104 v190 h-104 Z M${b.x + 18} ${b.y + 290} h104 v172 h-104 Z`} fill="#B98052" stroke="#6E4426" stroke-width="5" />
          <rect x={k - 25} y={KNOB.y - 46} width="50" height="92" rx="8" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="3" />
          {fitted ? (
            <g class="knob" style={{ transform: `rotate(${!her && heldRound(s) ? 120 : 0}deg)`, transformOrigin: `${k}px ${KNOB.y}px` }}>
              <Knob x={k} y={KNOB.y} s={0.98} sign={her ? 'lily' : 'star'} />
            </g>
          ) : (
            <g>
              <g transform={`translate(${k} ${KNOB.y - 22})`}><Sign sign={her ? 'lily' : 'star'} s={0.62} /></g>
              <rect x={k - 6} y={KNOB.y + 8} width="12" height="12" fill="#C9D1D6" stroke={ink} stroke-width="2.5" />
            </g>
          )}
        </g>
      ) : (
        <g>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={`url(#${id}-strip)`} />
          <path d={`M${b.x} ${b.y} V${b.y + b.h} M${b.x + b.w} ${b.y} V${b.y + b.h} M${b.x} ${b.y} H${b.x + b.w}`} stroke="#6E6A58" stroke-width="2" opacity="0.5" />
          {loose && (
            <path d={her ? `M${b.x + b.w} ${b.y} Q${b.x + b.w - 60} ${b.y + 30} ${b.x + b.w - 44} ${b.y + 120} Q${b.x + b.w - 70} ${b.y + 260} ${b.x + b.w} ${b.y + 380} Z` : `M${b.x} ${b.y} Q${b.x + 60} ${b.y + 30} ${b.x + 44} ${b.y + 120} Q${b.x + 70} ${b.y + 260} ${b.x} ${b.y + 380} Z`} fill="#F2EAD6" stroke={ink} stroke-width="3" />
          )}
        </g>
      )}
    </g>
  );
}

function Radiator({ s, x }: { s: NextDoorState; x: Side }) {
  const her = x === 'hers';
  const b = her ? RADIATOR : mirror(RADIATOR);
  const v = her ? VALVE.x : STAGE_W - VALVE.x;
  const isHot = hot(s, x);
  return (
    <g>
      <path d={`M${v} ${VALVE.y} V${FLOOR} M${her ? b.x + b.w : b.x} ${VALVE.y} H${v} M${v} ${FLOOR - 14} H${her ? 780 : 820}`} stroke="#8A9698" stroke-width="13" fill="none" />
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={b.x + i * 25} y={b.y} width="23" height={b.h} rx="10" fill={isHot ? '#E6BCA4' : '#DADCD4'} stroke={ink} stroke-width="3" />)}
      <path d={`M${b.x + 2} ${b.y + 28} H${b.x + b.w - 2} M${b.x + 2} ${b.y + b.h - 24} H${b.x + b.w - 2}`} stroke={ink} stroke-width="3" opacity="0.5" />
      {isHot && [0.2, 0.5, 0.8].map((f) => <path key={f} class="heat" d={`M${b.x + b.w * f} ${b.y - 12} q-10 -16 0 -30 q10 -14 0 -30`} fill="none" stroke="#E8845A" stroke-width="6" stroke-linecap="round" opacity="0.7" />)}
      <g class="knob" style={{ transform: `rotate(${s.valves[x] ? 0 : 90}deg)`, transformOrigin: `${v}px ${VALVE.y}px` }}>
        <circle cx={v} cy={VALVE.y} r="23" fill="#C2452E" stroke={ink} stroke-width="4" />
        <path d={`M${v} ${VALVE.y - 18} V${VALVE.y + 18}`} stroke="#F4ECD6" stroke-width="8" stroke-linecap="round" />
      </g>
    </g>
  );
}

function FuseBox({ s, x }: { s: NextDoorState; x: Side }) {
  const b = x === 'hers' ? FUSE : mirror(FUSE);
  const on = s.power === x;
  const cx = b.x + b.w / 2;
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="5" fill="#5E6A6C" stroke={ink} stroke-width="4" />
      <circle cx={cx} cy={b.y + 20} r="9" fill={on ? '#FFD84A' : '#3A4244'} stroke={ink} stroke-width="3" />
      <rect x={cx - 9} y={b.y + 38} width="18" height="46" rx="5" fill="#2A3234" />
      <rect x={cx - 15} y={on ? b.y + 38 : b.y + 64} width="30" height="20" rx="5" fill="#C2452E" stroke={ink} stroke-width="3" />
    </g>
  );
}

function Vent({ s, x }: { s: NextDoorState; x: Side }) {
  const b = x === 'hers' ? VENT : mirror(VENT);
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="5" fill="url(#g-brass-dark)" stroke={ink} stroke-width="4" />
      {[12, 26, 40].map((d) => <rect key={d} x={b.x + 9} y={b.y + d} width={b.w - 18} height="9" fill="#1A1210" />)}
      {x === 'his' && !has(s, 'vent') && <path d={`M${b.x + 4} ${b.y + 10} l14 -12 l12 12 l14 -14 l12 14 l14 -8 l-4 24 l8 14 l-12 16 l-14 -8 l-12 14 l-14 -12 l-14 8 l-4 -24 Z`} fill="#E9E4D4" stroke={ink} stroke-width="3" />}
      {x === 'his' && !has(s, 'vent') && <path d={`M${b.x + 16} ${b.y + 18} h28 M${b.x + 18} ${b.y + 28} h36 M${b.x + 22} ${b.y + 38} h26`} stroke="#8A8678" stroke-width="3" />}
    </g>
  );
}

function FrontDoor({ her }: { her: boolean }) {
  return (
    <g transform={her ? undefined : `translate(${STAGE_W} 0) scale(-1 1)`}>
      <path d="M22 286 L98 322 V822 L22 872 Z" fill="#5A3A26" stroke={ink} stroke-width="4" />
      <path d="M30 304 L90 332 V812 L30 852 Z" fill={her ? '#6E8A5E' : '#8A4A3E'} stroke={ink} stroke-width="4" />
      <path d="M40 344 L80 360 V520 L40 520 Z M40 560 L80 554 V690 L40 706 Z" fill="none" stroke={ink} stroke-width="3" opacity="0.5" />
      <path d="M42 762 L78 746 V790 L42 812 Z" fill="#2A1A14" stroke="#C9A24A" stroke-width="5" />
      <circle cx="82" cy="604" r="6" fill="#E0B84E" stroke={ink} stroke-width="2.5" />
    </g>
  );
}

function Lamp({ x, on }: { x: number; on: boolean }) {
  return (
    <g>
      <path d={`M${x} 262 v28 q0 12 -12 12`} fill="none" stroke="#8A6424" stroke-width="6" />
      <path d={`M${x - 24} 262 L${x - 14} 222 H${x + 14} L${x + 24} 262 Z`} fill={on ? '#FFE9A0' : '#B8AE90'} stroke={ink} stroke-width="3.5" />
    </g>
  );
}

/** A picture of the wall behind, thrown on something white: upside down, back to front. */
function Thrown({ b, on, children }: { b: Box; on: boolean; children: preact.ComponentChildren }) {
  if (!on) return null;
  return (
    <svg x={b.x + 4} y={b.y + 4} width={b.w - 8} height={b.h - 8} viewBox="0 0 800 800" opacity="0.92">
      <g transform="rotate(180 400 400)">{children}</g>
    </svg>
  );
}

function Hers({ s, id, finale }: ScenePicture<NextDoorState>) {
  const dog = 540;
  return (
    <g>
      <Paper id={`${id}-h`} hers />
      <rect x="20" y="50" width="760" height="770" fill={`url(#${id}-h-paper)`} />
      <rect x="20" y="776" width="760" height="44" fill="#F0E8D4" stroke={ink} stroke-width="3" />
      <FrontDoor her />
      <HiddenDoor s={s} x="hers" id={`${id}-h`} finale={finale} />
      <Lamp x={516} on={s.power === 'hers' || finale > 0} />
      <Vent s={s} x="hers" />
      <FuseBox s={s} x="hers" />
      {/* What came of the nail */}
      {has(s, 'hole') ? <circle cx={HOLE.x} cy={HOLE.y} r="4.5" fill={s.power === 'his' ? '#FFF2B0' : ink} /> : has(s, 'nail-in') && <path d={`M${HOLE.x + 8} ${HOLE.y - 6} L${HOLE.x - 30} ${HOLE.y + 8} L${HOLE.x + 10} ${HOLE.y + 4} Z M${HOLE.x + 4} ${HOLE.y - 14} l8 8 l10 -4 l-6 10 l6 10 l-12 -4 l-8 6 Z`} fill="#AEB6BC" stroke={ink} stroke-width="2.5" />}
      {/* The shelf, and what stands on it */}
      <path d={`M510 ${SHELF_Y} l0 30 l26 -30 M682 ${SHELF_Y} l0 30 l-26 -30`} fill="#7A5230" stroke={ink} stroke-width="3" />
      <rect x="496" y={SHELF_Y - 12} width="200" height="14" fill="#9A6C3E" stroke={ink} stroke-width="3.5" />
      <path d={`M${dog - 22} ${SHELF_Y - 12} v-34 q-12 -18 2 -32 l8 10 h12 l8 -8 q10 16 2 30 q14 10 12 34 Z`} fill="#F6F2E6" stroke={ink} stroke-width="3" />
      <path d={`M${dog - 11} ${SHELF_Y - 60} v1 M${dog + 3} ${SHELF_Y - 60} v1 M${dog - 7} ${SHELF_Y - 51} h6`} stroke={ink} stroke-width="5" stroke-linecap="round" />
      {where(s, 'star-knob') === 'start' && <Knob x={609} y={SHELF_Y - 36} s={0.95} sign="star" />}
      <path d={`M654 ${SHELF_Y - 12} v-12 q-20 -10 -10 -30 q12 -14 24 -2 l18 -8 q-2 34 -26 40 v12 Z`} fill="#9CC8D8" stroke={ink} stroke-width="3" opacity="0.9" />
      {/* The fan */}
      <path d="M776 236 H730 V204" fill="none" stroke={ink} stroke-width="9" />
      <circle cx="724" cy="180" r="40" fill="#DCE4E2" stroke={ink} stroke-width="4" />
      <g class={fanRuns(s) ? 'drum fast' : undefined} style={{ transformOrigin: '724px 180px' }}>
        {[0, 120, 240].map((a) => <ellipse key={a} cx="724" cy="160" rx="11" ry="20" fill="#4E7A8E" stroke={ink} stroke-width="2.5" transform={`rotate(${a} 724 180)`} />)}
      </g>
      <circle cx="724" cy="180" r="8" fill="#C2452E" stroke={ink} stroke-width="3" />
      {fanRuns(s) && <path class="heat" d="M680 158 q-8 -6 -18 -2 M680 180 h-20 M680 200 q-8 6 -18 2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" />}
      <Radiator s={s} x="hers" />
      {/* The piano, hard against the wall */}
      <ellipse cx="214" cy={FLOOR + 8} rx="120" ry="10" fill="#000" opacity="0.25" />
      <rect x={PIANO.x + 8} y={PIANO.y + 16} width={PIANO.w - 16} height="248" fill="#3A2A34" stroke={ink} stroke-width="4" />
      <rect x={PIANO.x} y={PIANO.y} width={PIANO.w} height="20" rx="4" fill="#4E3A46" stroke={ink} stroke-width="4" />
      <path d="M146 600 H282 V666 H146 Z" fill="#4E3A46" stroke={ink} stroke-width="3" />
      <path d="M176 606 l34 -6 l34 6 v48 l-34 -6 l-34 6 Z" fill="#F6F0DE" stroke={ink} stroke-width="3" />
      <path d="M184 618 h20 M184 630 h20 M216 618 h20 M216 630 h20" stroke={ink} stroke-width="2.5" />
      <path d="M100 690 H326 L334 728 H92 Z" fill="#F8F4E6" stroke={ink} stroke-width="4" />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${118 + i * 19} 690 L${112 + i * 20.4} 728`} stroke={ink} stroke-width="2" />)}
      {[0, 1, 3, 4, 5, 7, 8].map((i) => <rect key={i} x={112 + i * 20} y="690" width="11" height="22" fill={ink} />)}
      {/* The clothesline */}
      <path d="M100 82 Q300 110 500 82" fill="none" stroke="#8A7A5E" stroke-width="4" />
      {where(s, 'sheet') === 'line' && (
        <g>
          <path d={`M${SHEET.x} ${SHEET.y} Q${SHEET.x + SHEET.w / 2} ${SHEET.y + 8} ${SHEET.x + SHEET.w} ${SHEET.y} V${SHEET.y + SHEET.h} Q${SHEET.x + SHEET.w / 2} ${SHEET.y + SHEET.h - 10} ${SHEET.x} ${SHEET.y + SHEET.h} Z`} fill="#F8F6EE" stroke={ink} stroke-width="3" />
          {!sheetPicture(s) && <path d={`M${SHEET.x + 50} ${SHEET.y + 12} q8 90 -4 180 M${SHEET.x + 116} ${SHEET.y + 14} q-8 90 4 176 M${SHEET.x + 168} ${SHEET.y + 12} q6 80 -2 180`} fill="none" stroke="#C9D1D6" stroke-width="5" />}
          {[SHEET.x + 14, SHEET.x + SHEET.w / 2, SHEET.x + SHEET.w - 14].map((x) => <rect key={x} x={x - 5} y="86" width="10" height="27" rx="3" fill="#D9A45A" stroke={ink} stroke-width="2.5" />)}
          {[SHEET.x + 40, SHEET.x + 150].map((x) => <path key={x} class="drip" d={`M${x} ${SHEET.y + SHEET.h + 6} q-5 9 0 10 q5 -1 0 -10`} fill="#6EA4CC" />)}
        </g>
      )}
      {where(s, 'sheet') === 'radiator' && <path d={`M${RADIATOR.x - 12} ${RADIATOR.y - 8} H${RADIATOR.x + RADIATOR.w + 12} L${RADIATOR.x + RADIATOR.w + 4} ${RADIATOR.y + 104} Q${RADIATOR.x + 120} ${RADIATOR.y + 90} ${RADIATOR.x + 70} ${RADIATOR.y + 108} Q${RADIATOR.x + 30} ${RADIATOR.y + 96} ${RADIATOR.x - 6} ${RADIATOR.y + 110} Z`} fill="#F8F6EE" stroke={ink} stroke-width="3.5" />}
      {s.cat === 'hers' && !finale && <CatHere s={s} x={600} />}
    </g>
  );
}

function CatHere({ s, x }: { s: NextDoorState; x: number }) {
  const load = catLoad(s);
  return (
    <g>
      <Cat pose={asleep(s) ? 'curled' : 'sitting'} x={x} y={650} s={asleep(s) ? 0.95 : 0.8} />
      {load && <Knob x={asleep(s) ? x - 32 : x} y={asleep(s) ? 656 : 622} s={0.5} sign={load === 'lily-knob' ? 'lily' : 'star'} />}
      {asleep(s) && <path class="heat" d={`M${x + 40} 570 h16 l-16 18 h16 M${x + 66} 540 h12 l-12 14 h12`} fill="none" stroke={ink} stroke-width="4" />}
    </g>
  );
}

function His({ s, id, finale }: ScenePicture<NextDoorState>) {
  const m = mirror({ x: 516, y: 300, w: 168, h: 226 });
  const turning = playing(s) !== 'off';
  const disc = s.music === 'lullaby' ? '#8AA6D9' : s.music === 'march' ? '#D97A4A' : null;
  return (
    <g>
      <Paper id={`${id}-m`} hers={false} />
      <rect x="820" y="50" width="760" height="770" fill={`url(#${id}-m-paper)`} />
      <rect x="820" y="776" width="760" height="44" fill="#F0E8D4" stroke={ink} stroke-width="3" />
      <FrontDoor her={false} />
      <HiddenDoor s={s} x="his" id={`${id}-m`} finale={finale} />
      <Lamp x={1094} on={s.power === 'his' || finale > 0} />
      <Vent s={s} x="his" />
      <FuseBox s={s} x="his" />
      {/* The pencil cross, and what he did to it */}
      {has(s, 'hole') ? (
        <circle cx={STAGE_W - HOLE.x} cy={HOLE.y} r="4.5" fill={s.power === 'hers' ? '#FFF2B0' : ink} />
      ) : (
        <g>
          <path d={`M${STAGE_W - HOLE.x - 13} ${HOLE.y - 13} l26 26 m0 -26 l-26 26`} stroke="#4A4A52" stroke-width="4" />
          {has(s, 'nail-in') && <circle cx={STAGE_W - HOLE.x} cy={HOLE.y} r="9" fill="#AEB6BC" stroke={ink} stroke-width="3" />}
          {where(s, 'nail') === 'wall' && !has(s, 'nail-in') && <path d={`M${STAGE_W - HOLE.x} ${HOLE.y} l52 22 m-5 -10 l-8 20`} stroke="#6E787A" stroke-width="7" stroke-linecap="round" />}
        </g>
      )}
      {/* The mirror */}
      <rect x={m.x} y={m.y} width={m.w} height={m.h} rx="14" fill="#7A5230" stroke={ink} stroke-width="4" />
      <rect x={m.x + 14} y={m.y + 14} width={m.w - 28} height={m.h - 28} rx="6" fill={fogged(s) ? '#E9EEF0' : '#B6CCD2'} stroke={ink} stroke-width="3" />
      {fogged(s) ? (
        <g fill="none" stroke="#6E8A94" stroke-width="5" stroke-linecap="round">
          <path d={`M${m.x + 60} ${m.y + 188} V${m.y + 70} H${m.x + 108} V${m.y + 188} M${m.x + 84} ${m.y + 34} V${m.y + 206}`} />
          {[[38, 1], [130, -1]].map(([dx = 0, d = 1]) => <path key={dx} d={`M${m.x + dx} ${m.y + 96} a11 11 0 1 0 0.1 0 M${m.x + dx} ${m.y + 118} V${m.y + 160} l-9 28 M${m.x + dx} ${m.y + 160} l9 28 M${m.x + dx} ${m.y + 132} L${m.x + dx + d * 28} ${m.y + 138}`} />)}
          <path d={`M${m.x + 60} ${m.y + 124} q10 -16 20 -2 M${m.x + 108} ${m.y + 124} q-10 -16 -20 -2`} />
        </g>
      ) : (
        <path d={`M${m.x + 34} ${m.y + 168} L${m.x + 100} ${m.y + 44} M${m.x + 66} ${m.y + 186} L${m.x + 134} ${m.y + 64}`} stroke="#fff" stroke-width="9" opacity="0.6" />
      )}
      <Radiator s={s} x="his" />
      {/* The record player, back to back with her piano */}
      <ellipse cx="1387" cy={FLOOR + 8} rx="116" ry="10" fill="#000" opacity="0.25" />
      <rect x={TABLE.x} y="624" width={TABLE.w} height="196" fill="#9A6C3E" stroke={ink} stroke-width="4" />
      <rect x={TABLE.x + 10} y="648" width={TABLE.w - 20} height="112" fill="#4A2E1C" stroke={ink} stroke-width="3.5" />
      {s.music !== 'lullaby' && (
        <g>
          <rect x="1300" y="666" width="82" height="92" fill="#5E7AB8" stroke={ink} stroke-width="3" />
          <path d="M1326 728 a22 22 0 1 1 24 -32 a17 17 0 1 0 -24 32 Z" fill="#F4ECD6" />
          <path d="M1358 690 l3 7 l7 1 l-5 5 l1 7 l-6 -4 l-6 4 l1 -7 l-5 -5 l7 -1 Z" fill="#F4ECD6" />
        </g>
      )}
      {s.music !== 'march' && (
        <g>
          <rect x="1396" y="666" width="82" height="92" fill="#D97A4A" stroke={ink} stroke-width="3" />
          <path d="M1410 736 v-22 q0 -20 22 -20 h20 q16 0 16 16 v18 q0 10 6 8 M1414 736 h10 v-12 h16 v12 h10 v-20" fill="#8A9698" stroke={ink} stroke-width="3" />
          <circle cx="1458" cy="706" r="2.5" fill={ink} />
        </g>
      )}
      <rect x="1296" y="598" width="184" height="28" rx="4" fill="#C2554A" stroke={ink} stroke-width="4" />
      <ellipse cx="1376" cy="596" rx="64" ry="15" fill="#2A2A30" stroke={ink} stroke-width="3" />
      {disc && (
        <g>
          <ellipse cx="1376" cy="592" rx="62" ry="14" fill="#1A1A20" stroke="#4A4A54" stroke-width="3" />
          <ellipse cx="1376" cy="592" rx="20" ry="5" fill={disc} />
          {turning && <path class="groove" d="M1326 592 a50 11 0 0 1 30 -10 M1426 592 a50 11 0 0 1 -30 10" fill="none" stroke="#9A9AA8" stroke-width="3" />}
        </g>
      )}
      <path d={disc ? 'M1462 600 V570 L1418 586' : 'M1462 600 V570 L1458 540'} fill="none" stroke="#C9D1D6" stroke-width="6" stroke-linecap="round" />
      <path d="M1376 592 v-13" stroke="#C9D1D6" stroke-width="5" />
      {turning && [[1330, 540], [1400, 506], [1450, 530]].map(([x = 0, y = 0], i) => <path key={x} class="note" style={{ animationDelay: `${i * -600}ms` }} d={`M${x} ${y} v-34 l16 6 M${x} ${y} a8 6 0 1 1 -1 -4`} fill={ink} stroke={ink} stroke-width="4" />)}
      {/* The hook, and the canvas */}
      <path d="M1234 50 v14 q0 14 -11 14 q-9 0 -9 -9" fill="none" stroke="#5E686A" stroke-width="6" />
      {where(s, 'canvas') === 'hook' && (
        <g>
          <path d={`M${CANVAS.x + 24} ${CANVAS.y + 4} L1226 74 L${CANVAS.x + CANVAS.w - 24} ${CANVAS.y + 4}`} fill="none" stroke="#8A7A5E" stroke-width="4" />
          <rect x={CANVAS.x} y={CANVAS.y} width={CANVAS.w} height={CANVAS.h} fill="#FBF9F0" stroke="#A8794C" stroke-width="7" />
        </g>
      )}
      {where(s, 'canvas') === 'start' && <path d="M1320 852 H1484 L1466 938 H1290 Z M1334 864 H1468 L1454 926 H1308 Z" fill="#D9BE90" fill-rule="evenodd" stroke={ink} stroke-width="3.5" />}
      {where(s, 'canvas') === 'start' && <path d="M1334 864 H1468 L1454 926 H1308 Z" fill="#FBF9F0" stroke={ink} stroke-width="2.5" />}
      {s.cat === 'his' && !finale && <CatHere s={s} x={1000} />}
    </g>
  );
}

/** The wool, from his knob to the record player. */
function Thread({ s }: { s: NextDoorState }) {
  const k = { x: STAGE_W - KNOB.x, y: KNOB.y };
  const [a, b] = [has(s, 'wool-knob'), has(s, 'wool-table')];
  if (!a && !b) return null;
  const d = a && b ? (heldRound(s) ? `M${k.x + 14} ${k.y - 8} L1376 584` : `M${k.x + 14} ${k.y} Q1270 720 1376 586`) : a ? `M${k.x + 14} ${k.y} Q${k.x + 40} 760 1230 846 q30 10 46 -6` : 'M1376 586 Q1300 700 1262 846 q-20 10 -40 -4';
  return (
    <g>
      <path d={d} fill="none" stroke={ink} stroke-width="8" stroke-linecap="round" />
      <path d={d} fill="none" stroke="#C2554A" stroke-width="5" stroke-linecap="round" />
      {!(a && b) && <WoolBall x={a ? 1276 : 1222} y={846} s={0.8} />}
    </g>
  );
}

export function NextDoorScene({ s, id, finale }: ScenePicture<NextDoorState>) {
  const item = (t: ReturnType<typeof onFloor>, x: number) => (!t ? null : t === 'wool' ? <WoolBall x={x} y={874} s={0.95} /> : <Knob x={x} y={874} s={0.9} sign={t === 'lily-knob' ? 'lily' : 'star'} />);
  const dark = (side: Side) => ({ opacity: s.power === side || finale ? 0 : 1 });
  return (
    <g>
      {/* A wet night outside */}
      <rect width={STAGE_W} height={STAGE_H} fill="#26304A" />
      {Array.from({ length: 70 }, (_, i) => <path key={i} class="outside-rain" d={`M${(i * 173) % 1610} ${((i * 61) % 60) - 10} l-5 18`} stroke="#8AA0C8" stroke-width="2.5" opacity="0.7" />)}
      <path d="M4 50 L60 14 H1540 L1596 50 Z" fill="#7A3E34" stroke={ink} stroke-width="4" />
      <Hers s={s} id={id} finale={finale} />
      <His s={s} id={id} finale={finale} />
      {/* Floors, sloping a little toward him; and the wall between, cut through */}
      <path d={`M4 ${FLOOR} H1596 V962 H4 Z`} fill="#A8794C" stroke={ink} stroke-width="4" />
      {[0, 1, 2].map((i) => <path key={i} d={`M4 ${FLOOR + 34 + i * 36} H1596`} stroke="#7E5630" stroke-width="3.5" />)}
      {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${70 + i * 124} ${FLOOR + (i % 3) * 36} v36`} stroke="#7E5630" stroke-width="3" />)}
      <path d="M0 962 H1600 V1000 H0 Z" fill="#5A5450" stroke={ink} stroke-width="4" />
      {Array.from({ length: 17 }, (_, i) => <path key={i} d={`M${i * 100 + 40} 962 V1000`} stroke="#3E3A38" stroke-width="4" />)}
      <rect x="780" y="50" width="40" height="912" fill="#A85E48" stroke={ink} stroke-width="4" />
      {Array.from({ length: 30 }, (_, i) => <path key={i} d={`M780 ${80 + i * 30} H820 M${i % 2 ? 794 : 806} ${50 + i * 30} v30`} stroke="#7A3E30" stroke-width="3" />)}
      <path d="M4 50 H20 V962 H4 Z M1580 50 H1596 V962 H1580 Z M4 46 H1596 V56 H4 Z" fill="#7A6E66" stroke={ink} stroke-width="3" />
      {/* Under the door that is not a door yet */}
      {[DOOR, mirror(DOOR)].map((b) => <path key={b.x} d={`M${b.x} ${FLOOR - 15} h${b.w} v15 h${-b.w} Z`} fill={finale ? '#A8794C' : '#140C0A'} />)}
      {!has(s, 'snake') ? (
        <g>
          <path d="M324 834 Q346 812 370 832 T418 832 T466 832 q14 2 16 -12" fill="none" stroke={ink} stroke-width="28" stroke-linecap="round" />
          <path d="M324 834 Q346 812 370 832 T418 832 T466 832 q14 2 16 -12" fill="none" stroke="#6E9A5A" stroke-width="22" stroke-linecap="round" />
          <path d="M350 822 l10 12 M394 840 l10 -14 M440 824 l10 12" stroke="#E8B84A" stroke-width="6" />
          <circle cx="478" cy="816" r="3.5" fill={ink} />
          <path d="M486 806 l14 -8 m-6 4 l10 4" stroke="#C2452E" stroke-width="4" />
        </g>
      ) : (
        !finale && (
          <g>
            <path d="M120 838 q-16 18 6 24 q60 14 130 2 q26 -8 10 -22" fill="none" stroke={ink} stroke-width="26" stroke-linecap="round" />
            <path d="M120 838 q-16 18 6 24 q60 14 130 2 q26 -8 10 -22" fill="none" stroke="#6E9A5A" stroke-width="20" stroke-linecap="round" />
            <circle cx="266" cy="838" r="3.5" fill={ink} />
          </g>
        )
      )}
      {/* Things that arrived */}
      {!finale && (
        <g stroke={ink} stroke-width="2.5">
          <circle cx="1148" cy="838" r="8" fill="#5E8AC8" />
          <ellipse cx="1176" cy="842" rx="9" ry="6" fill="#F0E8D4" />
          <ellipse cx="1250" cy="840" rx="9" ry="6" fill="#C2554A" />
          <path d="M1222 846 q-9 -14 2 -16 q11 2 2 16 Z" fill="#B98A54" />
        </g>
      )}
      {item(onFloor(s, 'hers'), 400)}
      {item(onFloor(s, 'his'), 1200)}
      {!finale && (
        <g>
          <path d="M850 872 H972 V934 H850 Z" fill="#B0453A" stroke={ink} stroke-width="4" />
          <path d="M844 858 H978 V876 H844 Z M890 858 q0 -20 20 -20 q22 0 22 20" fill="#C9584A" stroke={ink} stroke-width="4" />
          {where(s, 'hammer') === 'start' && <path d="M950 858 l10 -40 m-16 -6 l30 8" stroke="#8A9698" stroke-width="9" stroke-linecap="round" />}
        </g>
      )}
      <Thread s={s} />
      {/* Whoever has no light */}
      <rect class="dark-side" x="20" y="50" width="760" height="912" fill="#7F8BC0" style={dark('hers')} />
      <rect class="dark-side" x="820" y="50" width="760" height="912" fill="#7F8BC0" style={dark('his')} />
      {finale > 1 && (
        <g>
          <Neighbor who="her" x={320} y={884} s={1.16} face={1} reaching />
          <Neighbor who="him" x={530} y={884} s={1.16} face={-1} reaching />
          <Cat pose="sitting" x={424} y={892} s={0.9} />
        </g>
      )}
    </g>
  );
}

/** What shines: the lamps, the light through the hole and the pictures it throws; and steam. */
export function NextDoorGlow({ s, finale }: ScenePicture<NextDoorState>) {
  const puffs = (b: Box, n: number) =>
    Array.from({ length: n }, (_, i) => (
      <circle key={i} class="steam" style={{ animationDelay: `${i * -430}ms` }} cx={b.x + b.w * ((i * 0.754877666) % 1)} cy={b.y + b.h * ((i * 0.569840291) % 1)} r={90 + (i % 4) * 26} fill="url(#puff)" />
    ));
  const lamp = (x: number) => (
    <g fill="#FFE9A0">
      <circle cx={x} cy="244" r="130" opacity="0.16" />
      <circle cx={x} cy="244" r="60" opacity="0.3" />
    </g>
  );
  const picture = (b: Box, hole: number, on: boolean, wall: preact.ComponentChildren) =>
    on && (
      <g>
        <path d={`M${hole} ${HOLE.y} L${b.x} ${b.y} H${b.x + b.w} V${b.y + b.h} H${b.x} Z`} fill="#FFF2B0" opacity="0.2" />
        <circle cx={hole} cy={HOLE.y} r="14" fill="#FFF8D0" opacity="0.8" />
        <rect x={b.x + 2} y={b.y + 2} width={b.w - 4} height={b.h - 4} fill="#FFFDF0" />
        <Thrown b={b} on>{wall}</Thrown>
      </g>
    );
  if (finale) return <g>{lamp(516)}{lamp(1094)}</g>;
  return (
    <g>
      <defs>
        <radialGradient id="puff">
          <stop offset="0" stop-color="#FFFFFF" />
          <stop offset="1" stop-color="#FFFFFF" stop-opacity="0" />
        </radialGradient>
      </defs>
      {lamp(s.power === 'hers' ? 516 : 1094)}
      {picture(SHEET, HOLE.x, sheetPicture(s), <WallBehindHim knob={where(s, 'lily-knob') === 'start'} />)}
      {picture(CANVAS, STAGE_W - HOLE.x, canvasPicture(s), <WallBehindHer wool={where(s, 'wool') === 'start'} />)}
      {sheetPicture(s) && [SHEET.x + 14, SHEET.x + SHEET.w / 2, SHEET.x + SHEET.w - 14].map((x) => <rect key={x} x={x - 5} y="86" width="10" height="27" rx="3" fill="#A88048" stroke={ink} stroke-width="2.5" />)}
      {steaming(s) && <g opacity="0.8">{puffs({ x: 360, y: 180, w: 380, h: 440 }, 16)}</g>}
      {steaming(s) && fanRuns(s) && has(s, 'vent') && <g opacity="0.8">{puffs({ x: 880, y: 120, w: 400, h: 400 }, 15)}</g>}
    </g>
  );
}
