// Ways between areas: doors in the side walls, and hatches between floors (a
// trapdoor in the floor above, a hatch in the ceiling below, and a ladder
// between them). The room view, the close-up and still pictures all draw them
// from here, so they look the same everywhere.

import { exitsFrom, isConnectorOpen } from '../core/play';
import type { AreaId, Connector, Lock, Room, RoomState } from '../core/types';
import { doorFixture } from './artState';
import { WALKWAY_DOOR } from './glitchArt';
import { Padlock } from './Locks';
import { Doorway, type Box } from './ObjectArt';
import { FLOOR_Y, slotCenter, STAGE_W } from './theme';

const plank = '#7A5230';
const plankDark = '#4E3420';
const iron = '#3E4648';

/** Where a lock on a hatch is worked from: a ladder is set up from below, anything else from above. */
export function hatchLockBelow(lock: Lock | undefined): boolean {
  return lock?.kind === 'item' && lock.fixture === 'ladder';
}

/** Is there a ladder standing under this hatch? Fixed ones always; a brought ladder once it is set up. */
export function ladderUp(room: Room, rs: RoomState, c: Connector): boolean {
  const lock = c.lockId ? room.locks.find((l) => l.id === c.lockId) : undefined;
  return !hatchLockBelow(lock) || isConnectorOpen(rs, c);
}

/**
 * A trapdoor in the floor, seen from above at a slant: planks, iron hinges and
 * a ring. Open, the lid stands up behind a dark hole with a ladder's top.
 */
export function Trapdoor({ b, open, padlock, fresh = false }: { b: Box; open: boolean; padlock: boolean; fresh?: boolean }) {
  const cx = b.x + b.w / 2;
  const inset = b.w * 0.12;
  const top = `M${b.x + inset} ${b.y} H${b.x + b.w - inset} L${b.x + b.w} ${b.y + b.h} H${b.x} Z`;
  const s = b.w / 240;
  if (open) {
    const rail = (f: number) => cx + (f - 0.5) * b.w * 0.5;
    return (
      <g aria-hidden="true">
        {/* The lid, swung up on its hinges, standing behind the hole. */}
        <g class={fresh ? 'anim-swing' : undefined} style={{ '--from': 'scaleY(-1)', transformOrigin: `0 ${b.y}px` } as Record<string, string>}>
        <path d={`M${b.x + inset} ${b.y} L${b.x + inset + b.w * 0.04} ${b.y - b.h * 0.9} H${b.x + b.w - inset - b.w * 0.04} L${b.x + b.w - inset} ${b.y} Z`} fill={plank} stroke={plankDark} stroke-width={2 * s} />
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={b.x + inset + (b.w - 2 * inset) * f} y1={b.y} x2={b.x + inset + (b.w - 2 * inset) * f} y2={b.y - b.h * 0.88} stroke={plankDark} stroke-width={1.5 * s} opacity="0.7" />
        ))}
        </g>
        <path d={top} fill="url(#g-hole)" stroke="#2B1A0E" stroke-width={3 * s} />
        {/* The ladder's top rails and two rungs, going down into the dark. */}
        {[0.2, 0.8].map((f) => (
          <line key={f} x1={rail(f)} y1={b.y + b.h * 0.15} x2={rail(f) + (f - 0.5) * b.w * 0.12} y2={b.y + b.h} stroke="#8A6238" stroke-width={7 * s} stroke-linecap="round" />
        ))}
        {[0.35, 0.7].map((f) => (
          <line key={f} x1={rail(0.2) - b.w * 0.01} y1={b.y + b.h * f} x2={rail(0.8) + b.w * 0.01} y2={b.y + b.h * f} stroke="#8A6238" stroke-width={5 * s} />
        ))}
      </g>
    );
  }
  return (
    <g aria-hidden="true">
      <path d={top} fill="#000" opacity="0.25" transform={`translate(0 ${4 * s})`} />
      <path d={top} fill={plank} stroke={plankDark} stroke-width={3 * s} />
      <path d={top} fill="url(#g-grain)" opacity="0.4" />
      {[1, 2, 3].map((i) => {
        const f = i / 4;
        return <line key={i} x1={b.x + inset * (1 - f) + (b.w - 2 * inset) * f + inset * f * 0} y1={b.y} x2={b.x + b.w * f} y2={b.y + b.h} stroke={plankDark} stroke-width={2 * s} opacity="0.8" />;
      })}
      {/* Iron straps across the planks. */}
      {[0.28, 0.72].map((f) => (
        <rect key={f} x={b.x + inset * (1 - f)} y={b.y + b.h * f - 5 * s} width={b.w - 2 * inset * (1 - f)} height={10 * s} fill={iron} opacity="0.85" />
      ))}
      {/* The ring to lift it by. */}
      <ellipse cx={cx} cy={b.y + b.h * 0.5} rx={18 * s} ry={9 * s} fill="none" stroke={iron} stroke-width={5 * s} />
      {padlock && <Padlock x={cx} y={b.y + b.h * 0.82} s={1.6 * s} />}
    </g>
  );
}

/**
 * A square hatch in the ceiling, seen from below, and the ladder up to it if
 * one stands there. Without a ladder it is plainly out of reach.
 */
