// The Dead Letter Office, drawn: the counter with its post office boxes, the
// postmaster's office, and the dead letter room. `placesIn` lists every spot to
// click, from the same numbers as the drawing.

import { Backdrop } from '../ui/Backdrop';
import { WALKWAY_DOOR } from '../ui/glitchArt';
import { Doorway } from '../ui/ObjectArt';
import type { ScenePicture, ScenePlace } from '../ui/SceneGame';
import type { Box } from '../ui/Systems';
import { FLOOR_Y, STAGE_H, STAGE_W } from '../ui/theme';
import { DIALS, has, WHEELS, where, type LettersState, type Spot, type Thing } from './rules';

export const ink = '#24180E';
const around = (x: number, y: number, w: number, h = w): Box => ({ x: x - w / 2, y: y - h / 2, w, h });
const go = (to: 'counter' | 'office' | 'dead') => ({ type: 'go', to });

// ---- Where things are ----

const boxAt = (n: number): Box => ({ x: 176 + ((n - 1) % 4) * 90, y: 150 + Math.floor((n - 1) / 4) * 114, w: 82, h: 104 });
const BOX7 = boxAt(7);
const dialAt = (i: number) => ({ x: BOX7.x + 24 + i * 34, y: BOX7.y + 80 });
const FRONT: Box = { x: 1262, y: 320, w: 210, h: 500 };
const LOCK = { x: 104, y: 590 };
const wheelAt = (i: number) => ({ x: LOCK.x - 40 + i * 40, y: LOCK.y });

export const LOOKS: Record<string, { room: 'counter' | 'office' | 'dead'; camera: Box; spot: Spot; plain: string }> = {
  box7: { room: 'counter', camera: { x: BOX7.x - 92, y: BOX7.y - 42, w: 272, h: 170 }, spot: 'box7', plain: 'Box 7.' },
  desk: { room: 'office', camera: { x: 330, y: 380, w: 640, h: 400 }, spot: 'desk', plain: 'The postmaster’s desk.' },
  lock: { room: 'office', camera: { x: 0, y: 470, w: 272, h: 170 }, spot: 'dead-door', plain: 'The lock on the dead letter room.' },
};

