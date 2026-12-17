// What an object looks like right now. The room view and the close-up both
// call this, so they always show the same state.

import { locksOn, partKey } from '../core/play';
import type { Lock, Room, RoomObject, RoomState } from '../core/types';
import type { KeypadMark } from './Locks';
import type { ArtProps, DoorFixture, FixtureLook } from './ObjectArt';

export function keypadMarks(lock: Lock): KeypadMark[] {
  if (lock.kind !== 'code') return [];
  const s = lock.scheme;
  if (s.type === 'count' || s.type === 'tiles') return s.colors.map((color) => ({ color }));
  // Color wheels: plain, or each with a small picture above it.
  if (s.type === 'shelf') return s.colors.map(() => null);
  if (s.type === 'bloom') return lock.code.split('').map(() => null);
  if (s.type === 'slidecolor') return s.motifs.map((motif) => ({ motif }));
  if (s.type === 'trail' || s.type === 'route' || s.type === 'valves' || s.type === 'ink' || s.type === 'volumes' || s.type === 'piano') return [];
  if (s.type === 'picture') return s.rings ? s.rings.map((color) => ({ color })) : s.motifs.map((motif) => ({ motif }));
  return [{ clock: true }];
}

/** How a walkway door's lock is drawn, if it has one. */
export function doorFixture(room: Room, lockId: string | undefined): DoorFixture | undefined {
  const lock = lockId ? room.locks.find((l) => l.id === lockId) : undefined;
  if (!lock) return undefined;
  return { look: lookOf(lock), emblem: lock.kind === 'item' ? lock.emblem : undefined, marks: keypadMarks(lock) };
}

export function lookOf(lock: Lock): FixtureLook {
  if (lock.kind === 'item') return lock.fixture;
  const t = lock.scheme.type;
  if (t === 'count' || t === 'tiles') return 'dials';
  if (t === 'trail' || t === 'route') return 'arrows';
  if (t === 'valves') return 'valves';
  if (t === 'ink' || t === 'volumes') return 'keypad';
  if (t === 'piano') return 'piano';
  if (t === 'shelf' || t === 'slidecolor' || t === 'bloom') return 'colorwheels';
  return t === 'clock' ? 'clockface' : 'wheels';
}

/**
 * Repeated furniture cycles through its art variants (first cabinet, second
 * cabinet...), so two of a kind in one room never look identical.
 */
export function variantFor(room: Room, o: RoomObject): number {
  const same = room.objects.filter((x) => x.kind === o.kind && x.areaId === o.areaId).sort((a, b) => a.slot - b.slot);
  return Math.max(0, same.findIndex((x) => x.id === o.id));
}

/** A dumbwaiter's car stays at the bottom of the shaft until its winch is turned. */
function liftIsDown(room: Room, rs: RoomState, liftId: string): boolean {
  const lockId = room.objects.find((x) => x.id === liftId)?.container?.lockId;
  return !!lockId && !rs.openedLocks.includes(lockId);
}

export function artStateFor(room: Room, rs: RoomState, o: RoomObject): Omit<ArtProps, 'kind' | 'box'> {
  const locks = locksOn(room, o);
  const first = locks.at(0);
  // A fuse box or valve board is "open" once its lock has been worked.
  const panel = first?.guard.type === 'remote';
  const open = o.kind === 'exit-door' ? rs.escaped : panel && first ? rs.openedLocks.includes(first.id) : rs.openedContainers.includes(o.id);
  const timeClue = o.kind === 'clock' ? o.surface.map((id) => room.clues.find((c) => c.id === id)).find((c) => c?.kind === 'time') : undefined;
  return {
    open,
    lock: o.kind === 'exit-door' || !first ? null : lookOf(first),
    valves: o.valves,
    boxed: o.boxed,
    gaze: o.gaze,
    clean: o.clean,
    books: o.books,
    ink: (() => {
      const id = o.container?.contents.find((c) => room.clues.find((x) => x.id === c.id)?.kind === 'ink')?.id;
      const clue = room.clues.find((x) => x.id === id);
      return clue?.kind === 'ink' ? { digits: clue.digits, shown: rs.openedContainers.includes(o.id) } : undefined;
    })(),
    pins: (() => {
      const c = o.container?.contents.map((x) => room.clues.find((y) => y.id === x.id)).find((y) => y?.kind === 'pins');
      return c?.kind === 'pins' ? c.notes : undefined;
    })(),
    ...(() => {
      const c = o.container?.contents.map((x) => room.clues.find((y) => y.id === x.id)).find((y) => y?.kind === 'bloom');
      return c?.kind === 'bloom' ? { stems: c.colors.length, bloom: c.colors } : {};
    })(),
    emblem: first?.kind === 'item' ? first.emblem : undefined,
    marks: first ? keypadMarks(first) : undefined,
    variant: variantFor(room, o),
    searched: o.searchable ? Array.from({ length: o.parts }, (_, p) => rs.searched.includes(partKey(o.id, p))) : undefined,
    fixtures:
      o.kind === 'exit-door'
        ? locks.map((l) => ({ look: lookOf(l), open: rs.openedLocks.includes(l.id), emblem: l.kind === 'item' ? l.emblem : undefined, marks: keypadMarks(l) }))
        : undefined,
    motif: o.motif,
    tilt: o.tilt,
    scuff: o.scuff,
    moved: rs.moved.includes(o.id),
    loose: !!o.loose?.some((c) => rs.revealed.includes(c.id)),
    time: timeClue?.kind === 'time' ? { hour: timeClue.hour, minute: timeClue.minute } : undefined,
    clockStyle: o.clockStyle,
    scene: !!o.scene,
    shaft: o.shaftOf ? (liftIsDown(room, rs, o.shaftOf) ? 'car' : 'empty') : undefined,
    trail: o.trail,
    gears:
      first?.kind === 'item' && first.fixture === 'gears'
        ? (first.itemIds ?? [first.itemId]).map((id) => ({ name: room.items.find((i) => i.id === id)?.name ?? 'gear', fitted: rs.usedItems.includes(id) }))
        : undefined,
  };
}
