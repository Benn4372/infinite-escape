// Autosave to localStorage (technical design doc, "Save system").
//
// - One setItem per save (atomic), with a checksum inside.
// - The previous save is kept as a backup.
// - Keys carry the game's name: every GitHub Pages site under one account
//   shares one origin, so storage is shared too.
// - Only one tab writes (Web Locks); a second tab is read-only.

import { initialState } from '../core/play';
import { hashString } from '../core/rng';
import { emptyState, type GameState } from '../core/state';
import { generateRoom } from '../generator/generate';
import { DARKROOM_VERSION } from '../darkroom/rules';
import { HOUSE_VERSION } from '../house/rules';
import { LETTERS_VERSION } from '../letters/rules';
import { NEXT_DOOR_VERSION } from '../nextdoor/rules';
import { THEATRE_VERSION } from '../theatre/rules';

export const SAVE_KEY = 'infinite-escape.v1.save';
export const BACKUP_KEY = 'infinite-escape.v1.backup';
export const SCHEMA = 8;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The parts of GameState that are saved. UI state is not. */
export interface SaveData {
  schema: number;
  savedAt: number;
  state: Omit<GameState, 'ui'>;
}

interface Envelope {
  sum: number;
  data: string;
}

export function encodeSave(state: GameState, now: number): string {
  const { ui: _ui, ...rest } = state;
  const data = JSON.stringify({ schema: SCHEMA, savedAt: now, state: rest } satisfies SaveData);
  return JSON.stringify({ sum: hashString(data), data } satisfies Envelope);
}

/** Schema migrations, oldest first. Each takes a save of version n to n + 1. */
/** The saved room no longer fits the data model: keep the run and room number, build the room fresh. */
function regenerate(save: SaveData, schema: number): SaveData {
  const s = save.state;
  if (s.runSeed === null || !s.room) return { ...save, schema };
  if (s.mode !== 'infinite') return { ...save, schema };
  const room = generateRoom(s.runSeed, s.roomNumber, s.recentRooms);
  return {
    ...save,
    schema,
    // The other game's shelved room was built for the old model too: it starts fresh.
    state: { ...s, shelf: {}, screen: s.screen === 'title' ? 'title' : 'room', room, roomState: initialState(room), roomElapsedMs: 0 },
  };
}

const MIGRATIONS: ((save: SaveData) => SaveData)[] = [
  // 1 -> 2: puzzles changed from direct clues to deductions.
  (save) => regenerate(save, 2),
  // 2 -> 3: multi-lock exits, drawers searched one by one, items picked up by hand.
  (save) => regenerate(save, 3),
  // 3 -> 4: order notes name a frame style instead of a room name.
  (save) => regenerate(save, 4),
  // 4 -> 5: order puzzles read by size only; one count puzzle per room; letter legends.
  (save) => regenerate(save, 5),
  // 5 -> 6: furniture art; desks have 2 drawers, end tables 1.
  (save) => regenerate(save, 6),
  // 6 -> 7: picture and clock codes, matching key shapes, hidden spots, loose handles.
  (save) => regenerate(save, 7),
  // 7 -> 8: hands-on locks (dials, clock hands, picture wheels); picture puzzles read paintings.
  (save) => regenerate(save, 8),
];

function isGameStateLike(s: unknown): s is Omit<GameState, 'ui'> {
  if (!s || typeof s !== 'object') return false;
  const g = s as Record<string, unknown>;
  return (
    typeof g.screen === 'string' &&
    typeof g.roomNumber === 'number' &&
    typeof g.stats === 'object' &&
    typeof g.settings === 'object' &&
    Array.isArray(g.recentRooms)
  );
}

/** A house saved before it was last changed starts again. (Until version 3 it was a room like the generated ones.) */
function freshHouse(state: GameState): GameState {
  const shelf = { ...state.shelf };
  delete shelf.house;
  const clock = state.clock?.s?.version === HOUSE_VERSION ? state.clock : null;
  const theatre = state.theatre?.s?.version === THEATRE_VERSION ? state.theatre : null;
  const nextdoor = state.nextdoor?.s?.version === NEXT_DOOR_VERSION ? state.nextdoor : null;
  const darkroom = state.darkroom?.s?.version === DARKROOM_VERSION ? state.darkroom : null;
  const letters = state.letters?.s?.version === LETTERS_VERSION ? state.letters : null;
  const kept = { ...state, shelf, clock, theatre, nextdoor, darkroom, letters };
  if (state.mode === 'infinite') return kept;
  return { ...kept, room: null, roomState: null, screen: { house: clock, theatre, nextdoor, darkroom, letters }[state.mode] ? state.screen : 'title' };
}

