import { COLORS, MOTIFS } from '../core/markers';
// Fairness validation (technical design doc, "Fairness validation").
//
// 1. Knowledge-aware solver: plays the room through the same applyAction as
//    the game, knowing only what it has found, and must deduce every code
//    from clues it has already seen.
// 2. Uniqueness check: every code has exactly one reading, every key fits
//    exactly one lock.

import { applyAction, exitsFrom, holderOf, initialState, isConnectorOpen, isDark, itemsFor, lockIsHere, keyholeBlocked, lockReady, partKey, peekClues, useIsHere, useReady, type PlayAction } from '../core/play';
import type { AreaId, CodeLock, Lock, Room, RoomObject, RoomState } from '../core/types';
import { PAINTS, pianoKeyChar } from '../core/types';
import { mechanicCost } from '../mechanics';

export interface SolveReport {
  solved: boolean;
  fair: boolean;
  problems: string[];
  /** Every action the solver took, in order (a valid walkthrough). */
  walkthrough: PlayAction[];
  locksOpened: number;
  usefulSearches: number;
  deadEnds: number;
  areaMoves: number;
  maxCluesHeld: number;
  score: number;
}

/** The card clue for a motif, wherever it is in the room. */
/** The paintings in an area, left to right. */
function paintingsIn(room: Room, areaId: string) {
  return room.objects.filter((o) => o.kind === 'painting' && o.areaId === areaId).sort((a, b) => a.slot - b.slot);
}

const colorIndex = (c: string) => COLORS.findIndex((x) => x.name === c);

/** What the two glass slides show laid together, once she has both; else null. */
function slideMarks(room: Room, state: RoomState) {
  const slides = room.clues.filter((c) => c.kind === 'slide');
  if (slides.length < 2 || !slides.every((c) => state.knownClues.includes(c.id))) return null;
  return slides.flatMap((c) => (c.kind === 'slide' ? c.marks : []));
}

/** Which lock a puzzle is worked on: two puzzles may share clues, never a kind of lock. */
export function lockFamily(lock: Lock): string {
  if (lock.kind === 'item') return lock.fixture === 'gears' ? 'gears' : lock.fixture === 'fuse' ? 'fuse' : 'item';
  const t = lock.scheme.type;
  if (t === 'mirror') return lock.scheme.face;
  if (t === 'moon' || t === 'canvas') return t;
  if (t === 'valves') return 'valves';
  if (t === 'ink' || t === 'volumes') return 'keypad';
  if (t === 'piano') return 'piano';
  if (t === 'count' || t === 'tiles') return 'dials';
  if (t === 'trail' || t === 'route') return 'arrows';
  if (t === 'shelf' || t === 'slidecolor' || t === 'bloom') return 'colorwheels';
  if (t === 'picture') return 'wheels';
  return 'clock';
}

/**
 * The code she can work out right now, or null if a piece is missing.
 * Uses only what the state says she has seen.
 */
