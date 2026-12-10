import { exitsFrom, isConnectorOpen, locksOn, partKey } from '../core/play';
import type { GameAction } from '../core/state';
import type { Room, RoomObject, RoomState } from '../core/types';
import { boxFor, ObjectArt, plaqueFor, propLine, type Box, type FixtureLook } from './ObjectArt';
import { PROP_W, PropArt } from './Props';
import { FLOOR_Y, LAB, slotCenter, STAGE_H, STAGE_W } from './theme';

interface Props {
  room: Room;
  rs: RoomState;
  dispatch: (a: GameAction) => void;
  /** -1 when she arrived from the right, 1 from the left, 0 on entry. */
  arrivedFrom: number;
}

function activate(handler: () => void) {
  return {
    onClick: handler,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler();
      }
    },
  };
}

/**
 * Keyboard focus outline only. There is no hover highlight: every object can
 * be inspected, so nothing on screen hints at what matters.
 */
function FocusRing({ b }: { b: Box }) {
  return (
    <rect class="focus-ring" aria-hidden="true" x={b.x - 12} y={b.y - 12} width={b.w + 24} height={b.h + 24} rx="10" fill="none" stroke={LAB.dark} stroke-width="5" stroke-dasharray="14 8" />
  );
}

export function fixtureLook(room: Room, o: RoomObject): FixtureLook | null {
  const lock = locksOn(room, o).at(0);
  if (!lock) return null;
  return lock.kind === 'code' ? 'keypad' : lock.fixture;
}

/**
 * From across the room you can see that something is written, never what.
 * Clues are read in the close-up; the room view only shows the same marks, smaller.
 */
function SurfaceMarks({ room, o, b }: { room: Room; o: RoomObject; b: Box }) {
  if (!o.surface.length) return null;
  if (o.kind === 'painting') {
    const p = plaqueFor(o.kind, b);
    return <rect aria-hidden="true" x={p.x + 8} y={p.y + 8} width={p.w - 14} height={p.h - 14} fill={LAB.light} stroke={LAB.dark} stroke-width="2" />;
  }
  const lines = o.surface.some((id) => room.clues.find((c) => c.id === id)?.kind === 'legend') ? 4 : 2;
  const carved = o.kind === 'desk' || o.kind === 'workbench';
  const x0 = b.x + 20;
  const w = b.w - 40;
  const y0 = carved ? b.y + 8 : b.y + b.h * 0.35;
  return (
    <g aria-hidden="true">
      {Array.from({ length: carved ? 1 : lines }, (_, i) => (
        <path key={i} d={`M${x0} ${y0 + i * 16} q${w / 4} -6 ${w / 2} 0 t${w / 2} 0`} fill="none" stroke={LAB.dark} stroke-width="3" stroke-dasharray="10 6" />
      ))}
    </g>
  );
}

export function RoomView({ room, rs, dispatch, arrivedFrom }: Props) {
  const area = room.areas.find((a) => a.id === rs.currentArea);
  if (!area) return null;
  const objects = room.objects.filter((o) => o.areaId === area.id).sort((a, b) => a.slot - b.slot);
  const exits = exitsFrom(room, area.id);
  const anim = arrivedFrom === 0 ? 'enter' : arrivedFrom > 0 ? 'from-right' : 'from-left';

  return (
    <svg class={`stage ${anim}`} key={area.id} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} role="group" aria-label={`Room ${room.roomNumber}`}>
      {/* Wall, skirting and floor */}
      <rect x="0" y="0" width={STAGE_W} height={FLOOR_Y} fill={LAB.wall} />
      <rect x="0" y={FLOOR_Y - 24} width={STAGE_W} height="24" fill={LAB.mid} />
      <rect x="0" y={FLOOR_Y} width={STAGE_W} height={STAGE_H - FLOOR_Y} fill={LAB.mid} />
      <rect x="0" y={FLOOR_Y} width={STAGE_W} height="6" fill={LAB.dark} />

      {exits.map(({ connector, to }) => {
        const target = room.areas.find((a) => a.id === to);
        if (!target) return null;
        const right = target.column > area.column;
        const open = isConnectorOpen(rs, connector);
        const x = right ? STAGE_W - 120 : 20;
        const b: Box = { x, y: FLOOR_Y - 360, w: 100, h: 360 };
        const go = () =>
          open
            ? dispatch({ type: 'play', action: { type: 'move', areaId: to } })
            : dispatch({ type: 'inspect', overlay: { kind: 'connector', connectorId: connector.id } });
        const label = open ? `Go ${right ? 'right' : 'left'}` : `Locked door on the ${right ? 'right' : 'left'}`;
        return (
          <g class="hotspot" tabIndex={0} role="button" aria-label={label} key={connector.id} {...activate(go)}>
            <FocusRing b={b} />
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={open ? LAB.dark : LAB.mid} stroke={LAB.dark} stroke-width="4" />
            {!open && (
              <g aria-hidden="true">
                <rect x={b.x + 30} y={b.y + 160} width="40" height="32" rx="4" fill={LAB.light} stroke={LAB.dark} stroke-width="4" />
                <path d={`M${b.x + 38} ${b.y + 160} v-12 a12 12 0 0 1 24 0 v12`} fill="none" stroke={LAB.dark} stroke-width="5" />
              </g>
            )}
            {/* Always-visible chevron: touch has no hover. */}
            <path
              d={right ? `M${b.x + 36} ${b.y - 58} l28 22 l-28 22` : `M${b.x + 64} ${b.y - 58} l-28 22 l28 22`}
              fill="none"
              stroke={LAB.dark}
              stroke-width="8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            />
          </g>
        );
      })}

      {objects.map((o) => {
        const b = boxFor(o, slotCenter(o.slot));
        const open = o.kind === 'exit-door' ? rs.escaped : rs.openedContainers.includes(o.id);
        const props = room.props.filter((p) => p.holderId === o.id);
        const line = propLine(o.kind, b);
        const step = props.length ? Math.min(PROP_W + 8, (line.x1 - line.x0) / props.length) : 0;
        const x0 = line.x0 + (line.x1 - line.x0 - step * props.length) / 2 + step / 2;
        return (
          <g
            key={o.id}
            class="hotspot"
            tabIndex={0}
            role="button"
            aria-label={o.name}
            {...activate(() => dispatch({ type: 'inspect', overlay: { kind: 'object', objectId: o.id } }))}
          >
            <FocusRing b={b} />
            <ObjectArt
              kind={o.kind}
              box={b}
              open={open}
              lock={fixtureLook(room, o)}
              frame={o.frame}
              searched={o.searchable ? Array.from({ length: o.parts }, (_, p) => rs.searched.includes(partKey(o.id, p))) : undefined}
              fixtures={o.kind === 'exit-door' ? locksOn(room, o).map((l) => ({ look: l.kind === 'code' ? 'keypad' : l.fixture, open: rs.openedLocks.includes(l.id) })) : undefined}
            />
            <SurfaceMarks room={room} o={o} b={b} />
            {props.map((p, i) => (
              <PropArt key={p.id} color={p.color} x={x0 + i * step} y={line.y} />
            ))}
            {/* Invisible hit area: at least 200 stage units, about 45 CSS px on a 360 px-wide phone. */}
            <rect
              x={b.x + b.w / 2 - Math.max(b.w + 20, 200) / 2}
              y={b.y + b.h / 2 - Math.max(b.h + 20, 200) / 2}
              width={Math.max(b.w + 20, 200)}
              height={Math.max(b.h + 20, 200)}
              fill="transparent"
            />
          </g>
        );
      })}
    </svg>
  );
}
