// The darkroom itself: three trays, the shelf over them, the enlarger, and the
// lines where pictures hang to dry.

import { Backdrop } from '../ui/Backdrop';
import { WALKWAY_DOOR } from '../ui/glitchArt';
import { Doorway } from '../ui/ObjectArt';
import type { ScenePlace } from '../ui/SceneGame';
import type { Box } from '../ui/Systems';
import { FLOOR_Y, STAGE_H, STAGE_W } from '../ui/theme';
import { developerReady, has, inEnlarger, where, type DarkroomState, type Spot } from './rules';
import { around, SwitchArt, switchPlace } from './shop';
import { BreakfastPicture, DogPicture, FrecklesPicture, ink, LensArt, TrailPicture, WallPicture, WritingPicture } from './things';

const BENCH = 590;
const SHELF = 430;
const ENLARGER = { x: 868, lens: 424, carrier: 342 };
const SWITCH = { x: 1498, y: 660 };
const print = (i: number): Box => ({ x: 1034 + (i % 3) * 172, y: 124 + Math.floor(i / 3) * 218, w: 146, h: 176 });

export const LAB_LOOKS = {
  prints: { room: 'dark' as const, camera: { x: 918, y: 92, w: 682, h: 426 }, spot: 'prints' as const, plain: 'Pictures, pegged up to dry.' },
  enlarger: { room: 'dark' as const, camera: { x: 628, y: 278, w: 528, h: 330 }, spot: 'easel' as const, plain: 'The enlarger.' },
};

const HANGING: { spot: Spot; label: string; there: (s: DarkroomState) => boolean }[] = [
  { spot: 'print-dog', label: 'A picture of a girl and a smear', there: () => true },
  { spot: 'print-freckles', label: 'One man, twice', there: () => true },
  { spot: 'print-breakfast', label: 'A brown picture of him', there: () => true },
  { spot: 'print-trail', label: 'One long line of light', there: (s) => has(s, 'saw-trail') },
  { spot: 'print-writing', label: 'A drawing of floorboards', there: (s) => has(s, 'saw-writing') },
  { spot: 'print-photo', label: 'The two of them', there: (s) => has(s, 'photo') },
];

export function labPlaces(s: DarkroomState): ScenePlace[] {
  return [
    { label: 'Doorway to the studio', box: { x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }, move: { type: 'go', to: 'studio' } },
    { label: 'Three trays in a row', box: { x: 206, y: 534, w: 530, h: 130 }, spot: 'trays' },
    { label: 'A big brown bottle', box: { x: 204, y: 296, w: 84, h: 132 }, spot: 'developer' },
    { label: where(s, 'soda') === 'start' ? 'A tin with a spoon on it' : 'An empty place on the shelf', box: { x: 300, y: 318, w: 94, h: 110 }, spot: 'soda' },
    { label: 'A box of glass plates', box: { x: 408, y: 326, w: 136, h: 102 }, spot: 'plates' },
    { label: 'A box of photo paper', box: { x: 560, y: 326, w: 152, h: 102 }, spot: 'paper' },
    { label: 'The enlarger', box: { x: 752, y: 250, w: 232, h: 340 }, look: 'enlarger' },
    { label: 'Pictures on a drying line', box: { x: 1020, y: 92, w: 530, h: s.flags.some((f) => f.startsWith('saw-') || f === 'photo') ? 440 : 224 }, look: 'prints' },
    { label: where(s, 'knife') === 'start' ? 'A thin flat knife on the retouching table' : 'The retouching table', box: { x: 1080, y: 560, w: 290, h: 130 }, spot: 'knife' },
    switchPlace(s, SWITCH.x, SWITCH.y),
    // Looking closer
    ...HANGING.flatMap((p, i): ScenePlace[] => (p.there(s) ? [{ in: 'prints', label: p.label, box: print(i), spot: p.spot }] : [])),
    { in: 'enlarger', label: 'The enlarger', box: { x: ENLARGER.x - 60, y: 280, w: 120, h: 40 }, spot: 'enlarger' },
    { in: 'enlarger', label: 'The slot for negatives', box: around(ENLARGER.x, ENLARGER.carrier + 6, 190, 52), spot: 'carrier' },
    { in: 'enlarger', label: where(s, 'lens') === 'enlarger' ? 'The lens, in the enlarger' : 'A hole where a lens should be', box: around(ENLARGER.x, ENLARGER.lens, 84), round: true, spot: 'enlarger-lens' },
    { in: 'enlarger', label: 'The white board underneath', box: { x: ENLARGER.x - 106, y: 520, w: 212, h: 70 }, spot: 'easel' },
  ];
}

