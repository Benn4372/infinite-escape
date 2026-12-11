// Dev-only page (artcheck.html): every furniture piece closed, then opened or
// searched, with its door, drawer and lock areas outlined. Used to line up
// the shared areas with the painted art. Not part of the game build.

import { render } from 'preact';
import type { ObjectKind } from '../core/types';
import { PARTS } from '../generator/layout';
import { PIECES } from '../ui/glitchArt';
import { doorBox, lockPoint, ObjectArt, partBoxes, SHAPES, type Box, type FixtureLook } from '../ui/ObjectArt';
import { LAB } from '../ui/theme';
import { PaintDefs } from '../ui/Locks';

const LOOK: Partial<Record<ObjectKind, FixtureLook>> = {
  cabinet: 'keyhole',
  locker: 'dials',
  'filing-cabinet': 'keyhole',
  toolbox: 'padlock',
  safe: 'clockface',
  crate: 'nails',
  'wall-panel': 'screws',
};

function Cell({ kind, state }: { kind: ObjectKind; state: 'closed' | 'open' }) {
  const s = SHAPES[kind];
  const k = Math.min(260 / s.w, 260 / s.h);
  const b: Box = { x: 20, y: 300 - s.h * k - 20, w: s.w * k, h: s.h * k };
  const parts = PARTS[kind] ?? 0;
  const open = state === 'open';
  const outline = { fill: 'none', stroke: '#c2410c', 'stroke-width': 2, 'stroke-dasharray': '6 4' } as const;
  return (
    <svg width="300" height="300" viewBox="0 0 300 300" style={{ background: LAB.wall }}>
      <ObjectArt
        kind={kind}
        box={b}
        open={open && !!PIECES[kind]?.door}
        lock={open ? null : (LOOK[kind] ?? null)}
        searched={parts ? Array.from({ length: parts }, () => open) : undefined}
        fixtures={kind === 'exit-door' ? [{ look: 'wheels', open: false }, { look: 'keyhole', open: open }, { look: 'wheels', open: false }] : undefined}
      />
      {!open && PIECES[kind]?.door && (() => { const d = doorBox(kind, b); return <rect x={d.x} y={d.y} width={d.w} height={d.h} {...outline} />; })()}
      {!open && parts > 0 && partBoxes(kind, b, parts).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} {...outline} />)}
      {!open && PIECES[kind]?.lock && (() => { const p = lockPoint(kind, b); return <circle cx={p.x} cy={p.y} r="5" fill="#c2410c" />; })()}
      <text x="8" y="16" font-size="13" fill={LAB.dark}>{kind} · {state}</text>
    </svg>
  );
}

function Page() {
  const kinds = Object.keys(PIECES) as ObjectKind[];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '8px', font: '12px system-ui' }}>
      {kinds.map((k) => (
        <div key={k} style={{ display: 'flex', gap: '4px' }}>
          <Cell kind={k} state="closed" />
          <Cell kind={k} state="open" />
        </div>
      ))}
    </div>
  );
}

const root = document.getElementById('app');
if (root)
  render(
    <>
      <PaintDefs />
      <Page />
    </>,
    root,
  );