export function deduceCode(room: Room, state: RoomState, lock: CodeLock): string | null {
  const s = lock.scheme;
  // Four colored things, put in the order of the flags: nothing without having seen the flags.
  const order = 'orderId' in s && s.orderId ? room.clues.find((c) => c.id === s.orderId) : undefined;
  if (order && !state.knownClues.includes(order.id)) return null;
  const colors = order?.kind === 'order' ? order.colors : undefined;
  if (s.type === 'count') {
    if (!state.visitedAreas.includes(s.areaId)) return null;
    return s.colors.map((c) => String(room.props.filter((p) => p.areaId === s.areaId && p.color === c).length)).join('');
  }
  if (s.type === 'tiles') {
    // The dot count on the tile of each dial's color, once she has every tile.
    if (!s.tileIds.every((id) => state.knownClues.includes(id))) return null;
    return s.colors
      .map((c) => {
        const t = room.clues.find((x) => x.kind === 'tile' && s.tileIds.includes(x.id) && x.color === c);
        return t?.kind === 'tile' ? String(t.pips) : '?';
      })
      .join('');
  }
  if (s.type === 'shelf') {
    const shelf = room.objects.find((o) => o.id === s.shelfId);
    if (!shelf || !state.visitedAreas.includes(shelf.areaId)) return null;
    return room.props.filter((p) => p.holderId === shelf.id).map((p) => String(colorIndex(p.color))).join('');
  }
  if (s.type === 'moon') {
    const c = room.clues.find((x) => x.id === s.clueId);
    return c?.kind === 'almanac' && state.knownClues.includes(c.id) ? `${c.hour}${String(c.minute).padStart(2, '0')}` : null;
  }
  if (s.type === 'canvas') {
    const c = room.clues.find((x) => x.id === s.clueId);
    return c?.kind === 'study' && state.knownClues.includes(c.id) ? c.colors.map((x) => String(PAINTS.indexOf(x))).join('') : null;
  }
  if (s.type === 'mirror') {
    // The drawing in the steam, read left to right, once she has seen it.
    const c = room.clues.find((x) => x.id === s.clueId);
    if (c?.kind !== 'steam' || !state.knownClues.includes(c.id)) return null;
    return c.motifs ? c.motifs.map((m) => String(MOTIFS.indexOf(m))).join('') : c.dirs ? c.dirs.join('') : (c.digits ?? null);
  }
  if (s.type === 'bloom') {
    // The flowers, left to right, once the plant has been watered.
    const bloom = room.clues.find((c) => c.id === s.clueId);
    if (bloom?.kind !== 'bloom' || !state.knownClues.includes(bloom.id)) return null;
    return bloom.colors.map((c) => String(colorIndex(c))).join('');
  }
  if (s.type === 'slidecolor') {
    const marks = slideMarks(room, state);
    if (!marks) return null;
    const digits = s.motifs.map((m) => marks.find((x) => x.motif === m && x.ring)?.ring);
    return digits.every((c) => c) ? digits.map((c) => String(colorIndex(c as (typeof COLORS)[number]['name']))).join('') : null;
  }
  if (s.type === 'route') {
    const map = room.clues.find((c) => c.id === s.mapId);
    if (map?.kind !== 'map' || !map.route || !state.knownClues.includes(map.id)) return null;
    return map.route.dirs.join('');
  }
  if (s.type === 'trail') {
    const o = room.objects.find((x) => x.id === s.objectId);
    if (!o?.trail || !state.visitedAreas.includes(o.areaId)) return null;
    return o.trail.join('');
  }
  if (s.type === 'ink') {
    const ink = room.clues.find((c) => c.id === s.clueId);
    return ink?.kind === 'ink' && state.knownClues.includes(ink.id) ? ink.digits : null;
  }
  if (s.type === 'volumes') {
    const row = room.objects.find((o) => o.id === s.rowId);
    if (!row?.books || !state.visitedAreas.includes(row.areaId)) return null;
    const books = row.books;
    if (colors) return colors.map((c) => String(books.find((b) => b.out && b.color === c)?.n ?? '?')).join('');
    return row.books.filter((b) => b.out).map((b) => String(b.n)).join('');
  }
  if (s.type === 'piano') {
    // Which keys from the dust; in what order from the notes, lowest note on the leftmost clean key.
    const piano = room.objects.find((o) => o.id === s.pianoId);
    const sheet = room.clues.find((c) => c.id === s.sheetId);
    if (!piano?.clean || (sheet?.kind !== 'sheet' && sheet?.kind !== 'pins') || !state.visitedAreas.includes(piano.areaId) || !state.knownClues.includes(sheet.id)) return null;
    const keys = [...piano.clean].sort((a, b) => a - b);
    const heights = [...new Set(sheet.notes)].sort((a, b) => a - b);
    if (keys.length !== heights.length) return null;
    return sheet.notes.map((n) => pianoKeyChar(keys[heights.indexOf(n)] as number)).join('');
  }
  if (s.type === 'valves') {
    // Along the pipe on the panel, or on the drawing of the boxed-in pipes.
    const panel = room.objects.find((x) => x.id === s.panelId);
    if (!panel?.valves) return null;
    if (panel.boxed ? !s.diagramId || !state.knownClues.includes(s.diagramId) : !state.visitedAreas.includes(panel.areaId)) return null;
    return panel.valves.map((v) => String(colorIndex(v.color))).join('');
  }
  if (s.type === 'picture' && s.rings) {
    // Two glass slides laid together: each ring holds a picture.
    const marks = slideMarks(room, state);
    if (!marks) return null;
    const digits = s.rings.map((ring) => marks.find((m) => m.ring === ring && m.motif)?.motif);
    return digits.every((m) => m) ? digits.map((m) => String(MOTIFS.indexOf(m as (typeof MOTIFS)[number]))).join('') : null;
  }
  if (s.type === 'picture') {
    if (!state.visitedAreas.includes(s.areaId)) return null;
    const hung = paintingsIn(room, s.areaId);
    if (colors) return colors.map((c) => hung.find((o) => o.tint === c)?.motif).map((m) => (m ? String(MOTIFS.indexOf(m)) : '?')).join('');
    return hung
      .map((o) => String(o.motif ? MOTIFS.indexOf(o.motif) : '?'))
      .join('');
  }
  if (s.type !== 'clock') return null;
  const clock = room.objects.find((o) => o.id === s.clockId);
  // A painting of a room: every clock in it shows the time it was painted.
  if (clock?.scene?.time) {
    if (!state.visitedAreas.includes(clock.areaId)) return null;
    return `${clock.scene.time.hour}${String(clock.scene.time.minute).padStart(2, '0')}`;
  }
  const time = clock?.surface.map((id) => room.clues.find((c) => c.id === id)).find((c) => c?.kind === 'time');
  if (!time || time.kind !== 'time' || !state.knownClues.includes(time.id)) return null;
  if (s.minuteId) {
    // Each clock has one hand: the hour from one, the minutes from the other.
    const other = room.objects.find((o) => o.id === s.minuteId)?.surface.map((id) => room.clues.find((c) => c.id === id)).find((c) => c?.kind === 'time');
    if (other?.kind !== 'time' || !state.knownClues.includes(other.id)) return null;
    return `${time.hour}${String(other.minute).padStart(2, '0')}`;
  }
  return `${time.hour}${String(time.minute).padStart(2, '0')}`;
}

