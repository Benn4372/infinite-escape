// Fairness validation (technical design doc, "Fairness validation").
//
// 1. Knowledge-aware solver: plays the room through the same applyAction as
//    the game, knowing only what it has found, and must deduce every code
//    from clues it has already seen.
// 2. Uniqueness check: every code has exactly one reading, every key fits
//    exactly one lock.

import { applyAction, exitsFrom, initialState, isConnectorOpen, lockIsHere, type PlayAction } from '../core/play';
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
  const key = (p: RoomObject) => (rule === 'small-to-large' || rule === 'large-to-small' ? (p.size ?? 0) : (p.height ?? 0));
  const asc = rule === 'small-to-large' || rule === 'low-to-high';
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
  // She reads every painting in the named area, as the note tells her to.
  const paintings = room.objects.filter((o) => o.areaId === note.areaId && o.kind === 'painting');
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
  const schemeTypes = codeLocks.map((l) => l.scheme.type);
  if (new Set(schemeTypes).size !== schemeTypes.length) problems.push('two code locks share a puzzle type');

  for (const lock of codeLocks) {
    const s = lock.scheme;
    if (s.type === 'count') {
      if (new Set(s.colors).size !== s.colors.length) problems.push(`lock ${lock.id}: repeated color`);
      s.colors.forEach((c, i) => {
        const here = room.props.filter((p) => p.color === c && p.areaId === s.areaId).length;
        const elsewhere = room.props.filter((p) => p.color === c && p.areaId !== s.areaId).length;
        if (here !== Number(lock.code.charAt(i))) problems.push(`lock ${lock.id}: ${c} count is ${here}`);
        if (elsewhere) problems.push(`lock ${lock.id}: ${c} props outside the area`);
      });
    } else if (s.type === 'legend') {
      const chart = room.clues.find((c) => c.id === s.chartClueId);
      if (chart?.kind !== 'legend') problems.push(`lock ${lock.id}: missing chart`);
      else {
        if (new Set(chart.pairs.map((p) => p.symbol)).size !== chart.pairs.length) problems.push(`lock ${lock.id}: chart repeats a symbol`);
        if (new Set(chart.pairs.map((p) => p.digit)).size !== chart.pairs.length) problems.push(`lock ${lock.id}: chart repeats a digit`);
      }
      if (room.clues.filter((c) => c.kind === 'legend').length !== 1) problems.push('more than one chart');
    } else {
      const note = room.clues.find((c) => c.id === s.noteClueId);
      const paintings = room.objects.filter((o) => o.areaId === s.areaId && o.kind === 'painting');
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
    const fits = room.locks.filter((l) => l.kind === 'key' && l.keyItemId === item.id);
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

  const canOpen = (l: Lock) => (l.kind === 'key' ? state.inventory.includes(l.keyItemId) : deduceCode(room, state, l) !== null);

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
            ((o.searchable && !state.searched.includes(o.id)) ||
              (o.container && !state.openedContainers.includes(o.id) && (!o.container.lockId || state.openedLocks.includes(o.container.lockId)))),
        ) ||
        room.locks.some((l) => !state.openedLocks.includes(l.id) && lockIsHere(room, l, area.id) && canOpen(l));
      if (!hasWork) continue;
      for (const step of path) {
        act({ type: 'move', areaId: step });
        areaMoves++;
      }

      for (const o of room.objects.filter((x) => x.areaId === area.id)) {
        if (o.searchable && !state.searched.includes(o.id)) {
          const res = act({ type: 'search', objectId: o.id });
          if (res.outcome === 'ok') usefulSearches++;
          else deadEnds++;
        }
        if (o.container && !state.openedContainers.includes(o.id)) {
          const lockId = o.container.lockId;
          if (!lockId || state.openedLocks.includes(lockId)) act({ type: 'open', objectId: o.id });
        }
      }
      maxCluesHeld = Math.max(maxCluesHeld, heldClues());

      for (const lock of room.locks) {
        if (state.openedLocks.includes(lock.id) || !lockIsHere(room, lock, area.id)) continue;
        if (lock.kind === 'key') {
          if (state.inventory.includes(lock.keyItemId)) act({ type: 'use-key', lockId: lock.id, itemId: lock.keyItemId });
        } else {
          const code = deduceCode(room, state, lock);
          if (code !== null) {
            const res = act({ type: 'enter-code', lockId: lock.id, code });
            if (res.outcome !== 'ok') problems.push(`lock ${lock.id}: the deduction gives a wrong code`);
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
    deadEnds +
    (room.areas.length - 1) * 2 +
    maxCluesHeld +
    Math.max(0, areaMoves - (room.areas.length - 1));

  return { solved, fair: solved && problems.length === 0, problems, walkthrough, locksOpened, usefulSearches, deadEnds, areaMoves, maxCluesHeld, score };
}

/** Backtracking budget: no more than 3 return trips to the same area. */
export function validateRoom(room: Room): SolveReport {
  const report = solve(room);
  const visits = new Map<string, number>();
  for (const a of report.walkthrough) if (a.type === 'move') visits.set(a.areaId, (visits.get(a.areaId) ?? 0) + 1);
  for (const [area, n] of visits) {
    if (n > 4) {
      report.problems.push(`area ${area} needs ${n - 1} return trips`);
      report.fair = false;
    }
  }
  return report;
}
