// Plays a hand-made room to the end with real, hit-tested clicks, the way its
// hints say to. Development only: run it from the browser's console on the home
// screen (README, "Run it").

import { DARKROOM } from '../darkroom/def';
import { HOUSE } from '../house/def';
import { LETTERS } from '../letters/def';
import { NEXT_DOOR } from '../nextdoor/def';
import { THEATRE } from '../theatre/def';
import type { SceneDef, SceneMove, SceneState } from '../ui/SceneGame';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

export async function playScene(which: 'house' | 'theatre' | 'nextdoor' | 'darkroom' | 'letters', stopWhen?: (s: any) => boolean): Promise<{ ok: boolean; moves: number; said: string[]; stuck?: string }> {
  const def = { house: HOUSE, theatre: THEATRE, nextdoor: NEXT_DOOR, darkroom: DARKROOM, letters: LETTERS }[which] as SceneDef<any>;
  const $ = (q: string) => document.querySelector(q);
  const said: string[] = [];
  let s: SceneState = def.start();
  let moves = 0;
  try {
    $(`.tile-face[data-game="${which}"]`)?.scrollIntoView({ block: 'center' });
    await click(() => $(`.tile-face[data-game="${which}"]`), 'the tile');
    while (!s.won) {
      if (stopWhen?.(s)) return { ok: true, moves, said };
      const m: SceneMove | undefined = def.nextStep(s)?.move;
      if (!m) throw new Error('no hint');
      const item = m.type === 'use' ? m.item : undefined;
      const target = m.type === 'use' ? `.stage [data-spot="${m.spot}"]` : `.stage [data-move="${m.type}:${m.to ?? m.i}"]`;
      const held = () => $('.slot.held')?.getAttribute('data-thing') ?? undefined;
      if (m.type === 'join') {
        if (held() !== m.a) await click(() => $(`[data-thing="${m.a}"]`), `${m.a}`);
        await click(() => $(`[data-thing="${m.b}"]`), `${m.b}`);
      } else {
        // What the other one is holding does not count, so it can stay in hand; but a click to put it down is what she would do.
        if (held() !== item) await click(() => $(`[data-thing="${item ?? held()}"]`), `bag: ${item}`);
        // Not here? Step back, or look closer at whatever it is part of.
        if (!$(target)) {
          if ($('.closeup-back')) await click(() => $('.closeup-back'), 'Back');
          if (!$(target)) {
            for (const l of Object.keys(def.looks).filter((k) => $(`.stage [data-look="${k}"]`))) {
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
      s = def.play(s, m as never).state;
      moves++;
      const line = $('.closeup-caption strong, .house-message strong')?.textContent;
      if (line && said.at(-1) !== line) said.push(line);
      // Her bag on screen must be what the rules say she has.
      const bag = [...document.querySelectorAll('[data-thing]')].map((x) => x.getAttribute('data-thing')).join();
      const want = def.sides ? def.sides.names.flatMap((side) => s.bag.filter((t) => def.sides?.of(s, t) === side)).join() : s.bag.join();
      if (bag !== want) throw new Error(`after ${JSON.stringify(m)} the bag is ${bag}, not ${want}`);
    }
    for (let i = 0; i < 500; i++) {
      if ($('.escaped-screen')) return { ok: true, moves, said };
      await wait(60);
    }
    throw new Error('the ending never came');
  } catch (e) {
    return { ok: false, moves, said, stuck: String(e) };
  }
}
