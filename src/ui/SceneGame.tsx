// Playing a hand-made room (the Clockmaker's House, the Last Act): the room,
// looking closer, her bag and the ending. Everything is a click: on a thing,
// with or without something in hand. What each game is, it says in a SceneDef.

import type { ComponentType } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { HintButton } from './HintButton';
import { FULL, useCamera, useShake } from './motion';
import type { Box } from './Systems';
import { STAGE_H, STAGE_W } from './theme';

export interface SceneMove {
  type: string;
  spot?: string;
  item?: string;
  a?: string;
  b?: string;
  to?: string | number;
  i?: number;
}

export interface ScenePlace {
  label: string;
  box: Box;
  round?: boolean;
  /** Clicking looks closer. */
  look?: string;
  /** Clicking touches this, with whatever is in her hand. */
  spot?: string;
  /** With nothing in her hand, clicking does this instead. */
  move?: SceneMove;
  /** Only there when looking closer at this. */
  in?: string;
  /** Rooms with two people in them: whose spot this is. Only what that one carries can be used on it. */
  side?: string;
}

/** What every hand-made room's state has. */
export interface SceneState {
  version: number;
  room: string;
  bag: string[];
  won: boolean;
}
export interface SceneResult {
  state: SceneState;
  say: string | null;
  fx?: string;
}

export interface ScenePicture<S> {
  s: S;
  /** Unique per picture on the page: patterns are defined by id. */
  id: string;
  /** Which part of the ending is playing; 0 before it. */
  finale: number;
}

export interface SceneDef<S extends SceneState = SceneState> {
  title: string;
  version: number;
  start: () => S;
  play: (s: S, m: never) => { state: S; say: string | null; fx?: string };
  nextStep: (s: S) => { key: string; say: string[]; move: SceneMove } | null;
  roomName: (s: S) => string;
  /** The side she comes in from, going from one room to another: a class of `.stage`. */
  from: (before: string, after: string) => string;
  placesIn: (s: S) => ScenePlace[];
  looks: Record<string, { room: string; camera: Box; spot: string; plain: string }>;
  /** Moves that do not need an empty hand. */
  anyHand?: (p: ScenePlace, held: string) => boolean;
  Scene: ComponentType<ScenePicture<S>>;
  /** Whatever shines, drawn over the light. */
  Glow?: ComponentType<ScenePicture<S>>;
  light: (s: S, finale: number) => string;
  thingName: (s: S, t: string) => string;
  ThingArt: ComponentType<{ thing: string; s: S }>;
  /** Two people at once: each with a bag of their own, under their own half of the picture. */
  sides?: { names: [string, string]; labels: [string, string]; of: (s: S, t: string) => string | null };
  /** Said once, when the room is entered for the first time. */
  intro?: string;
  /** The ending, part by part. */
  finale: { camera: Box; ms: number; caption?: string }[];
}

