// Next Door, drawn: a building cut open, with the wall between the two
// apartments in the middle, seen from the side. Whatever goes through that wall
// is drawn going through it: the nail, the light, the vent, the shelf bolts,
// the door, and the gap under it.

import { Cat } from '../house/things';
import type { ScenePicture, ScenePlace } from '../ui/SceneGame';
import type { Box } from '../ui/Systems';
import { STAGE_H, STAGE_W } from '../ui/theme';
import { asleep, beam, boiling, catLoad, fallen, has, heldRound, hot, knobOn, playing, sheetPicture, where, type NextDoorState, type Side, type Spot } from './rules';
import { HisRoomUpsideDown, ink, KettleArt, Knob, LEDGE_KNOB_AT, Neighbor, WoolBall } from './things';

const FLOOR = 820;
/** The wall between them. */
const WALL = { l: 768, r: 832 };
const DOOR = { top: 476, bottom: 802 };
const VENT_Y = 104;
const FUSE: Box = { x: 742, y: 170, w: 116, h: 66 };
const HOLE_Y = 282;
const SHELF_Y = 420;
const KNOB_Y = 650;
/** Where the light from the hole lands, at the far end of her room. */
const SCREEN: Box = { x: 140, y: 104, w: 224, h: 224 };

const mirror = (b: Box): Box => ({ x: STAGE_W - b.x - b.w, y: b.y, w: b.w, h: b.h });
const around = (x: number, y: number, w: number, h = w): Box => ({ x: x - w / 2, y: y - h / 2, w, h });
const RADIATOR: Box = { x: 344, y: 650, w: 130, h: 150 };
const VALVE = { x: 504, y: 758 };
const IN_PICTURE = { x: SCREEN.x + SCREEN.w * (1 - LEDGE_KNOB_AT.x / 800), y: SCREEN.y + SCREEN.h * (1 - LEDGE_KNOB_AT.y / 800) };

export const LOOKS: Record<string, { room: 'both'; camera: Box; spot: Spot; plain: string }> = {
  sheet: { room: 'both', camera: { x: 12, y: 78, w: 480, h: 300 }, spot: 'sheet-face', plain: 'A plain white sheet.' },
  records: { room: 'both', camera: { x: 768, y: 320, w: 416, h: 260 }, spot: 'player', plain: 'His record player, with a record on it.' },
};