export function decodeSave(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const env = JSON.parse(raw) as Envelope;
    if (typeof env.data !== 'string' || hashString(env.data) !== env.sum) return null;
    let save = JSON.parse(env.data) as SaveData;
    if (typeof save.schema !== 'number' || save.schema > SCHEMA) return null;
    while (save.schema < SCHEMA) {
      const migrate = MIGRATIONS.at(save.schema - 1);
      if (!migrate) return null;
      save = migrate(save);
    }
    if (!isGameStateLike(save.state)) return null;
    const base = emptyState();
    // A save is never loaded mid-escape-animation: resume on the room screen.
    return freshHouse({ ...base, ...save.state, ui: base.ui });
  } catch {
    return null;
  }
}

export type LoadResult =
  | { status: 'ok'; state: GameState }
  | { status: 'restored-backup'; state: GameState }
  | { status: 'none' }
  | { status: 'corrupt' };

export function loadSave(storage: StorageLike): LoadResult {
  const main = storage.getItem(SAVE_KEY);
  const state = decodeSave(main);
  if (state) return { status: 'ok', state };
  const backup = decodeSave(storage.getItem(BACKUP_KEY));
  if (backup) return { status: 'restored-backup', state: backup };
  return main ? { status: 'corrupt' } : { status: 'none' };
}

export class SaveService {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pending: GameState | null = null;
  private lastWritten: string | null = null;

  constructor(
    private readonly storage: StorageLike | null,
    private readonly debounceMs = 500,
    private readonly now: () => number = Date.now,
  ) {}

  /** False when storage is unavailable or another tab holds the write lock. */
  writable = true;

  get available(): boolean {
    return this.storage !== null;
  }

  /** Becoming writable writes anything that was held back while waiting. */
  setWritable(value: boolean): void {
    this.writable = value && this.available;
    if (this.writable && this.pending) this.flush();
  }

  schedule(state: GameState): void {
    if (!this.storage || (state.runSeed === null && !state.clock && !state.theatre && !state.nextdoor && !state.darkroom && !state.letters && !Object.keys(state.shelf).length)) return;
    // Keep the latest state even while read-only, so it is written once the lock arrives.
    this.pending = state;
    if (!this.writable || this.timer) return;
    this.timer = setTimeout(() => this.flush(), this.debounceMs);
  }

  flush(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.pending || !this.storage || !this.writable) return;
    const state = this.pending;
    this.pending = null;
    const encoded = encodeSave(state, this.now());
    try {
      if (this.lastWritten !== null) this.storage.setItem(BACKUP_KEY, this.lastWritten);
      else {
        const previous = this.storage.getItem(SAVE_KEY);
        if (previous && decodeSave(previous)) this.storage.setItem(BACKUP_KEY, previous);
      }
      this.storage.setItem(SAVE_KEY, encoded);
      this.lastWritten = encoded;
    } catch {
      // Quota or private-mode failure: keep playing in memory.
      this.writable = false;
    }
  }
}

/** localStorage if it works, otherwise null (some private-browsing modes). */
export function browserStorage(): StorageLike | null {
  try {
    const s = window.localStorage;
    const probe = 'infinite-escape.probe';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

/**
 * Claims the single-writer lock and holds it until the page closes.
 *
 * On a reload the old page can still hold the lock for a moment, so this
 * waits in line rather than giving up: `onChange(true)` fires when the lock
 * is granted. If it has not arrived after `graceMs`, `onChange(false)` fires
 * once (another tab really is open), and `onChange(true)` follows if that
 * tab later closes.
 */
export function claimWriterLock(onChange: (writer: boolean) => void, graceMs = 1500): () => void {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks;
  if (!locks) {
    onChange(true);
    return () => {};
  }
  let granted = false;
  let released = false;
  let release: () => void = () => {};
  const abort = new AbortController();
  const timer = setTimeout(() => {
    if (!granted && !released) onChange(false);
  }, graceMs);
  void locks
    .request('infinite-escape-writer', { signal: abort.signal }, () => {
      granted = true;
      clearTimeout(timer);
      if (released) return undefined;
      onChange(true);
      // Held until the page closes or the app unmounts.
      return new Promise<void>((resolve) => {
        release = resolve;
      });
    })
    .catch(() => {
      /* aborted on unmount */
    });
  return () => {
    released = true;
    clearTimeout(timer);
    abort.abort();
    release();
  };
}
