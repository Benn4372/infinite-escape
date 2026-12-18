// What an object looks like right now. The room view and the close-up both
// call this, so they always show the same state.

import { locksOn, partKey } from '../core/play';
import type { Lock, Room, RoomObject, RoomState, Use } from '../core/types';
import type { KeypadMark } from './Locks';
import type { ArtProps, DoorFixture, FixtureLook } from './ObjectArt';

export function keypadMarks(lock: Lock): KeypadMark[] {
  if (lock.kind !== 'code') return [];
  const s = lock.scheme;
  // Locks that go by the flags show no colors of their own.
  if ('orderId' in s && s.orderId) return lock.code.split('').map(() => null);
  if (s.type === 'count' || s.type === 'tiles') return s.colors.map((color) => ({ color }));
  // Color wheels: plain, or each with a small picture above it.
  if (s.type === 'shelf') return s.colors.map(() => null);
  if (s.type === 'bloom') return lock.code.split('').map(() => null);
  if (s.type === 'slidecolor') return s.motifs.map((motif) => ({ motif }));
  if (s.type === 'trail' || s.type === 'route' || s.type === 'valves' || s.type === 'ink' || s.type === 'volumes' || s.type === 'piano') return [];
  if (s.type === 'moon' || s.type === 'canvas') return [];
  if (s.type === 'mirror') return lock.code.split('').map(() => null);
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
  if (lock.scheme.type === 'mirror') return lock.scheme.face === 'keypad' ? 'keypad' : lock.scheme.face;
  if (t === 'count' || t === 'tiles') return 'dials';
  if (t === 'trail' || t === 'route') return 'arrows';
  if (t === 'valves') return 'valves';
  if (t === 'ink' || t === 'volumes') return 'keypad';
  if (t === 'piano') return 'piano';
  if (t === 'shelf' || t === 'slidecolor' || t === 'bloom') return 'colorwheels';
  return t === 'clock' || t === 'moon' ? 'clockface' : 'wheels';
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

/** How a set piece looks now: the tap running, the stove lit, steam on the mirror, the vase filled, the ledge empty. */
function houseState(room: Room, rs: RoomState, o: RoomObject): ArtProps['house'] {
  const uses = room.uses ?? [];
  if (!uses.length) return undefined;
  const flags = rs.flags ?? [];
  const done = (u: Use) => (rs.usesDone ?? []).includes(u.id);
  if (o.kind === 'sink') {
    const mend = uses.find((u) => u.target === o.id && u.sets?.includes(`running:${o.id}`));
    return { bare: !!mend && !done(mend), running: !!mend && done(mend) };
  }
  const night = flags.includes('night');
  const drawn = (id: string | undefined) => {
    const c = room.clues.find((x) => x.id === id);
    return c?.kind === 'steam' ? { motifs: c.motifs, dirs: c.dirs, digits: c.digits } : undefined;
  };
  if (o.kind === 'tallclock') {
    const lock = room.locks.find((l) => l.guard.type === 'remote' && l.guard.panelId === o.id);
    const c = lock?.kind === 'code' && lock.scheme.type === 'moon' ? room.clues.find((x) => x.id === (lock.scheme as { clueId: string }).clueId) : undefined;
    return { swing: flags.includes(`swing:${o.id}`), night, time: night && c?.kind === 'almanac' ? { hour: c.hour, minute: c.minute } : undefined };
  }
  if (o.kind === 'telescope') {
    const look = uses.find((u) => u.target === o.id && u.shows?.length);
    return { eye: flags.includes(`eye:${o.id}`), night, steam: flags.includes(`stars:${o.id}`), drawing: drawn(look?.shows?.[0]) };
  }
  if (o.kind === 'stainedglass' || o.kind === 'easel') {
    const lock = room.locks.find((l) => l.kind === 'code' && l.scheme.type === 'canvas');
    const c = room.clues.find((x) => x.kind === 'study');
    const done = !!lock && rs.openedLocks.includes(lock.id);
    return { night, paints: flags.includes(`paints:${o.id}`), brush: flags.includes(`brush:${o.id}`), fills: c?.kind === 'study' && (o.kind === 'stainedglass' || done) ? c.colors : [] };
  }
  if (o.kind === 'shutter') return { hung: flags.includes(`hung:${o.id}`), up: flags.includes(`up:${o.id}`) };
  if (o.kind === 'cookstove') return { lit: flags.includes(`lit:${o.id}`) };
  if (o.kind === 'mirror') {
    const boil = uses.find((u) => u.sets?.includes(`steam:${o.id}`));
    const mist = (room.reactions ?? []).find((r) => r.at === o.id && r.shows?.length);
    return { steam: flags.includes(`steam:${o.id}`), drawing: drawn(mist?.shows?.[0] ?? boil?.shows?.[0]) };
  }
  if (o.kind === 'urn') return { full: uses.some((u) => u.target === o.id && done(u)) };
  if (o.kind === 'chimney') return { ledge: !flags.includes(`fell:${o.id}`) };
  if (o.kind === 'fireplace') {
    const burns = uses.some((u) => u.target === o.id);
    const out = flags.includes(`out:${o.id}`);
    const fell = room.objects.some((c) => c.fallsTo === o.id && flags.includes(`fell:${c.id}`));
    return { fire: burns ? (out ? 'out' : 'burning') : undefined, glow: burns && !out && fell };
  }
  if (o.kind === 'window') {
    const u = uses.find((x) => x.target === o.id);
    return { night, drawn: u ? done(u) : flags.includes(`dark:${o.areaId}`), cord: !u?.gives?.length || !done(u) };
  }
  if (o.kind === 'lamp') {
    const c = room.clues.find((x) => (room.reactions ?? []).some((r) => r.at === o.id && r.shows?.includes(x.id)));
    return { lit: flags.includes(`lamp:${o.id}`), oiled: flags.includes(`oil:${o.id}`), shade: flags.includes(`shade:${o.id}`), gloom: flags.includes(`dark:${o.areaId}`), drawing: c?.kind === 'steam' ? { motifs: c.motifs, dirs: c.dirs, digits: c.digits } : undefined };
  }
  if (o.kind === 'drain') return { full: !uses.some((u) => u.target === o.id && done(u)) };
  if (o.kind === 'winch') return { oiled: flags.includes(`oiled:${o.id}`), down: uses.some((u) => u.target === o.id && !u.item && done(u)) };
  if (o.kind === 'chandelier') return { down: flags.includes(`down:${o.id}`), full: true };
  return undefined;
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
    tint: o.tint,
    rest: o.kind === 'leaning' || o.kind === 'lying' ? room.items.find((i) => o.out?.some((c) => c.id === i.id))?.kind : undefined,
    hand: o.hand,
    flags: (() => {
      const c = o.kind === 'bunting' ? room.clues.find((x) => o.surface.includes(x.id)) : undefined;
      return c?.kind === 'order' ? c.colors : undefined;
    })(),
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
    house: houseState(room, rs, o),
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
