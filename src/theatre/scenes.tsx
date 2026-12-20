// The rooms of the Last Act: the seats, the wings, the dressing room, the
// cellar under the stage, and the stage itself with each of its places. The
// art is only drawn from the state; `placesIn` lists every spot to click, from
// the same numbers.

import { Backdrop } from '../ui/Backdrop';
import { WALKWAY_DOOR } from '../ui/glitchArt';
import { Doorway } from '../ui/ObjectArt';
import type { ScenePicture, ScenePlace } from '../ui/SceneGame';
import type { Box } from '../ui/Systems';
import { FLOOR_Y, STAGE_H, STAGE_W } from '../ui/theme';
import { beam, boxLit, has, lampLit, onMark, where, type Mark, type RoomId, type Spot, type TheatreState } from './rules';
import { AcornShape, GrooveWheel, HeartShape, ink, JarShape, OarShape, Puppet, SandbagShape, StandMirror, Vine, WeatherArt } from './things';

const MARK_X: Record<Mark, number> = { L: 400, C: 800, R: 1200 };
const MARK_Y = 890;
const ROPES = [{ x: 250, tag: 'anchor' }, { x: 350, tag: 'leaf' }, { x: 450, tag: 'chimney' }] as const;
const PULLEY_Y = 270;
const LENS = { x: 1300, y: 196 };
const WINDOW = { x: 1140, y: 220, w: 130, h: 170 };
const NEST = { x: 400, y: 176 };
const OPENING: Box = { x: 400, y: 196, w: 800, h: 500 };
const ROYAL = { x: 1285, y: 270, w: 220, h: 190 };
const HE = { x: 560, y: 900 };
const SHE = { x: 665, y: 900 };

const around = (x: number, y: number, w: number, h = w): Box => ({ x: x - w / 2, y: y - h / 2, w, h });

export const LOOKS: Record<string, { room: RoomId; camera: Box; spot: Spot; plain: string }> = {
  box: { room: 'seats', camera: { x: 1152, y: 200, w: 448, h: 280 }, spot: 'box', plain: 'The light from the stage is shining straight into the box. There is something on the front seat.' },
  ropes: { room: 'wings', camera: { x: 0, y: 190, w: 880, h: 550 }, spot: 'ropes', plain: 'Three ropes.' },
  machines: { room: 'wings', camera: { x: 280, y: 290, w: 928, h: 580 }, spot: 'machines', plain: 'The weather.' },
  table: { room: 'dressing', camera: { x: 460, y: 370, w: 680, h: 425 }, spot: 'table', plain: 'A dressing table.' },
  sailor: { room: 'stage', camera: { x: 80, y: 470, w: 640, h: 400 }, spot: 'sailor', plain: 'A boat, pulled up on the sand.' },
  lighthouse: { room: 'stage', camera: { x: 480, y: 110, w: 1120, h: 700 }, spot: 'lighthouse', plain: 'The lighthouse.' },
  lady: { room: 'stage', camera: { x: 945, y: 150, w: 520, h: 325 }, spot: 'lady', plain: 'An attic window.' },
};

const go = (to: RoomId) => ({ type: 'go', to });

export function placesIn(s: TheatreState): ScenePlace[] {
  switch (s.room) {
    case 'seats':
      return [
        { label: 'Rows of red seats', box: { x: 0, y: 760, w: STAGE_W, h: 240 }, spot: 'rows' },
        { label: 'A chandelier', box: around(190, 130, 220, 230), spot: 'chandelier' },
        { label: 'The stage', box: { x: OPENING.x, y: OPENING.y, w: OPENING.w, h: OPENING.h + 50 }, move: go('stage') },
        { label: 'A little box beside the stage', box: { x: ROYAL.x - 20, y: ROYAL.y - 20, w: ROYAL.w + 40, h: ROYAL.h + 70 }, look: 'box' },
        { in: 'box', label: 'The front seat of the box', box: { x: ROYAL.x, y: ROYAL.y, w: ROYAL.w, h: ROYAL.h }, spot: 'box' },
      ];
    case 'wings': {
      const rope = (i: number, spot: Spot, label: string): ScenePlace => ({ in: 'ropes', label, box: { x: ROPES[i]!.x - 46, y: 220, w: 92, h: 500 }, spot });
      return [
        { label: 'The stage', box: { x: 1420, y: 200, w: 180, h: 640 }, move: go('stage') },
        { label: 'A door with a star on it', box: { x: 1000, y: 500, w: 130, h: 320 }, move: go('dressing') },
        { label: 'Steps down under the stage', box: { x: 190, y: 842, w: 260, h: 120 }, move: go('below') },
        { label: 'The stage door, with four small lamps over it', box: { x: 28, y: 400, w: 150, h: 420 }, spot: 'stage-door' },
        { label: 'Three ropes', box: { x: 200, y: 230, w: 300, h: 500 }, look: 'ropes' },
        { label: 'The weather machines', box: { x: 540, y: 330, w: 420, h: 490 }, look: 'machines' },
        { label: s.night ? 'An arc lamp with blue silk over it' : 'An arc lamp', box: { x: 1150, y: 430, w: 120, h: 390 }, spot: 'arc-lamp' },
        { label: 'The script, on a stand', box: { x: 1285, y: 530, w: 110, h: 160 }, spot: 'script' },
        { label: where(s, 'pot') === 'start' ? 'A flower pot on a stool' : 'An empty stool', box: { x: 1285, y: 700, w: 110, h: 130 }, spot: 'pot' },
        rope(0, 'rope-harbor', 'The rope with the anchor'),
        rope(1, 'rope-forest', 'The rope with the leaf'),
        rope(2, 'rope-roofs', 'The rope with the chimney'),
        { in: 'machines', label: 'The snow cradle', box: { x: 560, y: 330, w: 390, h: 130 }, spot: 'snow' },
        { in: 'machines', label: 'The canvas wind drum', box: { x: 545, y: 560, w: 180, h: 260 }, spot: 'wind' },
        { in: 'machines', label: 'The long rain drum', box: { x: 740, y: 560, w: 230, h: 260 }, spot: 'rain' },
      ];
    }
    case 'dressing':
      return [
        { label: 'The door to the wings', box: { x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }, move: go('wings') },
        { label: 'A costume trunk', box: { x: 190, y: 660, w: 270, h: 170 }, spot: 'trunk' },
        { label: 'A dressing table', box: { x: 540, y: 260, w: 520, h: 560 }, look: 'table' },
        { label: 'Two costumes on a rail', box: { x: 1120, y: 300, w: 420, h: 530 }, spot: 'costumes' },
        ...(where(s, 'jar') === 'start' ? [{ in: 'table', label: 'A jar of cold cream', box: around(632, 610, 90, 100), spot: 'jar' }] : []),
        ...(where(s, 'mirror') === 'start' ? [{ in: 'table', label: 'A small mirror on a stand', box: around(780, 580, 120, 150), spot: 'mirror' }] : []),
        { in: 'table', label: 'A snow globe', box: around(950, 576, 140, 170), spot: 'globe' },
      ];
    case 'below': {
      const fallen = (['lamp-heart', 'mirror', 'pot'] as const).some((t) => where(s, t) === 'fallen');
      return [
        { label: 'The steps up to the wings', box: { x: 1330, y: 180, w: 200, h: 650 }, move: go('wings') },
        { label: 'The scene painter’s card, on the wall', box: { x: 190, y: 330, w: 170, h: 130 }, spot: 'paints' },
        { label: where(s, 'brush') === 'start' ? 'Pots of paint, and a wet brush' : 'Pots of paint', box: { x: 130, y: 520, w: 330, h: 300 }, spot: 'brush' },
        { label: 'An iron wheel on a post', box: { x: 1060, y: 430, w: 170, h: 390 }, spot: 'trap-bolt' },
        { label: 'A heap on an old mattress', box: { x: 560, y: 690, w: 480, h: 190 }, spot: 'heap' },
        ...(fallen ? [{ label: 'Something in the heap', box: around(800, 735, 150, 120), spot: 'fallen' }] : []),
      ];
    }
    case 'stage':
      return onStage(s);
  }
}

