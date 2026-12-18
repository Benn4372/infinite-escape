// Looking closer: the camera flies into the room onto what she clicked, and
// everything there is done by touching what you see. Pull a drawer, pick up
// what is inside, try what is in hand on a lock, lift a crooked painting, push
// furniture, pull off a loose handle. Nothing is labelled with instructions.
//
// The close-up is the room itself, magnified: these layers only add the
// targets (and the few things readable only up close) at the object's own
// place in the room. A painting's close-up is all wall; a trapdoor's, floor.

import { useEffect, useState } from 'preact/hooks';
import { isDark, keyholeBlocked, lockReady, locksOn, objectById, partKey, PEEK_SLOTS, useFor, type PlayAction } from '../core/play';
import type { GameAction, GameState } from '../core/state';
import type { CodeLock, Fixture, Lock, ObjectKind, Room, RoomObject, RoomState } from '../core/types';
import { artStateFor, variantFor } from './artState';
import { AreaPicture } from './AreaPicture';
import { lightOf } from './Fittings';
import { starsOf } from './Makings';
import { ClueSvg } from './ClueView';
import { fitRect, pieceFor } from './glitchArt';
import { cameraFor, FULL } from './motion';
import { PuzzlePanel } from './Puzzles';
import { boxFor, loosePoint, lockPoint, partBoxes, plaqueFor, type Box } from './ObjectArt';
import { hatchLockBelow, ladderUp, passagesIn } from './Passages';
import { pickupSpots } from './pickups';
import { slotCenter } from './theme';

const DESCRIPTIONS: Record<ObjectKind, string> = {
  'exit-door': 'A heavy wooden door. The way out.',
  cabinet: 'A wooden cabinet with two doors.',
  desk: 'A desk with deep drawers.',
  locker: 'A tall mahogany cabinet.',
  safe: 'A mahogany strongbox.',
  toolbox: 'A small white cupboard.',
  painting: 'A small framed painting.',
  poster: 'A notice, curling at the corners.',
  'music-box': 'A wooden music box on a little stand. There is a small winding hole in its side.',
  flowerpot: 'A plant in a clay pot, wilted. The soil is dry and cracked.',
  sink: 'A stone sink with a brass tap.',
  cookstove: 'An iron cooking stove. The firebox is laid with kindling, but it is cold.',
  mirror: 'An old mirror in a carved frame. There are a few faint smudges on the glass.',
  urn: 'A tall vase with a narrow neck. Far down inside, something floats on a little water.',
  chimney: 'A chimney breast. Where a stove pipe once went in there is a dark opening, with a brick ledge inside.',
  fireplace: 'A brick fireplace, long cold, with grey ash in the grate.',
  window: 'A tall window with heavy curtains. Daylight pours in.',
  lamp: 'A standing oil lamp with a glass chimney and no shade.',
  drain: 'An iron drain set in the floor. A long way down, something metal catches the light.',
  winch: 'An old winch bolted to the floor. Its chain goes down through a hole in the boards.',
  bunting: 'Four coloured flags on a string.',
  leaning: 'Something leaning against the wall.',
  mousehole: 'A hole gnawed in the skirting. It goes right through the wall.',
  floorkey: 'A key, lying on the floorboards.',
  tallclock: 'A tall clock. Its case stands open and empty, and its hands hang at six.',
  telescope: 'A telescope on a tripod, pointed out of a high window.',
  easel: 'An easel with a picture on it, drawn in but not painted.',
  stainedglass: 'A small window of stained glass: a sun in the sky, a hill, and water.',
  shutter: 'An alcove behind an iron shutter. The shutter hangs on a rope, over a pulley, down to an empty hook.',
  lying: 'Something lying on the floor.',
  chandelier: 'A chandelier high up against the ceiling. Its chain runs up through a hole in the plaster.',
  clock: 'A wall clock. It stopped long ago and nobody wound it again.',
  whiteboard: 'A chalk board.',
  plant: 'A vase of pale roses.',
  bookshelf: 'A bookcase.',
  crate: 'An old barrel with a wooden lid.',
  'specimen-tank': 'A cast-iron wood stove, long gone cold.',
  workbench: 'A small side table with one drawer.',
  'filing-cabinet': 'A tall white cabinet.',
  'wall-shelf': 'A wooden shelf on the wall.',
  'wall-panel': 'A steel cabinet fixed to the wall.',
  dumbwaiter: 'A little lift for carrying dishes between floors, set into the wall.',
  'gear-box': 'A wooden case on the wall. Behind a brass plate, a train of gears, with a little drawer underneath.',
  rug: 'A worn rug on the floorboards.',
  footprints: 'The dust on the floor here has not been swept for years. Someone has walked through it.',
  floorboard: 'Old floorboards, worn smooth.',
  'fuse-box': 'A steel fuse box, its little door hanging open. One of the three fuse holders is empty, and the lever hangs down.',
  'valve-panel': 'A board on the wall with a pipe winding across it. There is a valve on the pipe at every turn.',
  basin: 'A stone basin full of murky green water. Something glints at the bottom, too deep to reach.',
  portrait: 'A portrait of a stern old relative, in an oval gilt frame.',
  piano: 'An upright piano under a film of dust. Its top lid is locked shut.',
  'book-row': 'A row of numbered volumes on a shelf, put back in no particular order.',
};

