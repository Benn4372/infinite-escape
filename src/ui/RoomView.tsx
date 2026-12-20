import { useRef } from 'preact/hooks';
import { isDark, partKey, isGone } from '../core/play';
import { DARK_TEXT, type GameAction } from '../core/state';
import type { Lock, Room, RoomObject, RoomState } from '../core/types';
import { lockSpot, UnlockEffect, useCamera, useShake } from './motion';
import { artStateFor } from './artState';
import { ladderUp, passagesIn } from './Passages';
import { groundFirst, ScenePainting } from './AreaPicture';
import { Backdrop, schemeFor } from './Backdrop';
import { boxFor, ObjectArt, plaqueFor, propLine, type Box } from './ObjectArt';
import { pickupSpots } from './pickups';
import { ItemArt, NoteArt } from './Things';
import { PROP_W, PropArt } from './Props';
import { FLOOR_Y, LAB, slotCenter, STAGE_H, STAGE_W } from './theme';

/** Where she came from into this area: through a side door, up a ladder or down one. */
export type Arrival = 'none' | 'left' | 'right' | 'above' | 'below';

interface Props {
  room: Room;
  rs: RoomState;
  dispatch: (a: GameAction) => void;
  /** Which way she came in, so the room slides in from that side. */
  arrivedFrom: Arrival;
  /** Where the camera should be: the whole room, or close on one thing. */
  camera: Box;
  /** Looking closer: the room is not clickable, only these targets are. */
  focusLayers: preact.ComponentChildren;
  focused: boolean;
  onBack: () => void;
  /** Things that just opened or moved, which animate. */
  fresh: Set<string>;
  /** Locks playing their opening animation. */
  unlocking: Lock[];
  reduced: boolean;
  /** Changes each time nothing came of a click, which shakes the picture; null otherwise. */
  shake: string | null;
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

/**
 * From across the room you can see that something is painted or written, never
 * what. Clues are read in the close-up.
 */
function SurfaceMarks({ o, b, rs }: { o: RoomObject; b: Box; rs: RoomState }) {
  if (!o.surface.length || o.kind === 'clock' || o.kind === 'bunting' || o.kind === 'portrait' || o.scene) return null;
  if (o.kind === 'painting') {
    if (rs.moved.includes(o.id)) return null;
    const p = plaqueFor(o.kind, b);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    return <rect aria-hidden="true" transform={o.tilt ? `rotate(5 ${cx} ${cy})` : undefined} x={p.x} y={p.y} width={p.w} height={p.h} fill="#F6F0DE" stroke="#4A3410" stroke-width="1.5" />;
  }
  const lines = o.surface.length + 1;
  const x0 = b.x + 22;
  const w = b.w - 44;
  const y0 = b.y + b.h * 0.3;
  const board = o.kind === 'whiteboard';
  return (
    <g aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <path key={i} d={`M${x0} ${y0 + i * 18} q${w / 4} -5 ${w / 2} 0 t${w / 2} 0`} fill="none" stroke={board ? '#D9DED2' : '#6B5A3E'} stroke-width="3" stroke-dasharray="9 6" />
      ))}
    </g>
  );
}

/** Things lying where she uncovered them, small, exactly where the close-up shows them. */
function RoomPickups({ room, rs, o, b }: { room: Room; rs: RoomState; o: RoomObject; b: Box }) {
  // A broom or a ladder is drawn full size by itself.
  if (o.kind === 'leaning' || o.kind === 'lying') return null;
  const spots = pickupSpots(room, rs, o, b);
  return (
    <>
      {spots.map((sp) => {
        const item = room.items.find((i) => i.id === sp.id);
        const clue = room.clues.find((c) => c.id === sp.id);
        return item ? <ItemArt key={sp.id} item={item} x={sp.x} y={sp.y} s={sp.s ?? 0.5} /> : clue ? <NoteArt key={sp.id} clue={clue} x={sp.x} y={sp.y} s={0.45} /> : null;
      })}
    </>
  );
}

