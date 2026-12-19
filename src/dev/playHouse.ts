// Plays the Clockmaker's House to the end with real, hit-tested clicks, the
// way its hints say to. Development only: run it from the browser's console on
// the home screen (README, "Run it").

import { newHouse, nextStep, play, type Move } from '../house/rules';
import { LOOKS, type Look } from '../house/scenes';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const keyOf = (m: Move): string => (m.type === 'hour' || m.type === 'go' ? `${m.type}:${m.to}` : m.type === 'dial' || m.type === 'turn' ? `${m.type}:${m.i}` : '');

/** A click on the first bit of the element that nothing else covers. Throws if there is none. */
async function click(find: () => Element | null | undefined, what: string): Promise<void> {
  for (let tries = 0; tries < 40; tries++) {
    const el = find();
    if (el) {
      const b = el.getBoundingClientRect();
      for (const [fx, fy] of [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.25], [0.5, 0.75], [0.15, 0.15], [0.85, 0.85], [0.15, 0.85], [0.85, 0.15]]) {
        const x = b.left + b.width * fx!;
        const y = b.top + b.height * fy!;
        const hit = document.elementFromPoint(x, y);
        if (hit && el.contains(hit)) {
          hit.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));
          await wait(60);
          return;
        }
      }
    }
    await wait(60);
  }
  throw new Error(`nothing to click: ${what}`);
}

export async function playHouse(stopWhen?: (s: ReturnType<typeof newHouse>) => boolean): Promise<{ ok: boolean; moves: number; said: string[]; stuck?: string }> {
  const $ = (q: string) => document.querySelector(q);
  const said: string[] = [];
  let s = newHouse();
  let moves = 0;
  try {
    await click(() => $('.tile-face[aria-label^="The Clockmaker"]'), 'the tile');
    while (!s.won) {
      if (stopWhen?.(s)) return { ok: true, moves, said };
      const m = nextStep(s)?.move;
      if (!m) throw new Error('no hint');
      const spot = m.type === 'use' ? m.spot : null;
      const item = m.type === 'use' ? m.item : undefined;
      const target = spot ? `.stage [data-spot="${spot}"]` : `.stage [data-move="${keyOf(m)}"]`;
      const held = () => $('.slot.held')?.getAttribute('data-thing') ?? undefined;
      if (m.type === 'join') {
        if (held() !== m.a) await click(() => $(`[data-thing="${m.a}"]`), m.a);
        await click(() => $(`[data-thing="${m.b}"]`), m.b);
      } else {
        if (held() !== item) await click(() => $(`[data-thing="${item ?? held()}"]`), `bag: ${item}`);
        // Not here? Step back, or look closer at whatever it is part of.
        if (!$(target)) {
          if ($('.closeup-back')) await click(() => $('.closeup-back'), 'Back');
          if (!$(target)) {
            const looks = (Object.keys(LOOKS) as Look[]).filter((l) => LOOKS[l].room === s.room);
            for (const l of looks) {
              await click(() => $(`.stage [data-look="${l}"]`), `look: ${l}`);
              await wait(950);
              if ($(target)) break;
              await click(() => $('.closeup-back'), 'Back');
              await wait(950);
            }
          }
        }
        await click(() => $(target), `${target} for ${JSON.stringify(m)}`);
      }
      s = play(s, m).state;
      moves++;
      const line = $('.closeup-caption strong, .house-message strong')?.textContent;
      if (line && said.at(-1) !== line) said.push(line);
      // Her bag on screen must be what the rules say she has.
      const bag = [...document.querySelectorAll('[data-thing]')].map((x) => x.getAttribute('data-thing')).join();
      if (bag !== s.bag.join()) throw new Error(`after ${JSON.stringify(m)} the bag is ${bag}, not ${s.bag.join()}`);
    }
    for (let i = 0; i < 400; i++) {
      if ($('.escaped-screen')) return { ok: true, moves, said };
      await wait(60);
    }
    throw new Error('the ending never came');
  } catch (e) {
    return { ok: false, moves, said, stuck: String(e) };
  }
}
