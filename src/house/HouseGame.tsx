// Playing the Clockmaker's House: the room, looking closer, her bag and the
// ending. Everything is a click: on a thing, with or without something in hand.

import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameAction, GameState } from '../core/state';
import { HintButton } from '../ui/HintButton';
import { FULL, useCamera } from '../ui/motion';
import { STAGE_H, STAGE_W } from '../ui/theme';
import { HOUSE_TITLE, hatchOpen, nextStep, play, THING_NAMES, type HouseState, type Thing } from './rules';
import { HAND_AT, HouseScene, lightOf, LOOKS, placesIn, type Look, type Place } from './scenes';
import { ThingArt } from './things';

/** What she sees when she looks closer, before touching anything. */
function captionFor(s: HouseState, look: Look): string {
  const res = play(s, { type: 'use', spot: LOOKS[look].spot });
  return (res.fx === 'no' && res.say) || LOOKS[look].plain;
}

const ORDER = { workshop: 0, hall: 1, garden: 2, attic: 1 };

function Target({ place, onClick }: { place: Place; onClick: () => void }) {
  const b = place.box;
  return (
    <g
      class="hotspot"
      tabIndex={0}
      role="button"
      aria-label={place.label}
      data-spot={place.spot}
      data-look={place.look}
      data-move={place.move && ('to' in place.move ? `${place.move.type}:${place.move.to}` : 'i' in place.move ? `${place.move.type}:${place.move.i}` : undefined)}
      onClick={onClick}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <rect class="focus-ring" aria-hidden="true" x={b.x} y={b.y} width={b.w} height={b.h} rx={place.round ? b.w / 2 : 8} fill="none" stroke="#1F2A2C" stroke-width="5" stroke-dasharray="14 8" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={place.round ? b.w / 2 : 0} fill="transparent" />
    </g>
  );
}

const MEET_MS = 7500;
const DOOR_MS = 5500;

