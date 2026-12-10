// Fairness validation (technical design doc, "Fairness validation").
//
// 1. Knowledge-aware solver: plays the room through the same applyAction as
//    the game, knowing only what it has found, and must deduce every code
//    from clues it has already seen.
// 2. Uniqueness check: every code has exactly one reading, every key fits
//    exactly one lock.

import { applyAction, exitsFrom, holderOf, initialState, isConnectorOpen, lockIsHere, partKey, type PlayAction } from '../core/play';
import type { AreaId, CodeLock, Lock, OrderRule, Room, RoomObject, RoomState } from '../core/types';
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

/** Paintings in the order an order-note's rule reads them. */
export function readOrder(paintings: RoomObject[], rule: OrderRule): RoomObject[] {
  // `height` counts down from the top of the wall: 0 is hung highest. So
  // "highest to lowest" reads ascending height values. (This was inverted
  // before, which made height rules read bottom to top.)
  const key = (p: RoomObject) => (rule === 'small-to-large' || rule === 'large-to-small' ? (p.size ?? 0) : (p.height ?? 0));
  const asc = rule === 'small-to-large' || rule === 'high-to-low';
  return [...paintings].sort((a, b) => (asc ? key(a) - key(b) : key(b) - key(a)));
}

function digitOn(room: Room, o: RoomObject): number | null {
  for (const id of o.surface) {
    const c = room.clues.find((x) => x.id === id);
    if (c?.kind === 'digit') return c.digit;
  }
  return null;
}

/**
 * The code she can deduce right now, or null if a piece is missing.
 * Uses only what the state says she has seen.
 */
export function deduceCode(room: Room, state: RoomState, lock: CodeLock): string | null {
  const s = lock.scheme;
  if (s.type === 'count') {
    if (!state.visitedAreas.includes(s.areaId)) return null;
    return s.colors.map((c) => String(room.props.filter((p) => p.areaId === s.areaId && p.color === c).length)).join('');
  }
  if (s.type === 'legend') {
    if (!state.knownClues.includes(s.noteClueId) || !state.knownClues.includes(s.chartClueId)) return null;
    const note = room.clues.find((c) => c.id === s.noteClueId);
    const chart = room.clues.find((c) => c.id === s.chartClueId);
    if (note?.kind !== 'symbols' || chart?.kind !== 'legend') return null;
    let code = '';
    for (const sym of note.symbols) {
      const pair = chart.pairs.find((p) => p.symbol === sym);
      if (!pair) return null;
      code += String(pair.digit);
    }
    return code;
  }
  if (!state.knownClues.includes(s.noteClueId) || !state.visitedAreas.includes(s.areaId)) return null;
  const note = room.clues.find((c) => c.id === s.noteClueId);
  if (note?.kind !== 'order') return null;
  // She reads every painting with the named frame, as the note tells her to.
  const paintings = room.objects.filter((o) => o.kind === 'painting' && o.frame === note.frame);
  let code = '';
  for (const p of readOrder(paintings, note.rule)) {
    const d = digitOn(room, p);
    if (d === null) return null;
    code += String(d);
  }
  return code;
}

