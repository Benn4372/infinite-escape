// The Clockmaker's House, as the shared view of hand-made rooms needs it.

import type { SceneDef, SceneMove } from '../ui/SceneGame';
import { STAGE_H, STAGE_W } from '../ui/theme';
import { HOUSE_TITLE, HOUSE_VERSION, newHouse, nextStep, play, THING_NAMES, type HouseState, type Thing } from './rules';
import { HouseScene, lightOf, LOOKS, placesIn } from './scenes';
import { ThingArt } from './things';

const ORDER: Record<string, number> = { workshop: 0, hall: 1, garden: 2 };

export const HOUSE: SceneDef<HouseState> = {
  title: HOUSE_TITLE,
  version: HOUSE_VERSION,
  start: newHouse,
  play,
  nextStep: (s) => nextStep(s) as { key: string; say: string[]; move: SceneMove } | null,
  roomName: (s) => `The ${s.room === 'garden' ? 'winter garden' : s.room}`,
  from: (before, after) => (after === 'attic' ? 'from-below' : before === 'attic' ? 'from-above' : (ORDER[after] ?? 0) > (ORDER[before] ?? 0) ? 'from-left' : 'from-right'),
  placesIn,
  looks: LOOKS,
  // Turning the clock does not need an empty hand; only the moon has business with the pictures on it.
  anyHand: (p, held) => p.move?.type === 'hour' && !(held === 'moon' && p.spot !== 'dial'),
  Scene: HouseScene,
  Glow: ({ s }) => (s.hour === 0 && s.room === 'workshop' && s.lit ? <rect width={STAGE_W} height={STAGE_H} fill="#FFC060" opacity="0.14" /> : null),
  light: lightOf,
  thingName: (s, t) => (t === 'lantern' && s.lit ? 'lit lantern' : THING_NAMES[t as Thing]),
  ThingArt: ({ thing, s }) => <ThingArt thing={thing as Thing} lit={s.lit} />,
  finale: [
    { camera: LOOKS.clock.camera, ms: 7500 },
    { camera: LOOKS.door.camera, ms: 5500, caption: 'The bolts slide back, both at once. The front door swings open on a sky full of stars.' },
  ],
};