export function HouseGame({ state, dispatch, reduced, notice, time }: { state: GameState; dispatch: (a: GameAction) => void; reduced: boolean; notice: string | null; time: string }) {
  const s = (state.clock as { s: HouseState }).s;
  const svg = useRef<SVGSVGElement>(null);
  const [look, setLook] = useState<Look | null>(null);
  const [caption, setCaption] = useState<string | null>(null);
  const [finale, setFinale] = useState<0 | 1 | 2>(0);
  const held = state.ui.selectedItem as Thing | null;

  // The hand always goes forward, the way a clock does.
  const turned = useRef({ hour: s.hour, angle: HAND_AT[s.hour] });
  if (turned.current.hour !== s.hour) {
    const on = (((HAND_AT[s.hour] - turned.current.angle) % 360) + 360) % 360;
    turned.current = { hour: s.hour, angle: turned.current.angle + on };
  }

  // The words for what she just did take the place of the caption.
  const seq = useRef(state.ui.messageSeq);
  useEffect(() => {
    if (seq.current === state.ui.messageSeq) return;
    seq.current = state.ui.messageSeq;
    setCaption(state.ui.message);
  }, [state.ui.messageSeq]);

  // The ending: they meet, the bolts go back, the door opens.
  useEffect(() => {
    if (!s.won) return;
    setLook('clock');
    setFinale(1);
    const quick = reduced ? 0.5 : 1;
    const a = setTimeout(() => {
      setFinale(2);
      setLook('door');
      setCaption('The bolts slide back, both at once. The front door swings open on a sky full of stars.');
    }, MEET_MS * quick);
    const b = setTimeout(() => dispatch({ type: 'clock-done' }), (MEET_MS + DOOR_MS) * quick);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [s.won]);

  const step = (l: Look | null) => {
    setLook(l);
    setCaption(l ? captionFor(s, l) : null);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || s.won) return;
      if (held) dispatch({ type: 'select-item', itemId: held });
      else step(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Which side she came in from, so the room slides in from there.
  const came = useRef({ room: s.room, from: 'enter' });
  if (came.current.room !== s.room) {
    const before = came.current.room;
    const from = s.room === 'attic' ? 'from-below' : before === 'attic' ? 'from-above' : ORDER[s.room] > ORDER[before] ? 'from-left' : 'from-right';
    came.current = { room: s.room, from };
  }

  const camera = useCamera(svg, look && LOOKS[look].room === s.room ? LOOKS[look].camera : FULL, reduced);
  const touch = (p: Place) => {
    if (s.won) return;
    if (p.look) return step(p.look);
    // Turning the clock does not need an empty hand; only the moon has business with the pictures on it.
    const turning = p.move?.type === 'hour' && !(held === 'moon' && p.spot !== 'dial');
    if (p.move && (!held || !p.spot || turning)) {
      if (p.move.type === 'go') {
        if (p.move.to === 'attic' && !hatchOpen(s)) return;
        setLook(null);
        setCaption(null);
      }
      return dispatch({ type: 'clock', move: p.move });
    }
    if (p.spot) dispatch({ type: 'clock', move: { type: 'use', spot: p.spot, item: held ?? undefined } });
  };
  const places = placesIn(s).filter((p) => (look ? p.in === look : !p.in));
  const fx = state.ui.lastOutcome;
  const shake = !reduced && fx === 'bang' ? `bang-${state.ui.messageSeq % 2}` : '';
  const hint = () => {
    const n = nextStep(s);
    return n ? { key: n.key, steps: n.say } : null;
  };

  return (
    <div class="game-frame house-frame">
      <div class="stage-wrap">
        <svg ref={svg} key={s.room} class={`stage ${came.current.from} ${shake}`} viewBox={`${camera.x} ${camera.y} ${camera.w} ${camera.h}`} role="group" aria-label={`The ${s.room === 'garden' ? 'winter garden' : s.room}`}>
          <g aria-hidden="true" pointer-events="none">
            <HouseScene s={s} id="house" angle={turned.current.angle} finale={finale} />
            <rect class="hour-light" x="0" y="0" width={STAGE_W} height={STAGE_H} style={{ fill: lightOf(s) }} />
            {s.hour === 0 && s.room === 'workshop' && s.lit && <rect width={STAGE_W} height={STAGE_H} fill="#FFC060" opacity="0.14" />}
          </g>
          {look && !s.won && <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="transparent" onClick={() => step(null)} />}
          {!s.won && places.map((p) => <Target key={`${p.label}${p.in ?? ''}`} place={p} onClick={() => touch(p)} />)}
          {fx === 'shot' && s.room === 'garden' && !reduced && <rect key={state.ui.messageSeq} class="arrow-flight" x="60" y="488" width="200" height="9" rx="4" fill="#E0B84E" stroke="#4A3410" stroke-width="2" pointer-events="none" />}
        </svg>
        {fx === 'bang' && !reduced && <div key={state.ui.messageSeq} class="flash" aria-hidden="true" />}
        {caption && (
          <p class={look ? 'closeup-caption' : 'frame-message house-message'} style={look ? undefined : { animationDuration: `${Math.max(5, caption.length / 13)}s` }} aria-live="polite" key={`${state.ui.messageSeq}${look ?? ''}${caption.length}`}>
            <strong>{caption}</strong>
          </p>
        )}
        {look && !s.won && (
          <button class="closeup-back" onClick={() => step(null)}>
            Back
          </button>
        )}
        {!s.won && (
          <div class="frame-corner">
            <span class="timer" aria-label={`${HOUSE_TITLE}, time ${time}`}>
              {time}
            </span>
            <HintButton find={hint} changed={s} />
            <button class="frame-button" onClick={() => dispatch({ type: 'to-title' })}>
              Menu
            </button>
          </div>
        )}
        {notice && <p class="frame-notice">{notice}</p>}
      </div>
      <div class="inventory-band">
        {s.bag.length > 0 && (
          <ul class="inventory" aria-label="What you are carrying">
            {s.bag.map((t) => (
              <li key={t}>
                <button
                  class={`slot ${held === t ? 'held' : ''}`}
                  data-thing={t}
                  aria-label={t === 'lantern' && s.lit ? 'lit lantern' : THING_NAMES[t]}
                  aria-pressed={held === t}
                  onClick={() => (held && held !== t ? dispatch({ type: 'clock', move: { type: 'join', a: held, b: t } }) : dispatch({ type: 'select-item', itemId: t }))}
                >
                  <svg viewBox="-60 -40 120 80" aria-hidden="true">
                    <ThingArt thing={t} lit={s.lit} />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