export function placesIn(s: NextDoorState): ScenePlace[] {
  const on = (side: Side, label: string, box: Box, spot: Spot, round = false): ScenePlace => ({ label, box, spot, side, round });
  /** The same thing on both sides. */
  const both = (label: (her: boolean) => string, box: Box, hers: Spot, his: Spot): ScenePlace[] => [on('hers', label(true), box, hers), on('his', label(false), mirror(box), his)];
  const whose = (her: boolean) => (her ? 'on her side' : 'on his side');
  const cloth = where(s, 'sheet') === 'line';
  const lost = fallen(s);
  return [
    ...both((h) => `The front door ${whose(h)}`, { x: 22, y: 330, w: 78, h: 540 }, 'hall-hers', 'hall-his'),
    ...both((h) => `The radiator ${whose(h)}`, RADIATOR, 'radiator-hers', 'radiator-his'),
    ...both((h) => `The radiator valve ${whose(h)}`, around(VALVE.x, VALVE.y, 62, 76), 'valve-hers', 'valve-his'),
    on('hers', 'The neighbor on the left', { x: 538, y: 486, w: 76, h: 330 }, 'her'),
    on('his', 'The neighbor on the right', { x: 986, y: 486, w: 76, h: 330 }, 'him'),
    ...both((h) => `${has(s, h ? 'peeled-hers' : 'peeled-his') ? 'The door in the wall' : 'A papered-over door in the wall'}, ${whose(h)}`, { x: 702, y: DOOR.top, w: 98, h: 344 }, 'door-hers', 'door-his'),
    ...both((h) => `The vent through the wall, ${whose(h)}`, { x: 710, y: 78, w: 90, h: 62 }, 'vent-hers', 'vent-his'),
    { label: 'The fuse box, right through the wall: whose lamps are on', box: { ...FUSE, x: FUSE.x - 14, w: FUSE.w + 28 }, spot: 'fuse' },
    // Her side
    ...(cloth
      ? [{ label: sheetPicture(s) ? 'A sheet, with a picture on it' : 'A white sheet on the clothesline', box: SCREEN, look: 'sheet', side: 'hers' }]
      : beam(s)
        ? [on('hers', 'Colored light on the flowered wallpaper', SCREEN, 'smudge'), on('hers', 'An empty clothesline', { x: 120, y: 60, w: 270, h: 46 }, 'line')]
        : [on('hers', 'An empty clothesline', { x: 120, y: 60, w: 270, h: 130 }, 'line')]),
    on('hers', 'A laundry basket', { x: 112, y: 716, w: 150, h: 110 }, 'laundry'),
    on('hers', 'A bucket under a drip', { x: 262, y: 836, w: 110, h: 104 }, 'bucket'),
    on('hers', where(s, 'kettle') === 'start' ? 'An electric kettle on a stool' : 'The base of the kettle, on a stool', { x: 616, y: 640, w: 86, h: 180 }, 'kettle'),
    on('hers', 'A shelf, high up on the wall', { x: 606, y: 326, w: 160, h: 118 }, 'shelf'),
    on('hers', has(s, 'hole') ? 'A tiny hole through the wall' : has(s, 'nail-in') ? 'The point of a nail, sticking out' : 'The bare wall', { x: 690, y: HOLE_Y - 42, w: 80, h: 84 }, 'point'),
    on('hers', 'Her knitting', { x: 420, y: 842, w: 130, h: 98 }, 'knitting'),
    ...(s.cat === 'hers' ? [on('hers', asleep(s) ? 'The cat, asleep' : 'The cat', around(409, 614, 130, 88), 'cat-hers')] : []),
    // His side
    on('his', has(s, 'hole') ? 'A tiny hole through the wall' : where(s, 'nail') === 'wall' ? 'A nail, standing in the wall' : has(s, 'nail-in') ? 'The head of a nail' : 'A pencil cross on the wall', { x: 830, y: HOLE_Y - 42, w: 96, h: 84 }, 'cross'),
    { label: 'A record player on a shelf, with two records', box: { x: 832, y: 336, w: 190, h: 108 }, look: 'records', side: 'his' },
    on('his', 'A mirror', { x: 1112, y: 300, w: 156, h: 216 }, 'mirror'),
    on('his', 'A picture, leaning against the wall', { x: 1294, y: 606, w: 160, h: 200 }, 'picture'),
    on('his', 'A toolbox', { x: 1190, y: 842, w: 150, h: 98 }, 'toolbox'),
    on('his', 'A high ledge over his front door', { x: 1404, y: 212, w: 176, h: 100 }, 'ledge'),
    ...(s.cat === 'his' ? [on('his', asleep(s) ? 'The cat, asleep' : 'The cat', around(1191, 614, 130, 88), 'cat-his')] : []),
    ...(lost ? [on('his', 'Something that rolled in under the wall', around(900, 872, 96, 84), 'fallen')] : []),
    // Looking closer
    ...(cloth
      ? [
          { ...on('hers', sheetPicture(s) ? 'The picture on the sheet' : 'The sheet', { ...SCREEN, y: SCREEN.y + 22, h: SCREEN.h - 22 }, sheetPicture(s) ? 'sheet-face' : 'sheet'), in: 'sheet' },
          { ...on('hers', 'The pegs: take the sheet down', { x: SCREEN.x - 6, y: 82, w: SCREEN.w + 12, h: 42 }, 'sheet'), in: 'sheet' },
          ...(sheetPicture(s) && where(s, 'ledge-knob') === 'start' ? [{ ...on('his', 'Something shining on the ledge, upside down', around(IN_PICTURE.x, IN_PICTURE.y, 54), 'in-sheet', true), in: 'sheet' }] : []),
        ]
      : []),
    { ...on('his', 'The record player', { x: 846, y: 340, w: 150, h: 72 }, 'player'), in: 'records' },
    { ...on('his', s.music === 'lullaby' ? '“Cradle Song” is on: take it off' : 'Play “Cradle Song”', { x: 846, y: 440, w: 78, h: 92 }, 'lullaby'), in: 'records' },
    { ...on('his', s.music === 'march' ? '“The Elephants’ March” is on: take it off' : 'Play “The Elephants’ March”', { x: 932, y: 440, w: 78, h: 92 }, 'march'), in: 'records' },
  ];
}

// ---- Both apartments ----

/** Flowered paper, the same on both sides once; only the colors have aged apart. */
function Paper({ id, hers }: { id: string; hers: boolean }) {
  const [base, stem, petal] = hers ? ['#BFD4CC', '#8FB0A4', '#E9B8AE'] : ['#E2CFA0', '#B8A066', '#D98A6A'];
  return (
    <defs>
      <pattern id={`${id}-paper`} patternUnits="userSpaceOnUse" width="70" height="78">
        <rect width="70" height="78" fill={base} />
        <path d="M35 76 Q26 56 35 40 M35 60 q-14 -2 -16 -14 q14 0 16 14 M35 66 q12 -4 14 -15 q-13 1 -14 15" fill={stem} stroke={stem} stroke-width="2.5" />
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="35" cy="22" rx="7" ry="11" fill={petal} transform={`rotate(${a} 35 32)`} />)}
        <circle cx="35" cy="32" r="5" fill="#F4E2A8" />
      </pattern>
    </defs>
  );
}

function FrontDoor({ her }: { her: boolean }) {
  return (
    <g transform={her ? undefined : `translate(${STAGE_W} 0) scale(-1 1)`}>
      <path d="M20 316 L102 348 V820 L20 872 Z" fill="#5A3A26" stroke={ink} stroke-width="4" />
      <path d="M28 334 L94 358 V811 L28 852 Z" fill={her ? '#6E8A5E' : '#B0453A'} stroke={ink} stroke-width="4" />
      <path d="M38 372 L84 386 V540 L38 544 Z M38 580 L84 572 V700 L38 716 Z" fill="none" stroke={ink} stroke-width="3" opacity="0.5" />
      <path d="M40 766 L80 748 V790 L40 814 Z" fill="#2A1A14" stroke="#C9A24A" stroke-width="5" />
      <circle cx="86" cy="612" r="6" fill="#E0B84E" stroke={ink} stroke-width="2.5" />
    </g>
  );
}