export function CeilingHatch({ cx, w, top, floorY, open, ladder, fresh = false }: { cx: number; w: number; top: number; floorY: number; open: boolean; ladder: boolean; fresh?: boolean }) {
  const s = w / 220;
  const hh = w * 0.32;
  const rail = (side: number, y: number) => cx + side * (w * 0.22 + ((y - top) / (floorY - top)) * w * 0.1);
  const rungs: number[] = [];
  for (let y = floorY - 60 * s; y > top + hh * 0.6; y -= 62 * s) rungs.push(y);
  return (
    <g aria-hidden="true">
      {/* A beam across the ceiling, with the hatch framed in it. */}
      <rect x={cx - w * 0.75} y={top} width={w * 1.5} height={hh * 0.5} fill={plankDark} opacity="0.85" />
      <path d={`M${cx - w * 0.5} ${top} H${cx + w * 0.5} L${cx + w * 0.4} ${top + hh} H${cx - w * 0.4} Z`} fill={open ? 'url(#g-hole)' : plank} stroke="#2B1A0E" stroke-width={4 * s} />
      {!open && [0.3, 0.5, 0.7].map((f) => <line key={f} x1={cx - w * 0.5 + w * f} y1={top} x2={cx - w * 0.4 + w * 0.8 * f} y2={top + hh} stroke={plankDark} stroke-width={2 * s} />)}
      {!open && <ellipse cx={cx} cy={top + hh * 0.6} rx={14 * s} ry={6 * s} fill="none" stroke={iron} stroke-width={4 * s} />}
      {ladder && (
        <g class={fresh ? 'anim-slide' : undefined} style={{ '--from': `translateY(${(floorY - top) * 0.6}px)` } as Record<string, string>}>
          <ellipse cx={cx} cy={floorY + 8 * s} rx={w * 0.38} ry={10 * s} fill="#000" opacity="0.18" />
          {[-1, 1].map((side) => (
            <line key={side} x1={rail(side, floorY)} y1={floorY + 6 * s} x2={rail(side, top + hh * 0.4)} y2={top + hh * 0.4} stroke="#8A6238" stroke-width={10 * s} stroke-linecap="round" />
          ))}
          {rungs.map((y) => (
            <line key={y} x1={rail(-1, y)} y1={y} x2={rail(1, y)} y2={y} stroke="#8A6238" stroke-width={7 * s} stroke-linecap="round" />
          ))}
          {[-1, 1].map((side) => (
            <line key={`h${side}`} x1={rail(side, floorY) + side * -3 * s} y1={floorY} x2={rail(side, top + hh * 0.4) + side * -3 * s} y2={top + hh * 0.4} stroke="#B38755" stroke-width={3 * s} stroke-linecap="round" opacity="0.7" />
          ))}
        </g>
      )}
    </g>
  );
}

export interface Passage {
  connector: Connector;
  to: AreaId;
  open: boolean;
  /** Where it is drawn in the room view, and its click area. */
  box: Box;
  label: string;
  art: preact.ComponentChildren;
  /** Hatches: 'down' through a trapdoor, 'up' through the ceiling. */
  way: 'left' | 'right' | 'down' | 'up';
}

/** Every way out of an area, laid out for the room view. */
export function passagesIn(room: Room, rs: RoomState, areaId: AreaId, fresh: Set<string> = new Set()): Passage[] {
  const area = room.areas.find((a) => a.id === areaId);
  if (!area) return [];
  return exitsFrom(room, areaId).flatMap(({ connector: c, to }): Passage[] => {
    const target = room.areas.find((a) => a.id === to);
    if (!target) return [];
    const open = isConnectorOpen(rs, c);
    const lock = c.lockId ? room.locks.find((l) => l.id === c.lockId) : undefined;
    if (c.kind === 'hatch') {
      const cx = slotCenter(c.slot ?? 3);
      if (c.from === areaId) {
        const box: Box = { x: cx - 120, y: FLOOR_Y + 22, w: 240, h: 110 };
        return [{ connector: c, to, open, box, way: 'down' as const, label: open ? 'Open trapdoor in the floor' : 'Trapdoor in the floor', art: <Trapdoor b={box} open={open} padlock={!open && !!lock && !hatchLockBelow(lock)} fresh={fresh.has(`conn:${c.id}`)} /> }];
      }
      const ladder = ladderUp(room, rs, c);
      const box: Box = { x: cx - 120, y: 0, w: 240, h: FLOOR_Y + 30 };
      return [{ connector: c, to, open, box, way: 'up' as const, label: ladder ? 'Ladder up to a hatch in the ceiling' : 'Hatch in the ceiling', art: <CeilingHatch cx={cx} w={220} top={0} floorY={FLOOR_Y + 14} open={open && ladder} ladder={ladder} fresh={fresh.has(`conn:${c.id}`)} /> }];
    }
    const right = target.column > area.column;
    const box: Box = { x: right ? STAGE_W - 140 : 10, y: FLOOR_Y - 300, w: 130, h: 300 };
    return [
      {
        connector: c,
        to,
        open,
        box,
        way: right ? ('right' as const) : ('left' as const),
        label: open ? `Open doorway on the ${right ? 'right' : 'left'}` : `Closed door on the ${right ? 'right' : 'left'}`,
        art: <Doorway piece={WALKWAY_DOOR} b={box} open={open} right={right} fixture={doorFixture(room, c.lockId)} />,
      },
    ];
  });
}
