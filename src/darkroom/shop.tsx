// The shop at the front: the door with its three locks, the portraits, the
// counter with the till and the order book, the prices, and the mended window.

import { Backdrop } from '../ui/Backdrop';
import { WALKWAY_DOOR } from '../ui/glitchArt';
import { Doorway } from '../ui/ObjectArt';
import type { ScenePlace } from '../ui/SceneGame';
import type { Box } from '../ui/Systems';
import { FLOOR_Y, STAGE_H, STAGE_W } from '../ui/theme';
import { has, LETTERS, NEXT_LIGHT, SHAPES, where, type DarkroomState, type Light } from './rules';
import { CoffeePot, ink, ShapeIcon, Sitter, WallPicture } from './things';

export const around = (x: number, y: number, w: number, h = w): Box => ({ x: x - w / 2, y: y - h / 2, w, h });

// ---- The switch, the same in every room ----

const LIGHT_NAMES: Record<Light, string> = { white: 'white', red: 'red', out: 'out' };

export function switchPlace(s: DarkroomState, x: number, y: number): ScenePlace {
  return { label: `The light switch. The light is ${LIGHT_NAMES[s.light]}; next is ${LIGHT_NAMES[NEXT_LIGHT[s.light]]}`, box: around(x, y, 104, 168), move: { type: 'light', to: NEXT_LIGHT[s.light] } };
}

export function SwitchArt({ s, x, y }: { s: DarkroomState; x: number; y: number }) {
  const turn = { white: -58, red: 0, out: 58 }[s.light];
  return (
    <g>
      <rect x={x - 42} y={y - 70} width="84" height="140" rx="10" fill="#E6DCC6" stroke={ink} stroke-width="4" />
      <circle cx={x - 24} cy={y - 46} r="11" fill="#FFFDF0" stroke={ink} stroke-width="3" />
      <circle cx={x} cy={y - 54} r="11" fill="#D93A2A" stroke={ink} stroke-width="3" />
      <circle cx={x + 24} cy={y - 46} r="11" fill="#1E1A18" stroke={ink} stroke-width="3" />
      <circle cx={x} cy={y + 14} r="31" fill="#3A2E28" stroke={ink} stroke-width="4" />
      <g class="knob" style={{ transform: `rotate(${turn}deg)`, transformOrigin: `${x}px ${y + 14}px` }}>
        <path d={`M${x} ${y + 34} V${y - 14}`} stroke="#E0B84E" stroke-width="13" stroke-linecap="round" />
      </g>
    </g>
  );
}

// ---- Where things are ----

const DOOR: Box = { x: 1190, y: 296, w: 252, h: 524 };
const SHAPES_Y = 418;
const LETTERS_Y = 506;
const KEYHOLE = { x: 1316, y: 590 };
const shapeX = (i: number) => DOOR.x + 48 + i * 52;
const letterX = (i: number) => DOOR.x + 32 + i * 42;
const TILL: Box = { x: 806, y: 448, w: 170, h: 146 };
const tillKey = (n: number) => ({ x: TILL.x + 22 + (n % 5) * 31.5, y: TILL.y + 84 + Math.floor(n / 5) * 31 });
const LIST: Box = { x: 574, y: 146, w: 190, h: 250 };
const WINDOW: Box = { x: 866, y: 126, w: 258, h: 270 };
const PANE: Box = { x: WINDOW.x + 92, y: WINDOW.y + 139, w: 74, h: 119 };
const EMPTY_FRAME: Box = { x: 284, y: 186, w: 146, h: 186 };
const FRAMES: [number, number, number, number, 'her' | 'him'][] = [
  [168, 112, 96, 116, 'her'], [168, 244, 96, 116, 'him'], [168, 376, 96, 116, 'her'],
  [450, 112, 96, 116, 'him'], [450, 244, 96, 116, 'her'], [450, 376, 96, 116, 'him'],
  [300, 72, 114, 92, 'him'], [300, 396, 114, 92, 'her'],
];
const SWITCH = { x: 1086, y: 520 };