function Radiator({ s, x }: { s: NextDoorState; x: Side }) {
  const b = x === 'hers' ? RADIATOR : mirror(RADIATOR);
  const v = x === 'hers' ? VALVE.x : STAGE_W - VALVE.x;
  const isHot = hot(s, x);
  return (
    <g>
      <path d={`M${v} ${VALVE.y} V${FLOOR + 4} M${x === 'hers' ? b.x + b.w : b.x} ${VALVE.y} H${v}`} stroke={ink} stroke-width="18" fill="none" />
      <path d={`M${v} ${VALVE.y} V${FLOOR + 4} M${x === 'hers' ? b.x + b.w : b.x} ${VALVE.y} H${v}`} stroke={isHot ? '#E8845A' : '#8A9698'} stroke-width="11" fill="none" />
      {Array.from({ length: 5 }, (_, i) => <rect key={i} x={b.x + i * 26} y={b.y} width="24" height={b.h} rx="10" fill={isHot ? '#F0A078' : '#DADCD4'} stroke={ink} stroke-width="3" />)}
      {isHot && [0.2, 0.5, 0.8].map((f) => <path key={f} class="heat" d={`M${b.x + b.w * f} ${b.y - 10} q-10 -14 0 -26 q10 -12 0 -26`} fill="none" stroke="#E8704A" stroke-width="6" stroke-linecap="round" opacity="0.7" />)}
      <g class="knob" style={{ transform: `rotate(${s.valves[x] ? 0 : 90}deg)`, transformOrigin: `${v}px ${VALVE.y}px` }}>
        <circle cx={v} cy={VALVE.y} r="24" fill="#C2452E" stroke={ink} stroke-width="4" />
        <path d={`M${v} ${VALVE.y - 18} V${VALVE.y + 18}`} stroke="#F4ECD6" stroke-width="8" stroke-linecap="round" />
      </g>
    </g>
  );
}

function Lamp({ x, on }: { x: number; on: boolean }) {
  return (
    <g>
      <path d={`M${x} 56 V104`} stroke={ink} stroke-width="5" />
      <path d={`M${x - 40} 144 L${x - 20} 102 H${x + 20} L${x + 40} 144 Z`} fill={on ? '#FFE9A0' : '#B8AE90'} stroke={ink} stroke-width="4" />
      <circle cx={x} cy="147" r="11" fill={on ? '#FFF8D8' : '#8A8678'} stroke={ink} stroke-width="3" />
    </g>
  );
}

function CatHere({ s, x }: { s: NextDoorState; x: number }) {
  return (
    <g>
      <Cat pose={asleep(s) ? 'curled' : 'sitting'} x={x} y={654} s={asleep(s) ? 0.9 : 0.8} />
      {!asleep(s) && <path d={`M${x - 15} 620 q15 9 30 0`} fill="none" stroke="#C2452E" stroke-width="6" />}
      {catLoad(s) && <Knob x={asleep(s) ? x - 30 : x} y={asleep(s) ? 660 : 632} s={0.5} />}
      {asleep(s) && <path class="heat" d={`M${x + 34} 578 h16 l-16 18 h16 M${x + 58} 548 h12 l-12 14 h12`} fill="none" stroke={ink} stroke-width="4" />}
    </g>
  );
}

/** A room's end of the shelf bolt: the two shelves hang from the same wall. */
function Shelf({ x0, x1 }: { x0: number; x1: number }) {
  const inner = x0 < 800 ? x1 : x0;
  const d = x0 < 800 ? -1 : 1;
  return (
    <g>
      <path d={`M${inner} ${SHELF_Y + 46} L${inner + d * 52} ${SHELF_Y + 4} M${inner} ${SHELF_Y + 8} V${SHELF_Y + 50}`} stroke={ink} stroke-width="8" stroke-linecap="round" />
      <rect x={x0} y={SHELF_Y - 8} width={x1 - x0} height="16" fill="#9A6C3E" stroke={ink} stroke-width="4" />
    </g>
  );
}

