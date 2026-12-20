// The Last Act: its rules.
//
// One idea runs through it: whatever is set on this stage is real. Lower the
// painted harbor and there is a harbor; make thunder in the wings and it rains
// on it. What is painted changes with the backdrop. What stands on the boards
// stays where it is, whichever place comes down around it.
//
// docs/the-last-act.md tells the whole route (it gives everything away).

export const THEATRE_TITLE = 'The Last Act';
/** Change this when the theatre changes: one saved before then starts again. */
export const THEATRE_VERSION = 1;

export type RoomId = 'seats' | 'wings' | 'stage' | 'dressing' | 'below';
/** The painted place hanging over the stage: none is the bare theatre. */
export type Drop = 'none' | 'harbor' | 'forest' | 'roofs';
export type Weather = 'calm' | 'wind' | 'rain' | 'snow';
/** The three taped crosses on the stage floor. */
export type Mark = 'L' | 'C' | 'R';
export const MARKS: Mark[] = ['L', 'C', 'R'];

export type Thing = 'sandbag' | 'acorns' | 'wheel' | 'brush' | 'silk' | 'jar' | 'mirror' | 'oar' | 'pot' | 'scissors' | 'anchor-heart' | 'lamp-heart' | 'snow';
export type Place = 'start' | 'bag' | 'gone' | Mark | 'fallen' | 'trap' | 'lens';
export type Flag =
  | 'forest-rope' | 'roofs-rope' | 'sand' | 'acorns-down' | 'rain-drum' | 'snow-cradle'
  | 'handle' | 'fireflies' | 'fire-out' | 'he-heart' | 'he-free' | 'she-heart' | 'she-free' | 'cut';

export type Spot =
  // The seats
  | 'box' | 'rows' | 'chandelier'
  // The wings
  | 'rope-harbor' | 'rope-forest' | 'rope-roofs' | 'ropes' | 'machines' | 'wind' | 'rain' | 'snow' | 'arc-lamp' | 'script' | 'pot' | 'stage-door'
  // The dressing room
  | 'trunk' | 'table' | 'jar' | 'mirror' | 'globe' | 'costumes'
  // Under the stage
  | 'trap-bolt' | 'heap' | 'fallen' | 'brush' | 'paints'
  // The stage, whatever is on it
  | 'mark-L' | 'mark-C' | 'mark-R' | 'company' | 'back-wall'
  | 'beach' | 'sailor' | 'oar' | 'lighthouse' | 'door' | 'wheel' | 'lens' | 'sea'
  | 'nest' | 'trees' | 'acorns' | 'ferns' | 'stump'
  | 'chimney' | 'window' | 'lady' | 'sky';

export type Move = { type: 'use'; spot: Spot; item?: Thing } | { type: 'go'; to: RoomId } | { type: 'join'; a: Thing; b: Thing };
export type Effect = 'no' | 'won' | 'change' | 'empty';

export interface TheatreState {
  version: number;
  room: RoomId;
  drop: Drop;
  weather: Weather;
  /** Blue silk over the arc lamp: night, on the stage. */
  night: boolean;
  trapOpen: boolean;
  bag: Thing[];
  at: Partial<Record<Thing, Place>>;
  flags: Flag[];
  /** Which way the mirror is turned: up the stage, up into the flies, or out at the seats. */
  mirror: 0 | 1 | 2;
  /** The paper vine is wet through, and as tall as a house. */
  grown: boolean;
  /** The page the script lies open at. */
  page: number;
  /** The places she has stepped into: each is a surprise only once. */
  been: Drop[];
  won: boolean;
}

export interface Result {
  state: TheatreState;
  say: string | null;
  fx?: Effect;
}

export const THING_NAMES: Record<Thing, string> = {
  sandbag: 'empty sandbag',
  acorns: 'handful of acorns',
  wheel: 'small grooved wheel',
  brush: 'brush, wet with brass paint',
  silk: 'length of blue silk',
  jar: 'cold cream jar',
  mirror: 'mirror on a stand',
  oar: 'oar',
  pot: 'pot of folded paper',
  scissors: 'scissors',
  'anchor-heart': 'wooden heart with an anchor',
  'lamp-heart': 'wooden heart with a lamp',
  snow: 'paper snow',
};

export function thingName(s: TheatreState, t: Thing): string {
  if (t === 'sandbag' && has(s, 'sand')) return 'full sandbag';
  if (t === 'jar' && has(s, 'fireflies')) return 'jar of fireflies';
  return THING_NAMES[t];
}

export function newTheatre(): TheatreState {
  return { version: THEATRE_VERSION, room: 'seats', drop: 'harbor', weather: 'calm', night: false, trapOpen: false, bag: [], at: {}, flags: [], mirror: 0, grown: false, page: 0, been: [], won: false };
}

export const has = (s: TheatreState, f: Flag): boolean => s.flags.includes(f);
export const where = (s: TheatreState, t: Thing): Place => s.at[t] ?? 'start';
export const onMark = (s: TheatreState, m: Mark): Thing | undefined => (['pot', 'mirror'] as Thing[]).find((t) => where(s, t) === m);
export const lampLit = (s: TheatreState): boolean => where(s, 'jar') === 'lens';
/** The lighthouse is shining across the stage. It only shows in the dark. */
export const beam = (s: TheatreState): boolean => s.drop === 'harbor' && s.night && lampLit(s);
/** The light goes out over the footlights and finds the box. */
export const boxLit = (s: TheatreState): boolean => beam(s) && where(s, 'mirror') === 'C' && s.mirror === 2;
const reach = (s: TheatreState, m: Mark): boolean => where(s, 'pot') === m && s.grown;

const WAYS: Record<RoomId, RoomId[]> = { seats: ['stage'], wings: ['stage', 'dressing', 'below'], stage: ['seats', 'wings'], dressing: ['wings'], below: ['wings'] };
export const waysFrom = (r: RoomId): RoomId[] => WAYS[r];

const flag = (s: TheatreState, ...fs: Flag[]): TheatreState => ({ ...s, flags: [...s.flags, ...fs.filter((f) => !s.flags.includes(f))] });
const take = (s: TheatreState, t: Thing): TheatreState => ({ ...s, at: { ...s.at, [t]: 'bag' }, bag: s.bag.includes(t) ? s.bag : [...s.bag, t] });
const place = (s: TheatreState, t: Thing, p: Place): TheatreState => ({ ...s, at: { ...s.at, [t]: p }, bag: s.bag.filter((x) => x !== t) });
const no = (s: TheatreState, say: string | null): Result => ({ state: s, say, fx: 'no' });
/** There is nothing here, or nothing comes of it: the picture gives a small shake. */
const empty = (s: TheatreState, say: string): Result => ({ state: s, say, fx: 'empty' });
const ok = (state: TheatreState, say: string | null, fx?: Effect): Result => ({ state, say, fx });

