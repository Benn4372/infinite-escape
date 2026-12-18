// The hands-on locks, worked in the close-up. Nothing has digits or an Enter
// button: dials show dots, the clock has hands, the wheels show pictures. A
// lock springs open the moment it is set right, as a real one would.

import { useEffect, useRef, useState } from 'preact/hooks';
import { COLORS, colorDef, MOTIFS } from '../core/markers';
import type { CodeLock, Paint, PropColor, Room } from '../core/types';
import { PAINTS, pianoKeyChar } from '../core/types';
import { FlagStamp } from './Fittings';
import { LittleScene, PAINT_HEX, SCENE_PARTS } from './Makings';
import { MotifIcon, Pips } from './Locks';
import { Keyboard } from './Parlour';
import { ValveBoardArt } from './Systems';

interface PanelProps {
  lock: CodeLock;
  /** The room, for locks drawn from what is around them (a valve board's pipe). */
  room?: Room;
  onSolved: (code: string) => void;
  onClose: () => void;
}

/** Turns a control on Enter or Space too, so every puzzle works from the keyboard. */
function press(onPress: () => void) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    class: 'hotspot',
    onClick: onPress,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPress();
      }
    },
  };
}

/** Where a lock's wheels start: never already at the answer, or it would open by being looked at. */
export function startAway(initial: number[], toCode: (v: number[]) => string, code: string): number[] {
  return toCode(initial) === code ? [...initial.slice(1), ...initial.slice(0, 1)] : initial;
}

/** Holds the settings, and reports the code once they match. */
function useSettings(lock: CodeLock, initial: number[], toCode: (v: number[]) => string, onSolved: (code: string) => void) {
  const [vals, setVals] = useState(() => startAway(initial, toCode, lock.code));
  useEffect(() => {
    const code = toCode(vals);
    if (code === lock.code) onSolved(code);
  }, [vals]);
  const turn = (i: number, mod: number, by = 1) => setVals((v) => v.map((x, j) => (j === i ? (x + by + mod) % mod : x)));
  return { vals, setVals, turn };
}