function onStage(s: TheatreState): ScenePlace[] {
  const marks = (['L', 'C', 'R'] as Mark[])
    // On the rooftops the chimney stands on the middle cross, unless something is in front of it.
    .filter((m) => !(m === 'C' && s.drop === 'roofs'))
    .map((m): ScenePlace => {
      const there = onMark(s, m);
      const tall = there === 'pot' && s.grown;
      const name = { L: 'left', C: 'middle', R: 'right' }[m];
      return { label: there === 'pot' ? (tall ? `A paper vine, on the ${name} cross` : `A flower pot, on the ${name} cross`) : there === 'mirror' ? `The mirror, on the ${name} cross` : `A cross of tape, ${name === 'middle' ? 'in the middle' : `on the ${name}`}`, box: there ? { x: MARK_X[m] - 55, y: tall ? 640 : 770, w: 110, h: tall ? 270 : 140 } : around(MARK_X[m], MARK_Y, 150, 90), spot: `mark-${m}` };
    });
  const ways: ScenePlace[] = [
    { label: 'The gap between the curtains, to the wings', box: { x: 0, y: 120, w: 100, h: 780 }, move: go('wings') },
    { label: 'Over the footlights, to the seats', box: { x: 100, y: 944, w: 1400, h: 56 }, move: go('seats') },
  ];
  const company: ScenePlace[] = has(s, 'he-free') ? [{ label: has(s, 'she-free') ? 'The two of them' : 'The sailor', box: { x: HE.x - 46, y: 650, w: has(s, 'she-free') ? 200 : 95, h: 255 }, spot: 'company' }] : [];
  if (s.drop === 'none') return [{ label: 'The back wall of the theatre', box: { x: 100, y: 0, w: 1400, h: 780 }, spot: 'back-wall' }, ...marks, ...company, ...ways];
  if (s.drop === 'harbor')
    return [
      { label: 'The sea', box: { x: 100, y: 430, w: 1400, h: 170 }, spot: 'sea' },
      { label: 'The sand', box: { x: 100, y: 612, w: 1400, h: 332 }, spot: 'beach' },
      { label: has(s, 'he-free') ? 'A boat on the sand' : 'A sailor beside a boat', box: { x: 170, y: 500, w: 330, h: 300 }, look: 'sailor' },
      ...(where(s, 'oar') === 'start' ? [{ label: 'An oar, stuck in the sand', box: { x: 600, y: 520, w: 90, h: 300 }, spot: 'oar' }] : []),
      { label: 'A lighthouse', box: { x: 1180, y: 110, w: 240, h: 660 }, look: 'lighthouse' },
      ...marks,
      ...company,
      ...ways,
      ...(has(s, 'he-free') ? [] : [{ in: 'sailor', label: 'The wooden sailor', box: { x: 270, y: 520, w: 170, h: 270 }, spot: 'sailor' }]),
      { in: 'lighthouse', label: 'The lighthouse', box: { x: 1200, y: 250, w: 200, h: 360 }, spot: 'lighthouse' },
      { in: 'lighthouse', label: 'The lighthouse door', box: { x: 1252, y: 620, w: 96, h: 150 }, spot: 'door' },
      ...(has(s, 'handle') ? [{ in: 'lighthouse', label: lampLit(s) ? 'The lamp of the lighthouse, burning' : 'The lamp of the lighthouse', box: around(LENS.x, LENS.y, 170, 130), spot: 'lens' }] : []),
      ...(has(s, 'handle') && where(s, 'wheel') === 'start' ? [{ in: 'lighthouse', label: 'Something brass on a nail, inside the door', box: around(1288, 680, 60, 70), spot: 'wheel' }] : []),
    ];
  if (s.drop === 'forest')
    return [
      { label: 'Oak trees', box: { x: 100, y: 0, w: 1400, h: 700 }, spot: 'trees' },
      { label: 'A magpie’s nest, high in a tree', box: around(NEST.x, NEST.y, 170, 130), spot: 'nest' },
      { label: 'A hollow stump', box: { x: 700, y: 690, w: 200, h: 150 }, spot: 'stump' },
      { label: s.night && s.weather === 'calm' ? 'Small lights among the ferns' : 'Deep ferns', box: { x: 1010, y: 630, w: 480, h: 200 }, spot: 'ferns' },
      ...(has(s, 'acorns-down') && where(s, 'acorns') === 'start' ? [{ label: 'Acorns on the ground', box: around(985, 880, 170, 90), spot: 'acorns' }] : []),
      ...marks,
      ...company,
      ...ways,
    ];
  const inFront = onMark(s, 'C');
  return [
    { label: 'Roofs and sky', box: { x: 100, y: 0, w: 1400, h: 560 }, spot: 'sky' },
    { label: 'A high attic window', box: { x: 1080, y: 150, w: 250, h: 290 }, look: 'lady' },
    { label: inFront ? 'Something standing in front of the chimney' : has(s, 'fire-out') ? 'A cold chimney' : 'A smoking chimney', box: { x: 710, y: 500, w: 180, h: 400 }, spot: 'chimney' },
    ...marks,
    ...company,
    ...ways,
    { in: 'lady', label: has(s, 'she-free') ? 'The empty window' : 'The wooden lamplighter, at her window', box: { x: WINDOW.x - 20, y: WINDOW.y - 20, w: WINDOW.w + 40, h: WINDOW.h + 40 }, spot: 'lady' },
  ];
}

// ---- Light ----

/** The light on the stage: the arc lamp's, or the same through blue silk. */
const stageLight = (s: TheatreState) => (s.night ? '#6A7CC2' : s.weather === 'rain' ? '#C4CCDA' : s.weather === 'snow' ? '#DCE4F0' : '#FFFDF4');
export function lightOf(s: TheatreState, finale = 0): string {
  if (finale > 1) return '#E6D2BC';
  if (finale === 1) return '#A9B6EA';
  return { stage: stageLight(s), seats: '#A89AB0', wings: '#E2CDB6', dressing: '#FFF0DA', below: s.trapOpen ? '#B6B4C4' : '#868AA4' }[s.room];
}

const Stars = ({ b, n }: { b: Box; n: number }) => (
  <g fill="#FFF8D8">
    {Array.from({ length: n }, (_, i) => <circle key={i} cx={b.x + b.w * (((i * 37) % 97) / 97)} cy={b.y + b.h * (((i * 53) % 89) / 89)} r={i % 4 ? 2 : 3.6} />)}
  </g>
);

// ---- The stage ----

function Crosses({ s }: { s: TheatreState }) {
  return (
    <g stroke="#F4F0E2" stroke-width="13" stroke-linecap="square" opacity="0.92">
      {(['L', 'C', 'R'] as Mark[]).filter((m) => !(m === 'C' && (s.trapOpen || s.drop === 'roofs'))).map((m) => <path key={m} d={`M${MARK_X[m] - 26} ${MARK_Y - 12} L${MARK_X[m] + 26} ${MARK_Y + 12} M${MARK_X[m] + 26} ${MARK_Y - 12} L${MARK_X[m] - 26} ${MARK_Y + 12}`} />)}
    </g>
  );
}

/** The trapdoor, in whatever it looks like here. */
function Trap({ s, edge, fill }: { s: TheatreState; edge: string; fill: string }) {
  const d = 'M722 846 H878 L902 934 H698 Z';
  if (s.trapOpen)
    return (
      <g>
        <path d={d} fill="#0A0605" stroke={edge} stroke-width="5" />
        <path d="M740 934 L752 900 H848 L860 934 Z" fill="#6A5A44" opacity="0.6" />
      </g>
    );
  return <path d={d} fill={fill} stroke={edge} stroke-width="3.5" opacity="0.75" />;
}

function Harbor({ s, id }: { s: TheatreState; id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={s.night ? '#1C2858' : '#86BCDC'} />
          <stop offset="1" stop-color={s.night ? '#5A6EA8' : '#F2E2C4'} />
        </linearGradient>
      </defs>
      <rect width={STAGE_W} height="460" fill={`url(#${id}-sky)`} />
      {!s.night && [[300, 130, 1], [760, 90, 1.3], [1020, 210, 0.8]].map(([x = 0, y = 0, k = 1]) => <path key={x} d={`M${x} ${y} q${20 * k} ${-40 * k} ${60 * k} ${-24 * k} q${30 * k} ${-34 * k} ${70 * k} 0 q${40 * k} ${-8 * k} ${44 * k} ${24 * k} Z`} fill="#FBF6E6" stroke="#D8CDB0" stroke-width="3" />)}
      {/* Painted waves, in rows, like cut canvas */}
      {[440, 478, 520, 566].map((y, r) => <path key={y} d={`M0 ${y} ${Array.from({ length: 21 }, () => `q20 ${r % 2 ? 18 : -18} 40 0 q20 ${r % 2 ? -18 : 18} 40 0`).join(' ')} V${y + 90} H0 Z`} fill={['#5E94AC', '#4E86A2', '#3E7694', '#336884'][r]} stroke="#DCEBEA" stroke-width="3.5" />)}
      <path d="M0 610 Q400 570 820 612 T1600 600 V1000 H0 Z" fill="#E2C894" stroke="#B99A62" stroke-width="4" />
      {Array.from({ length: 40 }, (_, i) => <ellipse key={i} cx={(i * 211) % 1600} cy={660 + ((i * 97) % 320)} rx="13" ry="3" fill="#C4A468" opacity="0.7" />)}
      <Trap s={s} edge="#A8854C" fill="#C9AA6E" />
      {/* Rocks and the lighthouse */}
      <path d="M1060 800 L1110 720 L1180 740 L1230 690 L1400 690 L1450 730 L1530 716 L1600 780 V830 H1050 Z" fill="#8A8478" stroke="#4E4A42" stroke-width="5" />
      <path d="M1110 720 L1140 800 M1230 690 L1216 800 M1450 730 L1430 806" stroke="#5E5A50" stroke-width="4" fill="none" />
      <path d="M1222 770 L1246 262 H1354 L1378 770 Z" fill="#F4EEDC" stroke="#4E3A2A" stroke-width="5" />
      {[330, 480].map((y) => <path key={y} d={`M${1243 - (y - 330) * 0.047} ${y} H${1357 + (y - 330) * 0.047} L${1361 + (y - 330) * 0.047} ${y + 76} H${1239 - (y - 330) * 0.047} Z`} fill="#C0453A" />)}
      <path d="M1286 440 h28 v38 h-28 Z" fill="#3E4E5E" stroke="#4E3A2A" stroke-width="4" />
      <rect x="1226" y="246" width="148" height="18" fill="#4E5A5E" stroke="#22282A" stroke-width="4" />
      <rect x="1250" y="150" width="100" height="96" fill={lampLit(s) ? '#FFF6C0' : '#A8C2C8'} stroke="#22282A" stroke-width="5" />
      <path d="M1283 150 V246 M1317 150 V246" stroke="#22282A" stroke-width="4" />
      {lampLit(s) ? <JarShape x={1300} y={208} s={0.8} glow /> : <path d="M1290 244 v-22 h20 v22" fill="none" stroke="#6E5A2E" stroke-width="5" />}
      <ellipse cx="1300" cy="200" rx="26" ry="36" fill="#E8F6F8" opacity="0.35" stroke="#fff" stroke-width="2.5" />
      <path d="M1236 152 Q1300 92 1364 152 Z" fill="#C0453A" stroke="#4E3A2A" stroke-width="5" />
      <circle cx="1300" cy="108" r="9" fill="#C9A24A" stroke="#4E3A2A" stroke-width="3" />
      {has(s, 'handle') ? (
        <g>
          <path d="M1258 770 V652 Q1300 606 1342 652 V770 Z" fill="#1A120E" stroke="#4E3A2A" stroke-width="5" />
          <path d="M1322 770 V690 M1306 770 V730 M1322 712 H1342 M1306 750 H1342" stroke="#6E5A44" stroke-width="5" />
          {where(s, 'wheel') === 'start' && <GrooveWheel x={1288} y={682} s={0.75} />}
          <path d="M1258 770 V652 L1214 640 V790 Z" fill="#3E7A5A" stroke="#1E3A2C" stroke-width="4" />
          <circle cx="1224" cy="716" r="7" fill="#F0C430" stroke="#6A4A10" stroke-width="2" />
        </g>
      ) : (
        <g>
          <path d="M1258 770 V652 Q1300 606 1342 652 V770 Z" fill="#3E7A5A" stroke="#1E3A2C" stroke-width="5" />
          <path d="M1286 770 V632 M1314 770 V632" stroke="#2C5A42" stroke-width="3.5" />
          <path d="M1260 668 h26 M1260 740 h26" stroke="#22282A" stroke-width="7" />
          <rect x="1288" y="690" width="26" height="9" fill="#C9A24A" stroke="#4A3410" stroke-width="2" />
        </g>
      )}
      {/* His boat */}
      <ellipse cx="330" cy="792" rx="170" ry="12" fill="#000" opacity="0.18" />
      <path d="M170 690 Q330 716 500 676 Q486 776 420 790 H246 Q188 776 170 690 Z" fill="#3E6E8E" stroke="#1E3A4E" stroke-width="5" />
      <path d="M182 722 Q330 748 490 708" fill="none" stroke="#F4EEDC" stroke-width="7" />
      <path d="M236 694 V500" stroke="#7A5230" stroke-width="10" />
      <path d="M246 512 Q330 560 340 650 L246 664 Z" fill="#EADFC4" stroke="#9A8A66" stroke-width="3" opacity="0.95" />
      {!has(s, 'he-free') && <Puppet who="sailor" x={356} y={790} heart={has(s, 'he-heart')} strings sitting={!has(s, 'he-heart')} />}
      {where(s, 'oar') === 'start' && (
        <g>
          <ellipse cx="640" cy="806" rx="34" ry="8" fill="#B99A62" />
          <OarShape x={645} y={690} angle={188} />
          <path d="M608 806 q32 -16 64 0 Z" fill="#E2C894" />
        </g>
      )}
    </g>
  );
}