/** What happens by itself, once something has changed. */
function settle(before: TheatreState, res: Result): Result {
  let { state: s, say, fx } = res;
  if (s === before) return res;
  const more: string[] = [];
  if (s.drop === 'forest' && s.weather === 'wind' && !has(s, 'acorns-down')) {
    s = flag(s, 'acorns-down');
    more.push('Out among the painted trees something patters down, small and hard, like the first drops of rain.');
  }
  if (s.drop === 'roofs' && s.weather === 'rain' && !has(s, 'fire-out')) {
    s = flag(s, 'fire-out');
    more.push('Something on the roofs hisses, and goes out.');
  }
  if (MARKS.includes(where(s, 'pot') as Mark)) {
    if (s.weather === 'rain' && !s.grown) {
      s = { ...s, grown: true };
      more.push('On the stage the paper drinks, and unfolds, and unfolds. A green paper vine goes up past the lights, stiff as a ladder.');
    } else if (s.weather === 'wind' && s.grown) {
      s = { ...s, grown: false };
      more.push('On the stage the vine rattles in the wind, dries, and folds itself neatly back down into its pot.');
    }
  }
  if (s.trapOpen) {
    const there = onMark(s, 'C');
    if (there) {
      s = place(s, there, 'fallen');
      if (there === 'pot') s = { ...s, grown: false };
      more.push(`The ${THING_NAMES[there]} drops straight through the trapdoor and out of sight.`);
    }
    if (where(s, 'lamp-heart') === 'trap') {
      s = place(s, 'lamp-heart', 'fallen');
      more.push('Something small and wooden tumbles out of the dark and lands in the heap.');
    }
  }
  if (!s.won && s.room === 'stage' && lastAct(s)) {
    s = { ...s, won: true };
    say = 'No harbor, no forest, no rooftops. Only bare boards, a blue light, and the snow coming down. For once there is nowhere else that either of them has to be. He holds out his hand.';
    fx = 'won';
    return { state: s, say, fx };
  }
  return { state: s, say: [say, ...more].filter(Boolean).join(' ') || null, fx };
}

/** Everything the last act needs. */
export const lastAct = (s: TheatreState): boolean => s.drop === 'none' && s.night && s.weather === 'snow' && has(s, 'he-free') && has(s, 'she-free');

/** Plays one move. A move that cannot be made from here changes nothing. */
export function play(s: TheatreState, m: Move): Result {
  if (s.won) return { state: s, say: null };
  return settle(s, apply(s, m));
}

const ARRIVE: Record<Drop, string> = {
  none: 'The bare stage: brick, boards, and three crosses of tape.',
  harbor: 'You step over the footlights. The paint goes on, and on, and turns into air. It smells of salt.',
  forest: 'You step out between two painted trees, and then there are more trees behind them.',
  roofs: 'You step out onto slates. Far below, where the orchestra should be, a street lamp is burning.',
};

function apply(s: TheatreState, m: Move): Result {
  switch (m.type) {
    case 'go':
      if (!WAYS[s.room].includes(m.to)) return { state: s, say: null };
      if (m.to !== 'stage' || s.been.includes(s.drop)) return ok({ ...s, room: m.to }, null);
      return ok({ ...s, room: m.to, been: [...s.been, s.drop] }, ARRIVE[s.drop]);
    case 'join':
      return join(s, m.a, m.b);
    case 'use':
      if (m.item && !s.bag.includes(m.item)) return { state: s, say: null };
      return use(s, m.spot, m.item);
  }
}

function join(s: TheatreState, a: Thing, b: Thing): Result {
  if (!s.bag.includes(a) || !s.bag.includes(b) || a === b) return { state: s, say: null };
  const pair = [a, b].sort().join('+');
  const lines: Record<string, string> = {
    'anchor-heart+lamp-heart': 'You hold them side by side. They were cut from one piece of wood: the grain runs straight across from one to the other.',
    'acorns+sandbag': 'A bag of acorns would weigh next to nothing.',
    'brush+mirror': 'You would rather be able to see in it.',
    'scissors+silk': 'It is the only piece there is. You put the scissors away.',
    'pot+scissors': 'One snip, and the whole thing would come apart in your hands.',
    'pot+silk': 'Dry silk on dry paper. They rustle at each other.',
    'jar+mirror': 'For a moment there are twice as many jars.',
  };
  return no(s, lines[pair] ?? null);
}

/** Which room a spot is in, and which backdrop has to be down for it to be there. */
const ON_STAGE: Partial<Record<Spot, Drop | 'any'>> = {
  'mark-L': 'any', 'mark-C': 'any', 'mark-R': 'any', company: 'any', 'back-wall': 'none',
  beach: 'harbor', sailor: 'harbor', oar: 'harbor', lighthouse: 'harbor', door: 'harbor', wheel: 'harbor', lens: 'harbor', sea: 'harbor',
  nest: 'forest', trees: 'forest', acorns: 'forest', ferns: 'forest', stump: 'forest',
  chimney: 'roofs', window: 'roofs', lady: 'roofs', sky: 'roofs',
};
const ROOM_OF: Partial<Record<Spot, RoomId>> = {
  box: 'seats', rows: 'seats', chandelier: 'seats',
  'rope-harbor': 'wings', 'rope-forest': 'wings', 'rope-roofs': 'wings', ropes: 'wings', machines: 'wings', wind: 'wings', rain: 'wings', snow: 'wings', 'arc-lamp': 'wings', script: 'wings', pot: 'wings', 'stage-door': 'wings',
  trunk: 'dressing', table: 'dressing', jar: 'dressing', mirror: 'dressing', globe: 'dressing', costumes: 'dressing',
  'trap-bolt': 'below', heap: 'below', fallen: 'below', brush: 'below', paints: 'below',
};