export function placesIn(s: LettersState): ScenePlace[] {
  if (s.room === 'counter')
    return [
      { label: 'Doorway to the postmaster’s office', box: { x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }, move: go('office') },
      { label: 'Twelve post office boxes', box: { x: 168, y: 140, w: 362, h: 350 }, spot: 'boxes' },
      { label: 'Box 7', box: BOX7, look: 'box7' },
      { label: 'A notice for night staff', box: { x: 580, y: 156, w: 140, h: 150 }, spot: 'notice' },
      { label: 'A returned envelope, pinned up', box: { x: 640, y: 296, w: 150, h: 96 }, spot: 'returned' },
      { label: 'A map of the town', box: { x: 820, y: 136, w: 300, h: 250 }, spot: 'map' },
      { label: 'The lost property box', box: { x: 590, y: 520, w: 140, h: 86 }, spot: 'lost' },
      { label: 'A letter scale', box: { x: 860, y: 500, w: 110, h: 104 }, spot: 'scale' },
      { label: 'A bell', box: around(1070, 574, 70, 60), spot: 'bell' },
      { label: 'The front door', box: FRONT, spot: 'front-door' },
      { in: 'box7', label: 'Box 7', box: { x: BOX7.x, y: BOX7.y, w: BOX7.w, h: 62 }, spot: 'box7' },
      ...(has(s, 'box-open') ? [] : s.dials.map((n, i): ScenePlace => ({ in: 'box7', label: `Dial ${i + 1}: ${DIALS[i]?.[n]}`, box: around(dialAt(i).x, dialAt(i).y, 32, 36), move: { type: 'dial', i } }))),
    ];
  if (s.room === 'office')
    return [
      { label: 'Doorway back to the counter', box: { x: STAGE_W - 140, y: FLOOR_Y - 300, w: 130, h: 300 }, move: go('counter') },
      has(s, 'dead-door') ? { label: 'The door to the dead letter room', box: { x: 26, y: 400, w: 160, h: 420 }, move: go('dead') } : { label: 'The door to the dead letter room, locked', box: { x: 26, y: 400, w: 160, h: 420 }, look: 'lock' },
      { label: 'The postmaster’s desk', box: { x: 330, y: 400, w: 620, h: 420 }, look: 'desk' },
      { label: 'A mirror', box: { x: 990, y: 210, w: 160, h: 260 }, spot: 'mirror' },
      { label: 'A calendar', box: { x: 540, y: 170, w: 150, h: 190 }, spot: 'calendar' },
      { label: has(s, 'stove') ? 'A little stove, burning' : 'A little iron stove', box: { x: 1176, y: 480, w: 200, h: 340 }, spot: 'stove' },
      { in: 'desk', label: 'The desk', box: { x: 340, y: 596, w: 600, h: 120 }, spot: 'desk' },
      { in: 'desk', label: 'A green lamp', box: { x: 346, y: 420, w: 120, h: 170 }, spot: 'lamp' },
      { in: 'desk', label: where(s, 'blotter') === 'start' ? 'Blotting paper, covered in ink' : 'The blotter pad', box: { x: 470, y: 548, w: 200, h: 54 }, spot: 'blotter' },
      { in: 'desk', label: 'The typewriter', box: { x: 690, y: 500, w: 190, h: 100 }, spot: 'typewriter' },
      ...(where(s, 'ribbon') === 'start' ? [{ in: 'desk', label: 'The typewriter ribbon, on its two spools', box: { x: 696, y: 462, w: 184, h: 56 }, spot: 'ribbon' as Spot }] : []),
      ...(has(s, 'dead-door') ? [] : s.wheels.map((n, i): ScenePlace => ({ in: 'lock', label: `Wheel ${i + 1}: ${WHEELS[i]?.[n]}`, box: around(wheelAt(i).x, wheelAt(i).y, 36, 46), move: { type: 'wheel', i } }))),
      { in: 'lock', label: 'The sign on the door', box: { x: 46, y: 486, w: 116, h: 60 }, spot: 'dead-door' },
    ];
  return [
    { label: 'Doorway back to the office', box: { x: STAGE_W - 140, y: FLOOR_Y - 300, w: 130, h: 300 }, move: go('office') },
    { label: 'Pigeonholes full of letters', box: { x: 150, y: 110, w: 950, h: 440 }, spot: 'pigeonholes' },
    { label: 'A sign', box: { x: 1150, y: 150, w: 250, h: 120 }, spot: 'sign' },
    { label: 'A mail sack', box: { x: 1150, y: 640, w: 170, h: 180 }, spot: 'sack' },
    { label: 'A bundle of letters to Tom', box: { x: 520, y: 600, w: 160, h: 80 }, spot: 'nell-letters' },
    { label: 'A bundle of letters to Nell', box: { x: 820, y: 600, w: 160, h: 80 }, spot: 'tom-letters' },
    ...(where(s, 'lemon-letter') === 'start' ? [{ label: 'One more envelope', box: { x: 700, y: 610, w: 100, h: 70 }, spot: 'lemon-letter' as Spot }] : []),
  ];
}

// ---- Things ----

