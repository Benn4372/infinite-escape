// Next Door, as the shared view of hand-made rooms needs it.

import type { SceneDef, SceneMove } from '../ui/SceneGame';
import { FULL } from '../ui/motion';
import { newNextDoor, NEXT_DOOR_TITLE, NEXT_DOOR_VERSION, nextStep, play, sideOf, thingName, type NextDoorState, type Thing } from './rules';
import { LOOKS, NextDoorGlow, NextDoorScene, placesIn } from './scenes';
import { NextDoorThing } from './things';

export const NEXT_DOOR: SceneDef<NextDoorState> = {
  title: NEXT_DOOR_TITLE,
  version: NEXT_DOOR_VERSION,
  start: newNextDoor,
  play,
  nextStep: (s) => nextStep(s) as { key: string; say: string[]; move: SceneMove } | null,
  roomName: () => 'Two apartments, with one wall between them',
  from: () => 'enter',
  placesIn,
  looks: LOOKS,
  Scene: NextDoorScene,
  Glow: NextDoorGlow,
  light: () => '#FFFDF6',
  thingName: (s, t) => thingName(s, t as Thing),
  ThingArt: NextDoorThing,
  sides: { names: ['hers', 'his'], of: (s, t) => sideOf(s, t as Thing), labels: ['What she is carrying', 'What he is carrying'] },
  intro: 'Two apartments, and one wall between them. You play both neighbors. Both front doors are stuck, but there is an old door in the wall between them. They cannot see it, because it is papered over. You can.',
  finale: [
    { camera: FULL, ms: 8500 },
    { camera: { x: 440, y: 470, w: 720, h: 450 }, ms: 7500, caption: 'Her front door is still stuck. So is his. Nobody seems to be in any hurry about it.' },
  ],
};
