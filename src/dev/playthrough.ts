// Dev only: plays the house on screen to the end with real hit-tested clicks,
// following the solver's walkthrough. If something the solver does cannot be
// clicked, it stops and says what. From the console, in a room opened with
// ?seed=..&room=..:
//   (await import('/src/dev/playthrough.ts')).play(seed, room)

import { COLORS, MOTIFS } from '../core/markers';
import { applyAction, connectorById, holderOf, initialState, lockById, objectById, type PlayAction } from '../core/play';
import { PAINTS, pianoKeyOf, type Lock, type Room, type RoomState } from '../core/types';
import { generateRoom } from '../generator/generate';
import { solve } from '../generator/solver';
import { passagesIn } from '../ui/Passages';

/** The page being played: this one, or a frame on it. */
let page: Document = document;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const labelled = (want: string | RegExp, root = 'body') =>
  [...page.querySelectorAll(`${root} [aria-label]`)].filter((e) => {
    const l = e.getAttribute('aria-label') ?? '';
    return typeof want === 'string' ? l === want : want.test(l);
  });

/** A point where a click really lands on this element, not on something over it. */
function point(e: Element): [number, number] | null {
  const r = e.getBoundingClientRect();
  for (const fy of [0.5, 0.3, 0.7, 0.15, 0.85, 0.05, 0.95])
    for (const fx of [0.5, 0.3, 0.7, 0.15, 0.85, 0.05, 0.95]) {
      const [x, y] = [r.x + r.width * fx, r.y + r.height * fy];
      const hit = page.elementFromPoint(x, y);
      if (hit && e.contains(hit)) return [x, y];
    }
  return null;
}

async function click(want: string | RegExp, root = 'body', nth = 0): Promise<void> {
  for (let t = 0; t < 70; t++) {
    const e = labelled(want, root)[nth];
    const p = e && point(e);
    if (p) {
      page.elementFromPoint(...p)?.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: p[0], clientY: p[1] }));
      await wait(60);
      return;
    }
    await wait(100);
  }
  throw new Error(`nothing to click: ${want}${labelled(want, root)[nth] ? ' (it is covered)' : ''}`);
}

async function toRoom(): Promise<void> {
  for (let t = 0; t < 60 && page.querySelector('.closeup-back'); t++) {
    (page.querySelector('.closeup-back') as HTMLElement).click();
    await wait(120);
  }
}

async function hold(name: string | null): Promise<void> {
  const on = page.querySelector('.inventory [aria-pressed="true"]');
  if (on?.getAttribute('aria-label') === name) return;
  if (!name) {
    if (on) (on as HTMLElement).click();
  } else await click(name, '.inventory');
  await wait(80);
}

async function work(lock: Lock, again: () => Promise<void>): Promise<void> {
  if (lock.kind !== 'code') return;
  const s = lock.scheme;
  const p = '.lock-zoom';
  const panel = async () => {
    for (let t = 0; t < 15 && !page.querySelector(p); t++) await wait(80);
    return !!page.querySelector(p);
  };
  // A click before the close-up has settled opens no panel: click again, as she would.
  for (let t = 0; t < 3 && !(await panel()); t++) await again();
  const roll = async (i: number, shows: string) => {
    for (let n = 0; n < 14; n++) {
      const all = labelled(/^(Wheel|Dial|\w+ dial)/, p);
      // The wheels after this one may already stand right: the lock opens and its panel goes.
      if (!all.length && i + n > 0) return;
      if (all[i]?.getAttribute('aria-label')?.includes(shows)) return;
      await click(/^(Wheel|Dial|\w+ dial)/, p, i);
    }
    throw new Error(`cannot set ${shows}`);
  };
  const face = s.type === 'mirror' ? s.face : s.type;
  if (['keypad', 'ink', 'volumes'].includes(face)) for (const c of lock.code) await click(`Press ${c}`, p);
  else if (['arrows', 'trail', 'route'].includes(face)) for (const c of lock.code) await click(`Press ${{ U: 'up', D: 'down', L: 'left', R: 'right' }[c]}`, p);
  else if (face === 'piano') for (const c of lock.code) await click(new RegExp(`key, ${pianoKeyOf(c) + 1} from the left`), p);
  else if (s.type === 'valves') for (const c of s.colors) await click(new RegExp(c, 'i'), p);
  else if (s.type === 'canvas') {
    for (const [i, c] of [...lock.code].entries()) {
      const from: Record<string, string[]> = { red: ['red'], yellow: ['yellow'], blue: ['blue'], orange: ['red', 'yellow'], green: ['yellow', 'blue'], purple: ['blue', 'red'] };
      const want = PAINTS[Number(c)] ?? 'red';
      // A pot already in the dish on its own would only start it over: rinse by dipping until it is right.
      for (let n = 0; n < 6 && !labelled(`In the dish: ${want}`, p).length; n++) await click(`Dip into the ${from[want]?.[n % (from[want]?.length ?? 1)]}`, p);
      await click(new RegExp(`^The ${['sun', 'sky', 'hill', 'water'][i]},`), p);
    }
  } else if (face === 'clock' || face === 'moon') {
    await wait(500);
    const [h, m] = [Number(lock.code.slice(0, -2)), Number(lock.code.slice(-2)) / 5];
    for (let n = 0; n < 160 && page.querySelector(p); n++) {
      await click(/^Right crown/, p);
      if (n % 12 === 11) await click(/^Left crown/, p);
    }
    if (page.querySelector(p)) throw new Error(`clock did not open at ${h}:${m * 5}`);
  } else if (['count', 'tiles'].includes(face)) for (const [i, c] of [...lock.code].entries()) await roll(i, `, ${c} dots`);
  else if (['shelf', 'slidecolor', 'bloom'].includes(face)) for (const [i, c] of [...lock.code].entries()) await roll(i, `showing ${COLORS[Number(c)]?.name}`);
  else for (const [i, c] of [...lock.code].entries()) await roll(i, `showing a ${MOTIFS[Number(c)]}`);
}