function Oak({ x, y, h, k, dark }: { x: number; y: number; h: number; k: number; dark: string }) {
  return (
    <g>
      <path d={`M${x - 26 * k} ${y} Q${x - 14 * k} ${y - h * 0.4} ${x - 18 * k} ${y - h} H${x + 18 * k} Q${x + 14 * k} ${y - h * 0.4} ${x + 28 * k} ${y} Z`} fill="#7A5638" stroke="#3E2818" stroke-width="4" />
      {[[0, -1.04, 1], [-0.7, -0.92, 0.75], [0.72, -0.9, 0.78], [-0.3, -1.22, 0.7], [0.36, -1.2, 0.72]].map(([dx = 0, dy = 0, r = 1]) => <path key={dx} d={`M${x + dx * 130 * k - 90 * k * r} ${y + dy * h} q${-10 * k} ${-60 * k * r} ${44 * k * r} ${-62 * k * r} q${46 * k * r} ${-50 * k * r} ${88 * k * r} ${-6 * k} q${66 * k * r} ${-6 * k} ${52 * k * r} ${58 * k * r} q${8 * k} ${50 * k * r} ${-60 * k * r} ${46 * k * r} q${-60 * k * r} ${32 * k * r} ${-96 * k * r} 0 q${-40 * k * r} ${4 * k} ${-28 * k * r} ${-36 * k * r} Z`} fill={dark} stroke="#2C4A2A" stroke-width="3.5" />)}
    </g>
  );
}