export function Lab({ s, id }: { s: DarkroomState; id: string }) {
  const glass = inEnlarger(s);
  const lens = where(s, 'lens') === 'enlarger';
  const e = ENLARGER;
  const pictures = [<DogPicture key="d" />, <FrecklesPicture key="f" />, <BreakfastPicture key="b" />, <TrailPicture key="t" />, <WritingPicture key="w" />];
  const liquid = has(s, 'tray-coffee') ? (developerReady(s) ? '#5A3418' : '#3E2412') : null;
  return (
    <g>
      <Backdrop id={id} scheme={2} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }} open right={false} />
      {/* The safelight */}
      <path d="M560 0 V84" stroke={ink} stroke-width="6" />
      <path d="M524 128 L540 84 H580 L596 128 Z" fill="#3A3E42" stroke={ink} stroke-width="4" />
      <circle cx="560" cy="134" r="18" fill={s.light === 'red' ? '#FF6A4A' : '#8A2A1E'} stroke={ink} stroke-width="4" />

      {/* The shelf */}
      <path d="M230 432 v34 l-24 -34 M690 432 v34 l24 -34" fill="#6A4426" stroke={ink} stroke-width="4" />
      <rect x="192" y={SHELF - 2} width="536" height="16" fill="#9A6C3E" stroke={ink} stroke-width="4" />
      <g stroke={ink} stroke-width="3.5" stroke-linejoin="round">
        <path d="M212 428 V350 Q212 334 230 330 V306 H262 V330 Q280 334 280 350 V428 Z" fill="#8A5A2E" opacity="0.9" />
        <rect x="232" y="296" width="28" height="13" rx="3" fill="#2A1C12" />
        <rect x="216" y="362" width="60" height="38" fill="#F4ECD6" />
        <path d="M222 374 h48 M222 386 h34" stroke-width="4" />
        {where(s, 'soda') === 'start' && (
          <g>
            <rect x="312" y="342" width="68" height="86" fill="#7AA8B8" />
            <rect x="307" y="330" width="78" height="16" rx="4" fill="#DCE2E4" />
            <rect x="321" y="366" width="50" height="38" fill="#F4ECD6" />
            <path d="M328 378 h36 M328 390 h26" />
            <path d="M338 326 h40 q12 -8 20 2 q-8 10 -20 4" fill="#C9D1D6" />
          </g>
        )}
        <rect x="416" y="346" width="122" height="82" fill="#3E5A4A" />
        <path d="M410 346 H544 V366 H410 Z" fill="#4E6E5A" />
        <rect x="436" y="376" width="82" height="40" fill="#F4ECD6" />
        <rect x="568" y="352" width="138" height="76" fill="#D9A23A" />
        <path d="M562 352 H712 V370 H562 Z" fill="#E6B44E" />
        <rect x="588" y="380" width="98" height="38" fill="#F4ECD6" />
      </g>
      <text x="477" y="403" text-anchor="middle" font-size="22" font-weight="700" fill={ink}>GLASS</text>
      <text x="637" y="406" text-anchor="middle" font-size="22" font-weight="700" fill={ink}>PAPER</text>

      {/* The bench and its trays */}
      <ellipse cx="590" cy={FLOOR_Y + 8} rx="420" ry="12" fill="#000" opacity="0.25" />
      <path d="M208 612 V820 M972 612 V820 M590 612 V820" stroke="#4A2C18" stroke-width="22" />
      <rect x="196" y="700" width="790" height="18" fill="#6A4426" stroke={ink} stroke-width="3.5" />
      <rect x="180" y={BENCH} width="822" height="28" rx="4" fill="#8A5E38" stroke={ink} stroke-width="4" />
      {[0, 1, 2].map((i) => {
        const x = 216 + i * 176;
        return (
          <g key={i} stroke={ink} stroke-width="4" stroke-linejoin="round">
            <path d={`M${x} 548 H${x + 158} L${x + 146} 592 H${x + 12} Z`} fill={['#E9E2D2', '#D3DCE0', '#E0D6C8'][i]} />
            <ellipse cx={x + 79} cy="549" rx="76" ry="13" fill={i === 0 ? (liquid ?? '#C4B79C') : i === 1 ? '#A9C4CE' : '#C8D2C4'} />
            {i === 0 && !liquid && <path d={`M${x + 44} 549 a34 7 0 1 0 68 0 a34 7 0 1 0 -68 0`} fill="none" stroke="#6A4018" stroke-width="5" opacity="0.75" />}
            {i === 0 && has(s, 'tray-soda') && !liquid && <path d={`M${x + 50} 550 q28 -14 58 0 Z`} fill="#fff" />}
            {i === 0 && developerReady(s) && [40, 74, 110].map((k) => <circle key={k} cx={x + k} cy="547" r="4" fill="#C9A878" stroke="none" />)}
            <rect x={x + 60} y="566" width="38" height="20" fill="#F6F0DE" stroke-width="2.5" />
            <text x={x + 79} y="583" text-anchor="middle" font-size="18" font-weight="700" fill={ink} stroke="none">{i + 1}</text>
          </g>
        );
      })}

      {/* The enlarger */}
      <g stroke={ink} stroke-width="4" stroke-linejoin="round">
        <path d="M954 586 V270" stroke-width="22" />
        <path d="M954 586 V272" stroke="#8A9698" stroke-width="13" />
        <path d={`M${e.x} 356 H954`} stroke-width="24" />
        <path d={`M${e.x} 356 H954`} stroke="#8A9698" stroke-width="14" />
        <path d={`M${e.x - 46} 336 L${e.x - 36} 280 Q${e.x} 250 ${e.x + 36} 280 L${e.x + 46} 336 Z`} fill="#4E585C" />
        <rect x={e.x - 66} y={e.carrier - 10} width="132" height="28" fill="#2E3438" />
        {glass.map((t, i) => <rect key={t} x={e.x - 92 + i * 10} y={e.carrier - 5 + i * 9} width="150" height="7" fill="#B9C9CC" stroke-width="2" />)}
        <path d={`M${e.x - 46} 362 H${e.x + 46} L${e.x + 26} 404 H${e.x - 26} Z`} fill="#4A2A2E" />
        {lens ? <LensArt x={e.x} y={e.lens} s={0.82} /> : <ellipse cx={e.x} cy={e.lens - 14} rx="27" ry="11" fill="#120A06" stroke="#C9A24A" stroke-width="5" />}
        <path d={`M${e.x - 100} 584 L${e.x - 80} 552 H${e.x + 74} L${e.x + 92} 584 Z`} fill="#FBF8EE" />
      </g>
      {lens && glass.length > 0 && s.light !== 'white' && (
        <g>
          <path d={`M${e.x - 14} ${e.lens + 18} L${e.x - 74} 556 H${e.x + 68} L${e.x + 14} ${e.lens + 18} Z`} fill="#fff" opacity="0.4" />
          <svg x={e.x - 72} y="553" width="140" height="30" viewBox="0 0 600 600" preserveAspectRatio="none">
            <WallPicture whose={glass.length === 2 ? 'both' : glass[0] === 'neg-her' ? 'her' : 'him'} />
          </svg>
        </g>
      )}

      {/* The drying lines */}
      {[0, 1].map((r) => <path key={r} d={`M1010 ${106 + r * 218} Q1280 ${124 + r * 218} 1570 ${104 + r * 218}`} fill="none" stroke="#8A7A5E" stroke-width="5" />)}
      {HANGING.map((p, i) => {
        if (!p.there(s)) return null;
        const b = print(i);
        return (
          <g key={p.spot} transform={`rotate(${[-2, 1.5, -1, 2, -1.5, 0][i]} ${b.x + b.w / 2} ${b.y})`}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#FBF8EE" stroke={ink} stroke-width="3" />
            {i < 5 ? (
              <svg x={b.x + 7} y={b.y + 7} width={b.w - 14} height={b.h - 14} viewBox="0 0 200 240" preserveAspectRatio="xMidYMid slice">{pictures[i]}</svg>
            ) : (
              <svg x={b.x + 7} y={b.y + 7} width={b.w - 14} height={b.h - 14} viewBox="50 0 500 600" preserveAspectRatio="xMidYMid slice"><WallPicture whose="both" /></svg>
            )}
            {[24, b.w - 24].map((k) => <rect key={k} x={b.x + k - 5} y={b.y - 15} width="10" height="27" rx="3" fill="#D9A45A" stroke={ink} stroke-width="2.5" />)}
          </g>
        );
      })}

      {/* The retouching table */}
      <ellipse cx="1226" cy={FLOOR_Y + 8} rx="170" ry="10" fill="#000" opacity="0.25" />
      <path d="M1086 690 V820 M1366 690 V820" stroke="#4A2C18" stroke-width="17" />
      <path d="M1064 690 L1100 656 H1352 L1390 690 Z" fill="#A87A4C" stroke={ink} stroke-width="4" stroke-linejoin="round" />
      <rect x="1064" y="688" width="326" height="20" fill="#8A5E38" stroke={ink} stroke-width="4" />
      <path d="M1304 664 V630 H1336 V664 Z" fill="#3E5A7A" stroke={ink} stroke-width="3.5" />
      <path d="M1312 632 L1300 586 M1320 632 V576 M1328 632 L1346 590" stroke="#B98A54" stroke-width="6" stroke-linecap="round" />
      <path d="M1250 676 h30 v-14 h-30 Z" fill="#1E1A2A" stroke={ink} stroke-width="3" />
      {where(s, 'knife') === 'start' && (
        <g stroke={ink} stroke-width="3">
          <path d="M1120 670 h44 v11 h-44 Z" fill="#6A4426" />
          <path d="M1164 669 h54 q12 4 8 12 h-62 Z" fill="#DCE2E4" />
        </g>
      )}
      <SwitchArt s={s} x={SWITCH.x} y={SWITCH.y} />
    </g>
  );
}
