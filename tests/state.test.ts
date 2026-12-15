import { GENERATOR_VERSION } from '../src/core/types';
import { describe, expect, it } from 'vitest';
import { hashString } from '../src/core/rng';
import { emptyState, reduce, type GameState } from '../src/core/state';
import { solve } from '../src/generator/solver';
import { BACKUP_KEY, decodeSave, encodeSave, loadSave, SAVE_KEY, SaveService, type StorageLike } from '../src/save/saveService';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
}

/** Plays a room through the reducer using the solver's walkthrough. */
function playRoom(state: GameState): GameState {
  if (!state.room) throw new Error('no room');
  const { walkthrough } = solve(state.room);
  let s = state;
  for (const action of walkthrough) s = reduce(s, { type: 'play', action });
  return s;
}

describe('reducer', () => {
  it('plays 10 rooms in a row through the reducer, saving and reloading between actions', () => {
    let s = reduce(emptyState(), { type: 'new-run', runSeed: 777 });
    for (let n = 1; n <= 10; n++) {
      expect(s.screen).toBe('room');
      expect(s.roomNumber).toBe(n);
      // Save and reload mid-room: the game must continue identically.
      const reloaded = decodeSave(encodeSave(s, 0));
      expect(reloaded?.room).toEqual(s.room);
      s = playRoom(reloaded as GameState);
      expect(s.screen).toBe('escaped');
      expect(s.stats.roomsEscaped).toBe(n);
      s = reduce(s, { type: 'next-room' });
    }
    expect(s.recentRooms.length).toBe(3);
  });

  it('counts a wrong code and does not open the lock', () => {
    let s = reduce(emptyState(), { type: 'new-run', runSeed: 5 });
    const room = s.room;
    if (!room) throw new Error('no room');
    const exitLock = room.locks.find((l) => room.exitLockIds.includes(l.id) && l.kind === 'code');
    if (exitLock?.kind !== 'code') throw new Error('expected a code lock on the exit');
    // Stand where the exit is, so the code can be tried.
    s = { ...s, roomState: s.roomState ? { ...s.roomState, currentArea: room.objects.find((o) => o.id === room.exitObjectId)?.areaId ?? s.roomState.currentArea } : null };
    const wrong = exitLock.code.split('').map((d) => String((Number(d) + 1) % 10)).join('');
    s = reduce(s, { type: 'play', action: { type: 'enter-code', lockId: exitLock.id, code: wrong } });
    expect(s.stats.wrongAttempts).toBe(1);
    expect(s.roomState?.openedLocks).not.toContain(exitLock.id);
  });
});

describe('save service', () => {
  it('rejects a save with a bad checksum and falls back to the backup', () => {
    const storage = new MemoryStorage();
    const svc = new SaveService(storage, 0, () => 1);
    let s = reduce(emptyState(), { type: 'new-run', runSeed: 9 });
    svc.schedule(s);
    svc.flush();
    s = reduce(s, { type: 'tick', ms: 1000 });
    svc.schedule(s);
    svc.flush();
    expect(storage.getItem(BACKUP_KEY)).not.toBeNull();
    // Flip one character inside the saved data: the checksum must catch it.
    const raw = storage.getItem(SAVE_KEY) ?? '';
    const i = raw.indexOf('roomElapsedMs');
    storage.setItem(SAVE_KEY, raw.slice(0, i) + 'X' + raw.slice(i + 1));
    const res = loadSave(storage);
    expect(res.status).toBe('restored-backup');
  });

  it('migrates a schema 1 save (old clue format) to a fresh room at the same room number', () => {
    const s = reduce(emptyState(), { type: 'new-run', runSeed: 11 });
    const { ui: _ui, ...rest } = s;
    const old = { ...rest, roomNumber: 7, room: { generatorVersion: 1, clues: [{ id: 'c1', kind: 'fragment' }] } };
    const data = JSON.stringify({ schema: 1, savedAt: 0, state: old });
    const migrated = decodeSave(JSON.stringify({ sum: hashString(data), data }));
    expect(migrated?.roomNumber).toBe(7);
    expect(migrated?.room?.generatorVersion).toBe(GENERATOR_VERSION);
    expect(migrated?.roomState?.currentArea).toBe(migrated?.room?.startArea);
  });

  it('reports a fresh start when there is no save', () => {
    expect(loadSave(new MemoryStorage()).status).toBe('none');
  });

  it('holds saves back while waiting for the lock, then writes them (reload race)', () => {
    const storage = new MemoryStorage();
    const svc = new SaveService(storage, 0);
    svc.setWritable(false);
    svc.schedule(reduce(emptyState(), { type: 'new-run', runSeed: 3 }));
    svc.flush();
    expect(storage.getItem(SAVE_KEY)).toBeNull();
    svc.setWritable(true);
    expect(decodeSave(storage.getItem(SAVE_KEY))?.runSeed).toBe(3);
  });

  it('does not write when another tab holds the lock', () => {
    const storage = new MemoryStorage();
    const svc = new SaveService(storage, 0);
    svc.writable = false;
    svc.schedule(reduce(emptyState(), { type: 'new-run', runSeed: 1 }));
    svc.flush();
    expect(storage.getItem(SAVE_KEY)).toBeNull();
  });
});