export const PAGES = [
  '“Act One. A harbor, at night. He waits by his boat. She has lit the lamp for him; but its light goes past him, out over the edge of the stage, and finds the one person sitting up there in the dark.”',
  '“Act Two. A forest, in a wind. Acorns fall like rain.” Somebody has underlined the last three words. “Then night, and no wind at all, and the ferns are full of little lights.”',
  '“Act Three. The rooftops, in the rain. One by one the fires go out. She is at her window. ‘I would climb down,’ she says, ‘if there were anybody to climb down to.’”',
  '“The Last Act.” The rest of the page is empty. In pencil, very small: “I have written them three places, and they are never in the same one. Perhaps it is the places that are wrong.” And under that, crossed out and written again: “Night. And let it snow.”',
];

function use(s: TheatreState, spot: Spot, item?: Thing): Result {
  const drop = ON_STAGE[spot];
  if (drop ? s.room !== 'stage' || (drop !== 'any' && drop !== s.drop) : ROOM_OF[spot] !== s.room) return { state: s, say: null };
  switch (spot) {
    // ---- The seats ----
    case 'rows':
      return no(s, 'Rows of red velvet. One seat is still warm: yours. You only closed your eyes for a moment, and they have locked up without you.');
    case 'chandelier':
      return no(s, 'Dusty glass, and no light in it.');
    case 'box':
      if (where(s, 'anchor-heart') !== 'start') return empty(s, 'The best seats in the house, and nobody in them now.');
      if (!boxLit(s)) return no(s, beam(s) ? 'The little box beside the stage is black as a cupboard. The lighthouse beam goes everywhere but here.' : 'A little box beside the stage, the best seats in the house. It is so dark in there that you cannot see the chairs.');
      return ok(take(s, 'anchor-heart'), 'In the light from the stage you can see right into the box. In the front seat, as if it had come to watch, sits a small wooden heart with an anchor carved on it.');

    // ---- The wings ----
    case 'ropes':
      return no(s, 'Three ropes, each with a picture on its tag: an anchor, a leaf, a chimney. They run up into the dark over the stage.');
    case 'rope-harbor':
      return item ? other(s, item, 'the rope') : pull(s, 'harbor');
    case 'rope-forest':
      if (has(s, 'forest-rope')) return item ? other(s, item, 'the rope') : pull(s, 'forest');
      if (item === 'sandbag') return has(s, 'sand') ? ok(flag(place(s, 'sandbag', 'gone'), 'forest-rope'), 'You hook the full bag onto the rope with the leaf. Something heavy creaks, high up. Now it balances.') : no(s, 'You hook it back on. An empty bag balances nothing. You take it off again.');
      if (item) return other(s, item, 'the rope');
      if (where(s, 'sandbag') === 'start') return ok(take(s, 'sandbag'), 'You pull, and the rope runs loose through your hands. The sandbag that should balance it hangs as flat as a sock: its sand ran out years ago. You unhook it.');
      return no(s, 'You pull, and the rope runs loose through your hands. There is nothing on the hook to balance it.');
    case 'rope-roofs':
      if (has(s, 'roofs-rope')) return item ? other(s, item, 'the rope') : pull(s, 'roofs');
      if (item === 'wheel') return ok(flag(place(s, 'wheel', 'gone'), 'roofs-rope'), 'The little wheel slips onto the bare pin, and the rope drops into its groove. It runs like water.');
      if (item) return other(s, item, 'the rope');
      return no(s, 'You haul on it with both hands. It does not move. Where the other two ropes run over a small grooved wheel, this one lies jammed across a bare pin.');
    case 'machines':
      return no(s, 'The weather: a big canvas drum for wind, a long wooden drum for rain, and a slatted cradle hung over the stage for snow. One crank works whichever one you choose.');
    case 'wind':
      if (item) return other(s, item, 'the wind machine');
      return weather(s, 'wind', 'You set the canvas drum turning. It sighs, then moans, and out on the stage the wind gets up.');
    case 'rain':
      if (!has(s, 'rain-drum')) {
        if (item === 'acorns') return ok(flag(place(s, 'acorns', 'gone'), 'rain-drum'), 'You tip the acorns into the drum and shut the flap. You turn it once, to hear: rain, on a roof, in the dark.');
        if (item === 'sandbag') return no(s, has(s, 'sand') ? 'You try a pinch of sand. It only whispers. Whatever went in here was harder than that, and bigger.' : 'It is empty too.');
        if (item) return other(s, item, 'the rain drum');
        return no(s, 'You turn the long drum. Nothing. There is a little flap in its side, and inside, rows of wooden pegs with nothing to fall through them.');
      }
      if (item) return other(s, item, 'the rain drum');
      return weather(s, 'rain', 'You set the long drum rolling. The acorns tumble from peg to peg, and out on the stage it begins to rain.');
    case 'snow':
      if (!has(s, 'snow-cradle')) {
        if (item === 'snow') return ok(flag(place(s, 'snow', 'gone'), 'snow-cradle'), 'You heap the paper into the cradle. Two flakes get away, and turn over and over, all the way down.');
        if (item === 'acorns') return no(s, 'Those would fall straight on somebody’s head.');
        if (item) return other(s, item, 'the snow cradle');
        return no(s, 'You rock the cradle. A single scrap of white paper flutters out, with half a word on it. It is empty.');
      }
      if (item) return other(s, item, 'the snow cradle');
      return weather(s, 'snow', 'You set the cradle rocking, and out on the stage it begins to snow, quite silently.');
    case 'arc-lamp':
      if (s.night) {
        if (item) return other(s, item, 'the lamp');
        return ok({ ...take(s, 'silk'), night: false }, 'You slip the blue silk off the lamp. Out on the stage it is day.', 'change');
      }
      if (item === 'silk') return ok({ ...place(s, 'silk', 'gone'), night: true }, 'You hang the blue silk over the lamp. Out on the stage, night falls.', 'change');
      if (item === 'jar') return no(s, has(s, 'fireflies') ? 'They are shy of it. This lamp is much too bright for them.' : 'Nothing to catch here.');
      if (item) return other(s, item, 'the lamp');
      return no(s, 'A big arc lamp on a stand. It is all the daylight the stage has. There is an empty frame in front of the glass, to hang a color in.');
    case 'script':
      return script(s, item);
    case 'pot':
      if (where(s, 'pot') !== 'start') return empty(s, 'An empty stool, with a ring in the dust.');
      if (item) return other(s, item, 'the pot');
      return ok(take(s, 'pot'), 'A flower pot with a wad of green paper in it, folded small as a letter. Blotting paper, by the feel of it: it clings to your damp fingers, and the corner you touched uncurls. The tag says: “ONE VINE. KEEP DRY.”');
    case 'stage-door':
      if (item) return no(s, 'There is no keyhole, and nothing to pry at.');
      return no(s, 'The way out to the street. There is no keyhole. Over the door are four small lamps: ACT ONE, ACT TWO, ACT THREE and THE LAST ACT. Three are burning. A card says: “This door opens when the play is over.”');

    // ---- The dressing room ----
    case 'trunk':
      if (where(s, 'silk') !== 'start') return empty(s, 'A costume trunk. Mothballs, a crown, one boot.');
      if (item) return other(s, item, 'the trunk');
      return ok(take(s, 'silk'), 'Under a crown and one boot lies a long piece of blue silk. Hold it up to your eyes, and the whole room goes to moonlight.');
    case 'table':
      return no(s, 'A dressing table: grease paint, a jar of cold cream, a small mirror on a stand, and a snow globe.');
    case 'jar':
      if (where(s, 'jar') !== 'start') return { state: s, say: null };
      return ok(take(s, 'jar'), 'A cold cream jar, with a lid that screws. Scraped clean. Somebody has punched tiny holes in the lid, as if whatever they kept in it had to breathe.');
    case 'mirror':
      if (where(s, 'mirror') !== 'start') return { state: s, say: null };
      return ok(take(s, 'mirror'), 'A round mirror on a brass stand. It swivels.');
    case 'globe':
      return no(s, 'You shake it. Two tiny figures on a bare wooden floor, hand in hand. There is no house in there, no tree, nothing at all but blue glass and the snow coming down.');
    case 'costumes':
      return no(s, 'A sailor’s coat and a lamplighter’s cape, on two hooks at the two far ends of the rail. The sleeves have been pinned so that they point at each other.');

    // ---- Under the stage ----
    case 'trap-bolt':
      if (item) return other(s, item, 'the wheel');
      return s.trapOpen ? ok({ ...s, trapOpen: false }, 'You wind the wheel back. The trapdoor swings up and shuts, and the square of light goes out.') : ok({ ...s, trapOpen: true }, `You wind the wheel, and the trapdoor in the middle of the stage falls open over your head. ${UNDER[s.drop]}`);
    case 'heap':
      if (!s.trapOpen) return no(s, 'An old mattress, right under the trapdoor. There is a heap on it: beach sand, dead leaves, and soot. You wonder how all three of those got into a cellar.');
      return no(s, `The mattress, right under the open trap. ${UNDER[s.drop]}`);
    case 'fallen': {
      const t = (['lamp-heart', 'mirror', 'pot'] as Thing[]).find((x) => where(s, x) === 'fallen');
      if (!t) return { state: s, say: null };
      return ok(take(s, t), t === 'lamp-heart' ? 'You fish it out of the soot and wipe it on your sleeve: a small wooden heart, with a lamp carved on it.' : `You lift the ${THING_NAMES[t]} out of the heap and dust it off.`);
    }
    case 'brush':
      if (where(s, 'brush') !== 'start') return empty(s, 'Pots of paint. Only the brass was still wet.');
      if (item) return other(s, item, 'the paint pots');
      return ok(take(s, 'brush'), 'The scene painter’s corner. Every pot has dried out but one: a bright, brassy yellow, with a brush standing in it. You take the brush.');
    case 'paints':
      return no(s, 'A card on the wall, in the scene painter’s hand: “If it is painted, it is there. If it is not painted, it is not. Do not blame me, blame the theatre.”');

    // ---- The stage ----
    case 'mark-L':
    case 'mark-C':
    case 'mark-R':
      return mark(s, spot.at(-1) as Mark, item);
    case 'company':
      return company(s, item);
    case 'back-wall':
      return no(s, 'The brick back wall of the theatre. With nothing hung in front of it, this is nowhere in particular.');
    case 'beach':
      if (item === 'sandbag') return has(s, 'sand') ? no(s, 'It is full.') : ok(flag(s, 'sand'), 'You kneel down and fill the bag, handful by handful. It is real sand, cold and damp. It should not be. It is a painting.');
      if (item) return other(s, item, 'the sand');
      return no(s, 'You scoop up a handful. You hold it out past the footlights, and it is still sand. You could carry off as much of this beach as you had something to put it in.');
    case 'sea':
      return no(s, item ? `You think about throwing the ${THING_NAMES[item]} in, and do not.` : s.night ? 'The sea is black, and breathes.' : 'The sea goes out much farther than the back wall of the theatre.');
    case 'oar':
      if (where(s, 'oar') !== 'start') return { state: s, say: null };
      return ok(take(s, 'oar'), 'You pull the oar out of the sand. It is longer than you are.');
    case 'sailor':
      return sailor(s, item);
    case 'lighthouse':
      return no(s, has(s, 'handle') ? (lampLit(s) ? (s.night ? 'The lamp at the top swings its beam slowly across the stage.' : 'The lamp is lit, for all you can see of it by day.') : 'Through the open door you can see all the way up to the lamp. It is empty.') : 'A lighthouse, at the foot of the rocks. Its lamp is dark.');
    case 'door':
      if (has(s, 'handle')) return no(s, 'The door stands open. The brass paint on the handle is still wet.');
      if (item === 'brush') return ok(flag(place(s, 'brush', 'gone'), 'handle'), 'You paint a small round handle, with a dab of white for the shine. Then you take hold of it, since there it is, and turn it. The door opens.');
      if (item === 'oar') return no(s, 'You lean on the oar. It slides about on the paint.');
      if (item) return other(s, item, 'the door');
      return no(s, 'A fine green door, with hinges and a letterbox. It will not open: there is nothing to open it by. Whoever painted it forgot the handle.');
    case 'wheel':
      if (!has(s, 'handle') || where(s, 'wheel') !== 'start') return { state: s, say: null };
      return ok(take(s, 'wheel'), 'A small brass wheel with a groove round its rim, hung on a nail inside the door. It looks like something from a pulley.');
    case 'lens':
      if (!has(s, 'handle')) return { state: s, say: null };
      if (lampLit(s)) return item ? other(s, item, 'the lamp') : ok(take(s, 'jar'), 'You take the jar of fireflies back out of the lamp.');
      if (item === 'jar') return has(s, 'fireflies') ? ok(place(s, 'jar', 'lens'), `You set the jar behind the great glass lens. ${s.night ? 'The little lights swell, and run together, and a long white beam swings out across the stage.' : 'The little lights swell in the glass. By day you can hardly see it.'}`, 'change') : no(s, 'An empty jar gives no light.');
      if (item === 'silk') return no(s, 'It would make a blue lamp, if there were a lamp.');
      if (item) return other(s, item, 'the lamp');
      return no(s, 'A great glass lens, and behind it an empty bracket, where a light should stand. It is not a big one. The lens does all the work.');
    case 'nest':
      if (where(s, 'scissors') !== 'start') return empty(s, 'A magpie’s nest, with nothing in it now but a button.');
      if (reach(s, 'L')) return item ? other(s, item, 'the nest') : ok(take(s, 'scissors'), 'You climb the paper vine, which creaks, up to the magpie’s nest. A button, a thimble, and a pair of silver scissors. You take the scissors and leave the rest.');
      if (item === 'oar') return no(s, 'Even with the oar you are a whole ladder short.');
      if (item) return other(s, item, 'the nest');
      return no(s, 'A magpie’s nest, high up in the tree on the left. Something silver is shining in it. The trunk is as smooth as a pillar.');
    case 'trees':
      return no(s, item === 'scissors' ? 'You would be here all year.' : s.weather === 'wind' ? 'The whole wood is roaring.' : 'Oak trees. Each time you look there are more of them. The branches are heavy with acorns, far out of reach.');
    case 'acorns':
      if (!has(s, 'acorns-down') || where(s, 'acorns') !== 'start') return { state: s, say: null };
      return ok(take(s, 'acorns'), 'You gather up a double handful of acorns. They rattle in your pocket.');
    case 'ferns':
      if (!s.night) return no(s, 'Deep ferns. Far in, where it is darkest, something tiny lights up, and goes out again. It is waiting for something: the dark, perhaps.');
      if (s.weather !== 'calm') return no(s, 'Far down among the ferns a few small lights are hiding. They will not come out in this weather.');
      if (item === 'jar' && !has(s, 'fireflies')) return ok(flag(s, 'fireflies'), 'You hold the open jar still among the ferns, and wait. One comes, then five, then more than you can count. You put the lid on, gently. They do not seem to mind.');
      if (has(s, 'fireflies')) return no(s, 'There are just as many as before.');
      if (item) return other(s, item, 'the fireflies');
      return no(s, 'The ferns are full of fireflies. They drift through your fingers, and are gone before you can close your hand.');
    case 'stump':
      return no(s, s.trapOpen ? 'A hollow stump, in the middle of the clearing. It has no bottom: you can see right down into the cellar of the theatre.' : 'A hollow stump, in the middle of the clearing. The hollow is oddly square, and full of dead leaves.');
    case 'chimney':
      return chimney(s, item);
    case 'window':
    case 'lady':
      return lady(s, item);
    case 'sky':
      return no(s, s.night ? 'More stars than there is canvas.' : 'Chimney after chimney, all the way to the edge of the world. Every one is painted with the same thumb of smoke.');
  }
}

