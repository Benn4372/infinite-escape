// Fairness validation (technical design doc, "Fairness validation").
//
// 1. Knowledge-aware solver: plays the room through the same applyAction as
//    the game, knowing only what it has found, and must derive every code
//    from clues it has already discovered.
// 2. Uniqueness check: every code lock has exactly one answer consistent with
//    the clues in the room, every key fits exactly one lock, and herrings
//    carry no markers.

import { applyAction, exitsFrom, initialState, isConnectorOpen, lockIsHere, type PlayAction } from '../core/play';
import type { AreaId, CodeLock, Room, RoomState } from '../core/types';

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

/** Derives a code from known clues: the code, null if incomplete, or 'ambiguous'. */
export function deriveCode(room: Room, known: string[], lock: CodeLock): string | null | 'ambiguous' {
  const bySlot = new Map<number, Set<number>>();
  for (const c of room.clues) {
    if (c.kind !== 'fragment' || c.family !== lock.family || !known.includes(c.id)) continue;
    for (const e of c.entries) {
      const set = bySlot.get(e.slot) ?? new Set<number>();
      set.add(e.digit);
      bySlot.set(e.slot, set);
    }
  }
  let code = '';
  for (let slot = 0; slot < lock.code.length; slot++) {
    const set = bySlot.get(slot);
    if (!set) return null;
    if (set.size > 1) return 'ambiguous';
    code += String([...set][0]);
  }
  return code;
}

/** Static checks that do not depend on play order. */
export function uniquenessProblems(room: Room): string[] {
  const problems: string[] = [];
  const codeLocks = room.locks.filter((l): l is CodeLock => l.kind === 'code');
  const families = codeLocks.map((l) => l.family);
  if (new Set(families).size !== families.length) problems.push('two code locks share a marker family');

  for (const lock of codeLocks) {
    const count = new Map<number, number>();
    for (const c of room.clues) {
      if (c.kind !== 'fragment' || c.family !== lock.family) continue;
      for (const e of c.entries) count.set(e.slot, (count.get(e.slot) ?? 0) + 1);
    }
    for (let slot = 0; slot < lock.code.length; slot++) {
      const n = count.get(slot) ?? 0;
      if (n !== 1) problems.push(`lock ${lock.id} slot ${slot} has ${n} clues`);
    }
  }
  for (const c of room.clues) {
    if (c.kind === 'fragment' && !families.includes(c.family)) problems.push(`clue ${c.id} matches no lock`);
    if (c.kind === 'herring' && /[■-◿★]/.test(c.text)) problems.push(`herring ${c.id} has a marker`);
  }
  const keyLocks = room.locks.filter((l) => l.kind === 'key');
  const labels = keyLocks.map((l) => (l.kind === 'key' ? l.label : ''));
  if (new Set(labels).size !== labels.length) problems.push('two key locks share a label');
  for (const item of room.items) {
    const fits = room.locks.filter((l) => l.kind === 'key' && l.keyItemId === item.id);
    if (fits.length !== 1) problems.push(`item ${item.id} fits ${fits.length} locks`);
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

  const heldClues = () => {
    // Fragment clues known for code locks that are still closed.
    let n = 0;
    for (const c of room.clues) {
      if (c.kind !== 'fragment' || !state.knownClues.includes(c.id)) continue;
      const lock = room.locks.find((l) => l.kind === 'code' && l.family === c.family);
      if (lock && !state.openedLocks.includes(lock.id)) n++;
    }
    return n;
  };

  for (let round = 0; round < 100 && !state.escaped; round++) {
    let progress = false;
    const areas = [...room.areas].sort((x, y) => x.column - y.column);
    for (const area of areas) {
      const path = pathTo(room, state, area.id);
      if (!path) continue;
      const before = state;
      // Only walk somewhere if there is something to do there.
      const hasWork = () =>
        room.objects.some(
          (o) =>
            o.areaId === area.id &&
            ((o.searchable && !state.searched.includes(o.id)) ||
              (o.container &&
                !state.openedContainers.includes(o.id) &&
                (!o.container.lockId || state.openedLocks.includes(o.container.lockId)))),
        ) ||
        room.locks.some((l) => !state.openedLocks.includes(l.id) && lockIsHere(room, l, area.id) && canOpen(l)) ||
        !state.visitedAreas.includes(area.id);
      const canOpen = (l: (typeof room.locks)[number]) => {
        if (l.kind === 'key') return state.inventory.includes(l.keyItemId);
        const d = deriveCode(room, state.knownClues, l);
        return typeof d === 'string' && d !== 'ambiguous';
      };
      if (!hasWork()) continue;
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
          const d = deriveCode(room, state.knownClues, lock);
          if (d === 'ambiguous') {
            problems.push(`lock ${lock.id} has an ambiguous code`);
          } else if (d !== null) {
            const res = act({ type: 'enter-code', lockId: lock.id, code: d });
            if (res.outcome !== 'ok') problems.push(`lock ${lock.id}: clues give a wrong code`);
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
  const score =
    locksOpened * 2 + usefulSearches + deadEnds + (room.areas.length - 1) * 2 + maxCluesHeld + Math.max(0, areaMoves - (room.areas.length - 1));

  return {
    solved,
    fair: solved && problems.length === 0,
    problems,
    walkthrough,
    locksOpened,
    usefulSearches,
    deadEnds,
    areaMoves,
    maxCluesHeld,
    score,
  };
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