function Hers({ s, id }: { s: NextDoorState; id: string }) {
  return (
    <g>
      <Paper id={`${id}-h`} hers />
      <rect x="20" y="50" width={WALL.l - 20} height={FLOOR - 50} fill={`url(#${id}-h-paper)`} />
      <rect x="20" y="780" width={WALL.l - 20} height="40" fill="#F0E8D4" stroke={ink} stroke-width="3" />
      <FrontDoor her />
      <Lamp x={560} on={s.power === 'hers'} />
      {/* The clothesline, across the far end */}
      <path d="M112 84 Q250 104 392 76" fill="none" stroke="#6E5E44" stroke-width="5" />
      <circle cx="112" cy="84" r="7" fill="#8A9698" stroke={ink} stroke-width="3" />
      <circle cx="392" cy="76" r="7" fill="#8A9698" stroke={ink} stroke-width="3" />
      {where(s, 'sheet') === 'line' && (
        <g>
          <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} fill="#FBFAF4" stroke={ink} stroke-width="3.5" />
          {!sheetPicture(s) && <path d={`M${SCREEN.x + 60} ${SCREEN.y + 12} q8 100 -4 200 M${SCREEN.x + 130} ${SCREEN.y + 12} q-8 100 4 200 M${SCREEN.x + 190} ${SCREEN.y + 12} q6 90 -2 200`} fill="none" stroke="#C9D1D6" stroke-width="5" />}
        </g>
      )}
      <Radiator s={s} x="hers" />
      {/* Laundry */}
      <path d="M122 736 H252 L238 820 H136 Z" fill="#D9B27A" stroke={ink} stroke-width="4" />
      <path d="M130 760 H246 M134 784 H242 M156 738 L162 818 M188 738 V818 M220 738 L212 818" stroke="#8A6238" stroke-width="4" />
      {where(s, 'sheet') === 'start' && <path d="M126 738 q6 -34 40 -26 q22 -18 46 2 q34 -6 36 24 Z" fill="#FBFAF4" stroke={ink} stroke-width="4" />}
      {/* Her shelf, on the wall between them */}
      <Shelf x0={614} x1={WALL.l} />
      {where(s, 'shelf-knob') === 'start' && <g class={playing(s) === 'lullaby' ? 'tremble' : undefined}><Knob x={636} y={SHELF_Y - 31} s={0.92} /></g>}
      <g class={playing(s) !== 'off' ? 'tremble' : undefined}>
        <path d={`M668 ${SHELF_Y - 8} v-34 q-12 -18 2 -32 l8 10 h12 l8 -8 q10 16 2 30 q12 10 10 34 Z`} fill="#F6F2E6" stroke={ink} stroke-width="3" />
        <path d={`M679 ${SHELF_Y - 56} v1 M693 ${SHELF_Y - 56} v1 M683 ${SHELF_Y - 47} h6`} stroke={ink} stroke-width="5" stroke-linecap="round" />
        <path d={`M732 ${SHELF_Y - 8} v-12 q-18 -10 -10 -28 q12 -12 22 -2 l16 -8 q-2 32 -22 38 v12 Z`} fill="#9CC8D8" stroke={ink} stroke-width="3" />
      </g>
      {/* Her kettle, close to the wall */}
      <path d="M626 740 L618 820 M692 740 L700 820 M622 786 H696" stroke="#5A3A22" stroke-width="10" />
      <rect x="612" y="726" width="94" height="18" rx="5" fill="#9A6C3E" stroke={ink} stroke-width="4" />
      <rect x="628" y="714" width="62" height="13" rx="4" fill="#3A4244" stroke={ink} stroke-width="3" />
      {where(s, 'kettle') === 'start' && <KettleArt x={659} y={714} s={0.92} full={has(s, 'full')} on={boiling(s)} />}
    </g>
  );
}