/** Static checks that do not depend on play order. */
export function uniquenessProblems(room: Room): string[] {
  const problems: string[] = [];
  const codeLocks = room.locks.filter((l): l is CodeLock => l.kind === 'code');
  const countAreas = codeLocks.flatMap((l) => (l.scheme.type === 'count' ? [l.scheme.areaId] : []));
  if (countAreas.length > 1) problems.push('more than one count puzzle in the room');
  for (const f of ['dials', 'arrows', 'colorwheels', 'wheels', 'clock', 'valves', 'keypad', 'piano']) if (codeLocks.filter((l) => lockFamily(l) === f).length > 1) problems.push(`more than one ${f} lock`);
  for (const lock of codeLocks) {
    const s = lock.scheme;
    if (s.type === 'tiles') {
      const tiles = room.clues.filter((c) => c.kind === 'tile');
      if (new Set(tiles.map((t) => (t.kind === 'tile' ? t.color : ''))).size !== tiles.length) problems.push(`lock ${lock.id}: two tiles of one color`);
    }
    if (s.type === 'shelf') {
      // The one shelf with as many bottles as wheels, every one a different color.
      const n = s.colors.length;
      const holders = new Map<string, string[]>();
      for (const p of room.props) holders.set(p.holderId, [...(holders.get(p.holderId) ?? []), p.color]);
      const like = [...holders].filter(([, cs]) => cs.length === n && new Set(cs).size === n);
      if (like.length !== 1 || like[0]?.[0] !== s.shelfId) problems.push(`lock ${lock.id}: ${like.length} shelves look like the answer`);
    }
    if (s.type === 'route') {
      const map = room.clues.find((c) => c.id === s.mapId);
      if (map?.kind !== 'map' || !map.route) problems.push(`lock ${lock.id}: no route on the plan`);
    }
  }
  if (room.locks.filter((l) => l.kind === 'item' && l.fixture === 'gears').length > 1) problems.push('more than one gear train');
  if (room.locks.filter((l) => l.kind === 'item' && l.fixture === 'fuse').length > 1) problems.push('more than one fuse box');
  for (const o of room.objects) {
    if (!o.valves) continue;
    // Read left to right (or right to left) the valves would give the order away without the pipe.
    const byX = [...o.valves].sort((a, b) => a.x - b.x || a.y - b.y).map((v) => v.color).join();
    if (byX === o.valves.map((v) => v.color).join() || byX === [...o.valves].reverse().map((v) => v.color).join()) problems.push(`panel ${o.id}: the valves run in reading order`);
    if (new Set(o.valves.map((v) => v.color)).size !== o.valves.length) problems.push(`panel ${o.id}: two valves of one color`);
  }
  if (room.objects.filter((o) => o.books?.some((b) => b.out)).length > 1) problems.push('two shelves of books sticking out');
  if (room.objects.filter((o) => o.gaze).length > 1) problems.push('two portraits looking aside');
  for (const o of room.objects) {
    if (o.books && new Set(o.books.map((b) => b.n)).size !== o.books.length) problems.push(`row ${o.id}: two volumes with one number`);
    if (o.gaze) {
      // Eyes turned to the hiding place right beside the portrait.
      const marked = room.objects.filter((x) => x.markedBy?.some((id) => o.surface.includes(id)));
      if (marked.length !== 1 || marked[0]?.areaId !== o.areaId || marked[0].slot !== o.slot + (o.gaze === 'L' ? -1 : 1)) problems.push(`portrait ${o.id} does not look at its hiding place`);
    }
  }
  for (const l of room.locks) {
    if (l.guard.type !== 'remote') continue;
    const g = l.guard;
    if (g.areaId && room.objects.find((o) => o.id === g.panelId)?.areaId === g.areaId) problems.push(`lock ${l.id}: the fuse box is in the dark room`);
  }
  if (room.objects.filter((o) => o.kind === 'clock').length > codeLocks.reduce((n, l) => n + (l.scheme.type === 'clock' ? (l.scheme.minuteId ? 2 : 1) : 0), 0)) problems.push('a clock that is not a puzzle');
  if (room.objects.filter((o) => o.kind === 'bunting').length > 1) problems.push('two strings of flags');
  const motifsUsed = codeLocks.flatMap((l) => (l.scheme.type === 'picture' && !l.scheme.rings ? l.scheme.motifs : []));
  if (new Set(motifsUsed).size !== motifsUsed.length) problems.push('two picture codes share a picture');

  for (const lock of codeLocks) {
    const s = lock.scheme;
    if (s.type === 'trail') {
      const o = room.objects.find((x) => x.id === s.objectId);
      const t = o?.trail ?? [];
      // Each step turns: two steps the same way would read as one, and going back would walk over its own prints.
      const back: Record<string, string> = { U: 'D', D: 'U', L: 'R', R: 'L' };
      if (t.some((d, i) => i > 0 && (d === t[i - 1] || back[d] === t[i - 1]))) problems.push(`lock ${lock.id}: the trail doubles back or runs straight on`);
      if (room.objects.filter((x) => x.kind === 'footprints').length > 1) problems.push('two trails of footprints');
    }
    if (s.type === 'count') {
      if (new Set(s.colors).size !== s.colors.length) problems.push(`lock ${lock.id}: repeated color`);
      s.colors.forEach((c, i) => {
        const here = room.props.filter((p) => p.color === c && p.areaId === s.areaId).length;
        if (here !== Number(lock.code.charAt(i))) problems.push(`lock ${lock.id}: ${c} count is ${here}`);
      });
    } else if (s.type === 'picture' && !s.rings) {
      // Exactly the puzzle's paintings hang in its area, and its pictures hang nowhere else.
      const row = paintingsIn(room, s.areaId);
      if (row.length !== s.motifs.length || row.some((o, i) => o.motif !== s.motifs[i])) problems.push(`lock ${lock.id}: the paintings in ${s.areaId} do not spell the code`);
      for (const o of room.objects) if (o.motif && s.motifs.includes(o.motif) && o.areaId !== s.areaId) problems.push(`lock ${lock.id}: stray ${o.motif} painting`);
    }
    const all: RoomState = { ...initialState(room), visitedAreas: room.areas.map((a) => a.id), knownClues: room.clues.map((c) => c.id) };
    const d = deduceCode(room, all, lock);
    if (d !== lock.code) problems.push(`lock ${lock.id}: clues give ${d ?? 'nothing'}, code is ${lock.code}`);
  }

  for (const item of room.items) {
    const fits = room.locks.filter((l) => itemsFor(l).includes(item.id)).length + (room.uses ?? []).filter((u) => u.item === item.id || u.with === item.id).length;
    // An item from a set piece may serve two uses (the kettle: the vase and the stove); a key fits one lock.
    if (fits < 1 || (fits > 1 && !(room.uses ?? []).some((u) => u.item === item.id || u.with === item.id))) problems.push(`item ${item.id} fits ${fits} locks`);
  }
  if (new Set(room.items.map((i) => i.name)).size !== room.items.length) problems.push('two keys look the same');
  // A tell must always mean something, and something hidden must always have a tell.
  for (const o of room.objects) {
    if ((o.tilt || o.scuff || o.markedBy?.length) && !o.secret?.length) problems.push(`object ${o.id} has a tell but hides nothing`);
    if (o.secret?.length && !o.tilt && !o.scuff && !o.markedBy?.length) problems.push(`object ${o.id} hides something with no tell`);
    for (const id of o.markedBy ?? []) if (!room.clues.some((c) => c.id === id)) problems.push(`object ${o.id} is marked by a missing clue`);
  }
  return problems;
}