function Forest({ s }: { s: TheatreState }) {
  return (
    <g>
      <rect width={STAGE_W} height={STAGE_H} fill={s.night ? '#3A5A78' : '#B9D6C0'} />
      {[140, 520, 700, 960, 1180, 1420].map((x, i) => <Oak key={x} x={x} y={690} h={430 + (i % 3) * 40} k={0.72} dark={i % 2 ? '#7FA27A' : '#8FB088'} />)}
      <path d="M0 660 Q400 620 800 664 T1600 650 V1000 H0 Z" fill="#8A9A58" stroke="#5E6E3A" stroke-width="4" />
      {Array.from({ length: 46 }, (_, i) => <path key={i} d={`M${(i * 173) % 1600} ${710 + ((i * 89) % 270)} q10 -9 20 0 q-10 7 -20 0`} fill={['#B8763A', '#C99A3E', '#9A5A2E'][i % 3]} />)}
      <Trap s={s} edge="#4E3A22" fill="#7A6A3E" />
      <Oak x={1380} y={720} h={470} k={1.05} dark="#5E8A54" />
      {/* The tall smooth tree with the nest */}
      <path d="M346 800 Q372 560 364 0 H444 Q432 560 468 800 Q406 780 346 800 Z" fill="#8A6444" stroke="#3E2818" stroke-width="5" />
      <path d="M388 760 Q396 480 390 60 M420 720 Q416 400 422 40" stroke="#6A482C" stroke-width="4" fill="none" />
      <path d="M440 210 Q520 190 560 130 M366 160 Q300 130 270 70" stroke="#3E2818" stroke-width="22" fill="none" stroke-linecap="round" />
      <path d="M440 210 Q520 190 560 130 M366 160 Q300 130 270 70" stroke="#8A6444" stroke-width="14" fill="none" stroke-linecap="round" />
      {[[250, 50, 1], [560, 90, 1.1], [400, 10, 1.4]].map(([x = 0, y = 0, k = 1]) => <path key={x} d={`M${x - 110 * k} ${y} q-10 -60 60 -66 q60 -50 110 -4 q80 0 66 62 q10 54 -70 50 q-70 34 -110 0 q-60 6 -56 -42 Z`} fill="#5E8A54" stroke="#2C4A2A" stroke-width="4" />)}
      {[[300, 64], [520, 108], [590, 60], [240, 30]].map(([x = 0, y = 0]) => <AcornShape key={x} x={x} y={y} s={0.9} />)}
      <path d={`M${NEST.x - 66} ${NEST.y - 4} q66 60 132 0 l-10 34 q-56 34 -112 0 Z`} fill="#6A4A2A" stroke="#2E1C0E" stroke-width="4" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${NEST.x - 62 + i * 14} ${NEST.y + 4 + (i % 3) * 8} l26 ${i % 2 ? 12 : -10}`} stroke="#9A7444" stroke-width="3.5" />)}
      {where(s, 'scissors') === 'start' && (
        <g>
          <path d={`M${NEST.x - 8} ${NEST.y + 2} l24 -34 M${NEST.x + 10} ${NEST.y + 2} l-12 -36`} stroke="#E6ECEE" stroke-width="7" stroke-linecap="round" />
          <circle class="glint" cx={NEST.x + 14} cy={NEST.y - 28} r="6" fill="#FFFFFF" />
        </g>
      )}
      {/* The stump */}
      <path d="M704 840 Q722 790 716 724 H884 Q880 790 898 840 Q800 862 704 840 Z" fill="#8A6444" stroke="#3E2818" stroke-width="5" />
      <ellipse cx="800" cy="724" rx="84" ry="24" fill="#D3AC78" stroke="#3E2818" stroke-width="5" />
      <path d="M752 716 H848 L858 734 H742 Z" fill={s.trapOpen ? '#0A0605' : '#5A3E24'} stroke="#3E2818" stroke-width="3" />
      {!s.trapOpen && [768, 800, 828].map((x) => <path key={x} d={`M${x - 10} 728 q10 -9 20 0 q-10 7 -20 0`} fill="#B8763A" />)}
      {/* Ferns */}
      {Array.from({ length: 13 }, (_, i) => {
        const x = 1030 + i * 38;
        const h = 120 + ((i * 41) % 70);
        return (
          <g key={i}>
            <path d={`M${x} 826 Q${x + (i % 2 ? 14 : -14)} ${826 - h * 0.6} ${x + (i % 2 ? 46 : -46)} ${826 - h}`} fill="none" stroke="#3E6A34" stroke-width="5" />
            {[0.25, 0.45, 0.65, 0.85].map((f) => {
              const px = x + (i % 2 ? 46 : -46) * f * f;
              const py = 826 - h * f;
              return <path key={f} d={`M${px} ${py} l-26 -12 l8 14 Z M${px} ${py} l26 -14 l-6 16 Z`} fill="#6E9E54" stroke="#3E6A34" stroke-width="1.5" />;
            })}
          </g>
        );
      })}
      {has(s, 'acorns-down') && where(s, 'acorns') === 'start' && [[930, 892, 20], [962, 870, -40], [990, 900, 80], [1020, 878, 10], [1044, 900, -60], [976, 918, 30]].map(([x = 0, y = 0, a = 0]) => <AcornShape key={x} x={x} y={y} s={1.15} angle={a} />)}
    </g>
  );
}

function Roofs({ s, id }: { s: TheatreState; id: string }) {
  const out = has(s, 'fire-out');
  const open = has(s, 'she-free');
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={s.night ? '#1C2450' : '#9AB4C8'} />
          <stop offset="1" stop-color={s.night ? '#6A6AA0' : '#F0CFAE'} />
        </linearGradient>
        <pattern id={`${id}-slate`} patternUnits="userSpaceOnUse" width="80" height="52">
          <rect width="80" height="52" fill="#6E7688" />
          <path d="M0 0 H80 M0 26 H80 M20 0 V26 M60 0 V26 M0 26 V52 M40 26 V52" stroke="#4A5062" stroke-width="3.5" />
        </pattern>
      </defs>
      <rect width={STAGE_W} height="760" fill={`url(#${id}-sky)`} />
      {/* Roofs behind roofs */}
      {[[0, 470, 230, '#8A90A4'], [200, 430, 260, '#969CAE'], [480, 480, 220, '#8A90A4'], [860, 440, 240, '#969CAE'], [1330, 470, 290, '#8A90A4']].map(([x, y, w, c], i) => {
        const [a, b, d] = [x as number, y as number, w as number];
        return (
          <g key={i}>
            <path d={`M${a} ${b + 60} L${a + d / 2} ${b - 50} L${a + d} ${b + 60} V720 H${a} Z`} fill={c as string} stroke="#5A6076" stroke-width="4" />
            <rect x={a + d * 0.66} y={b - 60} width="34" height="80" fill="#A87A66" stroke="#5E4034" stroke-width="3.5" />
            <path d={`M${a + d * 0.66 + 17} ${b - 66} q-20 -30 4 -54 q22 -24 2 -50`} fill="none" stroke="#E6E2DA" stroke-width="13" stroke-linecap="round" opacity="0.6" />
          </g>
        );
      })}
      {/* Her gable */}
      <path d="M1060 800 V330 L1205 110 L1350 330 V800 Z" fill="#C9A88A" stroke="#5E4034" stroke-width="5" />
      <path d="M1030 360 L1205 92 L1380 360 L1356 372 L1205 138 L1054 372 Z" fill="#6A4250" stroke="#3A2230" stroke-width="5" />
      {[480, 560, 640].map((y, i) => <path key={y} d={`M${1080 + i * 30} ${y} h44 v18 h-44 Z M${1230 + i * 24} ${y + 34} h44 v18 h-44 Z`} fill="#B8917280" stroke="#A27E62" stroke-width="2.5" />)}
      <rect x={WINDOW.x - 12} y={WINDOW.y - 12} width={WINDOW.w + 24} height={WINDOW.h + 24} fill="#F0E6D0" stroke="#5E4034" stroke-width="4" />
      <rect x={WINDOW.x} y={WINDOW.y} width={WINDOW.w} height={WINDOW.h} fill="#3A2A3E" />
      <path d={`M${WINDOW.x} ${WINDOW.y} h38 q-8 70 -38 110 Z M${WINDOW.x + WINDOW.w} ${WINDOW.y} h-38 q8 70 38 110 Z`} fill="#E6C8CE" stroke="#A88890" stroke-width="2.5" />
      {!open && (
        <svg x={WINDOW.x - 60} y="0" width={WINDOW.w + 120} height={WINDOW.y + WINDOW.h} viewBox={`${WINDOW.x - 60} 0 ${WINDOW.w + 120} ${WINDOW.y + WINDOW.h}`}>
          <Puppet who="lamplighter" x={WINDOW.x + WINDOW.w / 2} y={WINDOW.y + 206} s={0.95} heart={has(s, 'she-heart')} strings sitting face={-1} />
        </svg>
      )}
      <rect x={WINDOW.x - 22} y={WINDOW.y + WINDOW.h} width={WINDOW.w + 44} height="18" fill="#F0E6D0" stroke="#5E4034" stroke-width="4" />
      {/* The roof she walks on */}
      <path d="M0 800 L60 700 H1540 L1600 800 V1000 H0 Z" fill={`url(#${id}-slate)`} stroke="#3A4052" stroke-width="5" />
      <path d="M0 800 L60 700 H1540 L1600 800" fill="none" stroke="#A05A48" stroke-width="16" />
      {/* The chimney, on the middle cross */}
      <path d="M730 880 V560 H870 V880 Z" fill="#B0674E" stroke="#4E2A1E" stroke-width="5" />
      {Array.from({ length: 11 }, (_, r) => <path key={r} d={`M732 ${588 + r * 28} H868 M${760 + (r % 2) * 34} ${560 + r * 28} v28 M${828 + (r % 2) * 20} ${560 + r * 28} v28`} stroke="#7E4434" stroke-width="3.5" />)}
      <path d="M716 528 H884 V566 H716 Z" fill="#C9805E" stroke="#4E2A1E" stroke-width="5" />
      <ellipse cx="800" cy="530" rx="58" ry="13" fill="#140A08" stroke="#4E2A1E" stroke-width="4" />
      {!out && <path class="chimney-smoke" d="M800 520 q-60 -60 4 -120 q66 -62 0 -130 q-70 -70 10 -150" fill="none" stroke="#F0EBE2" stroke-width="54" stroke-linecap="round" opacity="0.75" />}
      {out && <path d="M742 600 q6 60 -2 120 M856 590 q-6 70 2 150 M800 610 q4 40 0 90" stroke="#6E3A2C" stroke-width="8" opacity="0.6" fill="none" />}
    </g>
  );
}

function BareStage({ s }: { s: TheatreState }) {
  return (
    <g>
      <rect width={STAGE_W} height="790" fill="#8E6A5A" />
      {Array.from({ length: 27 }, (_, r) => <path key={r} d={`M0 ${r * 30} H1600 ${Array.from({ length: 21 }, (_, i) => `M${i * 80 + (r % 2) * 40} ${r * 30} v30`).join(' ')}`} stroke="#6E4E42" stroke-width="3" fill="none" />)}
      <path d="M0 0 H1600 V120 H0 Z" fill="#1A1210" opacity="0.7" />
      {[180, 420, 660, 940, 1180, 1420].map((x) => <path key={x} d={`M${x} 0 V${150 + (x % 7) * 14}`} stroke="#C9B48A" stroke-width="4" opacity="0.7" />)}
      <path d="M1290 560 h170 v130 h-170 Z M1310 560 v130 M1340 560 v130 M1370 560 v130 M1400 560 v130 M1430 560 v130" fill="#A8A498" stroke="#5E5A50" stroke-width="5" />
      <path d="M0 790 H1600 V1000 H0 Z" fill="#B98E5E" stroke="#6A4A2C" stroke-width="4" />
      {[822, 862, 908, 958].map((y) => <path key={y} d={`M0 ${y} H1600`} stroke="#8A6238" stroke-width="3.5" />)}
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${60 + i * 118} ${[790, 822, 862, 908][i % 4]} v${[32, 40, 46, 50][i % 4]}`} stroke="#8A6238" stroke-width="3" />)}
      <Trap s={s} edge="#5E3E22" fill="#AE8252" />
    </g>
  );
}

function Stage({ s, id, finale }: ScenePicture<TheatreState>) {
  const he = has(s, 'he-free');
  const she = has(s, 'she-free');
  const top = s.drop === 'roofs' ? 400 : 190;
  const stands = (m: Mark) => {
    const t = onMark(s, m);
    if (t === 'pot') return <Vine key={m} x={MARK_X[m]} y={MARK_Y + 10} grown={s.grown} top={m === 'R' ? top : 190} />;
    if (t === 'mirror') return <StandMirror key={m} x={MARK_X[m]} y={MARK_Y + 12} s={1.15} turn={s.mirror} lit={m === 'C' && beam(s) && s.mirror > 0} />;
    return null;
  };
  return (
    <g>
      {s.drop === 'harbor' && <Harbor s={s} id={id} />}
      {s.drop === 'forest' && <Forest s={s} />}
      {s.drop === 'roofs' && <Roofs s={s} id={id} />}
      {s.drop === 'none' && <BareStage s={s} />}
      <Crosses s={s} />
      {/* At the end the boards are theirs alone. */}
      {!finale && stands('L')}
      {!finale && stands('C')}
      {!finale && stands('R')}
      {he && (
        <g class="figure" style={{ transform: `translateX(${finale ? 170 : 0}px)` }}>
          <ellipse cx={HE.x} cy={HE.y + 2} rx="42" ry="8" fill="#000" opacity="0.25" />
          <Puppet who="sailor" x={HE.x} y={HE.y} heart strings={false} reaching={finale > 0} face={1} />
        </g>
      )}
      {she && (
        <g class="figure" style={{ transform: `translateX(${finale ? 224 : 0}px)` }}>
          <ellipse cx={SHE.x} cy={SHE.y + 2} rx="46" ry="8" fill="#000" opacity="0.25" />
          <Puppet who="lamplighter" x={SHE.x} y={SHE.y} heart strings={false} reaching={finale > 0} face={-1} />
        </g>
      )}
      {/* The edge of the stage: a curtain in the wings, footlights in front */}
      <path d="M0 0 H92 Q70 260 96 520 T84 1000 H0 Z" fill="#7E1E26" stroke="#3E0C12" stroke-width="5" />
      <path d="M24 0 Q14 500 26 1000 M56 0 Q42 500 54 1000" stroke="#4E1018" stroke-width="7" fill="none" />
      <path d="M1600 0 H1526 Q1548 300 1520 560 T1532 1000 H1600 Z" fill="#7E1E26" stroke="#3E0C12" stroke-width="5" />
      <path d="M1574 0 Q1586 500 1572 1000" stroke="#4E1018" stroke-width="7" fill="none" />
      <path d="M0 956 H1600 V1000 H0 Z" fill="#2A1812" stroke="#140A08" stroke-width="4" />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${180 + i * 124 - 26} 962 q26 -32 52 0 Z`} fill="#C9A24A" stroke="#4A3410" stroke-width="3" />)}
    </g>
  );
}