const UNDER: Record<Drop, string> = {
  none: 'You can see the ropes and the dark, a long way up.',
  harbor: 'A trickle of sand runs down, and you can hear the sea.',
  forest: 'Dead leaves come spinning down.',
  roofs: 'A puff of soot comes down, as if from a chimney.',
};
const DOWN: Record<Exclude<Drop, 'none'>, string> = { harbor: 'the harbor', forest: 'the forest', roofs: 'the rooftops' };

function pull(s: TheatreState, d: Exclude<Drop, 'none'>): Result {
  const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const verb = (x: Drop, one: string, many: string) => (x === 'roofs' ? many : one);
  if (s.drop === d) return ok({ ...s, drop: 'none' }, `You haul on the rope, and ${DOWN[d]} ${verb(d, 'rolls', 'roll')} up into the dark. Behind there is only a brick wall.`, 'change');
  const falls = `${DOWN[d]} ${verb(d, 'comes', 'come')} down over the stage.`;
  return ok({ ...s, drop: d }, `You let the rope run. ${s.drop === 'none' ? capital(falls) : `${capital(DOWN[s.drop])} ${verb(s.drop, 'goes', 'go')} up, and ${falls}`}`, 'change');
}

function weather(s: TheatreState, w: Weather, say: string): Result {
  if (s.weather === w) return ok({ ...s, weather: 'calm' }, 'You let the crank go. Out on the stage the weather stops.', 'change');
  return ok({ ...s, weather: w }, say, 'change');
}

