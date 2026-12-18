// A still picture of one area, drawn with the same art as the room view:
// the home screen's tiles show a game's first screen this way, and a painting
// of a room shows another part of the house this way.

import { initialState, isGone } from '../core/play';
import type { AreaId, Room, RoomObject, RoomState, Scene } from '../core/types';
import { artStateFor } from './artState';
import { Backdrop, schemeFor } from './Backdrop';
import { boxFor, ObjectArt, propLine, shapeOf, type Box } from './ObjectArt';
import { passagesIn } from './Passages';
import { PROP_W, PropArt } from './Props';
import { FLOOR_Y, slotCenter, STAGE_H, STAGE_W } from './theme';

interface Props {
  room: Room;
  areaId: AreaId;
  /** Unique per picture on the page: the wallpaper patterns are defined by id. */
  id: string;
  rs?: RoomState;
  /** Paintings: what is open and the time on every clock, at the moment painted. */
  moment?: Scene;
  /** Paintings inside paintings are drawn plain. */
  depth?: number;
}

export const groundFirst = (o: RoomObject) => (shapeOf(o).ground ? 0 : 1);

export function AreaPicture({ room, areaId, id, rs: given, moment, depth = 0 }: Props) {
  const area = room.areas.find((a) => a.id === areaId);
  if (!area) return null;
  const base = given ?? initialState(room);
  const rs: RoomState = moment ? { ...base, openedContainers: [...base.openedContainers, ...moment.open], moved: [...base.moved, ...(moment.moved ?? [])], searched: [], revealed: [] } : base;
  // Things on the open floor first, so furniture is drawn over them.
  const objects = room.objects.filter((o) => o.areaId === areaId && !isGone(rs, o)).sort((a, b) => groundFirst(a) - groundFirst(b) || a.slot - b.slot);
  return (
    <g aria-hidden="true">
      <Backdrop id={id} scheme={schemeFor(room.roomNumber, area.column, area.floor)} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />
      {passagesIn(room, rs, areaId).map((p) => (
        <g key={p.connector.id}>{p.art}</g>
      ))}
      {objects.map((o) => {
        const b = boxFor(o, slotCenter(o.slot));
        const art = artStateFor(room, rs, o);
        const props = room.props.filter((p) => p.holderId === o.id);
        const line = propLine(o.kind, b);
        const step = props.length ? Math.min(PROP_W + 8, (line.x1 - line.x0) / props.length) : 0;
        const x0 = line.x0 + (line.x1 - line.x0 - step * props.length) / 2 + step / 2;
        return (
          <g key={o.id}>
            <ObjectArt
              kind={o.kind}
              box={b}
              {...art}
              // At the moment painted, every clock shows the same time and none is broken.
              time={moment?.time && o.kind === 'clock' ? moment.time : art.time}
              clockStyle={moment ? undefined : art.clockStyle}
            />
            {o.scene && depth < 1 && <ScenePainting room={room} o={o} b={b} depth={depth + 1} />}
            {props.map((p, i) => (
              <PropArt key={p.id} color={p.color} x={x0 + i * step} y={line.y} />
            ))}
          </g>
        );
      })}
    </g>
  );
}

/** The canvas of a painting of a room: another area of the house, in warm varnished tones. */
export function ScenePainting({ room, o, b, depth = 0 }: { room: Room; o: RoomObject; b: Box; depth?: number }) {
  const scene = o.scene;
  if (!scene) return null;
  const c = { x: b.x + b.w * 0.07, y: b.y + b.h * 0.09, w: b.w * 0.86, h: b.h * 0.82 };
  const id = `scene-${o.id}-${depth}-${Math.round(b.w)}`;
  return (
    <g aria-hidden="true">
      <svg x={c.x} y={c.y} width={c.w} height={c.h} viewBox={`80 60 ${STAGE_W - 160} ${STAGE_H - 60}`} preserveAspectRatio="xMidYMid slice">
        <AreaPicture room={room} areaId={scene.areaId} id={id} moment={scene} depth={depth} />
        {/* Old varnish: a warm glaze, darker at the edges. */}
        <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="#C08A3A" opacity="0.16" />
        <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="url(#g-in-side)" opacity="0.6" />
      </svg>
      <rect x={c.x} y={c.y} width={c.w} height={c.h} fill="none" stroke="#2B2118" stroke-width={Math.max(1, b.w * 0.006)} opacity="0.6" />
    </g>
  );
}