export const SHOP_LOOKS = {
  locks: { room: 'shop' as const, camera: { x: 1076, y: 366, w: 480, h: 300 }, spot: 'front-door' as const, plain: 'The three locks on the front door.' },
  till: { room: 'shop' as const, camera: { x: 748, y: 424, w: 304, h: 190 }, spot: 'till' as const, plain: 'The till.' },
  list: { room: 'shop' as const, camera: { x: 448, y: 130, w: 448, h: 280 }, spot: 'price-list' as const, plain: 'The price list.' },
  window: { room: 'shop' as const, camera: { x: 771, y: 110, w: 480, h: 300 }, spot: 'window' as const, plain: 'The shop window.' },
};

export function shopPlaces(s: DarkroomState): ScenePlace[] {
  return [
    { label: 'Doorway to the studio', box: { x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }, move: { type: 'go', to: 'studio' } },
    { label: 'Portraits, all over the wall', box: { x: 160, y: 66, w: 394, h: 436 }, spot: 'portraits' },
    { label: 'An empty frame, in the middle', box: EMPTY_FRAME, spot: 'empty-frame' },
    { label: where(s, 'coffee') === 'start' ? 'A coffee pot on a little stove' : 'A little stove', box: { x: 178, y: 540, w: 150, h: 280 }, spot: 'coffee' },
    { label: 'The order book, open on the counter', box: { x: 452, y: 536, w: 180, h: 70 }, spot: 'ledger' },
    { label: 'A price list', box: LIST, look: 'list' },
    { label: 'The till', box: TILL, look: 'till' },
    { label: 'The shop window', box: WINDOW, look: 'window' },
    { label: 'The front door, with three locks', box: DOOR, look: 'locks' },
    switchPlace(s, SWITCH.x, SWITCH.y),
    // Looking closer
    { in: 'list', label: 'The price list', box: LIST, spot: 'price-list' },
    { in: 'window', label: 'The shop window', box: WINDOW, spot: 'window' },
    { in: 'window', label: where(s, 'neg-him') === 'start' ? 'A dark pane' : 'A missing pane', box: PANE, spot: 'pane' },
    ...(has(s, 'till') ? [{ in: 'till', label: 'The open drawer', box: { x: TILL.x - 10, y: TILL.y, w: TILL.w + 20, h: TILL.h }, spot: 'till' }] : Array.from({ length: 10 }, (_, n): ScenePlace => ({ in: 'till', label: `Key ${n}`, box: around(tillKey(n).x, tillKey(n).y, 31, 30), move: { type: 'press', i: n } }))),
    ...(has(s, 'lock-shapes') ? [] : s.shapes.map((n, i): ScenePlace => ({ in: 'locks', label: `Wheel ${i + 1}: ${SHAPES[n]}`, box: around(shapeX(i), SHAPES_Y, 50, 66), move: { type: 'shape', i } }))),
    ...(has(s, 'lock-word') ? [] : s.letters.map((n, i): ScenePlace => ({ in: 'locks', label: `Letter ${i + 1}: ${LETTERS[i]?.[n]}`, box: around(letterX(i), LETTERS_Y, 41, 62), move: { type: 'letter', i } }))),
    { in: 'locks', label: 'A big keyhole', box: around(KEYHOLE.x, KEYHOLE.y, 110, 80), spot: 'keyhole' },
  ];
}

// ---- The drawing ----

function Frame({ b, children }: { b: Box; children?: preact.ComponentChildren }) {
  return (
    <g>
      <rect x={b.x - 8} y={b.y - 8} width={b.w + 16} height={b.h + 16} fill="url(#g-brass)" stroke={ink} stroke-width="3" />
      <svg x={b.x} y={b.y} width={b.w} height={b.h} viewBox="0 0 100 120" preserveAspectRatio="xMidYMid slice">
        {children}
      </svg>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke={ink} stroke-width="2.5" />
    </g>
  );
}