function script(s: TheatreState, item?: Thing): Result {
  if (item === 'scissors') {
    if (has(s, 'cut')) return no(s, 'You leave the last page as it is. Nobody has written anything wrong on it yet.');
    return ok({ ...flag(take(s, 'snow'), 'cut'), page: 3 }, 'Three acts of keeping two people apart. You cut them up, very small, and it feels wonderful. You have your arms full of paper snow. Only the last page is left, the empty one.');
  }
  if (item === 'brush') return no(s, 'You hold the brush over the last page. No. It wants to be played, not written.');
  if (item) return other(s, item, 'the script');
  if (has(s, 'cut')) return no(s, PAGES[3] ?? null);
  // Reading turns the page.
  return { state: { ...s, page: (s.page + 1) % 4 }, say: PAGES[s.page] ?? null };
}

const MARK_NAMES: Record<Mark, string> = { L: 'on the left', C: 'in the middle', R: 'on the right' };
const MIRROR_SAYS = ['The mirror is turned up the stage, toward the scenery.', 'The mirror is tipped back, toward the dark above the stage.', 'The mirror is turned out over the footlights, toward the seats.'];

function mark(s: TheatreState, m: Mark, item?: Thing): Result {
  const there = onMark(s, m);
  // Sand is sand, whichever bit of the beach she kneels on.
  if (item === 'sandbag' && s.drop === 'harbor' && !there) return use(s, 'beach', item);
  if (item === 'pot' || item === 'mirror') {
    if (there) return no(s, 'There is something standing on that cross already.');
    const next = place(s, item, m);
    if (m === 'C' && s.trapOpen) return ok(next, null);
    if (item === 'mirror') return ok(next, `You stand the mirror on the cross ${MARK_NAMES[m]}. ${mirrorSees(next)}`);
    return ok(next, `You stand the pot on the cross ${MARK_NAMES[m]}.`);
  }
  if (item && !there) return no(s, m === 'C' && s.trapOpen ? 'Not down there.' : 'You might want that. You keep it.');
  if (there === 'mirror' && !item) {
    // Turned all the way round, it comes back up into her hands.
    if (s.mirror === 2 && !boxLit(s)) return ok({ ...take(s, 'mirror'), mirror: 0 }, 'You pick the mirror up again.');
    if (s.mirror === 2) return ok({ ...take(s, 'mirror'), mirror: 0 }, 'You pick the mirror up, and the light goes out of the seats.');
    const next = { ...s, mirror: (s.mirror + 1) as 1 | 2 };
    return ok(next, mirrorSees(next));
  }
  if (there === 'pot' && !item) {
    if (s.grown) return no(s, 'A paper vine, stiff with rain, taller than the scenery. You could climb it, but you could never carry it.');
    return ok(take(s, 'pot'), 'You pick the pot up again.');
  }
  if (there) return other(s, item as Thing, there === 'pot' ? 'the vine' : 'the mirror');
  if (m === 'C') return no(s, s.trapOpen ? 'The trapdoor is open. There is nothing here to stand on.' : 'A cross of white tape. The boards round it are cut in a neat square, and sound hollow.');
  return no(s, `A cross of white tape on the boards, ${MARK_NAMES[m]}. It is there whatever the place. Something is meant to stand on it.`);
}

