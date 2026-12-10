import { exitsFrom, isConnectorOpen } from '../core/play';
import type { GameAction } from '../core/state';
import type { Room, RoomObject, RoomState } from '../core/types';
import { ClueSvg } from './ClueView';
import { boxFor, ObjectArt, plaqueFor, type Box } from './ObjectArt';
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

/** Two-tone ring: accent inside dark, visible on any surface. Shown on hover and focus. */
function Ring({ b }: { b: Box }) {
  return (
    <g class="ring" aria-hidden="true">
      <rect x={b.x - 14} y={b.y - 14} width={b.w + 28} height={b.h + 28} rx="12" fill="none" stroke={LAB.dark} stroke-width="8" />
      <rect x={b.x - 14} y={b.y - 14} width={b.w + 28} height={b.h + 28} rx="12" fill="none" stroke={LAB.accent} stroke-width="4" />
    </g>
  );
}

function lockKind(room: Room, o: RoomObject): 'code' | 'key' | null {
  const lockId = o.kind === 'exit-door' ? room.exitLockId : o.container?.lockId;
  const lock = room.locks.find((l) => l.id === lockId);
  return lock ? lock.kind : null;
}

export function RoomView({ room, rs, dispatch, arrivedFrom }: Props) {
  const area = room.areas.find((a) => a.id === rs.currentArea);
  if (!area) return null;
  const objects = room.objects.filter((o) => o.areaId === area.id).sort((a, b) => a.slot - b.slot);
  const exits = exitsFrom(room, area.id);
  const anim = arrivedFrom === 0 ? 'enter' : arrivedFrom > 0 ? 'from-right' : 'from-left';

  return (
    <svg
      class={`stage ${anim}`}
      key={area.id}
      viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
      role="group"
      aria-label={`${area.name}. Room ${room.roomNumber}.`}
    >
      {/* Wall, skirting and floor */}
      <rect x="0" y="0" width={STAGE_W} height={FLOOR_Y} fill={LAB.wall} />
      <rect x="0" y={FLOOR_Y - 24} width={STAGE_W} height="24" fill={LAB.mid} />
      <rect x="0" y={FLOOR_Y} width={STAGE_W} height={STAGE_H - FLOOR_Y} fill={LAB.mid} />
      <rect x="0" y={FLOOR_Y} width={STAGE_W} height="6" fill={LAB.dark} />
      <text x="40" y="70" font-size="34" font-weight="700" fill={LAB.dark}>
        {area.name}
      </text>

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
        const label = `${open ? 'Go' : 'Locked door'} ${right ? 'right' : 'left'} to ${target.name}`;
        return (
          <g class="hotspot" tabIndex={0} role="button" aria-label={label} key={connector.id} {...activate(go)}>
            <Ring b={b} />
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
        const b = boxFor(o.kind, slotCenter(o.slot));
        const open = o.kind === 'exit-door' ? rs.escaped : rs.openedContainers.includes(o.id);
        const interactive = o.kind === 'exit-door' || o.searchable || !!o.container || o.surface.length > 0;
        const art = <ObjectArt kind={o.kind} box={b} open={open} lock={lockKind(room, o)} />;
        const plaque = o.surface.length ? plaqueFor(o.kind, b) : null;
        const clueEls = plaque
          ? o.surface.map((id, i) => {
              const clue = room.clues.find((c) => c.id === id);
              if (!clue) return null;
              return (
                <g key={id}>
                  <rect x={plaque.x} y={plaque.y + i * 58} width={plaque.w} height={plaque.h} rx="4" fill={LAB.light} stroke={LAB.dark} stroke-width="3" />
                  <ClueSvg clue={clue} x={plaque.x + plaque.w / 2} y={plaque.y + i * 58 + 37} size={28} />
                </g>
              );
            })
          : null;
        if (!interactive) return <g key={o.id}>{art}</g>;
        return (
          <g
            key={o.id}
            class="hotspot"
            tabIndex={0}
            role="button"
            aria-label={o.name}
            {...activate(() => dispatch({ type: 'inspect', overlay: { kind: 'object', objectId: o.id } }))}
          >
            <Ring b={b} />
            {art}
            {clueEls}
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