/** Does she know this hides something? A crooked frame or drag marks show it; otherwise the clues that mark it must all be in hand. */
export function tellKnown(state: RoomState, o: RoomObject): boolean {
  if (!o.secret?.length || state.moved.includes(o.id)) return false;
  if (o.tilt || o.scuff) return true;
  return !!o.markedBy?.length && o.markedBy.every((id) => state.knownClues.includes(id));
}

/** Steps from the current area to each area she can walk to now. */
function distances(room: Room, state: RoomState): Map<AreaId, number> {
  const d = new Map<AreaId, number>([[state.currentArea, 0]]);
  const queue = [state.currentArea];
  while (queue.length) {
    const a = queue.shift() as AreaId;
    for (const e of exitsFrom(room, a)) {
      if (!isConnectorOpen(state, e.connector) || d.has(e.to)) continue;
      d.set(e.to, (d.get(a) ?? 0) + 1);
      queue.push(e.to);
    }
  }
  return d;
}

function pathTo(room: Room, state: RoomState, target: AreaId): AreaId[] | null {
  const prev = new Map<AreaId, AreaId | null>([[state.currentArea, null]]);
  const queue = [state.currentArea];
  while (queue.length) {
    const a = queue.shift() as AreaId;
    if (a === target) break;
    for (const e of exitsFrom(room, a)) {
      if (!isConnectorOpen(state, e.connector) || prev.has(e.to)) continue;
      prev.set(e.to, a);
      queue.push(e.to);
    }
  }
  if (!prev.has(target)) return null;
  const path: AreaId[] = [];
  for (let a: AreaId | null = target; a && a !== state.currentArea; a = prev.get(a) ?? null) path.unshift(a);
  return path;
}