export function FrontDoor({ s, open }: { s: DarkroomState; open: boolean }) {
  const d = DOOR;
  const done = (f: 'lock-key' | 'lock-shapes' | 'lock-word') => has(s, f);
  const bolt = (y: number, off: boolean) => (
    <g>
      <rect x={d.x + d.w - 12} y={y - 12} width="46" height="24" fill="#3A3230" stroke={ink} stroke-width="3" />
      <rect class="bolt" x={d.x + d.w - 26} y={y - 8} width="52" height="16" rx="4" fill="url(#g-steel)" stroke={ink} stroke-width="3" style={{ transform: `translateX(${off ? -22 : 0}px)` }} />
    </g>
  );
  return (
    <g>
      <path d={`M${d.x - 20} ${d.y + d.h} V${d.y - 20} H${d.x + d.w + 20} V${d.y + d.h} Z`} fill="#43291A" stroke={ink} stroke-width="4" />
      <rect x={d.x} y={d.y} width={d.w} height={d.h} fill="#26304E" />
      {open && (
        <g>
          {/* The street, early: a lamp, a wet road, and somebody's suitcase long gone */}
          <rect x={d.x} y={d.y} width={d.w} height="330" fill="#F2B27A" />
          <circle cx={d.x + 170} cy={d.y + 250} r="46" fill="#FFE9B0" />
          <path d={`M${d.x} ${d.y + 250} h60 v-90 h40 v90 h30 v-50 h50 v50 h72 v80 H${d.x} Z`} fill="#8A5E6A" />
          <path d={`M${d.x} ${d.y + 320} H${d.x + d.w} V${d.y + d.h} H${d.x} Z`} fill="#6E6A78" />
          <path d={`M${d.x + 100} ${d.y + 320} L${d.x + 40} ${d.y + d.h} H${d.x + 220} L${d.x + 150} ${d.y + 320} Z`} fill="#D9A07A" opacity="0.6" />
        </g>
      )}
      <g class="front-door" style={{ transformOrigin: `${d.x}px 0px`, transform: open ? 'scaleX(0.14)' : 'none' }}>
        <rect x={d.x} y={d.y} width={d.w} height={d.h} fill="#2E5A4E" stroke={ink} stroke-width="4" />
        <rect x={d.x + 24} y={d.y + 20} width={d.w - 48} height="62" fill="#26443C" stroke={ink} stroke-width="3" />
        <text x={d.x + d.w / 2} y={d.y + 60} text-anchor="middle" font-size="25" font-weight="700" fill="#E0B84E" letter-spacing="3">PORTRAITS</text>
        <rect x={d.x + 24} y={d.y + 350} width={d.w - 48} height="148" fill="#26443C" stroke={ink} stroke-width="3" />
        {/* Four wheels of shapes */}
        <rect x={d.x + 14} y={SHAPES_Y - 40} width={d.w - 28} height="80" rx="9" fill={done('lock-shapes') ? '#8AA06A' : 'url(#g-brass-dark)'} stroke={ink} stroke-width="4" />
        {s.shapes.map((n, i) => (
          <g key={i}>
            <rect x={shapeX(i) - 22} y={SHAPES_Y - 31} width="44" height="62" rx="6" fill="#F6F0DE" stroke={ink} stroke-width="3" />
            <path d={`M${shapeX(i) - 22} ${SHAPES_Y - 22} h44 M${shapeX(i) - 22} ${SHAPES_Y + 22} h44`} stroke="#C9BFA4" stroke-width="3" />
            <ShapeIcon shape={SHAPES[n] ?? 'boat'} x={shapeX(i)} y={SHAPES_Y} s={0.6} width={6.5} />
          </g>
        ))}
        {/* Five wheels of letters */}
        <rect x={d.x + 8} y={LETTERS_Y - 36} width={d.w - 34} height="72" rx="9" fill={done('lock-word') ? '#8AA06A' : 'url(#g-brass-dark)'} stroke={ink} stroke-width="4" />
        {s.letters.map((n, i) => (
          <g key={i}>
            <rect x={letterX(i) - 19} y={LETTERS_Y - 28} width="38" height="56" rx="6" fill="#F6F0DE" stroke={ink} stroke-width="3" />
            <path d={`M${letterX(i) - 19} ${LETTERS_Y - 20} h38 M${letterX(i) - 19} ${LETTERS_Y + 20} h38`} stroke="#C9BFA4" stroke-width="3" />
            <text x={letterX(i)} y={LETTERS_Y + 12} text-anchor="middle" font-size="34" font-weight="700" fill={ink}>{LETTERS[i]?.[n]}</text>
          </g>
        ))}
        {/* The keyhole */}
        <rect x={KEYHOLE.x - 25} y={KEYHOLE.y - 36} width="50" height="72" rx="9" fill={done('lock-key') ? '#8AA06A' : 'url(#g-brass-dark)'} stroke={ink} stroke-width="4" />
        <path d={`M${KEYHOLE.x} ${KEYHOLE.y - 18} a10 10 0 0 1 6 18 l5 20 h-22 l5 -20 a10 10 0 0 1 6 -18 Z`} fill="#140C08" />
      </g>
      {!open && bolt(SHAPES_Y, done('lock-shapes'))}
      {!open && bolt(LETTERS_Y, done('lock-word'))}
      {!open && bolt(KEYHOLE.y, done('lock-key'))}
    </g>
  );
}

