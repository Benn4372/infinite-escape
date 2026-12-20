// The Darkroom, as the shared view of hand-made rooms needs it.

import type { SceneDef, SceneMove, ScenePlace } from '../ui/SceneGame';
import { DARKROOM_TITLE, DARKROOM_VERSION, newDarkroom, nextStep, play, thingName, type DarkroomState, type Light, type Thing } from './rules';
import { Lab, LAB_LOOKS, labPlaces } from './lab';
import { Shop, SHOP_LOOKS, shopPlaces } from './shop';
import { BirdieLight, Studio, STUDIO_LOOKS, studioPlaces } from './studio';
import { DarkroomThing } from './things';

/** The light lies over everything: red light leaves red as bright as white, which is why it hides it. */
const LIGHT: Record<Light, string> = { white: '#FFFBF0', red: '#FF3A24', out: '#262D4A' };
const ORDER = { shop: 0, studio: 1, dark: 2 };
const NAMES: Record<string, string> = { shop: 'The shop', studio: 'The studio', dark: 'The darkroom' };

export const placesIn = (s: DarkroomState): ScenePlace[] => (s.room === 'shop' ? shopPlaces(s) : s.room === 'studio' ? studioPlaces(s) : labPlaces(s));
export const LOOKS = { ...SHOP_LOOKS, ...STUDIO_LOOKS, ...LAB_LOOKS };

export const DARKROOM: SceneDef<DarkroomState> = {
  title: DARKROOM_TITLE,
  version: DARKROOM_VERSION,
  start: newDarkroom,
  play,
  nextStep: (s) => nextStep(s) as { key: string; say: string[]; move: SceneMove } | null,
  roomName: (s) => NAMES[s.room] ?? 'The studio',
  from: (before, after) => (ORDER[after as 'shop'] > ORDER[before as 'shop'] ? 'from-left' : 'from-right'),
  placesIn,
  looks: LOOKS,
  Scene: ({ s, id, finale }) => (s.room === 'studio' ? <Studio s={s} id={id} /> : s.room === 'dark' ? <Lab s={s} id={id} /> : <Shop s={s} id={id} open={finale > 0} together={finale > 0} />),
  Glow: ({ s }) => (s.room === 'studio' ? <BirdieLight s={s} /> : null),
  light: (s, finale) => (finale ? LIGHT.white : LIGHT[s.light]),
  thingName: (s, t) => thingName(s, t as Thing),
  ThingArt: DarkroomThing,
  intro: 'You came in out of the rain, and the door fell shut behind you. An old photographer’s studio. Nobody has been here for a very long time.',
  finale: [
    { camera: { x: 1000, y: 270, w: 600, h: 375 }, ms: 6500 },
    { camera: { x: 144, y: 126, w: 432, h: 270 }, ms: 9000, caption: 'You hang their picture in the empty frame before you go. Nobody ever found out where they went. But they went together.' },
  ],
};
