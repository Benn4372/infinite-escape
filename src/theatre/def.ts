// The Last Act, as the shared view of hand-made rooms needs it.

import type { SceneDef, SceneMove } from '../ui/SceneGame';
import { FULL } from '../ui/motion';
import { newTheatre, nextStep, play, THEATRE_TITLE, THEATRE_VERSION, thingName, type TheatreState, type Thing } from './rules';
import { lightOf, LOOKS, placesIn, TheatreGlow, TheatreScene } from './scenes';
import { TheatreThing } from './things';

const NAMES: Record<string, string> = { seats: 'The seats', wings: 'The wings', stage: 'The stage', dressing: 'The dressing room', below: 'Under the stage' };

export const THEATRE: SceneDef<TheatreState> = {
  title: THEATRE_TITLE,
  version: THEATRE_VERSION,
  start: newTheatre,
  play,
  nextStep: (s) => nextStep(s) as { key: string; say: string[]; move: SceneMove } | null,
  roomName: (s) => NAMES[s.room] ?? 'The theatre',
  from: (before, after) => (after === 'below' ? 'from-above' : before === 'below' ? 'from-below' : after === 'stage' ? (before === 'seats' ? 'from-below' : 'from-left') : after === 'seats' ? 'from-above' : before === 'stage' ? 'from-right' : after === 'dressing' ? 'from-left' : 'from-right'),
  placesIn,
  looks: LOOKS,
  Scene: TheatreScene,
  Glow: TheatreGlow,
  light: lightOf,
  thingName: (s, t) => thingName(s, t as Thing),
  ThingArt: TheatreThing,
  finale: [
    { camera: { x: 320, y: 340, w: 960, h: 600 }, ms: 11000 },
    { camera: { x: 0, y: 330, w: 832, h: 520 }, ms: 6500, caption: 'Over the stage door the fourth lamp comes on. The lock clicks. Outside, it has begun to snow.' },
    { camera: FULL, ms: 0 },
  ],
};