/** Heavy furniture can be pushed; only pieces with drag marks actually move. */
/** Said of furniture that holds nothing, so she need not look further into it. */
const EMPTY: Partial<Record<ObjectKind, string>> = {
  workbench: ' The drawer is empty.',
  desk: ' The drawers are empty.',
  bookshelf: ' Its shelves are bare.',
  cabinet: ' There is nothing inside.',
  'wall-shelf': '',
};

/** The house at work: these answer every click, used or not. */
const SET_PIECES: ObjectKind[] = ['sink', 'cookstove', 'mirror', 'urn', 'chimney', 'fireplace', 'window', 'lamp', 'drain', 'winch', 'chandelier', 'mousehole', 'tallclock', 'telescope', 'stainedglass', 'shutter'];

const PUSHABLE: ObjectKind[] = ['bookshelf', 'desk', 'cabinet', 'locker', 'filing-cabinet', 'specimen-tank', 'workbench'];

function hot(label: string, onClick: () => void) {
  return {
    class: 'hotspot',
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': label,
    onClick: (e: MouseEvent) => {
      e.stopPropagation();
      onClick();
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick();
      }
    },
  };
}

/** What a lock looks like to someone with empty hands. Never says what opens it. */
function lockHint(fixture: Fixture, on: ObjectKind | undefined): string {
  switch (fixture) {
    case 'keyhole':
      return 'Locked.';
    case 'padlock':
      return 'A heavy padlock holds it shut.';
    case 'screws':
      return 'Four screws hold it shut.';
    case 'nails':
      return 'The lid is nailed down.';
    case 'ladder':
      return 'A hatch in the ceiling, far out of reach.';
    case 'gears':
      return 'The gears stand still. Some of the pegs are empty.';
    case 'lens':
      return 'Red scribbles cover it thickly. Underneath, here and there, there are marks in another color, but the red hides them.';
    case 'winder':
      return 'The lid will not lift. The winding hole in the side is empty: the key that winds it has gone.';
    case 'water':
      return 'The stems hang limp over the rim. Nothing has watered this plant in a long time.';
    case 'fuse':
      return 'One fuse holder is empty. You push the lever up and it drops straight back down.';
    case 'socket':
      return on === 'dumbwaiter' ? 'A winch with a bare spindle. Its rope runs down the shaft.' : 'The latch has no handle. A bare spindle sticks out where one should turn it.';
  }
}

/** The number in a painting's corner, readable only up close. */
function PaintingNumber({ room, o, b, lifted }: { room: Room; o: RoomObject; b: Box; lifted: boolean }) {
  const card = o.surface.map((id) => room.clues.find((c) => c.id === id)).find((c) => c?.kind === 'card');
  if (!card || lifted) return null;
  const p = plaqueFor(o.kind, b);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return (
    <g transform={o.tilt ? `rotate(5 ${cx} ${cy})` : undefined}>
      <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="#F6F0DE" stroke="#4A3410" stroke-width="2" />
      <ClueSvg clue={card} x={p.x + p.w / 2} y={p.y + p.h * 0.78} size={p.h * 0.75} />
    </g>
  );
}

function Notice({ room, o, b, u }: { room: Room; o: RoomObject; b: Box; u: number }) {
  const texts = o.surface.flatMap((id) => {
    const c = room.clues.find((x) => x.id === id);
    return c?.kind === 'herring' ? [c] : [];
  });
  const board = o.kind === 'whiteboard';
  return (
    <g>
      {texts.map((c, i) => (
        <text key={c.id} x={b.x + b.w / 2} y={b.y + b.h * 0.42 + i * 40 * u} text-anchor="middle" font-size={34 * u} font-family="'Segoe Print', 'Bradley Hand', cursive" fill={board ? '#E6EADF' : '#3A2E1E'}>
          {c.text}
        </text>
      ))}
    </g>
  );
}

/**
 * Through a keyhole: a little of the room beyond, the middle of its far
 * wall, inside the keyhole's shape. Dark rooms show nothing.
 */