function His({ s, id }: { s: NextDoorState; id: string }) {
  const disc = s.music === 'lullaby' ? '#8AA6D9' : s.music === 'march' ? '#D97A4A' : null;
  const turning = playing(s) !== 'off';
  return (
    <g>
      <Paper id={`${id}-m`} hers={false} />
      <rect x={WALL.r} y="50" width={1580 - WALL.r} height={FLOOR - 50} fill={`url(#${id}-m-paper)`} />
      <rect x={WALL.r} y="780" width={1580 - WALL.r} height="40" fill="#F0E8D4" stroke={ink} stroke-width="3" />
      <FrontDoor her={false} />
      <Lamp x={1040} on={s.power === 'his'} />
      {/* The deep ledge over his front door: nobody can see onto it */}
      <path d="M1412 236 L1580 220 V300 L1412 288 Z" fill="#7A5230" stroke={ink} stroke-width="4" />
      <path d="M1412 236 L1580 220 V238 L1412 252 Z" fill="#A87A4C" stroke={ink} stroke-width="3" />
      {/* The mirror */}
      <rect x="1112" y="300" width="156" height="216" rx="14" fill="#7A5230" stroke={ink} stroke-width="4" />
      <rect x="1126" y="314" width="128" height="188" rx="6" fill={has(s, 'loose-his') ? '#E9EEF0' : '#B6CCD2'} stroke={ink} stroke-width="3" />
      {has(s, 'loose-his') ? (
        <g fill="none" stroke="#5E7A84" stroke-width="6" stroke-linecap="round">
          <path d="M1190 326 V490" />
          <path d="M1182 372 h16 v112 h-16 Z" fill="#C9D6DA" />
          {[[1150, 1], [1230, -1]].map(([x = 0, d = 1]) => <path key={x} d={`M${x} 384 a11 11 0 1 0 0.1 0 M${x} 406 V450 l-10 32 M${x} 450 l10 32 M${x} 420 L${x + d * 26} 428 M${x + d * 34} 422 a6 6 0 1 0 0.1 0`} />)}
          <path d="M1162 404 q14 -16 22 4 M1218 404 q-14 -16 -22 4" stroke-width="4" />
        </g>
      ) : (
        <path d="M1144 470 L1204 336 M1178 486 L1240 352" stroke="#fff" stroke-width="10" opacity="0.6" />
      )}
      <Radiator s={s} x="his" />
      {/* The picture he has never hung */}
      <g transform="rotate(-5 1374 800)">
        <rect x="1306" y="620" width="136" height="184" fill="url(#g-brass)" stroke={ink} stroke-width="5" />
        <rect x="1322" y="636" width="104" height="152" fill="#8FC0D8" stroke={ink} stroke-width="3" />
        <path d="M1322 740 Q1350 706 1378 736 T1426 724 V788 H1322 Z" fill="#6E9A5A" stroke={ink} stroke-width="3" />
        <circle cx="1398" cy="664" r="13" fill="#FFE08A" stroke={ink} stroke-width="3" />
      </g>
      {/* His shelf, on the wall between them, and the record player */}
      <Shelf x0={WALL.r} x1={1014} />
      <rect x="850" y="386" width="148" height="26" rx="4" fill="#C2554A" stroke={ink} stroke-width="4" />
      <ellipse cx="914" cy="384" rx="54" ry="12" fill="#2A2A30" stroke={ink} stroke-width="3" />
      {disc && (
        <g>
          <ellipse cx="914" cy="380" rx="52" ry="11" fill="#1A1A20" stroke="#4A4A54" stroke-width="3" />
          <ellipse cx="914" cy="380" rx="17" ry="4" fill={disc} />
          {turning && <path class="groove" d="M872 380 a42 9 0 0 1 26 -8 M956 380 a42 9 0 0 1 -26 8" fill="none" stroke="#9A9AA8" stroke-width="3" />}
        </g>
      )}
      <path d={disc ? 'M984 388 V360 L948 376' : 'M984 388 V360 L982 336'} fill="none" stroke="#8A9698" stroke-width="6" stroke-linecap="round" />
      {turning && [[880, 340], [930, 318], [974, 336]].map(([x = 0, y = 0], i) => <path key={x} class="note" style={{ animationDelay: `${i * -600}ms` }} d={`M${x} ${y} v-30 l14 6 M${x} ${y} a7 5 0 1 1 -1 -4`} fill={ink} stroke={ink} stroke-width="4" />)}
      {/* The two records, hanging in a rack under the shelf */}
      <path d="M838 434 H1014 M838 534 H1014" stroke={ink} stroke-width="5" />
      {s.music !== 'lullaby' && (
        <g>
          <rect x="848" y="444" width="74" height="84" fill="#5E7AB8" stroke={ink} stroke-width="3.5" />
          <path d="M874 502 a21 21 0 1 1 22 -31 a16 16 0 1 0 -22 31 Z" fill="#F4ECD6" />
          <path d="M902 462 l3 7 l7 1 l-5 5 l1 7 l-6 -4 l-6 4 l1 -7 l-5 -5 l7 -1 Z" fill="#F4ECD6" />
        </g>
      )}
      {s.music !== 'march' && (
        <g>
          <rect x="934" y="444" width="74" height="84" fill="#D97A4A" stroke={ink} stroke-width="3.5" />
          <path d="M945 508 v-20 q0 -19 21 -19 h18 q15 0 15 15 v16 q0 9 5 8 M949 508 h10 v-11 h15 v11 h10 v-19" fill="#8A9698" stroke={ink} stroke-width="3" />
          <circle cx="990" cy="482" r="2.5" fill={ink} />
        </g>
      )}
    </g>
  );
}

// ---- The wall between them ----