/** One dial per bottle color; each click turns it one notch, shown as dots. */
function DialPanel({ lock, onSolved }: PanelProps) {
  const s = lock.scheme.type === 'count' || lock.scheme.type === 'tiles' ? lock.scheme : null;
  // Dials that go by the flags are bare: nothing on them says which is which.
  const colors: (PropColor | null)[] = s?.orderId ? s.colors.map(() => null) : (s?.colors ?? []);
  const { vals, turn } = useSettings(lock, colors.map(() => 0), (v) => v.join(''), onSolved);
  const W = colors.length * 150 + 40;
  return (
    <svg class="puzzle-svg" viewBox={`0 0 ${W} 190`} role="group" aria-label={s?.orderId ? 'A brass plate with bare dials and a little string of flags stamped on it' : 'A brass plate with colored dials'}>
      <rect x="4" y="4" width={W - 8} height="182" rx="14" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      {colors.map((c, i) => {
        const cx = 20 + 150 * i + 75;
        const n = vals[i] ?? 0;
        const col = c ? colorDef(c) : null;
        return (
          <g key={i} {...press(() => turn(i, 10))} aria-label={col ? `${col.name} dial, ${n} dots. Turn it.` : `Dial ${i + 1}, ${n} dots. Turn it.`}>
            <circle cx={cx} cy="95" r="66" fill="#000" opacity="0.2" />
            <circle cx={cx} cy="92" r="64" fill="url(#g-steel)" stroke={col?.hex ?? '#8A7A5A'} stroke-width="14" />
            {Array.from({ length: 10 }, (_, t) => {
              const a = ((t * 36 - 90) * Math.PI) / 180;
              return <circle key={t} cx={cx + Math.cos(a) * 50} cy={92 + Math.sin(a) * 50} r={t === n ? 4 : 2} fill={t === n ? '#2B2118' : '#6E777A'} />;
            })}
            <rect x={cx - 30} y="62" width="60" height="60" rx="8" fill="#F6F0DE" stroke="#4A3410" stroke-width="2" />
            <Pips x={cx} y={92} r={24} n={n} />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * A clock face. Touch or drag on it to point a hand there: near the rim moves
 * the long hand (to the nearest five minutes), nearer the middle the short
 * hand (to the nearest hour). The crowns on either side step the hands too,
 * and work from the keyboard.
 */
function ClockPanel({ lock, onSolved }: PanelProps) {
  const start = lock.code === '1200' ? [6, 6] : [12, 0];
  const { vals, turn, setVals } = useSettings(lock, start, ([h = 12, m = 0]) => `${h === 0 ? 12 : h}${String(m * 5).padStart(2, '0')}`, onSolved);
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef<'hour' | 'minute' | null>(null);
  const h = vals[0] ?? 12;
  const m = vals[1] ?? 0;
  const cx = 200;
  const cy = 150;
  const ma = ((m * 30 - 90) * Math.PI) / 180;
  const ha = (((h % 12) * 30 + m * 2.5 - 90) * Math.PI) / 180;
  /** Where on the face the pointer is: its hour position (0-11) and distance from the middle. */
  const at = (e: PointerEvent) => {
    const el = svg.current;
    const ctm = el?.getScreenCTM();
    if (!el || !ctm) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const dx = p.x - cx;
    const dy = p.y - cy;
    const step = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) / 30) % 12;
    return { step, d: Math.hypot(dx, dy) };
  };
  const point = (hand: 'hour' | 'minute', step: number) =>
    setVals((v) => (hand === 'hour' ? [step === 0 ? 12 : step, v[1] ?? 0] : [v[0] ?? 12, step]));
  const onDown = (e: PointerEvent) => {
    const p = at(e);
    if (!p || p.d > 120) return;
    e.stopPropagation();
    dragging.current = p.d > 62 ? 'minute' : 'hour';
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    point(dragging.current, p.step);
  };
  const onMove = (e: PointerEvent) => {
    const p = dragging.current ? at(e) : null;
    if (p && dragging.current) point(dragging.current, p.step);
  };
  const onUp = () => {
    dragging.current = null;
  };
  return (
    <svg ref={svg} class="puzzle-svg" viewBox="0 0 400 300" role="group" aria-label="A clock face set into the lock">
      <circle cx={cx + 4} cy={cy + 6} r="128" fill="#000" opacity="0.2" />
      <circle cx={cx} cy={cy} r="128" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      <g style={{ cursor: 'pointer', touchAction: 'none' }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={(e) => e.stopPropagation()}>
        <circle cx={cx} cy={cy} r="106" fill="#F6F0DE" stroke="#4A3410" stroke-width="2" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          return <line key={i} x1={cx + Math.cos(a) * 96} y1={cy + Math.sin(a) * 96} x2={cx + Math.cos(a) * (i % 3 ? 86 : 78)} y2={cy + Math.sin(a) * (i % 3 ? 86 : 78)} stroke="#4A3410" stroke-width={i % 3 ? 2.5 : 5} />;
        })}
        <line x1={cx} y1={cy} x2={cx + Math.cos(ha) * 54} y2={cy + Math.sin(ha) * 54} stroke="#2B2118" stroke-width="9" stroke-linecap="round" pointer-events="none" />
        <line x1={cx} y1={cy} x2={cx + Math.cos(ma) * 86} y2={cy + Math.sin(ma) * 86} stroke="#2B2118" stroke-width="5" stroke-linecap="round" pointer-events="none" />
        <circle cx={cx} cy={cy} r="8" fill="#2B2118" pointer-events="none" />
      </g>
      {/* Winding crowns: left steps the short hand, right the long hand. */}
      <g {...press(() => turn(0, 12))} aria-label="Left crown. Moves the short hand on an hour.">
        <rect x="30" y={cy - 22} width="40" height="44" rx="8" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="2" />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={38 + i * 8} y1={cy - 18} x2={38 + i * 8} y2={cy + 18} stroke="#4A3410" stroke-width="2" />
        ))}
      </g>
      <g {...press(() => turn(1, 12))} aria-label="Right crown. Moves the long hand on five minutes.">
        <rect x="330" y={cy - 22} width="40" height="44" rx="8" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="2" />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={338 + i * 8} y1={cy - 18} x2={338 + i * 8} y2={cy + 18} stroke="#4A3410" stroke-width="2" />
        ))}
      </g>
    </svg>
  );
}