function mirrorSees(s: TheatreState): string {
  const on = MIRROR_SAYS[s.mirror] ?? '';
  if (!beam(s) || where(s, 'mirror') !== 'C') return on;
  return [`${on} The beam strikes it, and goes back to the lighthouse.`, `${on} The beam strikes it, and goes up among the ropes.`, `${on} The beam strikes it, and leaps out of the harbor altogether, over the empty rows. Something up there in the dark is lit.`][s.mirror] ?? on;
}

function sailor(s: TheatreState, item?: Thing): Result {
  if (has(s, 'he-free')) return { state: s, say: null };
  if (!has(s, 'he-heart')) {
    if (item === 'lamp-heart') return ok(flag(place(s, 'lamp-heart', 'gone'), 'he-heart'), 'It drops into place as if it had always been there. He lifts his head. His eyes are painted on, but they find the lighthouse, and then, slowly, they find you. He pulls against his strings.');
    if (item === 'anchor-heart') return no(s, 'It almost goes in, and slides out again. It is not his. He looks at the anchor as if he had given it to somebody.');
    if (item === 'scissors') return no(s, 'If you cut the strings now he would go down like washing. There is nothing inside him to hold him up.');
    if (item) return other(s, item, 'the sailor');
    return no(s, 'A wooden sailor, as big as you are, sitting by his boat. Strings go up from his hands into the sky, as if he were part of the scenery. There is a hollow in his chest, the shape of a heart, and at the bottom of it someone has carved a small lamp.');
  }
  if (item === 'scissors') return ok(flag(s, 'he-free'), 'Snip, snip. The strings fly up into the sky. He sways, and does not fall. Then he walks down the beach and takes his place on the boards beside you. He is not part of the harbor any more.');
  if (item) return other(s, item, 'the sailor');
  return no(s, 'He is wide awake. He pulls at his strings, and they pull him back.');
}

function lady(s: TheatreState, item?: Thing): Result {
  if (has(s, 'she-free')) return empty(s, 'An empty window, with the curtain blowing.');
  if (!reach(s, 'R')) return no(s, item === 'oar' ? 'You could knock on the sill with the oar. You could not climb it.' : 'High up on the right, at an attic window, sits a wooden woman in a lamplighter’s cape. Strings go up from her hands into the sky. You cannot reach her from here.');
  if (!has(s, 'she-heart')) {
    if (item === 'anchor-heart') return ok(flag(place(s, 'anchor-heart', 'gone'), 'she-heart'), 'It fits without a sound. Her hand closes on the sill. She leans out as far as her strings will let her, and looks down over the roofs for someone.');
    if (item === 'lamp-heart') return no(s, 'It does not fit her. She folds your fingers closed round it, stiffly, as if to say: not me. Him.');
    if (item === 'scissors') return no(s, 'If you cut the strings now she would fold up on the sill. There is nothing inside her to hold her up.');
    if (item) return other(s, item, 'the lamplighter');
    return no(s, 'You climb the vine to her window. She has a hollow in her chest, the shape of a heart, and at the bottom of it someone has carved a small anchor.');
  }
  if (item === 'scissors') {
    if (!has(s, 'he-free')) return no(s, 'She puts her hand over the scissors, and looks down at the empty roof. There is nobody to climb down to.');
    return ok(flag(s, 'she-free'), 'Snip, snip. She is over the sill before the strings have finished falling. She comes down the vine hand under hand, and then she is standing on the boards, and so is he, and neither of them knows what comes next. It was never written.');
  }
  if (item) return other(s, item, 'the lamplighter');
  return no(s, has(s, 'he-free') ? 'She has seen him, standing down there on the roof. She pulls so hard that the strings hum.' : 'She is wide awake, and looking for somebody on the empty roofs.');
}

function chimney(s: TheatreState, item?: Thing): Result {
  const there = onMark(s, 'C');
  if (there) return mark(s, 'C', item);
  const heart = where(s, 'lamp-heart');
  if (!has(s, 'fire-out')) return no(s, item === 'oar' ? 'You reach toward it with the oar. The varnish begins to blister, and you snatch it back.' : 'A fat brick chimney, in the middle of the roof, pouring out hot smoke. You cannot get near enough to look in.');
  if (heart === 'start') {
    if (item === 'oar') {
      if (s.trapOpen) return ok(place(s, 'lamp-heart', 'fallen'), 'You shove the oar down the chimney. The thing in there comes loose, and falls, and falls, much farther than this house is high. Then, a long way below, something lands on something soft.');
      return ok(place(s, 'lamp-heart', 'trap'), 'You shove the oar down the chimney. The thing in there comes loose, drops, and stops with a clunk, just out of reach. It has landed on a wooden floor. There should not be a floor there.');
    }
    if (item) return other(s, item, 'the chimney');
    return no(s, 'The fire is out, and the bricks are wet. Something is wedged in the flue, farther down than your arm will go. Something small and wooden.');
  }
  if (heart === 'trap') return no(s, 'It is lying down there on a square of boards, out of reach. The boards look just like the ones you are standing on.');
  return empty(s, item === 'oar' ? 'There is nothing left in there but soot.' : s.trapOpen ? 'You look down the chimney, straight into the cellar of the theatre.' : 'An empty chimney, with a wooden bottom.');
}