function PeekView({ room, rs, areaId, onClose }: { room: Room; rs: RoomState; areaId: string; onClose: () => void }) {
  const dark = isDark(room, rs, areaId) || isDark(room, rs, rs.currentArea);
  const x0 = slotCenter(PEEK_SLOTS[0] as number) - 170;
  const x1 = slotCenter(PEEK_SLOTS[PEEK_SLOTS.length - 1] as number) + 170;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const top = 90;
  const h = 820;
  // The keyhole: a round hole, and a slot below it widening to the bottom.
  const hole = `M${cx - 300} ${top + 330} a300 300 0 1 1 600 0 a300 300 0 0 1 -150 260 L${cx + 230} ${top + h} L${cx - 230} ${top + h} L${cx - 150} ${top + 590} a300 300 0 0 1 -150 -260 Z`;
  return (
    <div class="lock-zoom" onClick={onClose} role="dialog" aria-label="Through the keyhole">
      <svg class="puzzle-svg" viewBox={`${x0} ${top} ${w} ${h}`} aria-hidden="true">
        <defs>
          <clipPath id="keyhole-clip">
            <path d={hole} />
          </clipPath>
        </defs>
        <rect x={x0} y={top} width={w} height={h} fill="#120C08" />
        {!dark && (
          <g clip-path="url(#keyhole-clip)">
            <AreaPicture room={room} areaId={areaId} id={`peek-${areaId}`} rs={rs} depth={1} />
          </g>
        )}
        <path d={hole} fill="none" stroke="#4A3410" stroke-width="14" />
      </svg>
    </div>
  );
}

export interface CloseUpView {
  /** Where the camera should be: the whole stage, or a close look at one thing. */
  camera: Box;
  /** Targets and up-close details, drawn in the room's own coordinates. */
  layers: preact.ComponentChildren;
  /** Back button, caption and the puzzle-lock panel, over the stage. */
  chrome: preact.ComponentChildren;
  /** Steps out one level. */
  back: () => void;
}

/**
 * Everything about looking closer: where the camera goes, what can be touched
 * there, and the words along the top. `rs` is the room as drawn (a lock that
 * just opened still holds for a moment).
 */