/** Plays the room to the end by reasoning, from the start or from where she is now. */
export function solve(room: Room, from?: RoomState): SolveReport {
  const problems: string[] = [];
  const walkthrough: PlayAction[] = [];
  let state = from ?? initialState(room);
  let usefulSearches = 0;
  let deadEnds = 0;
  let areaMoves = 0;
  let maxCluesHeld = 0;

  const act = (a: PlayAction) => {
    const res = applyAction(room, state, a);
    if (res.outcome === 'invalid') throw new Error(`solver made an invalid move: ${JSON.stringify(a)}`);
    walkthrough.push(a);
    state = res.state;
    return res;
  };

  const canOpen = (l: Lock) => (l.kind === 'item' ? itemsFor(l).some((id) => state.inventory.includes(id)) : lockReady(state, l) && deduceCode(room, state, l) !== null);

  // Things in her bag that go together.
  const readyPairs = () => (room.uses ?? []).filter((u) => u.item && u.with && !(state.usesDone ?? []).includes(u.id) && state.inventory.includes(u.item) && state.inventory.includes(u.with));

  // Uses she can do in an area right now.
  const readyUses = (areaId: AreaId) =>
    (room.uses ?? []).filter((u) => !u.with && useIsHere(room, state, u, areaId) && !isDark(room, state, areaId) && (!u.item || state.inventory.includes(u.item)) && !(state.usesDone ?? []).includes(u.id) && useReady(state, u));
  // Locked doors out of an area whose keyhole shows something not yet read.
  const peeks = (areaId: AreaId) =>
    exitsFrom(room, areaId)
      .filter((e) => e.connector.kind === 'walkway' && !isConnectorOpen(state, e.connector) && !keyholeBlocked(room, state, e.connector.id) && !isDark(room, state, areaId) && !isDark(room, state, e.to) && peekClues(room, e.to).some((id) => !state.knownClues.includes(id)))
      .map((e) => e.connector.id);

  // Pick up everything uncovered in the current area.
  const takeAll = () => {
    for (const id of [...state.revealed]) {
      const holder = holderOf(room, id);
      if (holder?.areaId === state.currentArea) act({ type: 'take', contentId: id });
    }
  };

  // Pieces of information she is holding for locks that are still closed.
  const heldClues = () =>
    room.locks.reduce((n, l) => {
      if (l.kind !== 'code' || state.openedLocks.includes(l.id) || l.scheme.type !== 'picture') return n;
      // Picture puzzles: she carries the paintings in her head once she has seen their area.
      return n + (state.visitedAreas.includes(l.scheme.areaId) ? 1 : 0);
    }, 0);

  for (let round = 0; round < 100 && !state.escaped; round++) {
    let progress = false;
    // Nearest first, so the walkthrough (and a hint) starts with what is close by.
    const dist = distances(room, state);
    const areas = [...room.areas].sort((x, y) => (dist.get(x.id) ?? 99) - (dist.get(y.id) ?? 99) || x.floor - y.floor || x.column - y.column);
    for (const area of areas) {
      // A dark room is no use until its lights are back on.
      if (isDark(room, state, area.id)) continue;
      const path = pathTo(room, state, area.id);
      if (!path) continue;
      const before = state;
      const hasWork =
        !state.visitedAreas.includes(area.id) ||
        room.objects.some(
          (o) =>
            o.areaId === area.id &&
            ((o.searchable && Array.from({ length: o.parts }, (_, p) => partKey(o.id, p)).some((k) => !state.searched.includes(k))) ||
              (o.container && !state.openedContainers.includes(o.id) && (!o.container.lockId || state.openedLocks.includes(o.container.lockId)))),
        ) ||
        state.revealed.some((id) => holderOf(room, id)?.areaId === area.id) ||
        room.objects.some((o) => o.areaId === area.id && tellKnown(state, o)) ||
        room.locks.some((l) => !state.openedLocks.includes(l.id) && lockIsHere(room, l, area.id) && canOpen(l)) ||
        peeks(area.id).length > 0 ||
        readyUses(area.id).length > 0 ||
        // Two things in her bag that go together: that can be done wherever she stands.
        (area.id === state.currentArea && readyPairs().length > 0);
      if (!hasWork) continue;
      for (const step of path) {
        act({ type: 'move', areaId: step });
        areaMoves++;
      }

      for (const o of room.objects.filter((x) => x.areaId === area.id)) {
        if (o.searchable && Array.from({ length: o.parts }, (_, p) => partKey(o.id, p)).some((k) => !state.searched.includes(k))) {
          // One click searches the whole object, as in the game.
          const res = act({ type: 'search', objectId: o.id });
          if (res.outcome === 'ok') usefulSearches++;
          else deadEnds++;
        }
        if (o.container && !state.openedContainers.includes(o.id)) {
          const lockId = o.container.lockId;
          if (!lockId || state.openedLocks.includes(lockId)) act({ type: 'open', objectId: o.id });
        }
        if (tellKnown(state, o)) {
          act({ type: 'reveal', objectId: o.id });
          usefulSearches++;
        }
      }
      // Uses here: whatever she can do with what she holds, again and again, as one use can ready the next.
      for (let more = true; more; ) {
        more = false;
        for (const u of readyPairs()) {
          act({ type: 'combine', a: u.item as string, b: u.with as string });
          more = true;
        }
        for (const u of readyUses(area.id)) {
          if ((state.usesDone ?? []).includes(u.id)) continue;
          act({ type: 'use-on', itemId: u.item, objectId: (u.target ?? u.door) as string });
          takeAll();
          more = true;
        }
      }
      // Look through the keyhole of any locked door here that shows something not yet seen.
      for (const c of peeks(area.id)) act({ type: 'peek', connectorId: c });
      takeAll();
      maxCluesHeld = Math.max(maxCluesHeld, heldClues());

      for (const lock of room.locks) {
        if (state.openedLocks.includes(lock.id) || !lockIsHere(room, lock, area.id)) continue;
        if (lock.kind === 'item') {
          for (const id of itemsFor(lock).filter((x) => state.inventory.includes(x))) {
            act({ type: 'use-item', lockId: lock.id, itemId: id });
            takeAll();
          }
        } else {
          const code = deduceCode(room, state, lock);
          if (code !== null && lockReady(state, lock)) {
            const res = act({ type: 'enter-code', lockId: lock.id, code });
            if (res.outcome !== 'ok') problems.push(`lock ${lock.id}: the deduction gives a wrong code`);
            takeAll();
          }
        }
        if (state.escaped) break;
      }
      if (state !== before) progress = true;
      if (state.escaped) break;
    }
    if (!progress) break;
  }

  problems.push(...uniquenessProblems(room));
  const solved = state.escaped;
  if (!solved) problems.push('exit cannot be reached by reasoning from discovered clues');
  // Every lock is on the way out: a lock she could skip would make its whole chain busywork.
  if (solved && !from) for (const l of room.locks) if (!state.openedLocks.includes(l.id)) problems.push(`lock ${l.id} is never needed`);
  if (solved && !from) for (const u of room.uses ?? []) if (!(state.usesDone ?? []).includes(u.id)) problems.push(`use ${u.id} is never needed`);
  if (solved && !from) for (const r of room.reactions ?? []) if (!(state.usesDone ?? []).includes(r.id)) problems.push(`reaction ${r.id} never happens`);

  const locksOpened = state.openedLocks.length;
  const mechanics = room.mechanics.reduce((n, m) => n + mechanicCost(m), 0);
  const score =
    locksOpened * 2 +
    mechanics +
    usefulSearches +
    Math.floor(deadEnds / 2) +
    (room.areas.length - 1) * 2 +
    maxCluesHeld +
    Math.max(0, areaMoves - (room.areas.length - 1));

  return { solved, fair: solved && problems.length === 0, problems, walkthrough, locksOpened, usefulSearches, deadEnds, areaMoves, maxCluesHeld, score };
}