/** Static checks that do not depend on play order. */
export function uniquenessProblems(room: Room): string[] {
  const problems: string[] = [];
  const codeLocks = room.locks.filter((l): l is CodeLock => l.kind === 'code');
  const countAreas = codeLocks.flatMap((l) => (l.scheme.type === 'count' ? [l.scheme.areaId] : []));
  if (countAreas.length > 1) problems.push('more than one count puzzle in the room');
  const orderAreas = codeLocks.flatMap((l) => (l.scheme.type === 'order' ? [l.scheme.areaId] : []));
  if (new Set(orderAreas).size !== orderAreas.length) problems.push('two order puzzles in one area');

  for (const lock of codeLocks) {
    const s = lock.scheme;
    if (s.type === 'count') {
      if (new Set(s.colors).size !== s.colors.length) problems.push(`lock ${lock.id}: repeated color`);
      s.colors.forEach((c, i) => {
        const here = room.props.filter((p) => p.color === c && p.areaId === s.areaId).length;
        if (here !== Number(lock.code.charAt(i))) problems.push(`lock ${lock.id}: ${c} count is ${here}`);
      });
    } else if (s.type === 'legend') {
      const chart = room.clues.find((c) => c.id === s.chartClueId);
      const note = room.clues.find((c) => c.id === s.noteClueId);
      if (chart?.kind !== 'legend' || note?.kind !== 'symbols') problems.push(`lock ${lock.id}: missing chart or note`);
      else {
        if (new Set(chart.pairs.map((p) => p.symbol)).size !== chart.pairs.length) problems.push(`lock ${lock.id}: chart repeats a symbol`);
        if (new Set(chart.pairs.map((p) => p.digit)).size !== chart.pairs.length) problems.push(`lock ${lock.id}: chart repeats a digit`);
        // A note must decode with exactly one chart in the room.
        for (const other of room.clues) {
          if (other.kind !== 'legend' || other.id === chart.id) continue;
          if (note.symbols.some((sym) => other.pairs.some((p) => p.symbol === sym))) problems.push(`lock ${lock.id}: note also matches another chart`);
        }
      }
    } else {
      const note = room.clues.find((c) => c.id === s.noteClueId);
      const paintings = room.objects.filter((o) => o.kind === 'painting' && note?.kind === 'order' && o.frame === note.frame);
      if (paintings.some((p) => p.areaId !== s.areaId)) problems.push(`lock ${lock.id}: framed paintings split across areas`);
      if (note?.kind !== 'order' || note.count !== paintings.length) problems.push(`lock ${lock.id}: painting count does not match the note`);
      const sizes = paintings.map((p) => p.size);
      const heights = paintings.map((p) => p.height);
      if (new Set(sizes).size !== sizes.length || new Set(heights).size !== heights.length) problems.push(`lock ${lock.id}: paintings not distinguishable`);
      for (const p of paintings) if (digitOn(room, p) === null) problems.push(`lock ${lock.id}: a painting has no digit`);
    }
    // The full deduction must give exactly the lock's code.
    const all: RoomState = { ...initialState(room), visitedAreas: room.areas.map((a) => a.id), knownClues: room.clues.map((c) => c.id) };
    const d = deduceCode(room, all, lock);
    if (d !== lock.code) problems.push(`lock ${lock.id}: clues give ${d ?? 'nothing'}, code is ${lock.code}`);
  }

  for (const item of room.items) {
    const fits = room.locks.filter((l) => l.kind === 'item' && l.itemId === item.id);
    if (fits.length !== 1) problems.push(`item ${item.id} fits ${fits.length} locks`);
  }
  if (new Set(room.items.map((i) => i.name)).size !== room.items.length) problems.push('two keys look the same');
  return problems;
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

export function solve(room: Room): SolveReport {
  const problems: string[] = [];
  const walkthrough: PlayAction[] = [];
  let state = initialState(room);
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

  const canOpen = (l: Lock) => (l.kind === 'item' ? state.inventory.includes(l.itemId) : deduceCode(room, state, l) !== null);

  // Pick up everything uncovered in the current area.
  const takeAll = () => {
    for (const id of [...state.revealed]) {
      const holder = holderOf(room, id);
      if (holder?.areaId === state.currentArea) act({ type: 'take', contentId: id });
    }
  };

  // Pieces of information she is holding for locks that are still closed.
  const heldClues = () =>
    room.locks.filter((l) => l.kind === 'code' && !state.openedLocks.includes(l.id)).reduce((n, l) => {
      if (l.kind !== 'code') return n;
      const s = l.scheme;
      if (s.type === 'legend') return n + (state.knownClues.includes(s.noteClueId) ? 1 : 0) + (state.knownClues.includes(s.chartClueId) ? 1 : 0);
      if (s.type === 'order') return n + (state.knownClues.includes(s.noteClueId) ? 1 : 0);
      return n;
    }, 0);

  for (let round = 0; round < 100 && !state.escaped; round++) {
    let progress = false;
    const areas = [...room.areas].sort((x, y) => x.column - y.column);
    for (const area of areas) {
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
        room.locks.some((l) => !state.openedLocks.includes(l.id) && lockIsHere(room, l, area.id) && canOpen(l));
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
      }
      takeAll();
      maxCluesHeld = Math.max(maxCluesHeld, heldClues());

      for (const lock of room.locks) {
        if (state.openedLocks.includes(lock.id) || !lockIsHere(room, lock, area.id)) continue;
        if (lock.kind === 'item') {
          if (state.inventory.includes(lock.itemId)) {
            act({ type: 'use-item', lockId: lock.id, itemId: lock.itemId });
            takeAll();
          }
        } else {
          const code = deduceCode(room, state, lock);
          if (code !== null) {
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

/** Most return trips to one area a room may demand (walking back and forth is part of a real room, up to a point). */
export const MAX_AREA_VISITS = 7;

export function validateRoom(room: Room): SolveReport {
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