/** A row of picture wheels; each click rolls a wheel to its next picture. */
function WheelPanel({ lock, onSolved }: PanelProps) {
  const n = lock.code.length;
  // Start away from the answer, so the lock is never open by accident.
  const initial = Array.from({ length: n }, (_, i) => (i * 3 + 1) % MOTIFS.length);
  const { vals, turn } = useSettings(lock, initial, (v) => v.join(''), onSolved);
  const W = n * 120 + 40;
  // Some wheel plates set each window in a colored ring, with the color's shape above it.
  const rings = lock.scheme.type === 'picture' ? lock.scheme.rings : undefined;
  return (
    <svg class="puzzle-svg" viewBox={`0 0 ${W} 200`} role="group" aria-label="A brass plate with picture wheels">
      <rect x="4" y="4" width={W - 8} height="192" rx="12" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      {vals.map((v, i) => {
        const x = 20 + 120 * i + 10;
        const motif = MOTIFS[v] ?? 'sun';
        const above = MOTIFS[(v + MOTIFS.length - 1) % MOTIFS.length] ?? 'sun';
        const below = MOTIFS[(v + 1) % MOTIFS.length] ?? 'sun';
        return (
          <g key={i} {...press(() => turn(i, MOTIFS.length))} aria-label={`${rings?.[i] ? `Wheel in a ${rings[i]} ring` : `Wheel ${i + 1}`}, showing a ${motif}. Roll it.`}>
            <rect x={x} y="18" width="100" height="164" rx="10" fill="#C9BE9C" stroke="#4A3410" stroke-width="2" />
            <MotifIcon motif={above} x={x + 50} y={40} r={14} color="#8A7D5E" />
            <MotifIcon motif={below} x={x + 50} y={160} r={14} color="#8A7D5E" />
            <rect x={x + 4} y="58" width="92" height="84" rx="6" fill="#F6F0DE" stroke="#4A3410" stroke-width="2.5" />
            <MotifIcon motif={motif} x={x + 50} y={100} r={30} color="#3A2E1E" />
            {rings?.[i] && (
              <>
                <circle cx={x + 50} cy={100} r={47} fill="none" stroke={colorDef(rings[i]).hex} stroke-width="9" />
                <circle cx={x + 50} cy={100} r={52} fill="none" stroke="#4A3410" stroke-width="1.5" />
                <text x={x + 88} y={66} text-anchor="middle" font-size="20" fill={colorDef(rings[i]).hex} stroke="#F6F0DE" stroke-width="3" paint-order="stroke">
                  {colorDef(rings[i]).glyph}
                </text>
              </>
            )}
            <rect x={x} y="18" width="100" height="40" rx="10" fill="#000" opacity="0.18" />
            <rect x={x} y="142" width="100" height="40" rx="10" fill="#000" opacity="0.18" />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Four arrow buttons and a row of little windows. Each press shows its arrow
 * in the next window; when the row is full the lock either springs open or
 * lets the arrows drop back out, ready to try again.
 */
function ArrowPanel({ lock, onSolved }: PanelProps) {
  const n = lock.code.length;
  const [seq, setSeq] = useState<string[]>([]);
  const [miss, setMiss] = useState(0);
  useEffect(() => {
    if (seq.length < n) return;
    if (seq.join('') === lock.code) {
      onSolved(lock.code);
      return;
    }
    const t = setTimeout(() => {
      setSeq([]);
      setMiss((m) => m + 1);
    }, 450);
    return () => clearTimeout(t);
  }, [seq]);
  const push = (d: string) => setSeq((s) => (s.length >= n ? s : [...s, d]));
  const W = Math.max(360, n * 70 + 60);
  const arrow = (d: string, cx: number, cy: number, r: number) => {
    const v: Record<string, [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
    const [dx, dy] = v[d] ?? [0, 0];
    const px = -dy;
    const py = dx;
    return `M${cx + dx * r} ${cy + dy * r} L${cx - dx * r * 0.6 + px * r * 0.9} ${cy - dy * r * 0.6 + py * r * 0.9} L${cx - dx * r * 0.6 - px * r * 0.9} ${cy - dy * r * 0.6 - py * r * 0.9} Z`;
  };
  const names: Record<string, string> = { U: 'up', D: 'down', L: 'left', R: 'right' };
  const pad = { x: W / 2, y: 190 };
  return (
    <svg class="puzzle-svg" viewBox={`0 0 ${W} 330`} role="group" aria-label={`A brass plate with four arrow buttons and ${n} little windows`}>
      <rect x="4" y="4" width={W - 8} height="322" rx="14" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      <g key={miss} class={miss ? 'arrow-miss' : undefined}>
        {Array.from({ length: n }, (_, i) => {
          const x = W / 2 - (n * 70) / 2 + i * 70 + 8;
          const d = seq[i];
          return (
            <g key={i}>
              <rect x={x} y="22" width="54" height="54" rx="6" fill="#F6F0DE" stroke="#4A3410" stroke-width="2.5" />
              {d && <path d={arrow(d, x + 27, 49, 16)} fill="#3A2E1E" />}
            </g>
          );
        })}
      </g>
      {(['U', 'L', 'R', 'D'] as const).map((d) => {
        const off: Record<string, [number, number]> = { U: [0, -68], D: [0, 68], L: [-80, 0], R: [80, 0] };
        const [ox, oy] = off[d] as [number, number];
        const cx = pad.x + ox;
        const cy = pad.y + oy;
        return (
          <g key={d} {...press(() => push(d))} aria-label={`Press ${names[d]}`}>
            <circle cx={cx} cy={cy + 3} r="32" fill="#000" opacity="0.2" />
            <circle cx={cx} cy={cy} r="32" fill="url(#g-steel)" stroke="#3E4648" stroke-width="2" />
            <path d={arrow(d, cx, cy, 16)} fill="#2B2118" />
          </g>
        );
      })}
      <circle cx={pad.x} cy={pad.y} r="14" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="2" />
    </svg>
  );
}

/**
 * A row of color wheels; each click rolls a wheel to its next color. Each
 * color also shows its shape, so color is never the only cue. Some plates
 * have a small picture above each wheel.
 */
function ColorWheelPanel({ lock, onSolved }: PanelProps) {
  const n = lock.code.length;
  const motifs = lock.scheme.type === 'slidecolor' ? lock.scheme.motifs : [];
  const initial = Array.from({ length: n }, (_, i) => (i + 1) % COLORS.length);
  const { vals, turn } = useSettings(lock, initial, (v) => v.join(''), onSolved);
  const W = n * 120 + 40;
  return (
    <svg class="puzzle-svg" viewBox={`0 0 ${W} 230`} role="group" aria-label="A brass plate with color wheels">
      <rect x="4" y="4" width={W - 8} height="222" rx="12" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      {vals.map((v, i) => {
        const x = 20 + 120 * i + 10;
        const c = COLORS[v] ?? COLORS[0];
        const m = motifs[i];
        if (!c) return null;
        return (
          <g key={i} {...press(() => turn(i, COLORS.length))} aria-label={`${m ? `Wheel under a ${m}` : `Wheel ${i + 1}`}, showing ${c.name}. Turn it.`}>
            {m && (
              <g>
                <rect x={x + 22} y="14" width="56" height="44" rx="6" fill="#F6F0DE" stroke="#4A3410" stroke-width="2" />
                <MotifIcon motif={m} x={x + 50} y={36} r={15} color="#3A2E1E" />
              </g>
            )}
            <circle cx={x + 50} cy="140" r="52" fill="#000" opacity="0.2" />
            <circle cx={x + 50} cy="136" r="52" fill="url(#g-steel)" stroke="#3E4648" stroke-width="2" />
            <circle cx={x + 50} cy="136" r="38" fill={c.hex} stroke="#2B2118" stroke-width="2.5" />
            <text x={x + 50} y="148" text-anchor="middle" font-size="32" fill="#F6F0DE">
              {c.glyph}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * The valve board itself, up close. Each valve turns once; when every one has
 * been turned the water either runs right through and drains away, or stops
 * with a gurgle and the valves spin back.
 */
function ValvePanel({ lock, room, onSolved }: PanelProps) {
  const s = lock.scheme.type === 'valves' ? lock.scheme : null;
  const board = room?.objects.find((o) => o.id === s?.panelId);
  const valves = board?.valves ?? [];
  const [seq, setSeq] = useState<number[]>([]);
  const [miss, setMiss] = useState(0);
  useEffect(() => {
    if (seq.length < valves.length || !valves.length) return;
    const code = seq.map((i) => String(COLORS.findIndex((c) => c.name === valves[i]?.color))).join('');
    if (code === lock.code) {
      onSolved(code);
      return;
    }
    const t = setTimeout(() => {
      setSeq([]);
      setMiss((m) => m + 1);
    }, 700);
    return () => clearTimeout(t);
  }, [seq]);
  const turn = (i: number) => setSeq((q) => (q.includes(i) || q.length >= valves.length ? q : [...q, i]));
  return (
    <svg class="puzzle-svg" viewBox="0 0 460 500" role="group" aria-label={`A board with ${valves.length} valves on a pipe${board?.boxed ? ', the pipe boxed in' : ''}`}>
      <g key={miss} class={miss ? 'arrow-miss' : undefined}>
        <ValveBoardArt b={{ x: 40, y: 70, w: 380, h: 380 }} valves={valves} boxed={board?.boxed} turned={valves.map((_, i) => seq.includes(i))} onValve={turn} />
      </g>
    </svg>
  );
}

/**
 * A number pad: a little window and twelve buttons. Each press shows its
 * number in the window; with the last one the lock opens or the window
 * clears.
 */
function KeypadPanel({ lock, onSolved }: PanelProps) {
  const n = lock.code.length;
  const [typed, setTyped] = useState('');
  const [miss, setMiss] = useState(0);
  useEffect(() => {
    if (typed.length < n) return;
    if (typed === lock.code) {
      onSolved(typed);
      return;
    }
    const t = setTimeout(() => {
      setTyped('');
      setMiss((m) => m + 1);
    }, 500);
    return () => clearTimeout(t);
  }, [typed]);
  const push = (d: string) => setTyped((t) => (t.length >= n ? t : t + d));
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''];
  return (
    <svg class="puzzle-svg" viewBox="0 0 300 400" role="group" aria-label={`A number pad with a window for ${n} numbers`}>
      <rect x="4" y="4" width="292" height="392" rx="14" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      <g key={miss} class={miss ? 'arrow-miss' : undefined}>
        <rect x="34" y="24" width="232" height="58" rx="6" fill="#22301F" stroke="#4A3410" stroke-width="2.5" />
        <text x="150" y="67" text-anchor="middle" font-size="36" font-family="'Courier New', monospace" letter-spacing="10" fill="#B8E0A0">
          {typed.padEnd(n, '·')}
        </text>
      </g>
      {keys.map((k, i) => {
        if (!k) return null;
        const x = 40 + (i % 3) * 80;
        const y = 104 + Math.floor(i / 3) * 70;
        return (
          <g key={k} {...press(() => push(k))} aria-label={`Press ${k}`}>
            <rect x={x} y={y + 3} width="60" height="56" rx="8" fill="#000" opacity="0.2" />
            <rect x={x} y={y} width="60" height="56" rx="8" fill="#F6F0DE" stroke="#4A3410" stroke-width="2" />
            <text x={x + 30} y={y + 38} text-anchor="middle" font-size="28" font-family="Georgia, serif" fill="#2B2118">
              {k}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The piano's keys, up close. Each press plays a key; after the last note of the tune the lid opens, or nothing happens. */
function PianoPanel({ lock, room, onSolved }: PanelProps) {
  const s = lock.scheme.type === 'piano' ? lock.scheme : null;
  const piano = room?.objects.find((o) => o.id === s?.pianoId);
  const n = lock.code.length;
  const [seq, setSeq] = useState<number[]>([]);
  const [down, setDown] = useState<number | null>(null);
  const [miss, setMiss] = useState(0);
  useEffect(() => {
    if (seq.length < n) return;
    if (seq.map(pianoKeyChar).join('') === lock.code) {
      onSolved(lock.code);
      return;
    }
    const t = setTimeout(() => {
      setSeq([]);
      setMiss((m) => m + 1);
    }, 600);
    return () => clearTimeout(t);
  }, [seq]);
  useEffect(() => {
    if (down === null) return;
    const t = setTimeout(() => setDown(null), 220);
    return () => clearTimeout(t);
  }, [down, seq]);
  const play = (i: number) => {
    setDown(i);
    setSeq((q) => (q.length >= n ? q : [...q, i]));
  };
  return (
    <svg class="puzzle-svg" viewBox="0 0 640 260" role="group" aria-label="The piano's keys">
      <rect x="4" y="4" width="632" height="252" rx="10" fill="#3A2216" stroke="#24140C" stroke-width="3" />
      <g key={miss} class={miss ? 'arrow-miss' : undefined}>
        <Keyboard k={{ x: 30, y: 30, w: 580, h: 200 }} clean={piano?.clean} pressed={down} onKey={play} />
      </g>
    </svg>
  );
}

/** What two of the three paints make in the dish. */
function mix(dish: Paint[]): Paint | null {
  const [a, b] = dish;
  if (!a) return null;
  if (!b) return a;
  const pair = [a, b].sort().join('+');
  return ({ 'red+yellow': 'orange', 'blue+yellow': 'green', 'blue+red': 'purple' } as Record<string, Paint>)[pair] ?? a;
}

/**
 * The picture, to be painted. She dips into one pot or two, sees what they make
 * in the dish, and touches the part of the picture she wants that color.
 */
function CanvasPanel({ lock, onSolved }: PanelProps) {
  const [fills, setFills] = useState<(Paint | null)[]>([null, null, null, null]);
  const [dish, setDish] = useState<Paint[]>([]);
  const color = mix(dish);
  useEffect(() => {
    const code = fills.map((c) => (c ? String(PAINTS.indexOf(c)) : '-')).join('');
    if (code === lock.code) onSolved(code);
  }, [fills]);
  const dip = (p: Paint) => setDish((d) => (d.length === 1 && d[0] !== p ? [...d, p] : [p]));
  return (
    <svg class="puzzle-svg" viewBox="0 0 640 400" role="group" aria-label="The picture on the easel, and a palette">
      <rect x="4" y="4" width="632" height="392" rx="10" fill="#8A6238" stroke="#3A2414" stroke-width="3" />
      <rect x="24" y="22" width="400" height="356" fill="#C9B48A" />
      <LittleScene
        b={{ x: 36, y: 34, w: 376, h: 332 }}
        fills={fills}
        lw={4}
        line="#4A3A28"
        onPart={(i) => ({ ...press(() => color && setFills((f) => f.map((c, j) => (j === i ? color : c)))), 'aria-label': `The ${SCENE_PARTS[i]}, ${fills[i] ?? 'not painted'}.${color ? ` Paint it ${color}.` : ''}` })}
      />
      <path d="M446 60 Q540 10 618 70 Q636 190 600 320 Q520 396 452 330 Q430 200 446 60 Z" fill="#D9B27A" stroke="#5A3A1C" stroke-width="3" />
      {(['red', 'yellow', 'blue'] as const).map((p, i) => (
        <g key={p} {...press(() => dip(p))} aria-label={`Dip into the ${p}`}>
          <circle cx={i === 1 ? 572 : 498} cy={96 + i * 62} r="33" fill={PAINT_HEX[p]} stroke={dish.includes(p) ? '#FFF4C8' : '#3A2414'} stroke-width={dish.includes(p) ? 5 : 2.5} />
          <ellipse cx={(i === 1 ? 572 : 498) - 9} cy={84 + i * 62} rx="10" ry="6" fill="#fff" opacity="0.35" />
        </g>
      ))}
      <g role="img" aria-label={color ? `In the dish: ${color}` : 'The dish is clean'}>
        <ellipse cx="530" cy="312" rx="50" ry="30" fill="#F6F0DE" stroke="#5A3A1C" stroke-width="3" />
        {color && <ellipse cx="530" cy="312" rx="38" ry="20" fill={PAINT_HEX[color]} />}
      </g>
    </svg>
  );
}

/** Locks that go by the flags have them stamped over the plate, whatever kind of lock it is. */
export function PuzzlePanel(props: PanelProps) {
  const panel = <Panel {...props} />;
  if (!('orderId' in props.lock.scheme) || !props.lock.scheme.orderId) return panel;
  return (
    <div class="stamped">
      <svg class="flag-stamp" viewBox="-40 -16 80 36" role="img" aria-label="Stamped over the lock: a little string of flags">
        <rect x="-38" y="-14" width="76" height="32" rx="7" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
        <FlagStamp x={0} y={1} s={1.3} />
      </svg>
      {panel}
    </div>
  );
}

function Panel(props: PanelProps) {
  const t = props.lock.scheme.type;
  if (t === 'moon') return <ClockPanel {...props} />;
  if (t === 'canvas') return <CanvasPanel {...props} />;
  if (props.lock.scheme.type === 'mirror') {
    const f = props.lock.scheme.face;
    return f === 'keypad' ? <KeypadPanel {...props} /> : f === 'arrows' ? <ArrowPanel {...props} /> : <WheelPanel {...props} />;
  }
  if (t === 'ink' || t === 'volumes') return <KeypadPanel {...props} />;
  if (t === 'piano') return <PianoPanel {...props} />;
  if (t === 'valves') return <ValvePanel {...props} />;
  if (t === 'count' || t === 'tiles') return <DialPanel {...props} />;
  if (t === 'clock') return <ClockPanel {...props} />;
  if (t === 'trail' || t === 'route') return <ArrowPanel {...props} />;
  if (t === 'shelf' || t === 'slidecolor' || t === 'bloom') return <ColorWheelPanel {...props} />;
  return <WheelPanel {...props} />;
}