function Wall({ s, open }: { s: NextDoorState; open: boolean }) {
  const { l, r } = WALL;
  const strip = (x: Side) => {
    const her = x === 'hers';
    const at = her ? l : r;
    const d = her ? -1 : 1;
    if (open || has(s, `peeled-${x}`)) return null;
    const paper = her ? '#BFD4CC' : '#E2CFA0';
    const flower = her ? '#E9B8AE' : '#D98A6A';
    return has(s, `loose-${x}`) ? (
      <path d={`M${at} ${DOOR.top} q${d * 66} 20 ${d * 40} 96 q${d * 20} 70 ${d * -26} 110 q${d * 34} 60 ${d * -6} 118 H${at} Z`} fill={paper} stroke={ink} stroke-width="4" />
    ) : (
      <g>
        <rect x={her ? at - 13 : at} y={DOOR.top - 6} width="13" height={DOOR.bottom - DOOR.top + 10} fill={paper} stroke={ink} stroke-width="3" />
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={at + d * 6.5} cy={DOOR.top + 34 + i * 66} r="5" fill={flower} />)}
      </g>
    );
  };
  const knob = (x: Side) => {
    const her = x === 'hers';
    if (!has(s, `peeled-${x}`)) return null;
    const at = her ? l : r;
    const d = her ? -1 : 1;
    if (!knobOn(s, x)) return <circle cx={at + d * 2} cy={KNOB_Y} r="10" fill="#140C0A" stroke="#C9A24A" stroke-width="5" />;
    return (
      <g>
        <path d={`M${at} ${KNOB_Y} h${d * 24}`} stroke="#8A6424" stroke-width="15" />
        <g class="knob" style={{ transform: `rotate(${!her && heldRound(s) ? 110 : 0}deg)`, transformOrigin: `${at + d * 36}px ${KNOB_Y}px` }}>
          <Knob x={at + d * 36} y={KNOB_Y} s={0.95} />
        </g>
      </g>
    );
  };
  return (
    <g>
      {/* Brick, cut through */}
      <rect x={l} y="50" width={r - l} height={DOOR.top - 56} fill="#A85E48" stroke={ink} stroke-width="5" />
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${l} ${78 + i * 28} H${r} M${i % 2 ? l + 22 : l + 42} ${50 + i * 28} v28`} stroke="#7A3E30" stroke-width="3.5" />)}
      {/* The bolts the two shelves share */}
      <path d={`M${l - 6} ${SHELF_Y} H${r + 6}`} stroke={ink} stroke-width="14" />
      <path d={`M${l - 6} ${SHELF_Y} H${r + 6}`} stroke="#AEB6BC" stroke-width="7" />
      {/* The vent, straight through */}
      <rect x={l - 10} y={VENT_Y - 20} width={r - l + 20} height="40" fill="#1A1210" stroke="#C9A24A" stroke-width="6" />
      {!has(s, 'vent') && (
        <g>
          <path d={`M796 ${VENT_Y - 16} l12 6 l14 -8 l16 8 l14 -6 l4 14 l-6 14 l-16 -4 l-12 8 l-16 -6 l-12 4 Z`} fill="#E9E4D4" stroke={ink} stroke-width="3" />
          <path d={`M808 ${VENT_Y - 4} h30 M806 ${VENT_Y + 5} h36`} stroke="#8A8678" stroke-width="3" />
        </g>
      )}
      {/* The fuse box, one lever for two apartments */}
      <rect x={FUSE.x} y={FUSE.y} width={FUSE.w} height={FUSE.h} rx="7" fill="#5E6A6C" stroke={ink} stroke-width="5" />
      {(['hers', 'his'] as Side[]).map((x) => <circle key={x} cx={x === 'hers' ? FUSE.x + 18 : FUSE.x + FUSE.w - 18} cy={FUSE.y + 33} r="11" fill={s.power === x || open ? '#FFD84A' : '#2A3234'} stroke={ink} stroke-width="4" />)}
      <g class="knob" style={{ transform: `rotate(${s.power === 'hers' ? -38 : 38}deg)`, transformOrigin: `800px ${FUSE.y + 52}px` }}>
        <path d={`M800 ${FUSE.y + 52} V${FUSE.y + 10}`} stroke={ink} stroke-width="15" stroke-linecap="round" />
        <path d={`M800 ${FUSE.y + 50} V${FUSE.y + 12}`} stroke="#C2452E" stroke-width="9" stroke-linecap="round" />
      </g>
      {/* The nail, and what it leaves */}
      {has(s, 'hole') ? (
        <path d={`M${l} ${HOLE_Y} H${r}`} stroke={beam(s) ? '#FFF2B0' : '#140C0A'} stroke-width="6" />
      ) : has(s, 'nail-in') ? (
        <g>
          <path d={`M${r + 2} ${HOLE_Y - 4} H${l - 30} L${l - 48} ${HOLE_Y} L${l - 30} ${HOLE_Y + 4} H${r + 2} Z`} fill="#C9D1D6" stroke={ink} stroke-width="3" />
          <rect x={r} y={HOLE_Y - 13} width="9" height="26" rx="2" fill="#8A9698" stroke={ink} stroke-width="3" />
        </g>
      ) : where(s, 'nail') === 'wall' ? (
        <g>
          <path d={`M${r - 14} ${HOLE_Y} H${r + 78}`} stroke={ink} stroke-width="12" />
          <path d={`M${r - 14} ${HOLE_Y} H${r + 78}`} stroke="#C9D1D6" stroke-width="7" />
          <rect x={r + 76} y={HOLE_Y - 13} width="9" height="26" rx="2" fill="#8A9698" stroke={ink} stroke-width="3" />
        </g>
      ) : (
        <path d={`M${r + 8} ${HOLE_Y - 16} l20 32 M${r + 28} ${HOLE_Y - 16} l-20 32`} stroke={ink} stroke-width="6" stroke-linecap="round" />
      )}
      {/* The door, from the side; and the gap under it */}
      <rect x={l} y={DOOR.top - 12} width={r - l} height="18" fill="#5A3A22" stroke={ink} stroke-width="4" />
      {open ? (
        <rect x={l} y={DOOR.top + 6} width={r - l} height={FLOOR - DOOR.top - 6} fill="#FFE9B8" />
      ) : (
        <g>
          <rect x={l + 10} y={DOOR.top + 6} width={r - l - 20} height={DOOR.bottom - DOOR.top - 6} fill="#B98052" stroke={ink} stroke-width="4" />
          <path d={`M${l + 24} ${DOOR.top + 14} V${DOOR.bottom - 8} M${r - 24} ${DOOR.top + 14} V${DOOR.bottom - 8}`} stroke="#8A5A36" stroke-width="4" />
          <path d={`M${l} ${DOOR.bottom} H${r} V${FLOOR} H${l} Z`} fill="#140C0A" />
        </g>
      )}
      {strip('hers')}
      {strip('his')}
      {!open && knob('hers')}
      {!open && knob('his')}
      {/* The wool round his knob, and the hammer on the end of it */}
      {where(s, 'wool') === 'knob' && !open && (
        <g fill="none" stroke-linecap="round">
          {[-10, 0, 10].map((k) => <path key={k} d={`M${r + 18} ${KNOB_Y + k} q18 -8 36 0`} stroke="#C2554A" stroke-width="6" />)}
          <path d={`M${r + 56} ${KNOB_Y} V${heldRound(s) ? 730 : 712}`} stroke="#C2554A" stroke-width="6" />
          {heldRound(s) && (
            <g stroke={ink} stroke-width="3.5">
              <rect x={r + 50} y="728" width="12" height="62" rx="4" fill="#B98A54" />
              <path d={`M${r + 28} 786 h56 v22 h-56 Z`} fill="#8A9698" />
            </g>
          )}
        </g>
      )}
    </g>
  );
}

export function NextDoorScene({ s, id, finale }: ScenePicture<NextDoorState>) {
  const lost = fallen(s);
  const open = finale > 0;
  const dark = (side: Side) => ({ opacity: s.power === side || open ? 0 : 1 });
  const hotPipe = hot(s, 'hers') ? 'hers' : hot(s, 'his') ? 'his' : null;
  return (
    <g>
      {/* A wet night outside */}
      <rect width={STAGE_W} height={STAGE_H} fill="#26304A" />
      {Array.from({ length: 70 }, (_, i) => <path key={i} class="outside-rain" d={`M${(i * 173) % 1610} ${((i * 61) % 60) - 10} l-5 18`} stroke="#8AA0C8" stroke-width="2.5" opacity="0.7" />)}
      <path d="M4 50 L60 14 H1540 L1596 50 Z" fill="#7A3E34" stroke={ink} stroke-width="4" />
      <Hers s={s} id={id} />
      <His s={s} id={id} />
      {/* The floor, and the one pipe under it */}
      <path d={`M4 ${FLOOR} H1596 V950 H4 Z`} fill="#A8794C" stroke={ink} stroke-width="4" />
      {[0, 1, 2].map((i) => <path key={i} d={`M4 ${FLOOR + 34 + i * 34} H1596`} stroke="#7E5630" stroke-width="3.5" />)}
      {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${70 + i * 124} ${FLOOR + (i % 3) * 34} v34`} stroke="#7E5630" stroke-width="3" />)}
      <path d="M0 950 H1600 V1000 H0 Z" fill="#4A4440" stroke={ink} stroke-width="4" />
      <path d="M504 950 V974 H1096 V950" fill="none" stroke={ink} stroke-width="20" />
      <path d="M504 950 V974 H800" fill="none" stroke={hotPipe === 'hers' ? '#E8845A' : '#8A9698'} stroke-width="12" />
      <path d="M800 974 H1096 V950" fill="none" stroke={hotPipe === 'his' ? '#E8845A' : '#8A9698'} stroke-width="12" />
      <circle cx="800" cy="974" r="15" fill="#E8704A" stroke={ink} stroke-width="4" />
      {/* A drip, a bucket, the knitting, the toolbox */}
      <path class="drip" d="M317 60 q-7 13 0 14 q7 -1 0 -14" fill="#6EA4CC" stroke={ink} stroke-width="1.5" />
      <path d="M270 852 H364 L352 934 H282 Z" fill="#8A9698" stroke={ink} stroke-width="4" />
      <ellipse cx="317" cy="852" rx="47" ry="11" fill="#6EA4CC" stroke={ink} stroke-width="4" />
      <path d="M430 876 H540 L528 938 H442 Z" fill="#B98A54" stroke={ink} stroke-width="4" />
      <path d="M436 896 H534 M439 916 H531" stroke="#7A5230" stroke-width="4" />
      <path d="M462 876 L444 828 M510 876 L536 826" stroke="#AEB6BC" stroke-width="8" stroke-linecap="round" />
      <path d="M470 876 q4 -24 34 -18 l10 18 Z" fill="#E8B84A" stroke={ink} stroke-width="3.5" />
      {where(s, 'wool') === 'start' && <WoolBall x={488} y={862} s={0.95} />}
      <path d="M1200 876 H1330 V938 H1200 Z" fill="#B0453A" stroke={ink} stroke-width="4" />
      <path d="M1194 862 H1336 V880 H1194 Z M1242 862 q0 -20 22 -20 q24 0 24 20" fill="#C9584A" stroke={ink} stroke-width="4" />
      {where(s, 'hammer') === 'start' && <path d="M1308 862 l10 -42 m-18 -6 l34 9" stroke="#8A9698" stroke-width="10" stroke-linecap="round" />}
      {/* The two of them */}
      {!open && <Neighbor who="her" x={576} y={FLOOR - 2} s={1.0} face={1} />}
      {!open && <Neighbor who="him" x={1024} y={FLOOR - 2} s={1.0} face={-1} />}
      {s.cat === 'hers' && !open && <CatHere s={s} x={409} />}
      {s.cat === 'his' && !open && <CatHere s={s} x={1191} />}
      <Wall s={s} open={open} />
      {lost && <g class="rolled">{lost === 'wool' ? <WoolBall x={900} y={872} /> : <Knob x={900} y={872} ribbon={lost === 'ledge-knob'} />}</g>}
      <path d="M4 50 H20 V950 H4 Z M1580 50 H1596 V950 H1580 Z M4 46 H1596 V56 H4 Z" fill="#7A6E66" stroke={ink} stroke-width="3" />
      {/* Whoever has no light */}
      <rect class="dark-side" x="20" y="56" width="780" height="894" fill="#7F8BC0" style={dark('hers')} />
      <rect class="dark-side" x="800" y="56" width="780" height="894" fill="#7F8BC0" style={dark('his')} />
      {open && (
        <g>
          <Neighbor who="her" x={finale > 1 ? 706 : 640} y={872} s={1.1} face={1} reaching={finale > 1} />
          <Neighbor who="him" x={finale > 1 ? 912 : 960} y={872} s={1.1} face={-1} reaching={finale > 1} />
          <Cat pose="sitting" x={808} y={finale > 1 ? 896 : 816} s={0.85} />
        </g>
      )}
    </g>
  );
}