export function RoomView({ room, rs, dispatch, arrivedFrom, camera, focusLayers, focused, onBack, fresh, unlocking, reduced, shake }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const view = useCamera(svg, camera, reduced);
  useShake(svg, shake);
  const area = room.areas.find((a) => a.id === rs.currentArea);
  if (!area) return null;
  // Things on the open floor first: furniture is drawn (and clicked) over them.
  const objects = room.objects.filter((o) => o.areaId === area.id && !isGone(rs, o)).sort((a, b) => groundFirst(a) - groundFirst(b) || a.slot - b.slot);
  const passages = passagesIn(room, rs, area.id, fresh);
  const anim = arrivedFrom === 'none' ? 'enter' : `from-${arrivedFrom}`;
  // Looking closer, the room is only scenery: the close-up's targets take the clicks.
  const scenery = focused ? { 'pointer-events': 'none' as const } : {};
  const tab = focused ? -1 : 0;
  // With the power off, a dark room shows only shapes near the way back out, and nothing can be looked at.
  const dark = isDark(room, rs, area.id);
  const doorway = passages[0]?.box;

  return (
    <svg ref={svg} class={`stage ${anim}`} key={area.id} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="group" aria-label={`Room ${room.roomNumber}`}>
      {/* Wall, skirting and floor */}
      <Backdrop id="room" scheme={schemeFor(room.roomNumber, area.column, area.floor)} x={0} w={STAGE_W} floorY={FLOOR_Y} h={STAGE_H} />

      {passages.map((p) => {
        // Through an open way she just goes; a closed one is looked at closer first.
        const go = () =>
          p.open && (p.way !== 'up' || ladderUp(room, rs, p.connector))
            ? dispatch({ type: 'play', action: { type: 'move', areaId: p.to } })
            : dispatch({ type: 'inspect', overlay: { kind: 'connector', connectorId: p.connector.id } });
        return (
          <g class="hotspot" tabIndex={tab} role="button" aria-label={p.label} key={p.connector.id} {...scenery} {...activate(go)}>
            <FocusRing b={p.box} />
            {p.art}
            <rect x={p.box.x} y={p.box.y} width={p.box.w} height={p.box.h} fill="transparent" />
          </g>
        );
      })}

      {objects.map((o) => {
        const b = boxFor(o, slotCenter(o.slot));
        const props = room.props.filter((p) => p.holderId === o.id);
        const line = propLine(o.kind, b);
        const step = props.length ? Math.min(PROP_W + 8, (line.x1 - line.x0) / props.length) : 0;
        const x0 = line.x0 + (line.x1 - line.x0 - step * props.length) / 2 + step / 2;
        return (
          <g
            key={o.id}
            class="hotspot"
            tabIndex={tab}
            role="button"
            aria-label={o.name}
            {...scenery}
            {...activate(() => (dark ? dispatch({ type: 'say', text: DARK_TEXT }) : dispatch({ type: 'inspect', overlay: { kind: 'object', objectId: o.id } })))}
          >
            <FocusRing b={b} />
            <ObjectArt
              kind={o.kind}
              box={b}
              {...artStateFor(room, rs, o)}
              fresh={{
                open: fresh.has(`open:${o.id}`) || (o.kind === 'exit-door' && fresh.has('escaped')),
                moved: fresh.has(`moved:${o.id}`),
                parts: o.searchable ? Array.from({ length: o.parts }, (_, p) => fresh.has(`part:${partKey(o.id, p)}`)) : undefined,
              }}
            />
            <ScenePainting room={room} o={o} b={b} />
            <SurfaceMarks o={o} b={b} rs={rs} />
            <RoomPickups room={room} rs={rs} o={o} b={b} />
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
      {/* Curtains drawn: the room goes dim, but she can still see. */}
      {!dark && rs.flags?.includes('night') && <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="#0B1433" opacity="0.42" pointer-events="none" />}
      {!dark && !rs.flags?.includes('night') && rs.flags?.includes(`dark:${area.id}`) && <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="#0A0E1C" opacity="0.4" pointer-events="none" />}
      {dark && <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="url(#no-light)" pointer-events="none" />}
      {unlocking.map((l) => {
        const at = lockSpot(room, rs, area.id, l);
        return at ? <UnlockEffect key={l.id} lock={l} {...at} /> : null;
      })}
      {/* Looking closer: anywhere but a target steps back out. */}
      {focused && (
        <>
          <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="transparent" onClick={onBack} />
          {focusLayers}
        </>
      )}
      {/* Below ground it is dim, lit from the trapdoor above. */}
      {area.floor < 0 && <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="url(#cellar-dark)" pointer-events="none" />}
      <defs>
        <radialGradient id="no-light" gradientUnits="userSpaceOnUse" cx={doorway ? doorway.x + doorway.w / 2 : STAGE_W / 2} cy={doorway ? doorway.y + doorway.h / 2 : STAGE_H / 2} r="700">
          <stop offset="0" stop-color="#05070A" stop-opacity="0.45" />
          <stop offset="0.3" stop-color="#05070A" stop-opacity="0.88" />
          <stop offset="1" stop-color="#05070A" stop-opacity="0.97" />
        </radialGradient>
        <radialGradient id="cellar-dark" cx="0.3" cy="0.1" r="1.1">
          <stop offset="0" stop-color="#000" stop-opacity="0.15" />
          <stop offset="1" stop-color="#000" stop-opacity="0.6" />
        </radialGradient>
      </defs>
    </svg>
  );
}