async function step(room: Room, st: RoomState, a: PlayAction): Promise<void> {
  const item = (id?: string) => room.items.find((i) => i.id === id)?.name ?? null;
  const object = async (id: string) => {
    await toRoom();
    // A room still sliding in does not answer clicks yet: try again, as she would.
    for (let t = 0; t < 8 && !page.querySelector('.closeup-back'); t++) {
      await click(objectById(room, id)?.name ?? '?', '.stage');
      for (let n = 0; n < 8 && !page.querySelector('.closeup-back'); n++) await wait(60);
    }
  };
  const passage = (id: string) => passagesIn(room, st, st.currentArea).find((p) => p.connector.id === id)?.label ?? '?';
  switch (a.type) {
    case 'move': {
      await toRoom();
      const c = room.connectors.find((x) => (x.from === st.currentArea && x.to === a.areaId) || (x.to === st.currentArea && x.from === a.areaId));
      const way = passage(c?.id ?? '');
      const next = room.objects.find((o) => o.areaId === a.areaId)?.name ?? '?';
      const there = () => labelled(next, '.stage').length > 0 && page.querySelectorAll('.stage').length === 1;
      for (let t = 0; t < 8 && !there(); t++) {
        await click(way, '.stage');
        for (let n = 0; n < 40 && !there(); n++) await wait(80);
      }
      if (!there()) throw new Error(`could not go through: ${way}`);
      return;
    }
    case 'take': {
      const o = holderOf(room, a.contentId);
      await object(o?.id ?? '');
      if (o?.loose?.some((c) => c.id === a.contentId)) return click('Pull off the loose handle');
      const name = item(a.contentId);
      const kind = room.clues.find((c) => c.id === a.contentId)?.kind;
      const words: Record<string, string> = { slide: 'glass slide', photo: 'torn photo', map: 'folded paper', tile: 'tile', pipes: 'drawing', sheet: 'sheet music', almanac: 'page' };
      return click(`Take the ${name ?? words[kind ?? ''] ?? 'card'}`);
    }
    case 'search': {
      const o = objectById(room, a.objectId);
      await object(a.objectId);
      if (o?.kind === 'desk' || o?.kind === 'workbench') for (let p = 0; p < o.parts; p++) await click(`Open drawer ${p + 1}`);
      else await click(/^(Search the shelves|Open the stove|Look in the vase)$/);
      return;
    }
    case 'open':
      await object(a.objectId);
      return click(/^(Open the|Reach into|Look at the scribbles|Play the piano)/);
    case 'reveal':
      await object(a.objectId);
      return click(/^(Lift the|Pry at|Push the)/);
    case 'use-on':
      await hold(item(a.itemId));
      if (connectorById(room, a.objectId)) {
        await toRoom();
        await click(passage(a.objectId), '.stage');
        return click('Closed door', '.stage [aria-label^="Close-up"]');
      }
      await object(a.objectId);
      if (objectById(room, a.objectId)?.kind === 'easel') return click('Puzzle lock');
      if (objectById(room, a.objectId)?.kind === 'tallclock') return click('Set the hands');
      return click(a.itemId ? /^Use the / : /^Try the /);
    case 'combine':
      await hold(item(a.a));
      return click(item(a.b) ?? '?', '.inventory');
    case 'peek':
      await toRoom();
      await click(passage(a.connectorId), '.stage');
      await click('Look through the keyhole');
      await wait(200);
      return toRoom();
    case 'use-item':
    case 'enter-code': {
      const lock = lockById(room, a.lockId) as Lock;
      const g = lock.guard;
      await hold(a.type === 'use-item' ? item(a.itemId) : null);
      const touch = async () => {
        if (g.type === 'connector') {
          await toRoom();
          await click(passage(g.connectorId), '.stage');
          await click(connectorById(room, g.connectorId)?.kind === 'hatch' ? /^(Trapdoor|Hatch in the ceiling)$/ : 'Closed door', '.stage [aria-label^="Close-up"]');
        } else if (g.type === 'exit') {
          await object(g.objectId);
          const same = room.exitLockIds.filter((id) => lockById(room, id)?.kind === lock.kind);
          await click(lock.kind === 'code' ? 'Puzzle lock' : 'Lock', 'body', same.indexOf(lock.id));
        } else {
          await object(g.type === 'remote' ? g.panelId : g.objectId);
          await click(g.type === 'remote' ? /^(Valves|Fuse holder|Set the hands)$/ : /^(Puzzle lock|Lock)$/);
        }
      };
      await touch();
      await work(lock, touch);
      await wait(200);
    }
  }
}