/** What shines, over the dark: the lamps, the light through the hole and where it lands; and steam. */
export function NextDoorGlow({ s, finale }: ScenePicture<NextDoorState>) {
  const puffs = (b: Box, n: number) =>
    Array.from({ length: n }, (_, i) => <circle key={i} class="steam" style={{ animationDelay: `${i * -430}ms` }} cx={b.x + b.w * ((i * 0.754877666) % 1)} cy={b.y + b.h * ((i * 0.569840291) % 1)} r={64 + (i % 4) * 20} fill="url(#puff)" />);
  const lamp = (x: number) => (
    <g fill="#FFE9A0">
      <path d={`M${x - 40} 146 H${x + 40} L${x + 190} 560 H${x - 190} Z`} opacity="0.1" />
      <circle cx={x} cy="146" r="90" opacity="0.2" />
      <circle cx={x} cy="148" r="34" opacity="0.5" />
    </g>
  );
  if (finale) return <g>{lamp(560)}{lamp(1040)}</g>;
  const b = SCREEN;
  return (
    <g>
      <defs>
        <radialGradient id="puff">
          <stop offset="0" stop-color="#FFFFFF" />
          <stop offset="1" stop-color="#FFFFFF" stop-opacity="0" />
        </radialGradient>
        <filter id="blur" x="-0.1" y="-0.1" width="1.2" height="1.2">
          <feGaussianBlur stdDeviation="34" />
        </filter>
      </defs>
      {lamp(s.power === 'hers' ? 560 : 1040)}
      {beam(s) && (
        <g>
          {/* From his lamp, through the hole, spreading across her room */}
          <path d={`M1030 160 L${WALL.r} ${HOLE_Y - 3} V${HOLE_Y + 3} L1040 176 Z`} fill="#FFF2B0" opacity="0.5" />
          <path d={`M${WALL.l} ${HOLE_Y} L${b.x + b.w} ${b.y} H${b.x} V${b.y + b.h} H${b.x + b.w} Z`} fill="#FFF2B0" opacity="0.22" />
          <path d={`M${WALL.l - 4} ${HOLE_Y} H${WALL.r + 4}`} stroke="#FFF8D0" stroke-width="7" stroke-linecap="round" />
          <circle cx={WALL.l} cy={HOLE_Y} r="13" fill="#FFF8D0" opacity="0.8" />
          {sheetPicture(s) ? (
            <g>
              <rect x={b.x + 2} y={b.y + 2} width={b.w - 4} height={b.h - 4} fill="#FFFDF0" />
              <svg x={b.x + 4} y={b.y + 4} width={b.w - 8} height={b.h - 8} viewBox="0 0 800 800">
                <HisRoomUpsideDown knob={where(s, 'ledge-knob') === 'start'} />
              </svg>
              {[b.x + 14, b.x + b.w / 2, b.x + b.w - 14].map((x) => <rect key={x} x={x - 5} y={b.y - 16} width="10" height="28" rx="3" fill="#A88048" stroke={ink} stroke-width="2.5" />)}
            </g>
          ) : (
            <svg x={b.x} y={b.y} width={b.w} height={b.h} viewBox="0 0 800 800" opacity="0.55">
              <g filter="url(#blur)"><HisRoomUpsideDown knob={where(s, 'ledge-knob') === 'start'} /></g>
            </svg>
          )}
        </g>
      )}
      {!beam(s) && where(s, 'sheet') === 'line' && [b.x + 14, b.x + b.w / 2, b.x + b.w - 14].map((x) => <rect key={x} x={x - 5} y={b.y - 16} width="10" height="28" rx="3" fill="#D9A45A" stroke={ink} stroke-width="2.5" />)}
      {boiling(s) && <g>{puffs({ x: 610, y: 90, w: 140, h: 560 }, 16)}</g>}
      {boiling(s) && has(s, 'vent') && <g>{puffs({ x: 860, y: 90, w: 150, h: 560 }, 14)}</g>}
      {/* A loud record goes through the wall */}
      {playing(s) === 'march' && [0, 1, 2].map((i) => <path key={i} class="thump" style={{ animationDelay: `${i * 180}ms` }} d={`M${744 - i * 44} ${SHELF_Y - 76} q-26 70 0 140`} fill="none" stroke="#C2452E" stroke-width="8" stroke-linecap="round" />)}
    </g>
  );
}