/** Most return trips to one area a room may demand (walking back and forth is part of a real room, up to a point; set pieces carry things between rooms, so v17 allows 9, up from 7). */
export const MAX_AREA_VISITS = 9;

/** The room with one lock made impossible to open: its item gone, or its code unreachable. */
function without(room: Room, lock: Lock): Room {
  if (lock.kind === 'code') return { ...room, locks: room.locks.map((l) => (l.id === lock.id ? { ...lock, code: 'x' } : l)) };
  const gone = new Set(itemsFor(lock));
  const keep = (c: { id: string }) => !gone.has(c.id);
  return {
    ...room,
    objects: room.objects.map((o) => ({
      ...o,
      hidden: o.hidden.filter((h) => keep(h.content)),
      secret: o.secret?.filter(keep),
      loose: o.loose?.filter(keep),
      out: o.out?.filter(keep),
      held: o.held?.filter(keep),
      container: o.container ? { ...o.container, contents: o.container.contents.filter(keep) } : undefined,
    })),
    uses: room.uses?.map((u) => ({ ...u, reveals: u.reveals?.filter(keep), gives: u.gives?.filter((id) => !gone.has(id)) })),
    reactions: room.reactions?.map((r) => ({ ...r, reveals: r.reveals?.filter(keep) })),
  };
}