/** Plays it. Says how it went, and what the page had to say along the way. */
export async function play(seed: number, roomNumber: number, log: string[] = [], on: Document = document, stopWhen?: (st: RoomState) => boolean): Promise<{ ok: boolean; steps: number; of: number; stuck?: string; log: string[] }> {
  page = on;
  const room = generateRoom(seed, roomNumber);
  const walk = solve(room).walkthrough;
  let st = initialState(room);
  let i = 0;
  try {
    for (; i < walk.length; i++) {
      const a = walk[i] as PlayAction;
      await step(room, st, a);
      st = applyAction(room, st, a).state;
      if (stopWhen?.(st)) return { ok: true, steps: i, of: walk.length, log };
      const said = page.querySelector('.closeup-caption strong, .frame-message')?.textContent;
      if ((a.type === 'use-on' || a.type === 'combine') && said) log.push(`${i}: ${said}`);
      // Her bag on screen must match what the rules say she has.
      if (!st.escaped) {
        const bag = () => [...page.querySelectorAll('.inventory [aria-pressed]')].map((e) => e.getAttribute('aria-label')).sort().join();
        const want = st.inventory.map((id) => item(room, id)).sort().join();
        for (let t = 0; t < 40 && bag() !== want; t++) await wait(100);
        if (bag() !== want) throw new Error(`bag shows [${bag()}], should be [${want}]`);
      }
    }
    for (let t = 0; t < 80 && page.querySelector('.stage'); t++) await wait(100);
    if (page.querySelector('.stage')) throw new Error('the house is not finished on screen');
    return { ok: true, steps: i, of: walk.length, log };
  } catch (e) {
    return { ok: false, steps: i, of: walk.length, stuck: `${JSON.stringify(walk[i])}: ${(e as Error).message}`, log };
  }
}

const item = (room: Room, id: string) => room.items.find((i) => i.id === id)?.name ?? '?';

/** Plays several houses, a few at a time, each in a frame over this page. Returns only what went wrong. */
export async function playAll(houses: [number, number][], each: (line: string) => void = () => {}, atOnce = 4): Promise<string[]> {
  const bad: string[] = [];
  const queue = [...houses];
  const worker = async (id: number) => {
    // Its own copy of this module, so each follows its own page.
    const mine = (await import(/* @vite-ignore */ `${import.meta.url.split('?')[0]}?worker=${id}`)) as { play: typeof play };
    for (let h = queue.shift(); h; h = queue.shift()) {
      const [seed, n] = h;
      const f = document.createElement('iframe');
      f.style.cssText = `position:fixed;left:${(id % 2) * 50}vw;top:${Math.floor(id / 2) * 50}vh;width:50vw;height:50vh;border:0;z-index:9`;
      f.src = `/?seed=${seed}&room=${n}`;
      document.body.append(f);
      await new Promise((r) => (f.onload = r));
      for (let t = 0; t < 80 && !f.contentDocument?.querySelector('.stage'); t++) await wait(100);
      const r = await mine.play(seed, n, [], f.contentDocument as Document);
      const line = `seed ${seed} room ${n}: ${r.ok ? 'out' : 'STUCK'} ${r.steps}/${r.of} ${r.stuck ?? ''}`;
      each(line);
      if (!r.ok) bad.push(line);
      f.remove();
    }
  };
  await Promise.all(Array.from({ length: atOnce }, (_, i) => worker(i)));
  return bad;
}
