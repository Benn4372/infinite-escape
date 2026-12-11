// The hands-on locks, worked in the close-up. Nothing has digits or an Enter
// button: dials show dots, the clock has hands, the wheels show pictures. A
// lock springs open the moment it is set right, as a real one would.

import { useEffect, useRef, useState } from 'preact/hooks';
import { colorDef, MOTIFS } from '../core/markers';
import type { CodeLock } from '../core/types';
import { MotifIcon, Pips } from './Locks';

interface PanelProps {
  lock: CodeLock;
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

/** Holds the settings, and reports the code once they match. */
function useSettings(lock: CodeLock, initial: number[], toCode: (v: number[]) => string, onSolved: (code: string) => void) {
  const [vals, setVals] = useState(initial);
  useEffect(() => {
    const code = toCode(vals);
    if (code === lock.code) onSolved(code);
  }, [vals]);
  const turn = (i: number, mod: number, by = 1) => setVals((v) => v.map((x, j) => (j === i ? (x + by + mod) % mod : x)));
  return { vals, setVals, turn };
}

/** One dial per bottle color; each click turns it one notch, shown as dots. */
function DialPanel({ lock, onSolved }: PanelProps) {
  const s = lock.scheme.type === 'count' ? lock.scheme : null;
  const colors = s?.colors ?? [];
  const { vals, turn } = useSettings(lock, colors.map(() => 0), (v) => v.join(''), onSolved);
  const W = colors.length * 150 + 40;
  return (
    <svg class="puzzle-svg" viewBox={`0 0 ${W} 190`} role="group" aria-label="A brass plate with colored dials">
      <rect x="4" y="4" width={W - 8} height="182" rx="14" fill="url(#g-brass)" stroke="#4A3410" stroke-width="3" />
      {colors.map((c, i) => {
        const cx = 20 + 150 * i + 75;
        const n = vals[i] ?? 0;
        const col = colorDef(c);
        return (
          <g key={i} {...press(() => turn(i, 10))} aria-label={`${col.name} dial, ${n} dots. Turn it.`}>
            <circle cx={cx} cy="95" r="66" fill="#000" opacity="0.2" />
            <circle cx={cx} cy="92" r="64" fill="url(#g-steel)" stroke={col.hex} stroke-width="14" />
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

export function PuzzlePanel(props: PanelProps) {
  const t = props.lock.scheme.type;
  return t === 'count' ? <DialPanel {...props} /> : t === 'clock' ? <ClockPanel {...props} /> : <WheelPanel {...props} />;
}
