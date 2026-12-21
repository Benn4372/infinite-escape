// The Dead Letter Office, as the shared view of hand-made rooms needs it.

import type { SceneDef, SceneMove } from '../ui/SceneGame';
import { FULL } from '../ui/motion';
import { LETTERS_TITLE, LETTERS_VERSION, newLetters, nextStep, play, thingName, type LettersState, type Thing } from './rules';
import { LettersScene, LettersThing, LOOKS, placesIn } from './scenes';

const ORDER: Record<string, number> = { dead: 0, office: 1, counter: 2 };
const NAMES: Record<string, string> = { counter: 'The counter', office: 'The postmaster’s office', dead: 'The dead letter room' };

export const LETTERS: SceneDef<LettersState> = {
  title: LETTERS_TITLE,
  version: LETTERS_VERSION,
  start: newLetters,
  play,
  nextStep: (s) => nextStep(s) as { key: string; say: string[]; move: SceneMove } | null,
  roomName: (s) => NAMES[s.room] ?? 'The post office',
  from: (before, after) => ((ORDER[after] ?? 0) > (ORDER[before] ?? 0) ? 'from-right' : 'from-left'),
  placesIn,
  looks: LOOKS,
  Scene: LettersScene,
  light: (s) => (s.room === 'dead' ? '#F2E6D2' : '#FFF8EC'),
  thingName: (s, t) => thingName(s, t as Thing),
  ThingArt: LettersThing,
  intro: 'You only came in to post a letter. Somebody locked up for the night without seeing you. A small-town post office, 1912.',
  finale: [
    { camera: FULL, ms: 5000 },
    { camera: { x: 1060, y: 250, w: 560, h: 350 }, ms: 9000, caption: 'On your way out you drop the two bundles into the morning sack, every letter readdressed to Mill Lane. It is Thursday. Somebody is waiting by the boat.' },
  ],
};