function company(s: TheatreState, item?: Thing): Result {
  if (!has(s, 'he-free')) return { state: s, say: null };
  if (has(s, 'she-free')) {
    if (item) return no(s, 'They have all they need. Almost.');
    if (s.drop !== 'none') return no(s, 'They stand side by side and look about them. He glances at the scenery the way you would look at a clock.');
    if (!s.night || s.weather !== 'snow') return no(s, 'No scenery, nowhere to be. They stand on the bare boards and wait, like two people who have heard that there will be music.');
    return no(s, 'They are ready.');
  }
  if (item) return other(s, item, 'the sailor');
  const says: Record<Drop, string> = {
    none: 'He stands on the bare boards with his hands in his pockets, quite at home, looking for somebody who is not here.',
    harbor: 'He stands with his back to the sea.',
    forest: 'A sailor, in a forest. He looks up at the trees as if one of them might be a mast.',
    roofs: 'He is standing on the roof with his head tipped back, looking up at her window. He has forgotten you are here.',
  };
  return no(s, says[s.drop]);
}

/** An item tried on something it has nothing to do with. */
function other(s: TheatreState, item: Thing, on: string): Result {
  return empty(s, `You try the ${thingName(s, item)} on ${on}. Nothing comes of it.`);
}

// ---------------------------------------------------------------------------
// Hints. `nextStep` knows one sure way on from anywhere she can get to;
// tests/theatre.test.ts wanders at random and then follows it out.

export interface Step {
  key: string;
  /** A nudge, a fuller hint, and exactly what to do. */
  say: [string, string, string];
  move: Move;
}

/** How the stage has to be set for a step. */
interface Setting {
  drop?: Drop;
  weather?: Weather;
  night?: boolean;
}