export function useCloseUp(state: GameState, rs: RoomState, dispatch: (a: GameAction) => void): CloseUpView {
  const { room, ui } = state;
  const [keypad, setKeypad] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  // Looking through a keyhole: the area on the far side.
  const [peek, setPeek] = useState<string | null>(null);
  // Back steps out one level: from a lock to the object, from the object to the room.
  const back = () => {
    if (peek) setPeek(null);
    else if (keypad) setKeypad(null);
    else dispatch({ type: 'close-overlay' });
  };
  useEffect(() => {
    if (!ui.overlay) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && back();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch, keypad, peek, ui.overlay]);
  useEffect(() => setHint(null), [ui.messageSeq]);
  // Each close-up starts fresh: a puzzle panel never follows you to the next object.
  const overlayKey = !ui.overlay ? '' : ui.overlay.kind === 'object' ? ui.overlay.objectId : ui.overlay.kind === 'connector' ? ui.overlay.connectorId : 'map';
  useEffect(() => {
    setKeypad(null);
    setHint(null);
    setPeek(null);
  }, [overlayKey]);
  const none: CloseUpView = { camera: FULL, layers: null, chrome: null, back };
  if (!room || !ui.overlay || ui.overlay.kind === 'map') return none;

  const play = (action: PlayAction) => {
    setKeypad(null);
    dispatch({ type: 'play', action });
  };

  /**
   * One click on a lock: a puzzle lock zooms in to be worked by hand. Any
   * other lock takes whatever she has in hand, right or wrong; with empty
   * hands she just sees what it is.
   */
  const useLock = (lock: Lock) => {
    if (rs.openedLocks.includes(lock.id)) return;
    // Something in hand may be what the thing itself is missing: a pendulum for the clock, a needle for the keyhole.
    const hand = ui.selectedItem && rs.inventory.includes(ui.selectedItem) ? ui.selectedItem : null;
    const thing = lock.guard.type === 'container' ? lock.guard.objectId : lock.guard.type === 'remote' ? lock.guard.panelId : lock.guard.type === 'connector' ? lock.guard.connectorId : '';
    if (hand && (room.uses ?? []).some((u) => u.item === hand && (u.target === thing || u.door === thing) && !(rs.usesDone ?? []).includes(u.id))) {
      play({ type: 'use-on', itemId: hand, objectId: thing });
      return;
    }
    if (lock.kind === 'code') {
      if (!lockReady(rs, lock)) {
        setHint(lock.not ?? 'It will not move yet.');
        return;
      }
      setKeypad(lock.id);
      return;
    }
    const held = ui.selectedItem && rs.inventory.includes(ui.selectedItem) ? ui.selectedItem : null;
    if (held) {
      play({ type: 'use-item', lockId: lock.id, itemId: held });
      return;
    }
    const guard = lock.guard.type === 'container' ? objectById(room, lock.guard.objectId) : undefined;
    setHint(lockHint(lock.fixture, guard?.kind));
  };

  let title = '';
  let caption = '';
  let focus: Box = FULL;
  const layers: preact.ComponentChildren[] = [];
  let hereLocks: Lock[] = [];

  if (ui.overlay.kind === 'connector') {
    const id = ui.overlay.connectorId;
    const c = room.connectors.find((x) => x.id === id);
    const p = passagesIn(room, rs, rs.currentArea).find((x) => x.connector.id === id);
    if (!c || !p) return none;
    const lock = c.lockId ? room.locks.find((l) => l.id === c.lockId) : undefined;
    const open = !lock || rs.openedLocks.includes(lock.id);
    hereLocks = lock ? [lock] : [];
    const b = p.box;
    if (p.way === 'down') {
      title = 'Trapdoor';
      caption = open ? 'The trapdoor stands open. A ladder goes down into the dark.' : 'A trapdoor in the floor, with an iron ring to lift it.';
      focus = { x: b.x, y: b.y - (open ? b.h * 0.9 : 0), w: b.w, h: b.h * (open ? 1.9 : 1) };
      layers.push(
        <g key="trap" {...hot(open ? 'Climb down the ladder' : 'Trapdoor', () => (open ? play({ type: 'move', areaId: p.to }) : lock ? useLock(lock) : undefined))}>
          <rect x={focus.x} y={focus.y} width={focus.w} height={focus.h} fill="transparent" />
        </g>,
      );
    } else if (p.way === 'up') {
      title = 'Hatch';
      const ladder = ladderUp(room, rs, c);
      caption = !ladder ? 'A hatch in the ceiling, far out of reach.' : open ? 'A ladder goes up through the open hatch.' : 'A ladder goes up to a hatch. It is shut fast from the other side.';
      // Looking up: the hatch and the top of the ladder.
      focus = { x: b.x, y: 0, w: b.w, h: ladder ? 420 : 160 };
      layers.push(
        <g
          key="hatch"
          {...hot(open && ladder ? 'Climb up the ladder' : 'Hatch in the ceiling', () =>
            open && ladder ? play({ type: 'move', areaId: p.to }) : lock && !open && hatchLockBelow(lock) ? useLock(lock) : setHint('It will not open from this side.'),
          )}
        >
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" />
        </g>,
      );
    } else {
      title = 'Door';
      caption = open ? 'The door stands open.' : 'A closed door.';
      focus = b;
      layers.push(
        <g key="door" {...hot(open ? 'Go through the door' : 'Closed door', () => (open ? play({ type: 'move', areaId: p.to }) : lock ? useLock(lock) : undefined))}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" />
        </g>,
      );
      // Every closed door has a keyhole under its handle to look through, whatever holds it shut.
      if (!open) {
        const kx = b.x + b.w * 0.5;
        const ky = b.y + b.h * 0.7;
        const k = b.w * 0.05;
        layers.push(
          <g key="keyhole" {...hot('Look through the keyhole', () => {
            if (!keyholeBlocked(room, rs, id)) setPeek(p.to);
            play({ type: 'peek', connectorId: id });
          })}>
            <rect x={kx - k * 1.4} y={ky - k * 2} width={k * 2.8} height={k * 4.2} rx={k * 0.6} fill="url(#g-brass)" stroke="#4A3410" stroke-width={k * 0.15} />
            <circle cx={kx} cy={ky - k * 0.4} r={k * 0.5} fill="#120C08" />
            <path d={`M${kx - k * 0.3} ${ky - k * 0.2} L${kx - k * 0.5} ${ky + k * 1.3} L${kx + k * 0.5} ${ky + k * 1.3} L${kx + k * 0.3} ${ky - k * 0.2} Z`} fill="#120C08" />
            <rect x={kx - k * 3} y={ky - k * 3} width={k * 6} height={k * 6} fill="transparent" />
          </g>,
        );
      }
    }
  } else {
    const o = objectById(room, ui.overlay.objectId);
    if (!o) return none;
    title = o.name.charAt(0).toUpperCase() + o.name.slice(1);
    caption = o.caption ?? DESCRIPTIONS[o.kind];
    const locks = locksOn(room, o);
    hereLocks = locks;
    const art = artStateFor(room, rs, o);
    const v = variantFor(room, o);
    const b = boxFor(o, slotCenter(o.slot));
    const moved = rs.moved.includes(o.id);
    const piece = pieceFor(o.kind, v);
    const pr = piece ? fitRect(piece, b) : b;
    // Furniture slid aside: the hiding place is where it stood; the furniture sits to the right.
    const shiftX = moved && PUSHABLE.includes(o.kind) ? pr.w * 0.55 : 0;
    focus = { x: b.x, y: b.y, w: b.w + shiftX, h: b.h };
    // Sizes for targets, in the units the close-up used to have (1000 across the view).
    const u = cameraFor(focus).w / 1000;

    if (o.kind === 'painting') {
      layers.push(<PaintingNumber key="num" room={room} o={o} b={b} lifted={moved} />);
      if (!moved) {
        layers.push(
          <g key="lift" {...hot('Lift the painting', () => play({ type: 'reveal', objectId: o.id }))}>
            <rect x={b.x - 20 * u} y={b.y - 20 * u} width={b.w + 40 * u} height={b.h + 40 * u} fill="transparent" />
          </g>,
        );
      }
    } else if (o.kind === 'rug' || o.kind === 'floorboard') {
      if (!moved) {
        layers.push(
          <g key="lift" {...hot(o.kind === 'rug' ? 'Lift the rug' : 'Pry at the boards', () => play({ type: 'reveal', objectId: o.id }))}>
            <rect x={b.x - 10 * u} y={b.y - 10 * u} width={b.w + 20 * u} height={b.h + 20 * u} fill="transparent" />
          </g>,
        );
      }
      if (o.kind === 'rug' && o.tilt && !moved) caption = 'A worn rug on the floorboards. One corner is turned up.';
    } else if (o.kind === 'poster' || o.kind === 'whiteboard') {
      layers.push(<Notice key="notice" room={room} o={o} b={b} u={u} />);
    }
    // Set pieces: whatever she holds is tried on the thing; with empty hands, she looks.
    if ((room.uses ?? []).some((u) => u.target === o.id) || SET_PIECES.includes(o.kind)) {
      const held = ui.selectedItem && rs.inventory.includes(ui.selectedItem) ? room.items.find((i) => i.id === ui.selectedItem) : undefined;
      const h = art.house ?? {};
      const look =
        o.kind === 'sink' ? (h.bare ? 'You try the tap, but there is no handle to turn: only a bare square spindle.' : 'You turn the tap. Water runs, and you turn it off again.')
        : o.kind === 'cookstove' ? (h.lit ? 'The stove is hot. The firebox glows.' : 'Cold iron. The kindling in the firebox is ready to light.')
        : o.kind === 'mirror' ? (h.steam ? 'The drawing in the steam is already fading at its edges.' : 'You wipe the glass with your sleeve. Just your reflection, and the smudges again as it dries.')
        : o.kind === 'urn' ? 'You reach in, but your hand will not go past the neck.'
        : o.kind === 'chimney' ? (h.ledge ? 'You reach in, but the ledge is too far back. Your fingers just brush the bricks. Something is lying on it.' : 'The ledge is bare now.')
        : o.kind === 'fireplace' ? (h.glow ? 'Something metal lies among the coals. The heat drives your hand back.' : h.fire === 'burning' ? 'You warm your hands. The fire is burning well.' : 'Nothing but ash and cold coals.')
        : o.kind === 'window' ? 'The curtains are drawn. Hardly any light gets through.'
        : o.kind === 'lamp' ? (h.lit ? (h.gloom ? 'The lamp burns steadily.' : 'The lamp is lit, though in this daylight you can hardly tell.') : h.oiled ? 'The wick is soaked and ready.' : 'You touch the wick. It is bone dry.')
        : o.kind === 'drain' ? 'You lie flat and push your arm through the bars to the shoulder. Not even close.'
        : o.kind === 'winch' ? 'The chain has run out as far as it will go.'
        : o.kind === 'mousehole' ? 'You lie down and look in. A long dark tunnel, and a little light at the far end. Your hand will not go past the wrist.'
        : o.kind === 'tallclock' ? (h.night ? 'Tick. Tock. The clock goes on, as if nothing had happened.' : 'The pendulum swings.')
        : o.kind === 'telescope' ? (h.steam ? 'The stars have not moved. The lines between them are still there.' : 'You look through the telescope. Nothing but a pale, empty blur.')
        : o.kind === 'stainedglass' ? 'The glass is cool and a little uneven. Each piece is one colour, right through.'
        : o.kind === 'shutter' ? (h.up ? 'The shutter hangs high, held by the weight of the bucket.' : h.hung ? 'You pull down on the bucket with all your weight. The shutter stirs, and drops back. It wants something steady and heavy.' : 'You pull on the hook with all your weight. The shutter lifts a finger width, and you can do nothing with both hands full.')
        : h.down ? 'The crystals swing and chime.' : 'You stretch. It is far over your head. Something in it glints that is not glass.';
      // Some things are done with empty hands: draw the curtain, turn the crank.
      const bare = held ? undefined : useFor(room, rs, undefined, o.id);
      layers.push(
        <g key="use" {...hot(held ? `Use the ${held.name} on the ${o.name}` : `Try the ${o.name}`, () => (held ? play({ type: 'use-on', itemId: held.id, objectId: o.id }) : bare ? play({ type: 'use-on', objectId: o.id }) : setHint(look)))}>
          <rect x={pr.x} y={pr.y} width={pr.w} height={pr.h} fill="transparent" />
        </g>,
      );
      if (o.kind === 'window' && h.night) caption = 'Outside it is night.';
      if (o.kind === 'tallclock') caption = h.night ? 'The tall clock shows the hour the moon rises. It is night.' : h.swing ? 'The tall clock is going, but its hands are wrong.' : caption;
      if (o.kind === 'telescope') {
        caption = h.steam ? 'Through the telescope: the stars, and fine lines from one to the next.' : `A telescope on a tripod, pointed out of a high window.${h.eye ? '' : ' The end you look into is just an open tube.'}`;
        if (h.steam) focus = starsOf(b);
      }
      if (o.kind === 'stainedglass' && h.night) caption = 'The stained glass is dark now, but you can still make out its colours.';
      if (o.kind === 'shutter') caption = h.up ? 'The shutter has gone up, and the alcove behind it is open.' : h.hung ? 'The shutter hangs on its rope. On the hook at the other end is an empty bucket.' : caption;
      if (o.kind === 'fireplace' && h.fire) caption = h.glow ? 'A fire burns in the grate. Something metal glows in the middle of it.' : h.fire === 'burning' ? 'A brick fireplace with a good fire burning in the grate.' : 'A brick fireplace. The coals are black and wet.';
      if (o.kind === 'window' && h.drawn) caption = 'The curtains are drawn, and the room is dim.';
      if (o.kind === 'lamp') {
        const lacks = [!h.shade && 'it has no shade', !h.lit && (h.oiled ? 'it is not lit' : 'the wick is dry'), h.lit && !h.gloom && 'its light is lost in the daylight'].filter(Boolean);
        caption = h.lit && h.shade && h.gloom ? 'The lamp throws a drawing on the wall, in small bright points of light.' : `A standing oil lamp: ${lacks.join(', and ')}.`;
        if (h.lit && h.shade && h.gloom) {
          const l = lightOf(b);
          focus = { x: l.x, y: l.y, w: l.w, h: b.y + b.h - l.y };
        }
      }
      if (o.kind === 'drain' && !h.full) caption = 'An iron drain set in the floor. Only black water down there now.';
      if (o.kind === 'winch') caption += h.down ? ' The chain has run out.' : h.oiled ? ' The cogs shine with oil.' : ' The cogs are thick with rust.';
      if (o.kind === 'chandelier' && h.down) caption = 'The chandelier has come down to where you can reach it.';
      if (o.kind === 'sink' && h.bare) caption = 'A stone sink with a brass tap. The tap has no handle, only a bare square spindle.';
      if (o.kind === 'cookstove' && h.lit) caption = 'The stove is lit, ticking with heat.';
      if (o.kind === 'mirror' && h.steam) caption = 'The mirror has clouded over in the steam, and a drawing shows clear where a finger once traced it.';
      if (o.kind === 'urn' && h.full) caption = 'The vase is full to the neck.';
      if (o.kind === 'chimney') caption += h.ledge ? ' Something is lying on the ledge, just out of reach.' : ' The ledge is empty now.';
    }
    // Containers: clicking anywhere tries its lock, or opens it.
    if (o.container && !art.open) {
      const lock = locks[0];
      layers.push(
        <g key="open" {...hot(o.kind === 'basin' ? 'Reach into the basin' : o.kind === 'poster' ? 'Look at the scribbles' : o.kind === 'piano' ? 'Play the piano' : o.kind === 'music-box' ? 'Wind the music box' : o.kind === 'flowerpot' ? 'Water the plant' : `Open the ${o.name}`, () => (lock && !rs.openedLocks.includes(lock.id) ? useLock(lock) : play({ type: 'open', objectId: o.id })))}>
          <rect x={pr.x} y={pr.y} width={pr.w} height={pr.h} fill="transparent" />
        </g>,
      );
    }
    // Exit door: each lock is its own target, where it is drawn.
    if (o.kind === 'exit-door') {
      const left = locks.filter((l) => !rs.openedLocks.includes(l.id)).length;
      caption = `A heavy wooden door with ${locks.length} locks. ${left === 0 ? 'All open.' : `${left} still locked.`}`;
      locks.forEach((l, i) => {
        const x = pr.x + pr.w * (i % 2 ? 0.66 : 0.38);
        const y = pr.y + pr.h * (0.3 + Math.floor(i / 2) * 0.26);
        layers.push(
          <g key={`x${l.id}`} {...hot(l.kind === 'code' ? 'Puzzle lock' : 'Lock', () => useLock(l))}>
            <rect x={x - 55 * u} y={y - 60 * u} width={110 * u} height={120 * u} fill="transparent" />
          </g>,
        );
      });
    }
    // Searching: drawers one at a time; shelves and the vase in one go.
    if (o.searchable) {
      const parts = partBoxes(o.kind, b, o.parts, v);
      const drawers = o.kind === 'desk' || o.kind === 'workbench';
      if (drawers) {
        parts.forEach((pb, p) => {
          if (rs.searched.includes(partKey(o.id, p))) return;
          layers.push(
            <g key={`d${p}`} {...hot(`Open drawer ${p + 1}`, () => play({ type: 'search', objectId: o.id, part: p }))}>
              <rect x={pb.x + shiftX - 10 * u} y={pb.y - 10 * u} width={pb.w + 20 * u} height={pb.h + 20 * u} fill="transparent" />
            </g>,
          );
        });
      } else if (parts.some((_, p) => !rs.searched.includes(partKey(o.id, p)))) {
        layers.push(
          <g key="search" {...hot(o.kind === 'bookshelf' ? 'Search the shelves' : o.kind === 'specimen-tank' ? 'Open the stove' : 'Look in the vase', () => play({ type: 'search', objectId: o.id }))}>
            <rect x={pr.x + shiftX + pr.w * 0.15} y={pr.y} width={pr.w * 0.7} height={pr.h} fill="transparent" />
          </g>,
        );
      }
    }
    // Heavy furniture can be pushed from its sides; only pieces with drag marks move.
    if (PUSHABLE.includes(o.kind) && !moved) {
      layers.push(
        <g key="push" {...hot(`Push the ${o.name}`, () => play({ type: 'reveal', objectId: o.id }))}>
          <rect x={pr.x - 40 * u} y={pr.y} width={pr.w * 0.15 + 40 * u} height={pr.h} fill="transparent" />
          <rect x={pr.x + pr.w * 0.85} y={pr.y} width={pr.w * 0.15 + 40 * u} height={pr.h} fill="transparent" />
        </g>,
      );
    }
    // Locks are drawn on the furniture; their own targets sit on top so they win.
    if (o.container && !art.open && locks[0]) {
      const lock = locks[0];
      const p = lockPoint(o.kind, b, v);
      layers.push(
        <g key="lock" {...hot(lock.kind === 'code' ? 'Puzzle lock' : 'Lock', () => useLock(lock))}>
          <rect x={p.x - 60 * u} y={p.y - 70 * u} width={120 * u} height={140 * u} fill="transparent" />
        </g>,
      );
    }
    // A loose handle sticking out: pull it off.
    if (art.loose && o.loose?.[0]) {
      const p = loosePoint(o.kind, b, v);
      const id = o.loose[0].id;
      layers.push(
        <g key="loose" {...hot('Pull off the loose handle', () => play({ type: 'take', contentId: id }))}>
          <rect x={p.x + shiftX - 50 * u} y={p.y - 45 * u} width={100 * u} height={90 * u} fill="transparent" />
        </g>,
      );
    }
    // Things uncovered here: the room draws them; these are their targets.
    for (const sp of pickupSpots(room, rs, o, b)) {
      const item = room.items.find((i) => i.id === sp.id);
      const clue = room.clues.find((c) => c.id === sp.id);
      layers.push(
        <g key={`take${sp.id}`} {...hot(item ? `Take the ${item.name}` : clue?.kind === 'slide' ? 'Take the glass slide' : clue?.kind === 'photo' ? 'Take the torn photo' : clue?.kind === 'map' ? 'Take the folded paper' : clue?.kind === 'tile' ? 'Take the tile' : clue?.kind === 'pipes' ? 'Take the drawing' : clue?.kind === 'sheet' ? 'Take the sheet music' : clue?.kind === 'almanac' ? 'Take the page' : 'Take the card', () => play({ type: 'take', contentId: sp.id }))}>
          {o.kind === 'leaning' || o.kind === 'lying' ? <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" /> : <rect x={sp.x - 70 * u} y={sp.y - 45 * u} width={140 * u} height={90 * u} fill="transparent" />}
        </g>,
      );
    }
    // A fuse box or valve board: the whole thing is the lock.
    if (o.kind === 'easel') caption = art.open ? 'The picture is finished. A little drawer has opened under it.' : `${caption}${art.house?.paints ? ' A palette with red, yellow and blue lies ready.' : ''}${art.house?.brush ? ' There is a brush beside it.' : ''}`;
    if ((o.kind === 'fuse-box' || o.kind === 'valve-panel' || o.kind === 'tallclock') && locks[0] && !rs.openedLocks.includes(locks[0].id)) {
      const lock = locks[0];
      layers.push(
        <g key="panel" {...hot(o.kind === 'fuse-box' ? 'Fuse holder' : o.kind === 'tallclock' ? 'Set the hands' : 'Valves', () => useLock(lock))}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" />
        </g>,
      );
    }
    if (o.kind === 'fuse-box' && art.open) caption = 'The fuse box hums quietly. All three fuses are in, the lever is up and a little lamp glows.';
    if (o.kind === 'valve-panel') {
      if (o.boxed) caption = 'A board on the wall with colored valves sticking out of wooden casing. The pipes behind are boxed in.';
      if (art.open) caption = 'Every valve has been turned. Somewhere, water has drained away.';
    }
    if (o.kind === 'poster' && art.ink) caption = art.ink.shown ? `Through the red glass the scribbles fall away, and numbers written in blue stand out: ${art.ink.digits.split('').join(' ')}.` : 'A sheet of paper covered in red scribbles, thick as a child\'s crayon.';
    if (o.kind === 'music-box' && art.open) caption = art.pins ? 'The lid is up and the brass cylinder turns towards the comb, each pin plucking the tooth in front of it: long, low teeth on the left, short, high ones on the right.' : 'The lid is up. A thin tune tinkles on and on.';
    if (o.kind === 'flowerpot' && art.open) caption = 'The plant has come back to life. Each stem has put out one flower.';
    if (o.kind === 'piano' && art.open) caption = 'The top lid of the piano stands open.';
    if (o.kind === 'basin' && art.open) caption = 'The basin has drained. Only a green ring shows where the water stood.';
    if (o.kind === 'painting' && o.tilt && !moved) caption = 'A small framed painting. It hangs a little crooked.';
    if (o.kind === 'painting' && o.tint && !moved) caption = 'A small painting in a coloured frame.';
    if (o.kind === 'clock' && o.hand) caption = o.hand === 'hour' ? 'A wall clock, stopped. Its minute hand is gone.' : 'A wall clock, stopped. Its hour hand is gone.';
    if (o.kind === 'book-row' && o.books?.some((x) => x.color)) caption = 'A row of numbered volumes in brown leather. Four of them stick out, bound in colour.';
    if (o.kind === 'painting' && o.scene) caption = 'An oil painting of a room in this house.';
    // The bottom of a dumbwaiter's shaft: the car can be seen, not reached.
    if (o.shaftOf) {
      caption = art.shaft === 'car' ? 'The bottom of a narrow shaft, behind an iron grille. A little lift car sits down here.' : 'The bottom of the shaft, empty now. Two ropes run up into the dark.';
      if (art.shaft === 'car') {
        layers.push(
          <g key="grille" {...hot('Reach through the grille', () => setHint('The bars are too close together to get a hand through.'))}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" />
          </g>,
        );
      }
    }
    // Furniture with nothing in it says so at once: no drawers to pull out one by one.
    if (room.generatorVersion >= 19 && !o.searchable && !o.container) caption += EMPTY[o.kind] ?? '';
    // What has been left standing on it, said with the piece itself.
    const left = room.items.find((i) => o.out?.some((c) => c.id === i.id && rs.revealed.includes(i.id)));
    if (left && o.kind !== 'leaning' && o.kind !== 'lying') caption += ` ${/^[aeiou]/.test(left.name) ? 'An' : 'A'} ${left.name} ${o.kind === 'fireplace' ? 'lies on the mantelpiece' : 'stands on it'}.`;
    if (left && o.kind === 'leaning') caption = left.kind === 'bucket' ? 'An old wooden bucket. There is a hole in its side.' : `A ${left.name}, leaning against the wall.`;
    if (left && o.kind === 'lying') caption = `A ${left.name}, lying along the floor.`;
    if (room.props.some((p) => p.holderId === o.id)) caption += ' A few bottles and jars stand on it.';
  }

  const keypadLock = keypad ? hereLocks.find((l): l is CodeLock => l.id === keypad && l.kind === 'code' && !rs.openedLocks.includes(l.id)) : undefined;
  const line = hint ?? ui.message;
  const chrome = (
    <>
      {peek && <PeekView room={room} rs={rs} areaId={peek} onClose={back} />}
      {keypadLock && (
        <div class="lock-zoom" onClick={(e) => e.target === e.currentTarget && back()}>
          <PuzzlePanel key={keypadLock.id} room={room} lock={keypadLock} onSolved={(code) => play({ type: 'enter-code', lockId: keypadLock.id, code })} onClose={back} />
        </div>
      )}
      <button class="closeup-back" aria-label={keypadLock ? 'Step back from the lock' : `Step back from the ${title.toLowerCase()}`} onClick={back}>
        Back
      </button>
      <p class="closeup-caption" aria-live="polite">
        {line ? <strong>{line}</strong> : caption}
      </p>
    </>
  );
  return { camera: cameraFor(focus), layers: <g aria-label={`Close-up of the ${title.toLowerCase()}`}>{layers}</g>, chrome, back };
}