/** Lights on the stage, over its own light. */
function StageGlow({ s, finale }: { s: TheatreState; finale: number }) {
  const atC = where(s, 'mirror') === 'C';
  return (
    <g>
      <WeatherArt weather={s.weather} />
      {s.night && s.drop === 'harbor' && s.weather !== 'rain' && <Stars b={{ x: 110, y: 20, w: 1380, h: 340 }} n={46} />}
      {s.night && s.drop === 'roofs' && s.weather !== 'rain' && <Stars b={{ x: 110, y: 16, w: 900, h: 340 }} n={40} />}
      {beam(s) && (
        <g fill="#FFF8C8">
          <circle cx={LENS.x} cy={LENS.y} r="74" opacity="0.5" />
          <circle cx={LENS.x} cy={LENS.y} r="34" opacity="0.9" />
          <path d={atC ? `M${LENS.x - 20} ${LENS.y - 16} L760 770 L840 850 L${LENS.x + 8} ${LENS.y + 26} Z` : `M${LENS.x - 20} ${LENS.y - 16} L560 800 L840 950 L${LENS.x + 8} ${LENS.y + 26} Z`} opacity="0.38" />
          {atC && s.mirror === 0 && <path d={`M780 790 L${LENS.x - 60} ${LENS.y} L${LENS.x + 40} ${LENS.y + 60} L830 830 Z`} opacity="0.25" />}
          {atC && s.mirror === 1 && <path d="M770 800 L690 0 H930 L830 800 Z" opacity="0.4" />}
          {atC && s.mirror === 2 && <path d="M762 780 H838 L1180 1000 H420 Z" opacity="0.6" />}
        </g>
      )}
      {s.night && s.drop === 'forest' && s.weather === 'calm' && (
        <g class="fireflies" fill="#F4FF9A">
          {[[1060, 720], [1110, 660], [1170, 740], [1220, 690], [1260, 760], [1310, 650], [1350, 720], [1400, 680], [1440, 740], [1140, 790], [1290, 800], [1470, 660]].map(([x = 0, y = 0], i) => (
            <g key={i} style={{ animationDelay: `${i * -370}ms` }}>
              <circle cx={x} cy={y} r="15" opacity="0.28" />
              <circle cx={x} cy={y} r="5.5" />
            </g>
          ))}
        </g>
      )}
      {finale > 0 && (
        <g>
          <path d="M700 0 H900 L1060 960 H540 Z" fill="#DCE8FF" opacity="0.2" />
          <ellipse cx="800" cy="910" rx="260" ry="44" fill="#E6EEFF" opacity="0.28" />
        </g>
      )}
    </g>
  );
}

// ---- The seats ----

function Seats({ s, id }: ScenePicture<TheatreState>) {
  const o = OPENING;
  const lit = boxLit(s);
  return (
    <g>
      <rect width={STAGE_W} height={STAGE_H} fill="#5A2A30" />
      {Array.from({ length: 20 }, (_, i) => <path key={i} d={`M${i * 84 + 20} 0 V760`} stroke="#4A1E26" stroke-width="22" opacity="0.6" />)}
      {/* The stage, as it is now */}
      <svg x={o.x} y={o.y} width={o.w} height={o.h} viewBox="0 0 1600 1000">
        <Stage s={s} id={`${id}-in`} finale={0} />
        <rect width={STAGE_W} height={STAGE_H} class="hour-light" style={{ fill: stageLight(s) }} />
        <StageGlow s={s} finale={0} />
      </svg>
      {/* The arch round it */}
      <path d={`M${o.x - 90} ${o.y + o.h + 60} V130 Q800 10 ${o.x + o.w + 90} 130 V${o.y + o.h + 60} H${o.x + o.w} V${o.y} H${o.x} V${o.y + o.h + 60} Z`} fill="#D9AE58" stroke="#6A4A1A" stroke-width="5" fill-rule="evenodd" />
      <path d={`M${o.x - 62} ${o.y + o.h + 50} V150 Q800 44 ${o.x + o.w + 62} 150 V${o.y + o.h + 50}`} fill="none" stroke="#8A6424" stroke-width="7" />
      {Array.from({ length: 15 }, (_, i) => <circle key={i} cx={o.x - 45} cy={o.y + 10 + i * 34} r="7" fill="#F2D896" stroke="#8A6424" stroke-width="2" />)}
      {Array.from({ length: 15 }, (_, i) => <circle key={i} cx={o.x + o.w + 45} cy={o.y + 10 + i * 34} r="7" fill="#F2D896" stroke="#8A6424" stroke-width="2" />)}
      <g transform="translate(800 112) rotate(0)">
        <path d="M-66 0 Q-40 -44 0 -30 Q40 -44 66 0 Q34 26 0 14 Q-34 26 -66 0 Z" fill="#F2E6C8" stroke="#6A4A1A" stroke-width="4" />
        <path d="M-40 -6 q8 7 16 0 M24 -6 q8 7 16 0 M-14 4 q14 8 28 0" fill="none" stroke="#6A4A1A" stroke-width="3.5" stroke-linecap="round" />
      </g>
      <path d={`M${o.x - 110} ${o.y + o.h + 46} H${o.x + o.w + 110} V${o.y + o.h + 84} H${o.x - 110} Z`} fill="#4A2A1C" stroke="#1E0E08" stroke-width="4" />
      {/* The box beside the stage */}
      <path d={`M${ROYAL.x - 22} ${ROYAL.y - 14} Q${ROYAL.x + ROYAL.w / 2} ${ROYAL.y - 76} ${ROYAL.x + ROYAL.w + 22} ${ROYAL.y - 14} V${ROYAL.y + ROYAL.h} H${ROYAL.x - 22} Z`} fill="#D9AE58" stroke="#6A4A1A" stroke-width="5" />
      <rect x={ROYAL.x} y={ROYAL.y} width={ROYAL.w} height={ROYAL.h} fill={lit ? '#8A3A3E' : '#0C0608'} stroke="#3E1A14" stroke-width="4" />
      {lit && (
        <g>
          {[ROYAL.x + 62, ROYAL.x + 158].map((x) => <path key={x} d={`M${x - 36} ${ROYAL.y + ROYAL.h} V${ROYAL.y + 92} Q${x} ${ROYAL.y + 58} ${x + 36} ${ROYAL.y + 92} V${ROYAL.y + ROYAL.h} Z`} fill="#B03A40" stroke="#5E1A20" stroke-width="4" />)}
          {where(s, 'anchor-heart') === 'start' && <HeartShape x={ROYAL.x + 62} y={ROYAL.y + 136} s={1} mark="anchor" />}
        </g>
      )}
      <path d={`M${ROYAL.x - 10} ${ROYAL.y} h54 q-12 90 -54 130 Z M${ROYAL.x + ROYAL.w + 10} ${ROYAL.y} h-54 q12 90 54 130 Z`} fill="#8E242C" stroke="#4E1018" stroke-width="3.5" />
      <path d={`M${ROYAL.x - 34} ${ROYAL.y + ROYAL.h - 14} H${ROYAL.x + ROYAL.w + 34} V${ROYAL.y + ROYAL.h + 34} Q${ROYAL.x + ROYAL.w / 2} ${ROYAL.y + ROYAL.h + 84} ${ROYAL.x - 34} ${ROYAL.y + ROYAL.h + 34} Z`} fill="#F0E2C0" stroke="#6A4A1A" stroke-width="5" />
      <path d={`M${ROYAL.x} ${ROYAL.y + ROYAL.h + 14} q28 24 55 0 q28 24 55 0 q28 24 55 0 q28 24 55 0`} fill="none" stroke="#D9AE58" stroke-width="7" />
      {/* The chandelier */}
      <path d="M190 0 V52" stroke="#6A4A1A" stroke-width="6" />
      <path d="M96 110 Q190 190 284 110 M126 110 Q190 60 254 110 M190 52 V190" fill="none" stroke="#C9A24A" stroke-width="8" />
      {[96, 143, 190, 237, 284].map((x, i) => (
        <g key={x}>
          <path d={`M${x} ${110 + (i % 2 ? 34 : i === 2 ? 46 : 0)} v-26`} stroke="#F4ECD6" stroke-width="11" />
          <path d={`M${x} ${116 + (i % 2 ? 34 : i === 2 ? 46 : 0)} l-7 20 l7 14 l7 -14 Z`} fill="#CFE2E6" stroke="#7A9298" stroke-width="2" />
        </g>
      ))}
      {/* The rows */}
      <rect y="776" width={STAGE_W} height="224" fill="#33141A" />
      {[0, 1].map((r) => Array.from({ length: 11 }, (_, i) => {
        const w = 138 + r * 18;
        const x = i * (w + 10) - 20 - r * 70;
        const y = 800 + r * 92;
        return <path key={`${r}${i}`} d={`M${x} ${y + 130} V${y + 24} Q${x + w / 2} ${y - 18} ${x + w} ${y + 24} V${y + 130} Z`} fill={r ? '#B23440' : '#962A36'} stroke="#4E1018" stroke-width="5" />;
      }))}
    </g>
  );
}

// ---- The wings ----