export function nextStep(s: TheatreState): Step | null {
  if (s.won) return null;
  const use_ = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
  const towards = (room: RoomId): Move => ({ type: 'go', to: WAYS[s.room].includes(room) ? room : s.room === 'seats' || (s.room === 'wings' && room === 'seats') ? 'stage' : 'wings' });
  const inRoom = (room: RoomId, move: Move): Move => (s.room === room ? move : towards(room));
  /** First the stage is set, from the wings; then the move is made. */
  const step = (key: string, room: RoomId, move: Move, say: [string, string, string], set: Setting = {}): Step => {
    const rope: Record<Drop, Spot> = { harbor: 'rope-harbor', forest: 'rope-forest', roofs: 'rope-roofs', none: `rope-${s.drop}` as Spot };
    const machine: Record<Weather, Spot> = { wind: 'wind', rain: 'rain', snow: 'snow', calm: s.weather as Spot };
    let m: Move;
    if (set.drop !== undefined && set.drop !== s.drop) m = inRoom('wings', use_(rope[set.drop]));
    else if (set.night !== undefined && set.night !== s.night) m = set.night && where(s, 'silk') === 'start' ? inRoom('dressing', use_('trunk')) : inRoom('wings', use_('arc-lamp', set.night ? 'silk' : undefined));
    else if (set.weather !== undefined && set.weather !== s.weather) m = inRoom('wings', use_(machine[set.weather]));
    else m = inRoom(room, move);
    return { key, say, move: m };
  };

  // ---- The forest, the rain, and the rooftops ----
  if (!has(s, 'forest-rope')) {
    const say: [string, string, string] = ['In the wings, the rope with the leaf has nothing to balance it. What was in that bag, and where in this theatre is there plenty of it?', 'Walk onto the stage. The harbor is only paint until you step into it.', 'Take the flat sandbag off the rope with the leaf, fill it on the beach, and hang it back on the rope.'];
    if (where(s, 'sandbag') === 'start') return step('sand', 'wings', use_('rope-forest'), say);
    if (!has(s, 'sand')) return step('sand', 'stage', use_('beach', 'sandbag'), say, { drop: 'harbor' });
    return step('sand', 'wings', use_('rope-forest', 'sandbag'), say);
  }
  if (!has(s, 'rain-drum')) {
    const say: [string, string, string] = ['The rain machine is a drum with nothing in it to rattle. The script has something to say about rain.', '“Acorns fall like rain.” There are plenty, in the forest, on the trees. What would bring them down?', 'Lower the forest, turn the wind machine, and gather the acorns on the stage. Then put them into the long drum.'];
    if (where(s, 'acorns') === 'bag') return step('acorns', 'wings', use_('rain', 'acorns'), say);
    if (!has(s, 'acorns-down')) return step('acorns', 'wings', use_('wind'), say, { drop: 'forest', weather: 'wind' });
    return step('acorns', 'stage', use_('acorns'), say, { drop: 'forest' });
  }
  if (!has(s, 'handle')) {
    const say: [string, string, string] = ['The lighthouse door cannot be opened, because something about it was never painted.', 'It has no handle. Everything painted here is real, so give it one. The scene painter worked under the stage.', 'Take the wet brush from under the stage, and click the lighthouse door with it.'];
    if (where(s, 'brush') === 'start') return step('handle', 'below', use_('brush'), say);
    return step('handle', 'stage', use_('door', 'brush'), say, { drop: 'harbor' });
  }
  if (!has(s, 'roofs-rope')) {
    const say: [string, string, string] = ['The rope with the chimney is jammed. Look at what the other two run over.', 'It is missing its little grooved wheel. There is one hanging on a nail, behind a door you have opened.', 'Take the wheel from inside the lighthouse, and put it on the rope with the chimney.'];
    if (where(s, 'wheel') === 'start') return step('wheel', 'stage', use_('wheel'), say, { drop: 'harbor' });
    return step('wheel', 'wings', use_('rope-roofs', 'wheel'), say);
  }

  // ---- His heart ----
  const lampHeart = where(s, 'lamp-heart');
  if (!has(s, 'he-heart') && lampHeart !== 'bag') {
    const say: [string, string, string] = ['Something is stuck in the chimney on the rooftops, under all that smoke. Putting out a fire is the easy part.', 'Rain puts it out. Then whatever is in there has to go down, not up. And what is under the middle of the stage, whichever place is on it?', 'Make it rain on the rooftops. Open the trapdoor from under the stage, push the oar from the harbor down the chimney, and look in the heap on the mattress.'];
    if (lampHeart === 'fallen') return step('chimney', 'below', use_('fallen'), say);
    if (lampHeart === 'trap') return step('chimney', 'below', use_('trap-bolt'), say);
    if (where(s, 'oar') === 'start') return step('chimney', 'stage', use_('oar'), say, { drop: 'harbor' });
    if (!has(s, 'fire-out')) return step('chimney', 'wings', use_('rain'), say, { drop: 'roofs', weather: 'rain' });
    // Whatever stands in front of the chimney has to go first.
    const inFront = onMark(s, 'C');
    if (inFront === 'pot' && s.grown) return step('chimney', 'wings', use_('wind'), say, { weather: 'wind' });
    if (inFront) return step('chimney', 'stage', use_('mark-C'), say);
    return step('chimney', 'stage', use_('chimney', 'oar'), say, { drop: 'roofs' });
  }

  // ---- The scissors ----
  const pot = where(s, 'pot');
  /** Gets the vine standing tall on a cross, wherever it is now. */
  const vine = (m: Mark, key: string, say: [string, string, string]): Step | null => {
    if (pot === m) return s.grown ? null : step(key, 'wings', use_('rain'), say, { weather: 'rain' });
    if (pot === 'start') return step(key, 'wings', use_('pot'), say);
    if (pot === 'fallen') return step(key, 'below', use_('fallen'), say);
    if (pot === 'bag') {
      const there = onMark(s, m);
      return step(key, 'stage', there ? use_(`mark-${m}`) : use_(`mark-${m}`, 'pot'), say);
    }
    if (s.grown) return step(key, 'wings', use_('wind'), say, { weather: 'wind' });
    return step(key, 'stage', use_(`mark-${pot}` as Spot), say);
  };
  if (where(s, 'scissors') === 'start') {
    const say: [string, string, string] = ['There is something silver in the magpie’s nest, and the trunk is too smooth to climb. On the prop table there is something that must be kept dry. Why?', 'The paper vine grows when it is wet. The crosses on the stage are in the same place whatever the scenery, so think about which one is under the nest.', 'Stand the pot on the left-hand cross, turn the rain machine, and lower the forest. Then climb to the nest.'];
    return vine('L', 'nest', say) ?? step('nest', 'stage', use_('nest'), say, { drop: 'forest' });
  }

  // ---- He is cut loose ----
  if (!has(s, 'he-free')) {
    const say: [string, string, string] = ['The sailor in the harbor has a hollow in his chest. Look at what is carved in it.', 'He needs the heart with the lamp. Once he can hold himself up, he does not need his strings.', 'Give the sailor the heart with the lamp, then cut his strings with the scissors.'];
    return step('sailor', 'stage', has(s, 'he-heart') ? use_('sailor', 'scissors') : use_('sailor', 'lamp-heart'), say, { drop: 'harbor' });
  }

  // ---- Her heart ----
  if (!has(s, 'she-heart') && where(s, 'anchor-heart') !== 'bag') {
    if (!has(s, 'fireflies')) {
      const say: [string, string, string] = ['The lighthouse needs a light, and a small one will do. Something in this theatre glows, but only at night.', 'Night can be made in the wings, if you have something blue to hang over the lamp. Then look in the ferns in the forest, when the weather is still.', 'Hang the blue silk from the trunk over the arc lamp. Stop the weather, lower the forest, and hold the cold cream jar in the ferns on the right.'];
      if (where(s, 'jar') === 'start') return step('fireflies', 'dressing', use_('jar'), say);
      return step('fireflies', 'stage', use_('ferns', 'jar'), say, { drop: 'forest', night: true, weather: 'calm' });
    }
    const say: [string, string, string] = ['The script says whom the lighthouse’s light finds, in Act One. It is nobody on the stage.', 'The light goes out over the edge of the stage to somebody sitting in the dark. Something has to turn it that way. Where is the best seat in the house?', 'Put the jar of fireflies in the lighthouse lamp, at night. Stand the mirror on the middle cross, with the trapdoor shut, and click it until it faces the seats. Then go and look in the box beside the stage.'];
    if (!lampLit(s)) return step('beam', 'stage', use_('lens', 'jar'), say, { drop: 'harbor' });
    const mirror = where(s, 'mirror');
    if (mirror === 'start') return step('beam', 'dressing', use_('mirror'), say);
    if (mirror === 'fallen') return step('beam', 'below', use_('fallen'), say);
    if (mirror === 'bag') {
      if (s.trapOpen) return step('beam', 'below', use_('trap-bolt'), say);
      const there = onMark(s, 'C');
      if (there && s.grown) return step('beam', 'wings', use_('wind'), say, { weather: 'wind' });
      return step('beam', 'stage', there ? use_('mark-C') : use_('mark-C', 'mirror'), say);
    }
    if (mirror !== 'C' || s.mirror !== 2) return step('beam', 'stage', use_(`mark-${mirror}` as Spot), say);
    return step('beam', 'seats', use_('box'), say, { drop: 'harbor', night: true });
  }

  // ---- She is cut loose ----
  if (!has(s, 'she-free')) {
    const say: [string, string, string] = ['She is too high up to reach. You have climbed something in this theatre before.', 'The vine can be moved, once it is dry enough to fold. And she will only come down if there is somebody on that roof to come down to.', 'Dry the vine with the wind machine, stand the pot on the right-hand cross, and make it rain. Lower the rooftops, give her the heart with the anchor, and cut her strings.'];
    return vine('R', 'lady', say) ?? step('lady', 'stage', has(s, 'she-heart') ? use_('lady', 'scissors') : use_('lady', 'anchor-heart'), say, { drop: 'roofs' });
  }

  // ---- The last act ----
  const say: [string, string, string] = ['The last act was never written. But somebody has made a very small model of it, and left it on the dressing table.', 'In the snow globe there is no scenery at all: bare boards, blue light, falling snow. The snow machine wants paper, and you have never cared for the first three acts.', 'Cut up the script with the scissors and put the paper in the snow cradle. Pull up whichever place is down, so that the stage is bare, hang the blue silk on the lamp, start the snow, and walk onto the stage.'];
  if (!has(s, 'cut')) return step('snow', 'wings', use_('script', 'scissors'), say);
  if (!has(s, 'snow-cradle')) return step('snow', 'wings', use_('snow', 'snow'), say);
  return step('snow', 'stage', { type: 'go', to: 'stage' }, say, { drop: 'none', night: true, weather: 'snow' });
}