function Target({ place, onClick }: { place: ScenePlace; onClick: () => void }) {
  const b = place.box;
  const m = place.move;
  return (
    <g
      class="hotspot"
      tabIndex={0}
      role="button"
      aria-label={place.label}
      data-spot={place.spot}
      data-look={place.look}
      data-move={m && `${m.type}:${m.to ?? m.i}`}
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

interface Props {
  def: SceneDef<any>;
  s: SceneState;
  held: string | null;
  message: string | null;
  /** Goes up with every message, so the same words twice still show twice. */
  seq: number;
  fx: string | null;
  reduced: boolean;
  notice: string | null;
  time: string;
  onMove: (m: SceneMove) => void;
  onHold: (t: string) => void;
  onMenu: () => void;
  /** The ending has played out. */
  onDone: () => void;
}

export function SceneGame({ def, s, held: inHand, message, seq, fx, reduced, notice, time, onMove, onHold, onMenu, onDone }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [look, setLook] = useState<string | null>(null);
  const [caption, setCaption] = useState<string | null>(() => (def.intro && JSON.stringify(s) === JSON.stringify(def.start()) ? def.intro : null));
  const [finale, setFinale] = useState(0);

  // The words for what she just did take the place of the caption.
  const seen = useRef(seq);
  useEffect(() => {
    if (seen.current === seq) return;
    seen.current = seq;
    setCaption(message);
  }, [seq]);

  useEffect(() => {
    if (!s.won) return;
    setLook(null);
    setFinale(1);
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    def.finale.forEach((part, i) => {
      if (i > 0)
        timers.push(
          setTimeout(() => {
            setFinale(i + 1);
            if (part.caption) setCaption(part.caption);
          }, at),
        );
      at += part.ms * (reduced ? 0.6 : 1);
    });
    timers.push(setTimeout(onDone, at));
    return () => timers.forEach(clearTimeout);
  }, [s.won]);

  /** Looking closer says what she sees, before she touches anything. */
  const step = (l: string | null) => {
    setLook(l);
    const at = l ? def.looks[l] : undefined;
    const res = at ? def.play(s, { type: 'use', spot: at.spot } as never) : null;
    setCaption(at ? ((res?.fx === 'no' || res?.fx === 'empty') && res.say) || at.plain : null);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || s.won) return;
      if (inHand) onHold(inHand);
      else step(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Which side she came in from, so the room slides in from there.
  const came = useRef({ room: s.room, from: 'enter' });
  if (came.current.room !== s.room) came.current = { room: s.room, from: def.from(came.current.room, s.room) };

  const at = look ? def.looks[look] : undefined;
  const camera = useCamera(svg, finale ? (def.finale[finale - 1]?.camera ?? FULL) : at && at.room === s.room ? at.camera : FULL, reduced);
  const touch = (p: ScenePlace) => {
    if (s.won) return;
    // What one of them is holding is no use to the other.
    const held = inHand && p.side && def.sides && def.sides.of(s, inHand) !== p.side ? null : inHand;
    if (p.look) return step(p.look);
    if (p.move && (!held || !p.spot || def.anyHand?.(p, held))) {
      if (p.move.type === 'go') {
        setLook(null);
        setCaption(null);
      }
      return onMove(p.move);
    }
    if (p.spot) onMove({ type: 'use', spot: p.spot, item: held ?? undefined });
  };
  const places = def.placesIn(s).filter((p) => (look ? p.in === look : !p.in));
  useShake(svg, !reduced && (fx === 'bang' || fx === 'empty') ? `${seq}` : null, fx === 'bang');
  const hint = () => {
    const n = def.nextStep(s);
    return n ? { key: n.key, steps: n.say } : null;
  };
  const { Scene, Glow, ThingArt } = def;
  const bag = (things: string[], label: string) => (
    <ul class="inventory" aria-label={label}>
      {things.map((t) => (
        <li key={t}>
          <button class={`slot ${inHand === t ? 'held' : ''}`} data-thing={t} aria-label={def.thingName(s, t)} aria-pressed={inHand === t} onClick={() => (inHand && inHand !== t ? onMove({ type: 'join', a: inHand, b: t }) : onHold(t))}>
            <svg viewBox="-60 -40 120 80" aria-hidden="true">
              <ThingArt thing={t} s={s} />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div class="game-frame house-frame">
      <div class="stage-wrap">
        <svg ref={svg} key={s.room} class={`stage ${came.current.from}`} viewBox={`${camera.x} ${camera.y} ${camera.w} ${camera.h}`} role="group" aria-label={def.roomName(s)}>
          <g aria-hidden="true" pointer-events="none">
            <Scene s={s} id="scene" finale={finale} />
            <rect class="hour-light" x="0" y="0" width={STAGE_W} height={STAGE_H} style={{ fill: def.light(s, finale) }} />
            {Glow && <Glow s={s} id="scene" finale={finale} />}
          </g>
          {look && !s.won && <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="transparent" onClick={() => step(null)} />}
          {!s.won && places.map((p) => <Target key={`${p.label}${p.in ?? ''}`} place={p} onClick={() => touch(p)} />)}
          {fx === 'shot' && !reduced && <rect key={seq} class="arrow-flight" x="60" y="488" width="200" height="9" rx="4" fill="#E0B84E" stroke="#4A3410" stroke-width="2" pointer-events="none" />}
        </svg>
        {fx === 'bang' && !reduced && <div key={seq} class="flash" aria-hidden="true" />}
        {caption && (
          <p class={look || finale ? 'closeup-caption' : 'frame-message house-message'} style={look || finale ? undefined : { animationDuration: `${Math.max(5, caption.length / 13)}s` }} aria-live="polite" key={`${seq}${look ?? ''}${caption.length}`}>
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
            <span class="timer" aria-label={`${def.title}, time ${time}`}>
              {time}
            </span>
            <HintButton find={hint} changed={s} />
            <button class="frame-button" onClick={onMenu}>
              Menu
            </button>
          </div>
        )}
        {notice && <p class="frame-notice">{notice}</p>}
      </div>
      {def.sides ? (
        <div class="inventory-band two-bags">
          {def.sides.names.map((side, i) => (
            <div key={side}>{bag(s.bag.filter((t) => def.sides?.of(s, t) === side), def.sides?.labels[i] ?? '')}</div>
          ))}
        </div>
      ) : (
        <div class="inventory-band">{s.bag.length > 0 && bag(s.bag, 'What you are carrying')}</div>
      )}
    </div>
  );
}
