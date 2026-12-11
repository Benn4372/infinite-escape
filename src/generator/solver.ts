import { MOTIFS } from '../core/markers';
// Fairness validation (technical design doc, "Fairness validation").
//
// 1. Knowledge-aware solver: plays the room through the same applyAction as
//    the game, knowing only what it has found, and must deduce every code
//    from clues it has already seen.
// 2. Uniqueness check: every code has exactly one reading, every key fits
//    exactly one lock.

import { applyAction, exitsFrom, holderOf, initialState, isConnectorOpen, lockIsHere, partKey, type PlayAction } from '../core/play';
import type { AreaId, CodeLock, Lock, Room, RoomState } from '../core/types';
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

/**
 * The code she can work out right now, or null if a piece is missing.
 * Uses only what the state says she has seen.
 */
export function deduceCode(room: Room, state: RoomState, lock: CodeLock): string | null {
  const s = lock.scheme;
  if (s.type === 'count') {
    if (!state.visitedAreas.includes(s.areaId)) return null;
    return s.colors.map((c) => String(room.props.filter((p) => p.areaId === s.areaId && p.color === c).length)).join('');
  }
  if (s.type === 'picture') {
    if (!state.visitedAreas.includes(s.areaId)) return null;
    return paintingsIn(room, s.areaId)
      .map((o) => String(o.motif ? MOTIFS.indexOf(o.motif) : '?'))
      .join('');
  }
  const clock = room.objects.find((o) => o.id === s.clockId);
  const time = clock?.surface.map((id) => room.clues.find((c) => c.id === id)).find((c) => c?.kind === 'time');
  if (!time || time.kind !== 'time' || !state.knownClues.includes(time.id)) return null;
  return `${time.hour}${String(time.minute).padStart(2, '0')}`;
}

/** Static checks that do not depend on play order. */
export function uniquenessProblems(room: Room): string[] {
  const problems: string[] = [];
  const codeLocks = room.locks.filter((l): l is CodeLock => l.kind === 'code');
  const countAreas = codeLocks.flatMap((l) => (l.scheme.type === 'count' ? [l.scheme.areaId] : []));
  if (countAreas.length > 1) problems.push('more than one count puzzle in the room');
  if (codeLocks.filter((l) => l.scheme.type === 'clock').length > 1) problems.push('more than one clock puzzle');
  if (room.objects.filter((o) => o.kind === 'clock').length > codeLocks.filter((l) => l.scheme.type === 'clock').length) problems.push('a clock that is not a puzzle');
  const motifsUsed = codeLocks.flatMap((l) => (l.scheme.type === 'picture' ? l.scheme.motifs : []));
  if (new Set(motifsUsed).size !== motifsUsed.length) problems.push('two picture codes share a picture');

  for (const lock of codeLocks) {
    const s = lock.scheme;
    if (s.type === 'count') {
      if (new Set(s.colors).size !== s.colors.length) problems.push(`lock ${lock.id}: repeated color`);
      s.colors.forEach((c, i) => {
        const here = room.props.filter((p) => p.color === c && p.areaId === s.areaId).length;
        if (here !== Number(lock.code.charAt(i))) problems.push(`lock ${lock.id}: ${c} count is ${here}`);
      });
    } else if (s.type === 'picture') {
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
    const fits = room.locks.filter((l) => l.kind === 'item' && l.itemId === item.id);
    if (fits.length !== 1) problems.push(`item ${item.id} fits ${fits.length} locks`);
    if (item.kind === 'key') {
      const lock = fits[0];
      if (!item.emblem || lock?.kind !== 'item' || lock.emblem !== item.emblem) problems.push(`key ${item.id} does not match its lock's emblem`);
    }
  }
  const emblems = room.items.flatMap((i) => (i.emblem ? [i.emblem] : []));
  if (new Set(emblems).size !== emblems.length) problems.push('two keys share an emblem');
  if (new Set(room.items.map((i) => i.name)).size !== room.items.length) problems.push('two keys look the same');
  // A tell must always mean something, and something hidden must always have a tell.
  for (const o of room.objects) {
    if ((o.tilt || o.scuff) && !o.secret?.length) problems.push(`object ${o.id} has a tell but hides nothing`);
    if (o.secret?.length && !o.tilt && !o.scuff) problems.push(`object ${o.id} hides something with no tell`);
  }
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
    room.locks.reduce((n, l) => {
      if (l.kind !== 'code' || state.openedLocks.includes(l.id) || l.scheme.type !== 'picture') return n;
      // Picture puzzles: she carries the paintings in her head once she has seen their area.
      return n + (state.visitedAreas.includes(l.scheme.areaId) ? 1 : 0);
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
        room.objects.some((o) => o.areaId === area.id && o.secret?.length && !state.moved.includes(o.id)) ||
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
        if (o.secret?.length && !state.moved.includes(o.id)) {
          act({ type: 'reveal', objectId: o.id });
          usefulSearches++;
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