function Tag({ x, y, kind }: { x: number; y: number; kind: 'anchor' | 'leaf' | 'chimney' }) {
  return (
    <g>
      <path d={`M${x - 30} ${y - 34} H${x + 30} V${y + 34} H${x - 30} Z`} fill="#F4ECD6" stroke="#6A4A24" stroke-width="3" />
      {kind === 'anchor' && <path d={`M${x} ${y - 20} V${y + 18} M${x - 11} ${y - 10} H${x + 11} M${x - 18} ${y + 4} Q${x - 15} ${y + 20} ${x} ${y + 20} Q${x + 15} ${y + 20} ${x + 18} ${y + 4}`} fill="none" stroke="#2E4E7E" stroke-width="5" stroke-linecap="round" />}
      {kind === 'leaf' && <path d={`M${x - 15} ${y + 20} Q${x - 24} ${y - 16} ${x + 18} ${y - 22} Q${x + 18} ${y + 14} ${x - 15} ${y + 20} Z M${x - 18} ${y + 24} L${x + 10} ${y - 12}`} fill="#7DA85E" stroke="#3E5E2C" stroke-width="3.5" />}
      {kind === 'chimney' && <path d={`M${x - 12} ${y + 22} V${y - 2} H${x + 12} V${y + 22} Z M${x - 16} ${y - 10} H${x + 16} V${y - 2} H${x - 16} Z M${x} ${y - 14} q-8 -7 2 -13`} fill="#C9805E" stroke="#5E2E1E" stroke-width="3.5" />}
    </g>
  );
}