const PRICES: [string, string][] = [['In the garden', '$2.50'], ['By the sea', '$3.25'], ['By moonlight', '$4.75'], ['On horseback', '$8.00']];

/** `together` is the ending: the picture that was always missing, in its frame. */
export function Shop({ s, id, open, together }: { s: DarkroomState; id: string; open: boolean; together: boolean }) {
  const red = s.light === 'red';
  return (
    <g>
      <Backdrop id={id} scheme={0} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }} open right={false} />
      {/* Her and him, and never both */}
      {FRAMES.map(([x, y, w, h, who], i) => (
        <Frame key={i} b={{ x, y, w, h }}>
          <g style={{ filter: 'grayscale(1) sepia(0.5)' }}>
            <rect width="100" height="120" fill={['#B9AF9C', '#A8A090', '#C4BAA4'][i % 3]} />
            <path d={i % 2 ? 'M0 92 Q50 78 100 92 V120 H0 Z' : 'M0 84 H100 V120 H0 Z'} fill="#8A8070" />
            <Sitter who={who} x={50} y={i % 3 === 1 ? 168 : 206} s={i % 3 === 1 ? 0.42 : 0.56} face={i % 2 ? -1 : 1} />
          </g>
        </Frame>
      ))}
      <rect x={EMPTY_FRAME.x - 14} y={EMPTY_FRAME.y - 14} width={EMPTY_FRAME.w + 28} height={EMPTY_FRAME.h + 28} fill="url(#g-brass)" stroke={ink} stroke-width="4" />
      <rect x={EMPTY_FRAME.x} y={EMPTY_FRAME.y} width={EMPTY_FRAME.w} height={EMPTY_FRAME.h} fill="#3A3028" stroke={ink} stroke-width="3" />
      {together ? (
        <svg x={EMPTY_FRAME.x} y={EMPTY_FRAME.y} width={EMPTY_FRAME.w} height={EMPTY_FRAME.h} viewBox="65 0 470 600" preserveAspectRatio="xMidYMid slice">
          <WallPicture whose="both" />
        </svg>
      ) : (
        <path d={`M${EMPTY_FRAME.x + 12} ${EMPTY_FRAME.y + 150} L${EMPTY_FRAME.x + 80} ${EMPTY_FRAME.y + 14}`} stroke="#fff" stroke-width="8" opacity="0.12" />
      )}
      <rect x={EMPTY_FRAME.x + 28} y={EMPTY_FRAME.y + EMPTY_FRAME.h - 4} width={EMPTY_FRAME.w - 56} height="20" rx="3" fill="#E9CF8A" stroke={ink} stroke-width="2.5" />
      <path d={`M${EMPTY_FRAME.x + 38} ${EMPTY_FRAME.y + EMPTY_FRAME.h + 6} h${EMPTY_FRAME.w - 76}`} stroke={ink} stroke-width="3" stroke-dasharray="9 5" />

      {/* The stove, for customers who had to wait */}
      <ellipse cx="253" cy={FLOOR_Y + 6} rx="78" ry="9" fill="#000" opacity="0.25" />
      <path d="M200 820 V790 H306 V820 M214 820 v8 M292 820 v8" stroke={ink} stroke-width="8" fill="none" />
      <rect x="194" y="622" width="118" height="172" rx="9" fill="#3A3E42" stroke={ink} stroke-width="4" />
      <rect x="182" y="608" width="142" height="18" rx="5" fill="#4E5458" stroke={ink} stroke-width="4" />
      <rect x="214" y="654" width="78" height="62" rx="5" fill="#22262A" stroke={ink} stroke-width="3" />
      <path d="M228 668 v34 M246 668 v34 M264 668 v34 M280 668 v34" stroke="#5E666A" stroke-width="4" />
      {where(s, 'coffee') === 'start' && <CoffeePot x={254} y={608} s={0.95} />}

      {/* The counter */}
      <ellipse cx="706" cy={FLOOR_Y + 8} rx="316" ry="12" fill="#000" opacity="0.25" />
      <rect x="412" y="612" width="588" height="210" fill="#6E4428" stroke={ink} stroke-width="4" />
      {[0, 1, 2].map((i) => <rect key={i} x={436 + i * 186} y="640" width="166" height="160" fill="#7E5230" stroke="#4A2C18" stroke-width="4" />)}
      <rect x="396" y="590" width="620" height="26" rx="4" fill="#9A6C3E" stroke={ink} stroke-width="4" />
      {/* The order book */}
      <path d="M458 592 L470 556 Q508 544 542 558 Q578 544 614 556 L628 592 Z" fill="#FBF6E6" stroke={ink} stroke-width="3.5" />
      <path d="M542 558 V592 M482 566 h44 M480 575 h46 M478 584 h36 M558 566 h46 M558 575 h50 M560 584 h30" stroke="#7A6E5A" stroke-width="2.5" />
      <path d="M636 590 L664 540" stroke="#3E5A7A" stroke-width="7" stroke-linecap="round" />

      {/* The price list */}
      <rect x={LIST.x} y={LIST.y} width={LIST.w} height={LIST.h} fill="#FBF6E6" stroke={ink} stroke-width="4" />
      <text x={LIST.x + LIST.w / 2} y={LIST.y + 34} text-anchor="middle" font-size="22" font-weight="700" fill={ink}>PORTRAITS</text>
      <path d={`M${LIST.x + 18} ${LIST.y + 46} h${LIST.w - 36}`} stroke={ink} stroke-width="3" />
      {PRICES.map(([name, price], i) => {
        const y = LIST.y + 82 + i * 46;
        return (
          <g key={name}>
            <text x={LIST.x + 14} y={y} font-size="17" fill={ink}>{name}</text>
            <text x={LIST.x + LIST.w - 14} y={y} text-anchor="end" font-size="19" font-weight="700" fill={ink}>{price}</text>
            {/* Red paint: in red light it is only more light. */}
            {!red && <path d={`M${LIST.x + LIST.w - 72} ${y - 12} l62 -5 l-60 10 l64 -2 l-66 8 l62 2`} fill="none" stroke="#C22E20" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" />}
            {!red && i % 2 === 0 && <path d={`M${LIST.x + LIST.w - 40} ${y + 2} v${14 + i * 4}`} stroke="#C22E20" stroke-width="5" stroke-linecap="round" />}
          </g>
        );
      })}

      {/* The till */}
      <path d={`M${TILL.x + 8} ${TILL.y + 60} Q${TILL.x + 10} ${TILL.y + 14} ${TILL.x + 40} ${TILL.y + 10} H${TILL.x + TILL.w - 40} Q${TILL.x + TILL.w - 10} ${TILL.y + 14} ${TILL.x + TILL.w - 8} ${TILL.y + 60} Z`} fill="#B5853A" stroke={ink} stroke-width="4" />
      <rect x={TILL.x + 34} y={TILL.y + 20} width={TILL.w - 68} height="32" rx="4" fill="#1E2A22" stroke={ink} stroke-width="3" />
      <text x={TILL.x + TILL.w / 2} y={TILL.y + 45} text-anchor="middle" font-size="25" font-weight="700" fill="#E9F2B0" letter-spacing="2">{s.rung ? `$${s.rung[0]}.${s.rung.slice(1).padEnd(2, '–')}` : '$–.––'}</text>
      <path d={`M${TILL.x} ${TILL.y + 58} H${TILL.x + TILL.w} V${TILL.y + 134} H${TILL.x} Z`} fill="url(#g-brass)" stroke={ink} stroke-width="4" />
      {Array.from({ length: 10 }, (_, n) => {
        const k = tillKey(n);
        return (
          <g key={n}>
            <circle cx={k.x} cy={k.y} r="13" fill="#F6F0DE" stroke={ink} stroke-width="3" />
            <text x={k.x} y={k.y + 6} text-anchor="middle" font-size="17" font-weight="700" fill={ink}>{n}</text>
          </g>
        );
      })}
      {has(s, 'till') && <path d={`M${TILL.x + 6} ${TILL.y + 132} H${TILL.x + TILL.w - 6} L${TILL.x + TILL.w + 8} ${TILL.y + 166} H${TILL.x - 8} Z`} fill="#4A2E1A" stroke={ink} stroke-width="4" />}

      {/* The window, mended with whatever there was */}
      <rect x={WINDOW.x - 12} y={WINDOW.y - 12} width={WINDOW.w + 24} height={WINDOW.h + 24} fill="#5A3A24" stroke={ink} stroke-width="4" />
      {[0, 1, 2].map((c) => [0, 1].map((r) => {
        const b = { x: WINDOW.x + 6 + c * 86, y: WINDOW.y + 8 + r * 131, w: 74, h: 119 };
        const glass = [['#8AA6A8', '#A8B89A'], ['#9AB0B8', ''], ['#B8A88A', '#8AA0B0']][c]?.[r];
        if (!glass) return null;
        return (
          <g key={`${c}${r}`}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={glass} stroke={ink} stroke-width="3" />
            <path d={`M${b.x} ${b.y + 34} h${b.w} M${b.x} ${b.y + 70} h${b.w} M${b.x} ${b.y + 104} h${b.w}`} stroke="#3A4A4A" stroke-width="4" opacity="0.35" />
            <path d={`M${b.x + 12} ${b.y + 92} L${b.x + 52} ${b.y + 18}`} stroke="#fff" stroke-width="6" opacity="0.35" />
          </g>
        );
      }))}
      {where(s, 'neg-him') === 'start' ? (
        <g>
          <svg x={PANE.x} y={PANE.y} width={PANE.w} height={PANE.h} viewBox="240 0 360 580" preserveAspectRatio="xMidYMid slice">
            <WallPicture whose="him" negative />
            <rect width="600" height="600" fill="#6E7672" opacity="0.34" />
          </svg>
          <rect x={PANE.x} y={PANE.y} width={PANE.w} height={PANE.h} fill="none" stroke="#C9BFA4" stroke-width="5" />
        </g>
      ) : (
        <rect x={PANE.x} y={PANE.y} width={PANE.w} height={PANE.h} fill="#1E1814" stroke="#C9BFA4" stroke-width="4" />
      )}

      <SwitchArt s={s} x={SWITCH.x} y={SWITCH.y} />
      <FrontDoor s={s} open={open} />
    </g>
  );
}