/**
 * A locked door or hatch must stand between her and the way out; otherwise
 * its whole chain of clues would be for nothing. Costs a solve per locked
 * door, so it runs last.
 */
export function lockedDoorProblems(room: Room): string[] {
  for (const lock of room.locks) {
    // Doors and hatches, and the lights in a dark room.
    if (lock.guard.type !== 'connector' && !(lock.guard.type === 'remote' && lock.guard.areaId)) continue;
    if (solve(without(room, lock)).solved) return [`lock ${lock.id} guards nothing she needs`];
  }
  return [];
}

/** The cheap checks: the solve, uniqueness, and how much walking back and forth it takes. */
export function quickValidate(room: Room): SolveReport {
  const report = solve(room);
  const visits = new Map<string, number>();
  for (const a of report.walkthrough) if (a.type === 'move') visits.set(a.areaId, (visits.get(a.areaId) ?? 0) + 1);
  for (const [area, n] of visits) {
    if (n > MAX_AREA_VISITS) {
      report.problems.push(`area ${area} needs ${n - 1} return trips`);
      report.fair = false;
    }
  }
  return report;
}

export function validateRoom(room: Room): SolveReport {
  const report = quickValidate(room);
  if (report.fair) {
    const more = lockedDoorProblems(room);
    if (more.length) {
      report.problems.push(...more);
      report.fair = false;
    }
  }
  return report;
}