export function Envelope({ x, y, s = 1, angle = 0, tint = '#F4ECD6' }: { x: number; y: number; s?: number; angle?: number; tint?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`} stroke={ink} stroke-width="2.5">
      <rect x="-40" y="-25" width="80" height="50" fill={tint} />
      <path d="M-40 -25 L0 4 L40 -25" fill="none" />
      <rect x="22" y="-20" width="13" height="16" fill="#C2452E" stroke-width="1.5" />
      <path d="M-30 6 h30 M-30 14 h22" stroke-width="2" />
    </g>
  );
}

function Bundle({ x, y, tint }: { x: number; y: number; tint: string }) {
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => <Envelope key={i} x={x} y={y - i * 9} angle={[-4, 3, -2, 5, -1][i]} tint={tint} />)}
      <path d={`M${x - 44} ${y - 20} H${x + 44} M${x} ${y - 52} V${y + 26}`} stroke="#A8743A" stroke-width="5" />
    </g>
  );
}

export function LettersThing({ thing, s }: { thing: string; s: LettersState }) {
  switch (thing as Thing) {
    case 'matches':
      return (
        <g stroke={ink} stroke-width="3">
          <rect x="-34" y="-20" width="68" height="40" rx="3" fill="#C2452E" />
          <rect x="-26" y="-12" width="52" height="24" fill="#F4ECD6" />
          <path d="M-14 0 h28" stroke-width="5" />
        </g>
      );
    case 'ribbon':
      return (
        <g stroke={ink} stroke-width="3">
          <circle cx="-26" cy="0" r="20" fill="#3A3A40" />
          <circle cx="26" cy="0" r="20" fill="#3A3A40" />
          <path d="M-26 -20 H26 V-8 H-26 Z" fill="#1A1A1E" stroke-width="2" />
          <circle cx="-26" cy="0" r="6" fill="#C9D1D6" />
          <circle cx="26" cy="0" r="6" fill="#C9D1D6" />
        </g>
      );
    case 'blotter':
      return (
        <g stroke={ink} stroke-width="2.5">
          <rect x="-40" y="-28" width="80" height="56" fill="#E8B4B8" />
          <path d="M28 -16 h-46 M30 -4 h-38 M26 8 h-44 M24 18 h-30" stroke="#3E4E8A" stroke-width="3" />
        </g>
      );
    case 'lemon-letter':
      return (
        <g stroke={ink} stroke-width="2.5">
          <rect x="-30" y="-34" width="60" height="68" fill="#FBF6E2" />
          {s.flags.includes('read-lemon') && <path d="M-20 -22 h36 M-20 -12 h40 M-20 -2 h32 M-20 8 h38 M-20 18 h22" stroke="#8A5A1E" stroke-width="3" />}
          <ellipse cx="18" cy="22" rx="10" ry="7" fill="#F0D84A" stroke-width="2" />
        </g>
      );
    case 'spare-key':
      return (
        <g fill="none" stroke-linecap="round">
          <path d="M-14 0 H40 M30 0 V14 M40 0 V16" stroke={ink} stroke-width="11" />
          <circle cx="-28" cy="0" r="14" stroke={ink} stroke-width="11" />
          <path d="M-14 0 H40 M30 0 V14 M40 0 V16" stroke="#C9A24A" stroke-width="6" />
          <circle cx="-28" cy="0" r="14" stroke="#C9A24A" stroke-width="6" />
        </g>
      );
    default:
      return null;
  }
}

// ---- The counter ----

function Counter({ s, id, open }: { s: LettersState; id: string; open: boolean }) {
  return (
    <g>
      <Backdrop id={id} scheme={3} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: 10, y: FLOOR_Y - 300, w: 130, h: 300 }} open right={false} />
      {/* The post office boxes */}
      <rect x="160" y="132" width="378" height="368" fill="#6A4426" stroke={ink} stroke-width="5" />
      {Array.from({ length: 12 }, (_, k) => {
        const n = k + 1;
        const b = boxAt(n);
        const open7 = n === 7 && has(s, 'box-open');
        return (
          <g key={n}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="3" fill={open7 ? '#1E140C' : 'url(#g-brass)'} stroke={ink} stroke-width="3" />
            {!open7 && (
              <g>
                <rect x={b.x + 12} y={b.y + 10} width={b.w - 24} height="40" fill={n === 7 ? '#3E3428' : '#14100C'} stroke={ink} stroke-width="2.5" />
                {n === 7 && <rect x={b.x + 20} y={b.y + 26} width="34" height="22" fill="#F4ECD6" stroke={ink} stroke-width="1.5" transform={`rotate(-8 ${b.x + 36} ${b.y + 36})`} />}
                {n === 7 && <circle cx={b.x + 58} cy={b.y + 40} r="6" fill="none" stroke="#C9A24A" stroke-width="3" />}
                <text x={b.x + b.w / 2} y={b.y + 68} text-anchor="middle" font-size="16" font-weight="700" fill={ink}>{n}</text>
                {[0, 1].map((i) => (
                  <g key={i}>
                    <circle cx={b.x + 24 + i * 34} cy={b.y + 88} r="11" fill="#F6F0DE" stroke={ink} stroke-width="2.5" />
                    <text x={b.x + 24 + i * 34} y={b.y + 93} text-anchor="middle" font-size="13" font-weight="700" fill={ink}>{n === 7 ? DIALS[i]?.[s.dials[i] ?? 0] : 'ABCDEFGH'[(n * 3 + i * 5) % 8]}</text>
                  </g>
                ))}
              </g>
            )}
            {open7 && (
              <g>
                <path d={`M${b.x + b.w} ${b.y} l26 -8 v${b.h + 4} l-26 12 Z`} fill="url(#g-brass)" stroke={ink} stroke-width="3" />
                <rect x={b.x + 14} y={b.y + 56} width="40" height="26" fill="#F4ECD6" stroke={ink} stroke-width="2" transform={`rotate(-6 ${b.x + 34} ${b.y + 68})`} />
              </g>
            )}
          </g>
        );
      })}
      {/* The notice board */}
      <rect x="566" y="140" width="236" height="262" fill="#B98A54" stroke={ink} stroke-width="4" />
      <rect x="580" y="156" width="140" height="150" fill="#FBF6E6" stroke={ink} stroke-width="2.5" transform="rotate(-2 650 230)" />
      <text x="650" y="186" text-anchor="middle" font-size="15" font-weight="700" fill={ink} transform="rotate(-2 650 230)">NIGHT STAFF</text>
      <path d="M596 202 h108 M596 218 h100 M596 234 h108 M596 250 h86 M596 266 h104 M596 282 h70" stroke="#7A6E5A" stroke-width="3" transform="rotate(-2 650 230)" />
      <g transform="rotate(5 715 344)">
        <rect x="640" y="300" width="150" height="90" fill="#F4ECD6" stroke={ink} stroke-width="2.5" />
        <path d="M640 300 L715 340 L790 300" fill="none" stroke={ink} stroke-width="2.5" />
        <path d="M660 372 h70 M660 382 h50" stroke={ink} stroke-width="2.5" />
        <rect x="684" y="318" width="96" height="30" rx="4" fill="none" stroke="#7A4A9A" stroke-width="4" transform="rotate(-12 732 333)" />
        <path d="M694 330 h76 M694 338 h60" stroke="#7A4A9A" stroke-width="3" transform="rotate(-12 732 333)" />
      </g>
      {[600, 700, 650].map((x, i) => <circle key={i} cx={x} cy={[160, 158, 304][i]} r="5" fill="#C2452E" stroke={ink} stroke-width="1.5" />)}
      {/* The map */}
      <rect x="820" y="136" width="300" height="250" fill="#EFE6CC" stroke={ink} stroke-width="4" />
      <g stroke="#B9A47A" stroke-width="12" stroke-linecap="round" fill="none">
        <path d="M840 190 H1100 M840 290 Q960 270 1100 300 M900 150 V370 M1020 150 Q1000 260 1040 370" />
      </g>
      <path d="M840 330 Q900 320 960 350 T1100 340" stroke="#7AA8C8" stroke-width="16" fill="none" />
      {[[870, 182, 'MILL LANE'], [960, 286, 'HARBOUR RD'], [1028, 180, 'ST ANNE’S']].map(([x, y, t]) => <text key={t as string} x={x as number} y={y as number} font-size="11" font-weight="700" fill={ink}>{t}</text>)}
      <path d="M836 362 h150" stroke="#C2452E" stroke-width="3" />
      <path d="M836 372 h110" stroke="#C2452E" stroke-width="3" />
      {/* The counter */}
      <ellipse cx="870" cy={FLOOR_Y + 8} rx="330" ry="12" fill="#000" opacity="0.25" />
      <rect x="556" y="612" width="628" height="210" fill="#5E3C24" stroke={ink} stroke-width="4" />
      {[0, 1, 2].map((i) => <rect key={i} x={578 + i * 198} y="640" width="178" height="160" fill="#6A4628" stroke="#3E2414" stroke-width="4" />)}
      <rect x="540" y="590" width="660" height="26" rx="4" fill="#8A5E38" stroke={ink} stroke-width="4" />
      {/* Lost property */}
      <path d="M594 590 V538 H726 V590" fill="#A8743A" stroke={ink} stroke-width="3.5" />
      <text x="660" y="566" text-anchor="middle" font-size="12" font-weight="700" fill={ink}>LOST PROPERTY</text>
      {where(s, 'matches') === 'start' && <rect x="696" y="576" width="22" height="13" fill="#C2452E" stroke={ink} stroke-width="2" />}
      <path d="M602 590 q10 -26 30 -18 q14 -10 22 6" fill="#4E3E5A" stroke={ink} stroke-width="2.5" />
      {/* The scale and the bell */}
      <path d="M884 590 h72 l-8 -16 h-56 Z M920 574 V522 M888 522 h64" fill="url(#g-brass-dark)" stroke={ink} stroke-width="3.5" />
      <path d="M884 522 q-6 14 10 14 h22 q14 0 8 -14 M932 522 q-6 14 10 14 h14 q14 0 8 -14" fill="url(#g-brass)" stroke={ink} stroke-width="3" />
      <path d="M1046 590 q0 -30 24 -32 q24 2 24 32 Z" fill="url(#g-brass)" stroke={ink} stroke-width="3" />
      <circle cx="1070" cy="552" r="6" fill="url(#g-brass)" stroke={ink} stroke-width="2.5" />
      {/* The front door */}
      <path d={`M${FRONT.x - 20} ${FRONT.y + FRONT.h} V${FRONT.y - 20} H${FRONT.x + FRONT.w + 20} V${FRONT.y + FRONT.h} Z`} fill="#43291A" stroke={ink} stroke-width="4" />
      <rect x={FRONT.x} y={FRONT.y} width={FRONT.w} height={FRONT.h} fill="#F2C88A" />
      {open && <path d={`M${FRONT.x} ${FRONT.y + 300} H${FRONT.x + FRONT.w} V${FRONT.y + FRONT.h} H${FRONT.x} Z M${FRONT.x + 40} ${FRONT.y + 200} h60 v100 h-60 Z`} fill="#A8B4A0" />}
      <g class="front-door" style={{ transformOrigin: `${FRONT.x}px 0px`, transform: open ? 'scaleX(0.15)' : 'none' }}>
        <rect x={FRONT.x} y={FRONT.y} width={FRONT.w} height={FRONT.h} fill="#7A2E2A" stroke={ink} stroke-width="4" />
        <rect x={FRONT.x + 20} y={FRONT.y + 20} width={FRONT.w - 40} height="200" fill="#C9D6D8" stroke={ink} stroke-width="4" />
        <text x={FRONT.x + FRONT.w / 2} y={FRONT.y + 100} text-anchor="middle" font-size="22" font-weight="700" fill="#8A6A1E" transform={`scale(-1 1) translate(${-2 * (FRONT.x + FRONT.w / 2)} 0)`}>POST OFFICE</text>
        <rect x={FRONT.x + 20} y={FRONT.y + 250} width={FRONT.w - 40} height="220" fill="#6A2622" stroke={ink} stroke-width="4" />
        <rect x={FRONT.x + 50} y={FRONT.y + 296} width={FRONT.w - 100} height="18" rx="3" fill="url(#g-brass)" stroke={ink} stroke-width="3" />
        <circle cx={FRONT.x + 30} cy={FRONT.y + 270} r="9" fill="url(#g-brass)" stroke={ink} stroke-width="3" />
        <path d={`M${FRONT.x + 30} ${FRONT.y + 286} a6 6 0 0 1 3 11 l3 11 h-12 l3 -11 a6 6 0 0 1 3 -11 Z`} fill="#120A06" />
      </g>
    </g>
  );
}

// ---- The office ----

function Office({ s, id }: { s: LettersState; id: string }) {
  const lit = has(s, 'stove');
  return (
    <g>
      <Backdrop id={id} scheme={0} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: STAGE_W - 140, y: FLOOR_Y - 300, w: 130, h: 300 }} open right />
      {/* The dead letter room's door */}
      {has(s, 'dead-door') ? (
        <Doorway piece={WALKWAY_DOOR} b={{ x: 36, y: FLOOR_Y - 300, w: 140, h: 300 }} open right={false} />
      ) : (
        <g>
          <rect x="26" y="400" width="160" height="420" fill="#43291A" stroke={ink} stroke-width="4" />
          <rect x="38" y="412" width="136" height="408" fill="#4E5A4E" stroke={ink} stroke-width="4" />
          <rect x="46" y="486" width="116" height="60" fill="#F4ECD6" stroke={ink} stroke-width="2.5" />
          <text x="104" y="512" text-anchor="middle" font-size="15" font-weight="700" fill={ink}>DEAD LETTERS</text>
          <text x="104" y="532" text-anchor="middle" font-size="11" font-weight="700" fill={ink}>STAFF ONLY</text>
          <rect x={LOCK.x - 66} y={LOCK.y - 30} width="132" height="60" rx="8" fill="url(#g-brass-dark)" stroke={ink} stroke-width="3.5" />
          {s.wheels.map((n, i) => (
            <g key={i}>
              <rect x={wheelAt(i).x - 16} y={LOCK.y - 22} width="32" height="44" rx="5" fill="#F6F0DE" stroke={ink} stroke-width="2.5" />
              <text x={wheelAt(i).x} y={LOCK.y + 10} text-anchor="middle" font-size="26" font-weight="700" fill={ink}>{WHEELS[i]?.[n]}</text>
            </g>
          ))}
        </g>
      )}
      {/* The calendar: every Thursday crossed out */}
      <rect x="540" y="170" width="150" height="190" fill="#FBF6E6" stroke={ink} stroke-width="4" />
      <rect x="540" y="170" width="150" height="40" fill="#C2452E" stroke={ink} stroke-width="4" />
      {Array.from({ length: 30 }, (_, i) => {
        const x = 552 + (i % 7) * 19;
        const y = 228 + Math.floor(i / 7) * 26;
        return i % 7 === 3 ? <path key={i} d={`M${x - 6} ${y - 6} l14 14 m0 -14 l-14 14`} stroke="#3E4E8A" stroke-width="3" /> : <rect key={i} x={x - 5} y={y - 5} width="10" height="10" fill="#D9CDB4" />;
      })}
      {/* The mirror */}
      <rect x="990" y="210" width="160" height="260" rx="78" fill="url(#g-brass)" stroke={ink} stroke-width="4" />
      <rect x="1004" y="224" width="132" height="232" rx="64" fill="#B6CCD2" stroke={ink} stroke-width="3" />
      <path d="M1030 400 L1092 268 M1062 420 L1118 304" stroke="#fff" stroke-width="10" opacity="0.6" />
      {/* The desk */}
      <ellipse cx="640" cy={FLOOR_Y + 8} rx="320" ry="12" fill="#000" opacity="0.25" />
      <rect x="350" y="618" width="580" height="204" fill="#6A4426" stroke={ink} stroke-width="4" />
      <rect x="370" y="640" width="160" height="170" fill="#7A5230" stroke="#3E2414" stroke-width="4" />
      <rect x="750" y="640" width="160" height="170" fill="#7A5230" stroke="#3E2414" stroke-width="4" />
      <rect x="334" y="596" width="612" height="26" rx="4" fill="#8A5E38" stroke={ink} stroke-width="4" />
      {/* The blotter */}
      <path d="M470 596 L486 556 H658 L672 596 Z" fill="#2E4E3A" stroke={ink} stroke-width="3" />
      {where(s, 'blotter') === 'start' && (
        <g>
          <path d="M486 592 L498 562 H646 L656 592 Z" fill="#E8B4B8" stroke={ink} stroke-width="2" />
          <path d="M610 568 h-90 M624 576 h-116 M600 584 h-70 M560 572 h-40" stroke="#3E4E8A" stroke-width="3" />
        </g>
      )}
      {/* The lamp */}
      <path d="M380 594 h72 M416 594 V500" stroke={ink} stroke-width="9" />
      <path d="M356 500 Q416 430 476 500 Z" fill="#3E7A4E" stroke={ink} stroke-width="4" />
      <ellipse cx="416" cy="502" rx="22" ry="8" fill="#FFF2B0" />
      {/* The typewriter */}
      <path d="M696 596 L712 520 H866 L880 596 Z" fill="#2A2A30" stroke={ink} stroke-width="4" />
      <rect x="704" y="500" width="168" height="24" rx="10" fill="#1A1A1E" stroke={ink} stroke-width="3" />
      <rect x="760" y="452" width="56" height="54" fill="#FBF8EE" stroke={ink} stroke-width="2.5" />
      {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={724 + (i % 8) * 18} cy={548 + Math.floor(i / 8) * 18} r="6" fill="#E6E0D0" stroke={ink} stroke-width="1.5" />)}
      {where(s, 'ribbon') === 'start' && (
        <g>
          <path d="M724 496 H852" stroke="#14141A" stroke-width="8" />
          {[724, 852].map((x) => <g key={x}><circle cx={x} cy="490" r="21" fill="#3A3A40" stroke={ink} stroke-width="3" /><circle cx={x} cy="490" r="7" fill="#C9D1D6" stroke={ink} stroke-width="2" /></g>)}
        </g>
      )}
      {/* The stove */}
      <path d="M1278 500 V60" stroke="#2E3234" stroke-width="28" />
      <ellipse cx="1276" cy={FLOOR_Y + 6} rx="100" ry="10" fill="#000" opacity="0.25" />
      <path d="M1196 820 V790 H1356 V820" stroke={ink} stroke-width="10" fill="none" />
      <rect x="1190" y="540" width="172" height="252" rx="16" fill="#3A3E42" stroke={ink} stroke-width="4" />
      <rect x="1176" y="520" width="200" height="26" rx="6" fill="#4E5458" stroke={ink} stroke-width="4" />
      <rect x="1220" y="610" width="112" height="96" rx="8" fill={lit ? '#FF9A3A' : '#1E2224'} stroke={ink} stroke-width="4" />
      {lit && <path class="flicker" style={{ transformOrigin: '1276px 700px' }} d="M1244 704 q6 -40 22 -30 q4 -30 18 -16 q12 -22 18 10 q10 -6 10 36 Z" fill="#FFE07A" />}
      <path d="M1224 650 h104 M1224 670 h104" stroke={lit ? '#C2452E' : '#3A3E42'} stroke-width="5" />
    </g>
  );
}

// ---- The dead letter room ----

function Dead({ s, id }: { s: LettersState; id: string }) {
  return (
    <g>
      <Backdrop id={id} scheme={2} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      <Doorway piece={WALKWAY_DOOR} b={{ x: STAGE_W - 140, y: FLOOR_Y - 300, w: 130, h: 300 }} open right />
      {/* Pigeonholes to the ceiling */}
      <rect x="150" y="104" width="950" height="452" fill="#5E3C22" stroke={ink} stroke-width="5" />
      {Array.from({ length: 8 * 4 }, (_, k) => {
        const c = k % 8;
        const r = Math.floor(k / 8);
        const x = 164 + c * 117;
        const y = 116 + r * 109;
        return (
          <g key={k}>
            <rect x={x} y={y} width="107" height="99" fill="#2A1A10" stroke="#3E2414" stroke-width="3" />
            {Array.from({ length: (k * 7) % 4 + 1 }, (_, i) => <rect key={i} x={x + 8 + i * 6} y={y + 44 - i * 6} width="80" height="48" fill={['#F4ECD6', '#E9DCC0', '#F6E8D8'][(k + i) % 3]} stroke={ink} stroke-width="1.5" transform={`rotate(${(i - 1) * 3} ${x + 48} ${y + 70})`} />)}
          </g>
        );
      })}
      {/* The sign */}
      <rect x="1150" y="150" width="250" height="120" fill="#F4ECD6" stroke={ink} stroke-width="4" />
      <text x="1275" y="200" text-anchor="middle" font-size="27" font-weight="700" fill={ink}>DEAD</text>
      <text x="1275" y="238" text-anchor="middle" font-size="27" font-weight="700" fill={ink}>LETTERS</text>
      {/* The table, and the two of them, a year each */}
      <ellipse cx="750" cy={FLOOR_Y + 8} rx="300" ry="12" fill="#000" opacity="0.25" />
      <path d="M480 700 V820 M1020 700 V820" stroke="#4A2C18" stroke-width="20" />
      <rect x="460" y="680" width="580" height="26" rx="4" fill="#8A5E38" stroke={ink} stroke-width="4" />
      <Bundle x={600} y={660} tint="#F6E4E0" />
      <Bundle x={900} y={660} tint="#E4ECF4" />
      {where(s, 'lemon-letter') === 'start' && <Envelope x={750} y={664} angle={6} tint="#FBF6E2" />}
      {/* The sack */}
      <path d="M1160 820 Q1140 700 1180 660 L1180 640 H1300 L1300 660 Q1340 700 1320 820 Z" fill="#B59A6C" stroke={ink} stroke-width="4" />
      <text x="1240" y="760" text-anchor="middle" font-size="22" font-weight="700" fill="#5A3A1C">MAIL</text>
    </g>
  );
}

export function LettersScene({ s, id, finale }: ScenePicture<LettersState>) {
  if (s.room === 'office') return <Office s={s} id={id} />;
  if (s.room === 'dead') return <Dead s={s} id={id} />;
  return <Counter s={s} id={id} open={finale > 0} />;
}
