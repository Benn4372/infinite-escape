// Hints: at any moment, the next thing worth doing, in three steps from a
// nudge to the answer. They come from the fairness solver playing on from
// exactly where she is, so a hint never points at something she cannot do yet.

import { solve } from '../generator/solver';
import { COLORS, colorDef, MOTIFS } from './markers';
import { applyAction, holderOf, lockById, objectById, PEEK_SLOTS, type PlayAction } from './play';
import type { AreaId, Clue, Dir, Lock, Room, RoomObject, RoomState } from './types';
import { PAINTS, pianoKeyOf, pianoNoteName } from './types';

export interface Hint {
  /** Changes when the advice is about something new, so the steps start again from the nudge. */
  key: string;
  /** From a gentle nudge to exactly what to do. */
  steps: string[];
}

const the = (room: Room, areaId: AreaId) => {
  const name = room.areas.find((a) => a.id === areaId)?.name ?? 'next room';
  return `the ${name.toLowerCase()}`;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Where something is in its room, so two things that look alike are never confused. */
function place(o: RoomObject): string {
  const side = o.slot <= 1 ? 'on the left' : o.slot >= 5 ? 'on the right' : 'in the middle';
  if (o.kind === 'rug' || o.kind === 'floorboard' || o.kind === 'footprints') return `on the floor ${side}`;
  return side;
}

/** "the white cabinet on the left": its name and where it stands. */
function ref(o: RoomObject): string {
  return `the ${o.name} ${place(o)}`;
}

/** Where a lock is, in plain words. */
function lockName(room: Room, lock: Lock): string {
  const g = lock.guard;
  if (g.type === 'exit') return 'the way out';
  if (g.type === 'container') {
    const o = objectById(room, g.objectId);
    return o ? ref(o) : 'the cupboard';
  }
  if (g.type === 'remote') {
    const o = objectById(room, g.panelId);
    return o ? `${ref(o)} of ${the(room, o.areaId)}` : 'the panel';
  }
  const c = room.connectors.find((x) => x.id === g.connectorId);
  if (!c) return 'a door';
  if (c.kind === 'hatch') return lock.kind === 'item' && lock.fixture === 'ladder' ? 'the hatch in the ceiling' : 'the trapdoor';
  return `the door between ${the(room, c.from)} and ${the(room, c.to)}`;
}

/** Where the lock's own area is, from the lock. */
function lockArea(room: Room, lock: Lock, fallback: AreaId): AreaId {
  const g = lock.guard;
  if (g.type === 'container' || g.type === 'exit') return objectById(room, g.objectId)?.areaId ?? fallback;
  if (g.type === 'remote') return objectById(room, g.panelId)?.areaId ?? fallback;
  return fallback;
}

function partName(o: RoomObject, part: number): string {
  if (o.kind === 'desk') return o.parts > 1 ? (part === 0 ? 'the top drawer' : 'the bottom drawer') : 'the drawer';
  if (o.kind === 'workbench') return 'the drawer';
  if (o.kind === 'bookshelf') return part === o.parts - 1 ? 'the drawer at the bottom' : 'the shelves';
  if (o.kind === 'plant') return 'the vase';
  if (o.kind === 'specimen-tank') return 'the firebox';
  return 'it';
}

function contentName(room: Room, id: string): string {
  const item = room.items.find((i) => i.id === id);
  if (item) return `the ${item.name}`;
  const clue = room.clues.find((c) => c.id === id);
  switch (clue?.kind) {
    case 'photo':
      return 'the torn piece of a photo';
    case 'map':
      return 'the plan of the house';
    case 'slide':
      return 'the glass slide';
    case 'card':
      return 'the picture card';
    case 'tile':
      return `the ${clue.color} tile`;
    case 'pipes':
      return 'the drawing of the pipes';
    case 'sheet':
      return 'the sheet music';
    case 'pins':
      return "the music box's tune";
    case 'bloom':
      return 'the flowers';
    case 'almanac':
      return 'the page from the almanac';
    default:
      return 'the note';
  }
}

const DIR_WORDS: Record<Dir, string> = { U: 'up', D: 'down', L: 'left', R: 'right' };

/** The answer to a puzzle lock, said the way the lock is worked. */
function answer(lock: Lock): string {
  if (lock.kind !== 'code') return '';
  const s = lock.scheme;
  if ((s.type === 'count' || s.type === 'tiles') && s.orderId) return `Turn the dials to ${lock.code.split('').join(', ')}, from left to right.`;
  if (s.type === 'count' || s.type === 'tiles') return `Turn the dials to ${s.colors.map((c, i) => `${lock.code.charAt(i)} on the ${colorDef(c).name}`).join(', ')}.`;
  if (s.type === 'shelf' || s.type === 'slidecolor' || s.type === 'bloom') return `Turn the color wheels to ${lock.code.split('').map((d) => COLORS[Number(d)]?.name).join(', ')}.`;
  if (s.type === 'route') return `Press ${lock.code.split('').map((d) => ({ U: 'up', D: 'down', L: 'left', R: 'right' })[d as Dir]).join(', ')}.`;
  if (s.type === 'moon') return `Set the hands to ${lock.code.slice(0, -2)}:${lock.code.slice(-2)}.`;
  if (s.type === 'canvas') return `Paint the sun ${PAINTS[Number(lock.code[0])]}, the sky ${PAINTS[Number(lock.code[1])]}, the hill ${PAINTS[Number(lock.code[2])]} and the water ${PAINTS[Number(lock.code[3])]}.`;
  if (s.type === 'mirror') {
    if (s.face === 'wheels') return `Roll the wheels to ${lock.code.split('').map((d) => `the ${MOTIFS[Number(d)]}`).join(', ')}.`;
    if (s.face === 'arrows') return `Press ${lock.code.split('').map((d) => ({ U: 'up', D: 'down', L: 'left', R: 'right' })[d as Dir]).join(', ')}.`;
    return `Press ${lock.code.split('').join(', ')}.`;
  }
  if (s.type === 'picture') return `Roll the wheels to ${lock.code.split('').map((d) => `the ${MOTIFS[Number(d)]}`).join(', ')}.`;
  if (s.type === 'trail') return `Press ${lock.code.split('').map((d) => DIR_WORDS[d as Dir]).join(', ')}.`;
  if (s.type === 'ink' || s.type === 'volumes') return `Press ${lock.code.split('').join(', ')}.`;
  if (s.type === 'piano') {
    const nth = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th', '13th', '14th', '15th'];
    return `Play ${lock.code.split('').map((d) => `${pianoNoteName(pianoKeyOf(d))} (the ${nth[pianoKeyOf(d)]} white key from the left)`).join(', then ')}.`;
  }
  if (s.type === 'valves') return `Turn the ${s.colors.map((c) => colorDef(c).name).join(' valve, then the ')} valve.`;
  const h = lock.code.slice(0, -2);
  return `Set the hands to ${h}:${lock.code.slice(-2)}.`;
}

/** The three steps for working a puzzle lock. */
/** "through the keyhole of the door ...", if that is the only way to see this for now. */
function peekAt(room: Room, state: RoomState, o: RoomObject): string | null {
  if (state.visitedAreas.includes(o.areaId) || !PEEK_SLOTS.includes(o.slot)) return null;
  const door = room.connectors.find((c) => c.kind === 'walkway' && c.lockId && !state.openedLocks.includes(c.lockId) && (c.from === o.areaId || c.to === o.areaId));
  return door ? `through the keyhole of the door between ${the(room, door.from)} and ${the(room, door.to)}` : null;
}

function codeSteps(room: Room, lock: Lock, state: RoomState): string[] {
  if (lock.kind !== 'code') return [];
  const s = lock.scheme;
  const at = lockName(room, lock);
  const flags = 'orderId' in s && s.orderId ? room.objects.find((o) => o.surface.includes(s.orderId as string)) : undefined;
  if (flags && 'orderId' in s) {
    // Two halves: the four colored things, and the flags that put them in order.
    const seen = state.knownClues.includes(s.orderId as string);
    const look = peekAt(room, state, flags);
    const order = seen ? 'in the order of the flags' : look ? `in the order of some flags. You can see them ${look}` : `in the order of the flags in ${the(room, flags.areaId)}`;
    const row = s.type === 'volumes' ? objectById(room, s.rowId) : undefined;
    const [what, how] =
      s.type === 'count' ? ['Bottles and jars come in four colours', `Count the bottles and jars of each colour in ${the(room, s.areaId)}`]
      : s.type === 'tiles' ? ['You can find small tiles in four colours', 'Take the number of dots on each coloured tile']
      : s.type === 'volumes' ? ['Four books are bound in colour', `Take the numbers on the four coloured books in ${row ? the(room, row.areaId) : 'the house'}`]
      : ['Four paintings have coloured frames', `Take the pictures in the four coloured frames in ${s.type === 'picture' ? the(room, s.areaId) : 'the house'}`];
    return [`There is a little string of flags stamped on ${at}. ${what}. Which comes first?`, `${how}, and put them ${order}.`, answer(lock)];
  }
  if (s.type === 'count') {
    return [`The dials on ${at} are coloured. What else in ${the(room, s.areaId)} comes in those colours?`, `Count the bottles and jars of each colour in ${the(room, s.areaId)}, and set each dial to its count.`, answer(lock)];
  }
  if (s.type === 'tiles') {
    return [`The dials on ${at} are coloured. Have you found anything small in those colours?`, 'Each coloured tile you find has dots on it. Set each dial to the dots on the tile of its colour.', answer(lock)];
  }
  if (s.type === 'shelf') {
    const shelf = objectById(room, s.shelfId);
    const where = shelf ? the(room, shelf.areaId) : 'the house';
    return [`The wheels on ${at} turn through colours. Is there a row of colours somewhere?`, `Look for the shelf in ${where} with one bottle of each colour, and read it from left to right.`, answer(lock)];
  }
  if (s.type === 'moon') return [`${cap(at)} is going again, but its hands are wrong. What time ought it to show?`, 'A page of the almanac has the moon rising beside a clock face.', answer(lock)];
  if (s.type === 'canvas') {
    const glass = room.objects.find((o) => o.surface.includes(s.clueId));
    return ['The picture on the easel is only drawn in. Have you seen that same scene anywhere?', `It is in the stained glass of ${glass ? the(room, glass.areaId) : 'the house'}. Red and yellow make orange, yellow and blue make green, blue and red make purple.`, answer(lock)];
  }
  if (s.type === 'mirror') {
    const want = s.face === 'keypad' ? 'numbers' : s.face === 'arrows' ? 'a way to go' : 'pictures';
    const src = (room.uses ?? []).find((u) => u.gets?.includes(s.clueId) || u.shows?.includes(s.clueId));
    if (src?.gets) return [`${cap(at)} wants ${want}. You have some in your bag.`, 'Look at the page from the letter again, from left to right.', answer(lock)];
    const scope = src?.target ? objectById(room, src.target) : undefined;
    if (scope?.kind === 'telescope') return [`${cap(at)} wants ${want}. Have you seen any in the sky?`, `Look at the stars through ${ref(scope)} of ${the(room, scope.areaId)}, from left to right.`, answer(lock)];
    const shadow = (room.reactions ?? []).find((r) => r.shows?.includes(s.clueId));
    const lamp = shadow ? objectById(room, shadow.at) : undefined;
    if (lamp?.kind === 'mirror') return [`${cap(at)} wants ${want}. Has anyone drawn some, somewhere you could not see it?`, `Look at the drawing in the steam on ${ref(lamp)} of ${the(room, lamp.areaId)}, from left to right.`, answer(lock)];
    if (lamp) {
      return [`${cap(at)} wants ${want}. Have you seen any made of light?`, `Read what the lampshade throws on the wall over ${ref(lamp)} of ${the(room, lamp.areaId)}, from left to right.`, answer(lock)];
    }
    const boil = (room.uses ?? []).find((u) => u.shows?.includes(s.clueId));
    const mirror = room.objects.find((o) => boil?.sets?.includes(`steam:${o.id}`));
    const where = mirror ? `${ref(mirror)} of ${the(room, mirror.areaId)}` : 'the mirror';
    const what = s.face === 'keypad' ? 'numbers' : s.face === 'arrows' ? 'a way to go' : 'pictures';
    return [`${cap(at)} wants ${what}. Has anyone drawn some, somewhere you could not see it?`, `Look at the drawing in the steam on ${where}, from left to right.`, answer(lock)];
  }
  if (s.type === 'bloom') {
    const pot = objectById(room, s.potId);
    const where = pot ? `${ref(pot)} of ${the(room, pot.areaId)}` : 'the wilted plant';
    return [`The wheels on ${at} turn through colours. Is there a row of colours somewhere, or one that has not come out yet?`, `Water ${where}. Each stem puts out one flower: read them from left to right.`, answer(lock)];
  }
  if (s.type === 'slidecolor') {
    return [`Each colour wheel on ${at} has a little picture above it. Something you carry has pictures and colours together.`, 'Hold the two glass slides together: each picture sits in a coloured ring. Set each wheel to the colour around its picture.', answer(lock)];
  }
  if (s.type === 'route') {
    return [`The arrow lock on ${at} wants a route. Has anyone drawn one?`, 'The plan of the house has a dotted line going from room to room. Follow it from its start: up and down mean up and down a floor.', answer(lock)];
  }
  if (s.type === 'picture' && s.rings) {
    return [`The wheels on ${at} sit in coloured rings. Something you carry has rings on it too.`, 'Hold the two glass slides together: each picture lands in a coloured ring. Set each wheel to the picture in its ring.', answer(lock)];
  }
  if (s.type === 'picture') {
    return [`The wheels on ${at} have pictures. Where have you seen those pictures hanging?`, `Look at the paintings in ${the(room, s.areaId)} and read them from left to right.`, answer(lock)];
  }
  if (s.type === 'trail') {
    const o = objectById(room, s.objectId);
    const where = o ? the(room, o.areaId) : 'the house';
    return [`The arrow lock on ${at} wants a route. Has anyone walked through the dust lately?`, `Follow the footprints on the floor of ${where} from where they start. Up means towards the back wall.`, answer(lock)];
  }
  if (s.type === 'ink') {
    const poster = room.objects.find((o) => o.container?.contents.some((c) => c.id === s.clueId));
    const where = poster ? `${ref(poster)} of ${the(room, poster.areaId)}` : 'a scribbled poster';
    return [`The number pad on ${at} wants ${lock.code.length} numbers. Have you seen numbers anywhere, even half hidden?`, `Under the red scribbles on ${where} there is writing in blue. Look at it through the red glass lens.`, answer(lock)];
  }
  if (s.type === 'volumes') {
    const row = objectById(room, s.rowId);
    const where = row ? the(room, row.areaId) : 'the house';
    return [`The number pad on ${at} wants ${lock.code.length} numbers. Is anything around the house numbered?`, `Some of the books on the shelf in ${where} stick out further than the rest. Read their numbers from left to right.`, answer(lock)];
  }
  if (s.type === 'piano' && room.clues.find((c) => c.id === s.sheetId)?.kind === 'pins') {
    const box = room.objects.find((o) => o.container?.contents.some((c) => c.id === s.sheetId));
    const where = box ? `${ref(box)} of ${the(room, box.areaId)}` : 'the music box';
    return ['Someone has played this piano, not long ago. Look closely at the keys. Is a tune written down anywhere, or played?', `Wind ${where}. Its pins give the order: the pin farthest left is the lowest note, the leftmost clean key. The row of pins nearest the comb plays first.`, answer(lock)];
  }
  if (s.type === 'piano') {
    return ['Someone has played this piano, not long ago. Look closely at the keys.', 'Only some keys are clean of dust. The sheet music gives the order: its lowest note is the leftmost clean key, its highest the rightmost.', answer(lock)];
  }
  if (s.type === 'valves') {
    const panel = objectById(room, s.panelId);
    const basin = room.objects.find((o) => o.kind === 'basin');
    const why = basin ? ` Somewhere they drain ${ref(basin)} of ${the(room, basin.areaId)}.` : '';
    if (panel?.boxed) return [`The valves on ${at} have to be turned in the right order.${why} Has anyone drawn the pipes?`, 'The drawing of the pipes shows the water coming in at the top and running through each valve to the drain. Turn them in that order.', answer(lock)];
    return [`The valves on ${at} have to be turned in the right order.${why} Which way does the water run?`, 'Follow the pipe from where it comes in at the top, valve by valve, down to the drain. Turn them in that order.', answer(lock)];
  }
  if (s.type !== 'clock') return [];
  const clock = objectById(room, s.clockId);
  const where = clock ? the(room, clock.areaId) : 'the house';
  if (clock?.scene) {
    return [`${cap(at)} has a clock face. Has anyone painted a clock?`, `The painting of a room in ${where} shows a clock. Read the time on it, not on the real one.`, answer(lock)];
  }
  const minutes = s.minuteId ? objectById(room, s.minuteId) : undefined;
  if (clock && minutes) {
    const tell = (o: RoomObject) => peekAt(room, state, o) ?? `in ${the(room, o.areaId)}`;
    return [`${cap(at)} has a clock face. Two clocks in this house have each lost a hand.`, `One clock still has its hour hand: look ${tell(clock)}. The other has only its minute hand: look ${tell(minutes)}.`, answer(lock)];
  }
  const door = clock ? room.connectors.find((c) => c.kind === 'walkway' && c.lockId && (c.from === clock.areaId || c.to === clock.areaId)) : undefined;
  if (clock && door && !state.visitedAreas.includes(clock.areaId) && PEEK_SLOTS.includes(clock.slot)) {
    const near = door.from === clock.areaId ? door.to : door.from;
    return [`${cap(at)} has a clock face. The clock you need is in a room you cannot get into yet. Is there a way to see in?`, `Look through the keyhole of the door from ${the(room, near)} into ${where}.`, answer(lock)];
  }
  return [`${cap(at)} has a clock face. Is there a clock that has stopped?`, `${clock ? cap(ref(clock)) : 'The clock'} of ${where} shows the time you need.`, answer(lock)];
}

/** Why she should look at something that hides a thing, from its tell. */
function revealSteps(room: Room, o: RoomObject): string[] {
  const where = the(room, o.areaId);
  const marks = (o.markedBy ?? []).map((id) => room.clues.find((c) => c.id === id)).filter((c): c is Clue => !!c);
  const how = o.kind === 'painting' ? `Lift ${ref(o)} off the wall.` : o.kind === 'rug' ? `Lift ${ref(o)}.` : o.kind === 'floorboard' ? `Pry up the loose floorboard ${place(o)} of ${where}.` : `Push ${ref(o)} aside.`;
  if (marks.some((c) => c.kind === 'photo')) return ['Put the torn pieces of the photo together. What is circled?', `The photo is of ${where}, with ${ref(o)} circled.`, how];
  if (marks.some((c) => c.kind === 'map')) return ['The plan of the house has an X on it. Which room, and where in it?', `The X is in ${where}, on the floor ${place(o).replace('on the floor ', '')}.`, how];
  if (marks.some((c) => c.kind === 'gaze')) {
    const portrait = room.objects.find((x) => x.gaze && x.surface.some((id) => o.markedBy?.includes(id)));
    return [`One of the portraits in ${where} is not looking straight out.`, `Follow the eyes of ${portrait ? ref(portrait) : 'the portrait'}: they are on ${ref(o)}.`, how];
  }
  if (marks.some((c) => c.kind === 'scene')) return [`One of the paintings shows a room in this house. Is anything different in the real room?`, `In the painting, ${ref(o)} of ${where} has been moved.`, how];
  if (o.kind === 'rug') return [`Something on the floor of ${where} is not lying flat.`, `One corner of ${ref(o)} is turned up.`, how];
  if (o.tilt) return [`One of the paintings in ${where} hangs a little crooked.`, `Look at how ${ref(o)} hangs.`, how];
  return [`Look at the floor around the furniture in ${where}.`, `There are scrape marks on the floor beside ${ref(o)}.`, how];
}

/** The three steps for one useful action. */
function stepsFor(room: Room, before: RoomState, a: PlayAction): { area: AreaId; steps: string[] } | null {
  switch (a.type) {
    case 'take': {
      const h = holderOf(room, a.contentId);
      if (!h) return null;
      if (h.kind === 'fireplace') return { area: h.areaId, steps: ['Something went down the chimney. Where does a chimney come out?', `It landed in the ash of ${ref(h)} of ${the(room, h.areaId)}, on a floor below.`, `Take ${contentName(room, a.contentId)} from the fireplace.`] };
      if (h.kind === 'leaning' || h.kind === 'lying') return { area: h.areaId, steps: [`Something useful is in plain sight in ${the(room, h.areaId)}.`, h.kind === 'leaning' ? 'Look along the wall.' : 'Look along the floor.', `Take ${contentName(room, a.contentId)}.`] };
      if (h.out?.some((c) => c.id === a.contentId)) return { area: h.areaId, steps: [`Something is lying about in plain sight in ${the(room, h.areaId)}.`, `Look on top of ${ref(h)}.`, `Take ${contentName(room, a.contentId)} from ${ref(h)}.`] };
      if (h.kind === 'drain' || h.kind === 'chandelier' || h.kind === 'urn' || h.kind === 'shutter') return { area: h.areaId, steps: [`Something in ${the(room, h.areaId)} can be reached now.`, `Look at ${ref(h)} again.`, `Take ${contentName(room, a.contentId)} from ${ref(h)}.`] };
      return { area: h.areaId, steps: ['You have found something but not picked it up yet.', `Look at ${ref(h)} again.`, `Take ${contentName(room, a.contentId)} from ${ref(h)}.`] };
    }
    case 'search': {
      const o = objectById(room, a.objectId);
      if (!o) return null;
      const found = o.hidden.find((x) => !before.searched.includes(`${o.id}:${x.part}`) && (a.part === undefined || x.part === a.part));
      return { area: o.areaId, steps: [`Have a closer look at the furniture in ${the(room, o.areaId)}.`, `Search ${ref(o)}.`, `Look in ${found ? partName(o, found.part) : 'it'} of ${ref(o)}.`] };
    }
    case 'open': {
      const o = objectById(room, a.objectId);
      if (!o) return null;
      return { area: o.areaId, steps: [`Something in ${the(room, o.areaId)} opens without a key.`, `Try ${ref(o)}.`, `Open ${ref(o)}.`] };
    }
    case 'reveal': {
      const o = objectById(room, a.objectId);
      return o ? { area: o.areaId, steps: revealSteps(room, o) } : null;
    }
    case 'use-item': {
      const lock = lockById(room, a.lockId);
      const item = room.items.find((i) => i.id === a.itemId);
      if (!lock || !item) return null;
      const at = lockName(room, lock);
      const area = lockArea(room, lock, before.currentArea);
      if (item.kind === 'lens') {
        const poster = lock.guard.type === 'container' ? objectById(room, lock.guard.objectId) : undefined;
        return { area, steps: ['You have a red glass lens. Is there anything you could not make out?', `Look at ${poster ? `${ref(poster)} of ${the(room, poster.areaId)}` : 'the scribbled poster'} through it.`, 'Tap the lens below the room, then tap the scribbled poster.'] };
      }
      if (item.kind === 'winder' || item.kind === 'can') {
        const o = lock.guard.type === 'container' ? objectById(room, lock.guard.objectId) : undefined;
        const at2 = o ? `${ref(o)} of ${the(room, o.areaId)}` : at;
        return item.kind === 'winder'
          ? { area, steps: ['You have a little winding key. Not every key opens a door.', `${cap(at2)} has an empty winding hole in its side.`, 'Tap the winding key below the room, then tap the music box.'] }
          : { area, steps: ['You have a watering can. Has anything been left to dry out?', `${cap(at2)} has wilted.`, 'Tap the watering can below the room, then tap the plant.'] };
      }
      if (item.kind === 'fuse') {
        const box = lock.guard.type === 'remote' ? objectById(room, lock.guard.panelId) : undefined;
        const darkRoom = lock.guard.type === 'remote' && lock.guard.areaId ? the(room, lock.guard.areaId) : 'one room';
        return { area, steps: [`The lights are out in ${darkRoom}. Where would the power come from?`, `${box ? cap(ref(box)) : 'The fuse box'} of ${box ? the(room, box.areaId) : 'the house'} has one empty fuse holder.`, `Tap the fuse below the room, then tap the fuse box.`] };
      }
      if (item.kind === 'gear') return { area, steps: ['You are carrying a gear. Where would a gear go?', `The ${objectById(room, lock.guard.type === 'container' ? lock.guard.objectId : '')?.name ?? 'gear box'} has empty pegs.`, `Tap the ${item.name}, then tap ${at} to fit it.`] };
      return { area, steps: [`Something you are carrying opens a lock nearby.`, `Try the ${item.name} on ${at}.`, `Tap the ${item.name} below the room, then tap ${at}.`] };
    }
    case 'combine': {
      const use = (room.uses ?? []).find((u) => u.with && ((u.item === a.a && u.with === a.b) || (u.item === a.b && u.with === a.a)));
      return use ? { area: before.currentArea, steps: [...use.hint] } : null;
    }
    case 'use-on': {
      const use = (room.uses ?? []).find((u) => u.item === a.itemId && (u.target === a.objectId || u.door === a.objectId) && !(before.usesDone ?? []).includes(u.id));
      const o = objectById(room, a.objectId);
      return use ? { area: o?.areaId ?? before.currentArea, steps: [...use.hint] } : null;
    }
    case 'enter-code': {
      const lock = lockById(room, a.lockId);
      if (!lock) return null;
      return { area: lockArea(room, lock, before.currentArea), steps: codeSteps(room, lock, before) };
    }
    default:
      return null;
  }
}

/** The next thing worth doing from here, or null once she is out. */
export function hintFor(room: Room, rs: RoomState): Hint | null {
  if (rs.escaped) return null;
  const report = solve(room, rs);
  let state = rs;
  for (const a of report.walkthrough) {
    const res = applyAction(room, state, a);
    // The first action that finds, opens or uses something is the one worth saying.
    const useful =
      a.type === 'take' ||
      a.type === 'reveal' ||
      a.type === 'use-item' ||
      a.type === 'enter-code' ||
      a.type === 'use-on' ||
      a.type === 'combine' ||
      ((a.type === 'search' || a.type === 'open') && res.revealed.length > 0);
    if (useful) {
      const s = stepsFor(room, state, a);
      if (s) {
        const area = a.type === 'combine' ? rs.currentArea : a.type === 'use-item' || a.type === 'enter-code' ? state.currentArea : s.area;
        const here = area === rs.currentArea;
        const steps = here ? s.steps : [`There is something to do in ${the(room, area)}.`, `In ${the(room, area)}: ${s.steps[1] ?? ''}`, s.steps[2] ?? ''];
        return { key: JSON.stringify(a), steps };
      }
    }
    state = res.state;
  }
  return { key: 'stuck', steps: ['Look at everything closely: open drawers, lift paintings, and check the floor.'] };
}