function Wings({ s, finale }: ScenePicture<TheatreState>) {
  const down = { anchor: s.drop === 'harbor', leaf: s.drop === 'forest', chimney: s.drop === 'roofs' };
  const out = finale > 1;
  return (
    <g>
      <rect width={STAGE_W} height={FLOOR_Y} fill="#6A544A" />
      {Array.from({ length: 19 }, (_, r) => <path key={r} d={`M0 ${r * 44} H1600 ${Array.from({ length: 15 }, (_, i) => `M${i * 116 + (r % 2) * 58} ${r * 44} v44`).join(' ')}`} stroke="#574239" stroke-width="4" fill="none" />)}
      <path d={`M0 0 H1600 V90 Q800 150 0 90 Z`} fill="#1E1412" opacity="0.75" />
      <rect y={FLOOR_Y} width={STAGE_W} height={STAGE_H - FLOOR_Y} fill="#8E6A48" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M0 ${FLOOR_Y + i * 46} H1600`} stroke="#5E4228" stroke-width="4" />)}
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${70 + i * 137} ${FLOOR_Y + (i % 4) * 46} v46`} stroke="#5E4228" stroke-width="3" />)}

      {/* The stage door, and the four lamps */}
      <rect x="34" y="476" width="140" height="346" fill="#2E2420" stroke="#140C0A" stroke-width="5" />
      {out ? (
        <g>
          <rect x="44" y="486" width="120" height="336" fill="#2A3A6A" />
          <Stars b={{ x: 50, y: 494, w: 108, h: 120 }} n={12} />
          <path d="M44 822 V700 L80 660 L110 704 V822 Z" fill="#3E3450" />
          <path d="M132 822 V640" stroke="#1A1410" stroke-width="7" />
          <circle cx="132" cy="630" r="28" fill="#FFE9A0" opacity="0.45" />
          <circle cx="132" cy="630" r="13" fill="#FFF2B8" stroke="#1A1410" stroke-width="3" />
          {[[60, 520], [92, 560], [120, 530], [74, 610], [148, 590], [100, 640], [62, 760], [118, 780], [150, 740]].map(([x = 0, y = 0]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#fff" />)}
        </g>
      ) : (
        <g>
          <rect x="44" y="486" width="120" height="336" fill="#4E5E54" stroke="#22302A" stroke-width="4" />
          <path d="M58 502 H150 V640 H58 Z M58 660 H150 V806 H58 Z" fill="none" stroke="#33433A" stroke-width="5" />
          <rect x="66" y="560" width="76" height="44" fill="#F4ECD6" stroke="#6A4A24" stroke-width="3" />
          <path d="M74 572 h60 M74 582 h52 M74 592 h58" stroke="#6A4A24" stroke-width="3" />
        </g>
      )}
      <rect x="30" y="412" width="148" height="46" rx="6" fill="#2E2420" stroke="#140C0A" stroke-width="4" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          {(i < 3 || out) && <circle cx={52 + i * 35} cy="435" r="20" fill="#FFB84A" opacity="0.35" />}
          <circle cx={52 + i * 35} cy="435" r="12" fill={i < 3 || out ? '#FFD27A' : '#4A3E38'} stroke="#140C0A" stroke-width="3" />
        </g>
      ))}

      {/* The ropes */}
      <rect x="196" y="236" width="308" height="18" fill="#4A3424" stroke="#1E120A" stroke-width="3" />
      {ROPES.map(({ x, tag }, i) => {
        const ok = tag === 'anchor' || (tag === 'leaf' ? has(s, 'forest-rope') : has(s, 'roofs-rope'));
        const low = down[tag];
        const bag = low ? 350 : 530;
        return (
          <g key={x}>
            <path d={`M${x - 14} 0 V${PULLEY_Y} M${x + 14} ${PULLEY_Y} V690`} stroke="#C9A878" stroke-width="8" />
            {tag === 'chimney' && !has(s, 'roofs-rope') ? (
              <g>
                <path d={`M${x - 14} ${PULLEY_Y - 20} Q${x - 6} ${PULLEY_Y - 4} ${x + 2} ${PULLEY_Y - 6} L${x + 14} ${PULLEY_Y + 26}`} stroke="#C9A878" stroke-width="8" fill="none" />
                <path d={`M${x - 22} ${PULLEY_Y - 22} V${PULLEY_Y + 18} M${x + 22} ${PULLEY_Y - 22} V${PULLEY_Y + 18}`} stroke="#5E686A" stroke-width="6" />
                <circle cx={x} cy={PULLEY_Y} r="6" fill="#AEB6BC" stroke="#22282A" stroke-width="3" />
              </g>
            ) : (
              <GrooveWheel x={x} y={PULLEY_Y} s={0.82} />
            )}
            {tag === 'leaf' && !ok ? where(s, 'sandbag') === 'start' ? <SandbagShape x={x + 14} y={470} s={1.1} full={false} /> : <path d={`M${x + 14} 430 q14 8 2 20 q-10 4 -12 -6`} fill="none" stroke="#5E686A" stroke-width="6" /> : <g class="sandbag" style={{ transform: `translateY(${bag}px)` }}><SandbagShape x={x + 14} y={0} s={1.15} full /></g>}
            <Tag x={x} y={626} kind={tag} />
            <path d={`M${x + 14} 664 q-26 18 0 36`} stroke="#C9A878" stroke-width="8" fill="none" />
            {i === 2 && !ok && <path d={`M${x + 30} 300 l12 10 M${x + 30} 316 l12 -8`} stroke="#5E686A" stroke-width="3" />}
          </g>
        );
      })}
      <rect x="196" y="684" width="308" height="30" rx="4" fill="#7A5230" stroke="#2E1C0E" stroke-width="4" />
      {ROPES.map(({ x }) => <path key={x} d={`M${x + 14} 676 V738`} stroke="#C9A24A" stroke-width="11" stroke-linecap="round" />)}
      <path d="M216 714 V822 M484 714 V822" stroke="#5A3A22" stroke-width="16" />

      {/* Steps down under the stage */}
      <path d="M220 852 H420 L450 956 H190 Z" fill="#120A08" stroke="#5E4228" stroke-width="6" />
      {[880, 908, 938].map((y, i) => <path key={y} d={`M${226 - i * 8} ${y} H${414 + i * 8}`} stroke="#7A5638" stroke-width="10" />)}

      {/* The snow cradle */}
      <path d="M590 0 V346 M920 0 V346" stroke="#C9A878" stroke-width="5" />
      <path class={s.weather === 'snow' ? 'cradle' : undefined} style={{ transformOrigin: '755px 340px' }} d="M570 346 H940 Q930 446 755 450 Q580 446 570 346 Z" fill="#A87E50" stroke="#3E2818" stroke-width="5" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${596 + i * 29} 352 l${(5.5 - i) * -2} ${78 - Math.abs(5.5 - i) * 7}`} stroke="#6A4628" stroke-width="5" />)}
      {has(s, 'snow-cradle') && <path d="M580 350 q30 -30 60 -12 q34 -26 70 -4 q40 -24 72 2 q38 -22 66 2 q44 -20 82 12 Z" fill="#FBF8EE" stroke="#A8AAB0" stroke-width="3" />}

      {/* The wind drum */}
      <path d="M560 822 L600 660 M712 822 L672 660 M552 822 H720" stroke="#5A3A22" stroke-width="15" />
      <g class={s.weather === 'wind' ? 'drum' : undefined} style={{ transformOrigin: '636px 660px' }}>
        <circle cx="636" cy="660" r="84" fill="#E6D9BC" stroke="#3E2818" stroke-width="6" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M636 660 V580" stroke="#A88E62" stroke-width="5" transform={`rotate(${i * 30} 636 660)`} />)}
        <circle cx="636" cy="660" r="17" fill="#7A5230" stroke="#3E2818" stroke-width="4" />
      </g>
      <path d="M636 660 h62 v30" fill="none" stroke="#5E686A" stroke-width="9" stroke-linecap="round" />

      {/* The rain drum */}
      <path d="M766 822 V690 M944 822 V690 M752 822 H960" stroke="#5A3A22" stroke-width="15" />
      <g>
        <rect x="748" y="594" width="214" height="112" rx="26" fill="#8A5E38" stroke="#2E1C0E" stroke-width="6" />
        <path d="M790 596 V704 M920 596 V704" stroke="#C9A24A" stroke-width="10" />
        <rect x="822" y="622" width="66" height="52" rx="5" fill={has(s, 'rain-drum') ? '#A87A4C' : '#1A0E08'} stroke="#2E1C0E" stroke-width="4" />
        {!has(s, 'rain-drum') && [836, 855, 874].map((x) => <path key={x} d={`M${x} 634 v28`} stroke="#A87A4C" stroke-width="5" />)}
        {s.weather === 'rain' && <path class="drum-lines" d="M772 620 h14 M930 640 h16 M772 660 h14 M930 680 h16" stroke="#E6C896" stroke-width="5" />}
      </g>
      <path d="M962 650 h22 v32" fill="none" stroke="#5E686A" stroke-width="9" stroke-linecap="round" />

      {/* The dressing room door */}
      <rect x="998" y="498" width="134" height="324" fill="#3A2A22" stroke="#140C0A" stroke-width="5" />
      <rect x="1008" y="508" width="114" height="314" fill="#A8706A" stroke="#4E2A28" stroke-width="4" />
      <path d="M1065 548 l10 24 l26 2 l-20 17 l7 25 l-23 -14 l-23 14 l7 -25 l-20 -17 l26 -2 Z" fill="#F0C430" stroke="#8A6414" stroke-width="3" />
      <circle cx="1106" cy="680" r="8" fill="#E0B84E" stroke="#4A3410" stroke-width="2.5" />

      {/* The arc lamp */}
      <path d="M1206 600 V780 M1206 770 L1160 822 M1206 770 L1252 822" stroke="#2E3234" stroke-width="13" stroke-linecap="round" />
      {!s.night && <path d="M1262 486 L1430 400 V800 L1262 590 Z" fill="#FFF2C0" opacity="0.3" />}
      {s.night && <path d="M1262 486 L1430 400 V800 L1262 590 Z" fill="#7C9CF0" opacity="0.28" />}
      <path d="M1152 500 L1170 484 H1244 V592 H1170 L1152 576 Z" fill="#4E585A" stroke="#1A1E20" stroke-width="5" />
      <path d="M1178 474 h40 v10 h-40 Z M1170 520 h30 M1170 538 h30 M1170 556 h30" fill="#2E3234" stroke="#1A1E20" stroke-width="4" />
      <rect x="1244" y="476" width="15" height="124" fill={s.night ? '#4E74D0' : '#FFF6D0'} stroke="#1A1E20" stroke-width="4" />
      {s.night && <path d="M1238 470 q18 -12 30 2 l8 150 q-12 16 -22 2 q-10 14 -20 -2 Z" fill="#3E62B4" stroke="#1E2E66" stroke-width="3" opacity="0.9" />}

      {/* The script on its stand, and the stool */}
      <path d="M1340 640 V700" stroke="#2E3234" stroke-width="9" />
      <path d="M1288 556 L1392 556 L1400 640 H1280 Z" fill="#3A2A22" stroke="#140C0A" stroke-width="4" />
      {has(s, 'cut') ? (
        <path d="M1318 564 H1362 L1366 630 H1314 Z" fill="#FBF8EE" stroke="#A8A08A" stroke-width="3" />
      ) : (
        <g>
          <path d="M1294 564 Q1320 556 1340 566 Q1362 556 1386 564 L1392 630 Q1364 622 1340 632 Q1314 622 1288 630 Z" fill="#FBF8EE" stroke="#A8A08A" stroke-width="3" />
          <path d="M1340 566 V632 M1302 578 h28 M1300 590 h30 M1300 602 h26 M1350 578 h28 M1350 590 h32 M1350 602 h24" stroke="#6A6458" stroke-width="3" />
        </g>
      )}
      <path d="M1300 752 V822 M1380 752 V822" stroke="#5A3A22" stroke-width="11" />
      <rect x="1288" y="740" width="104" height="16" rx="4" fill="#8A5E38" stroke="#2E1C0E" stroke-width="4" />
      {where(s, 'pot') === 'start' && (
        <g transform="translate(1340 741) scale(0.78)">
          <Vine x={0} y={0} grown={false} />
        </g>
      )}

      {/* The gap in the curtains, and the stage beyond it */}
      <path d="M1420 60 H1600 V850 H1420 Z" fill={s.night ? '#5A72B8' : { none: '#C9A884', harbor: '#BFDCE2', forest: '#B4CFA0', roofs: '#E6C4A8' }[s.drop]} />
      <path d="M1410 0 H1476 Q1452 300 1478 560 T1462 860 H1410 Q1426 420 1410 0 Z" fill="#7E1E26" stroke="#3E0C12" stroke-width="5" />
      <path d="M1434 0 Q1444 440 1430 858" stroke="#4E1018" stroke-width="7" fill="none" />
      <path d="M1600 0 H1566 Q1546 400 1572 860 H1600 Z" fill="#7E1E26" stroke="#3E0C12" stroke-width="5" />
    </g>
  );
}

// ---- The dressing room ----

function Dressing({ s, id }: ScenePicture<TheatreState>) {
  return (
    <g>
      <Backdrop id={id} scheme={1} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }} open right={false} />
      {/* The trunk */}
      <ellipse cx="325" cy={FLOOR_Y + 6} rx="150" ry="10" fill="#000" opacity="0.25" />
      <path d="M194 716 Q200 670 226 664 H424 Q450 670 456 716 Z" fill="#8A5E38" stroke="#2E1C0E" stroke-width="5" />
      <rect x="194" y="716" width="262" height="106" fill="#7A5230" stroke="#2E1C0E" stroke-width="5" />
      <path d="M244 664 V822 M406 664 V822" stroke="#C9A24A" stroke-width="11" />
      <rect x="306" y="704" width="38" height="34" rx="4" fill="#C9A24A" stroke="#4A3410" stroke-width="3" />
      {where(s, 'silk') === 'start' && <path d="M344 718 q28 -10 44 8 q16 26 4 46 q-22 8 -26 -14 q-2 -24 -24 -28 Z" fill="#3E62B4" stroke="#1E2E66" stroke-width="3" />}
      {/* The dressing table */}
      <rect x="600" y="268" width="400" height="300" rx="14" fill="#E9DCC0" stroke="#6A4A24" stroke-width="6" />
      <rect x="632" y="300" width="336" height="268" fill="#B9D0D6" stroke="#6A4A24" stroke-width="4" />
      <path d="M660 540 L780 320 M712 548 L820 344" stroke="#fff" stroke-width="13" opacity="0.5" />
      {[616, 984].map((x) => [300, 350, 400, 450, 500].map((y) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="21" fill="#FFE9A0" opacity="0.45" /><circle cx={x} cy={y} r="11" fill="#FFF6D0" stroke="#C9A24A" stroke-width="3" /></g>))}
      {[680, 740, 800, 860, 920].map((x) => <g key={x}><circle cx={x} cy="284" r="21" fill="#FFE9A0" opacity="0.45" /><circle cx={x} cy="284" r="11" fill="#FFF6D0" stroke="#C9A24A" stroke-width="3" /></g>)}
      <ellipse cx="800" cy={FLOOR_Y + 6} rx="280" ry="11" fill="#000" opacity="0.25" />
      <path d="M576 660 V822 M1024 660 V822" stroke="#A87E50" stroke-width="24" />
      <rect x="546" y="640" width="508" height="30" rx="5" fill="#C9A06E" stroke="#4E3218" stroke-width="5" />
      <path d="M590 670 H1010 V728 H590 Z M800 670 V728" fill="#B98E5E" stroke="#4E3218" stroke-width="4" />
      {[695, 905].map((x) => <circle key={x} cx={x} cy="700" r="8" fill="#E0B84E" stroke="#4A3410" stroke-width="2.5" />)}
      {where(s, 'jar') === 'start' && <JarShape x={632} y={614} s={1.05} glow={false} />}
      {where(s, 'mirror') === 'start' && <StandMirror x={780} y={638} s={0.85} turn={2} />}
      {[[698, '#C2452E'], [716, '#E2B04A'], [852, '#5E8AA8']].map(([x, c]) => <path key={x} d={`M${(x as number) - 6} 640 v-30 l6 -10 l6 10 v30 Z`} fill={c as string} stroke={ink} stroke-width="2.5" />)}
      {/* The snow globe: the last act, very small */}
      <g>
        <path d="M898 640 L908 606 H992 L1002 640 Z" fill="#6A4426" stroke="#2E1C0E" stroke-width="4" />
        <circle cx="950" cy="556" r="60" fill="#5A78C8" stroke="#24304E" stroke-width="4" />
        <path d="M898 586 H1002 A60 60 0 0 1 898 586 Z" fill="#B98E5E" stroke="#6A4A2C" stroke-width="2.5" />
        <g transform="translate(936 592)"><Puppet who="sailor" x={0} y={0} s={0.2} heart strings={false} reaching /></g>
        <g transform="translate(966 592)"><Puppet who="lamplighter" x={0} y={0} s={0.2} heart strings={false} reaching face={-1} /></g>
        {[[916, 530], [930, 556], [948, 512], [962, 534], [980, 548], [990, 572], [910, 566], [952, 556], [970, 516], [926, 584]].map(([x = 0, y = 0]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill="#fff" />)}
        <path d="M908 532 Q922 508 944 502" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="0.8" />
      </g>
      {/* The two costumes */}
      <path d="M1130 822 V320 M1510 822 V320 M1116 320 H1524 M1106 822 H1154 M1486 822 H1534" stroke="#8A9698" stroke-width="11" stroke-linecap="round" />
      <path d="M1200 320 v26 M1440 320 v26" stroke="#5E686A" stroke-width="6" />
      <path d="M1152 372 Q1200 334 1248 372 L1256 600 H1146 Z" fill="#2E4E7E" stroke={ink} stroke-width="4" />
      <path d="M1246 374 L1318 420 L1308 446 L1244 420 Z" fill="#2E4E7E" stroke={ink} stroke-width="4" />
      <path d="M1200 352 V600 M1176 358 L1200 400 L1224 358" fill="none" stroke="#16294A" stroke-width="4" />
      {[430, 480, 530].map((y) => <circle key={y} cx="1212" cy={y} r="5" fill="#E0B84E" />)}
      <path d="M1396 372 Q1440 334 1484 372 Q1506 520 1514 640 Q1440 664 1366 640 Q1374 520 1396 372 Z" fill="#8A3A4E" stroke={ink} stroke-width="4" />
      <path d="M1396 380 L1330 428 L1340 452 L1394 428 Z" fill="#8A3A4E" stroke={ink} stroke-width="4" />
      <path d="M1440 356 V650 M1412 420 Q1402 540 1398 640 M1468 420 Q1478 540 1482 640" fill="none" stroke="#5E2234" stroke-width="4" />
    </g>
  );
}

// ---- Under the stage ----

function Below({ s }: ScenePicture<TheatreState>) {
  const first = (['lamp-heart', 'mirror', 'pot'] as const).find((t) => where(s, t) === 'fallen');
  const tint = { none: '#E6D2B0', harbor: '#CFE4E6', forest: '#CFE0B0', roofs: '#E6D6CC' }[s.drop];
  return (
    <g>
      <rect width={STAGE_W} height={FLOOR_Y} fill="#7C7068" />
      {Array.from({ length: 14 }, (_, r) => <path key={r} d={`M0 ${r * 62} H1600 ${Array.from({ length: 13 }, (_, i) => `M${i * 140 + (r % 2) * 70} ${r * 62} v62`).join(' ')}`} stroke="#5E544E" stroke-width="5" fill="none" />)}
      <rect y={FLOOR_Y} width={STAGE_W} height={STAGE_H - FLOOR_Y} fill="#8A7E6E" />
      {Array.from({ length: 30 }, (_, i) => <ellipse key={i} cx={(i * 233) % 1600} cy={840 + ((i * 71) % 150)} rx="20" ry="4" fill="#6E6458" opacity="0.6" />)}
      {/* The underside of the stage */}
      <rect width={STAGE_W} height="130" fill="#6A4628" stroke="#24140C" stroke-width="5" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 140 + 40} 0 V130`} stroke="#4A2E18" stroke-width="5" />)}
      {[0, 560, 1000, 1560].map((x) => <rect key={x} x={x} y="116" width="44" height={FLOOR_Y - 116} fill="#5A3A22" stroke="#24140C" stroke-width="5" />)}
      {s.trapOpen ? (
        <g>
          <path d="M690 0 H910 V134 H690 Z" fill={s.night ? '#6A84D0' : tint} stroke="#24140C" stroke-width="6" />
          <path d="M690 134 L684 280 H712 V134 Z" fill="#8A5E38" stroke="#24140C" stroke-width="5" />
          <path d="M910 134 L916 280 H888 V134 Z" fill="#8A5E38" stroke="#24140C" stroke-width="5" />
          <path d="M700 130 H900 L1010 800 H590 Z" fill={s.night ? '#A8BCF4' : '#FFF6DA'} opacity="0.35" />
          {s.drop !== 'none' && [[740, 260], [820, 340], [780, 450], [860, 520], [730, 600], [810, 640], [770, 340], [850, 420]].map(([x = 0, y = 0], i) => <ellipse key={i} class="sift" style={{ animationDelay: `${i * -280}ms` }} cx={x} cy={y} rx={s.drop === 'forest' ? 11 : 5} ry={5} fill={{ harbor: '#E2C894', forest: '#C08A42', roofs: '#2A2220' }[s.drop as 'harbor']} />)}
        </g>
      ) : (
        <g>
          <path d="M690 92 H910 V134 H690 Z" fill="#8A5E38" stroke="#24140C" stroke-width="6" />
          <path d="M800 92 V134 M716 112 h60 M824 112 h60" stroke="#24140C" stroke-width="5" />
        </g>
      )}
      {/* The wheel that works it */}
      <path d="M1145 822 V470" stroke="#3E4648" stroke-width="24" />
      <path d="M1145 480 V150 L900 110" stroke="#5E686A" stroke-width="7" fill="none" />
      <g class="trap-wheel" style={{ transform: `rotate(${s.trapOpen ? 150 : 0}deg)`, transformOrigin: '1145px 540px' }}>
        <circle cx="1145" cy="540" r="66" fill="none" stroke="#22282A" stroke-width="22" />
        <circle cx="1145" cy="540" r="66" fill="none" stroke="#A8443A" stroke-width="13" />
        {[0, 60, 120].map((a) => <path key={a} d="M1082 540 H1208" stroke="#A8443A" stroke-width="11" transform={`rotate(${a} 1145 540)`} />)}
        <circle cx="1145" cy="540" r="15" fill="#5E686A" stroke="#22282A" stroke-width="4" />
      </g>
      {/* The mattress and its heap */}
      <ellipse cx="800" cy="874" rx="260" ry="14" fill="#000" opacity="0.25" />
      <path d="M566 800 Q800 780 1034 800 L1046 866 Q800 886 554 866 Z" fill="#D9CDB4" stroke="#6A5E48" stroke-width="5" />
      <path d="M620 798 V872 M710 792 V878 M800 790 V880 M890 792 V878 M980 798 V872" stroke="#8AA0B4" stroke-width="7" opacity="0.7" />
      <path d="M624 800 Q700 720 800 742 Q910 722 976 800 Q800 822 624 800 Z" fill="#DCC08A" stroke="#A8854C" stroke-width="4" />
      <path d="M760 752 Q850 716 930 770 Q880 800 800 790 Z" fill="#3A302C" opacity="0.85" />
      {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${650 + i * 24} ${776 - ((i * 13) % 30)} q11 -10 22 0 q-11 8 -22 0`} fill={['#B8763A', '#C99A3E', '#9A5A2E'][i % 3]} stroke="#5E3A1C" stroke-width="1.5" />)}
      {first === 'lamp-heart' && <HeartShape x={800} y={744} s={1.15} mark="lamp" />}
      {first === 'mirror' && <g transform="translate(800 770) rotate(-24)"><StandMirror x={0} y={0} s={0.9} turn={2} /></g>}
      {first === 'pot' && <g transform="translate(800 776) rotate(14)"><Vine x={0} y={0} grown={false} /></g>}
      {/* The scene painter's corner */}
      <rect x="196" y="336" width="158" height="118" fill="#F4ECD6" stroke="#6A4A24" stroke-width="4" transform="rotate(-3 275 395)" />
      <path d="M216 366 h116 M216 384 h104 M216 402 h118 M216 420 h80" stroke="#6A4A24" stroke-width="4" transform="rotate(-3 275 395)" />
      <path d="M150 664 V822 M440 664 V822" stroke="#5A3A22" stroke-width="16" />
      <rect x="130" y="644" width="330" height="24" fill="#8A5E38" stroke="#24140C" stroke-width="4" />
      {[['#4E7A8E', 170], ['#7A9A5E', 234], ['#A8604A', 298], ['#F0C430', 372]].map(([c, x], i) => {
        const px = x as number;
        return (
          <g key={px}>
            <path d={`M${px - 26} 596 H${px + 26} V644 H${px - 26} Z`} fill="#AEB6BC" stroke="#22282A" stroke-width="4" />
            <ellipse cx={px} cy="596" rx="26" ry="8" fill={i === 3 ? '#F0C430' : '#5A5450'} stroke="#22282A" stroke-width="3.5" />
            <path d={`M${px - 26} 606 q4 22 10 4 q6 26 12 2`} fill={c as string} />
          </g>
        );
      })}
      {where(s, 'brush') === 'start' && <path d="M372 594 L402 520" stroke="#A8482E" stroke-width="11" stroke-linecap="round" />}
      <path d="M140 742 H450" stroke="#5A3A22" stroke-width="9" />
      <path d="M170 742 L186 800 H250 L262 742 Z M300 742 h110 v60 h-110 Z" fill="#9A8A74" stroke="#24140C" stroke-width="4" />
      {/* Steps up */}
      <path d="M1346 822 L1452 130 M1418 822 L1524 130" stroke="#7A5230" stroke-width="17" stroke-linecap="round" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${1356 + i * 11.6} ${762 - i * 76} h72`} stroke="#9A6C3E" stroke-width="13" />)}
      <path d="M1420 0 H1560 V134 H1420 Z" fill="#E6CDA8" stroke="#24140C" stroke-width="6" />
    </g>
  );
}

export function TheatreScene(props: ScenePicture<TheatreState>) {
  if (props.finale > 1) return <Wings {...props} />;
  const Room = { seats: Seats, wings: Wings, stage: Stage, dressing: Dressing, below: Below }[props.s.room];
  return <Room {...props} />;
}

export function TheatreGlow({ s, finale }: ScenePicture<TheatreState>) {
  if (finale > 1) return null;
  if (s.room === 'stage') return <StageGlow s={s} finale={finale} />;
  if (s.room === 'seats' && boxLit(s)) return <path d={`M960 640 L${ROYAL.x + 10} ${ROYAL.y + 20} L${ROYAL.x + ROYAL.w - 10} ${ROYAL.y + ROYAL.h - 20} L700 690 Z`} fill="#FFF8C8" opacity="0.22" />;
  return null;
}
