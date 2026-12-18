// Room data model. A room is pure data: the generator produces it, the save
// stores it whole, and the game and the solver both play it through play.ts.
//
// Design rule: clicking everything gives the pieces, never the answer. Every
// code lock's answer passes through one deduction (count, legend or order).

export const GENERATOR_VERSION = 22;

/** What can be mixed on a palette of red, yellow and blue. Canvas codes are indices into this. */
export const PAINTS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const;
export type Paint = (typeof PAINTS)[number];

/**
 * The piano's white keys, left to right, from middle C up two octaves. A
 * piano code spells one key per character: 0-9, then a, b, c...
 */
export const PIANO_KEYS = 15;
export const pianoKeyChar = (i: number): string => i.toString(36);
export const pianoKeyOf = (ch: string): number => parseInt(ch, 36);
/** Note names of the white keys, from middle C. */
export const pianoNoteName = (i: number): string => 'CDEFGAB'[i % 7] as string;

export type AreaId = string;
export type LockId = string;
export type ObjectId = string;
export type ItemId = string;
export type ClueId = string;

export interface Area {
  id: AreaId;
  /** Position along the floor, left to right. */
  column: number;
  floor: number;
  name: string;
  /** The object id of the area's landmark, so areas are easy to tell apart. */
  landmark: ObjectId;
}

/**
 * walkway: a door in the side wall between areas on one floor.
 * hatch: an opening between floors, a trapdoor in the upper area's floor and
 * a hatch in the lower area's ceiling, with a ladder between them (fixed, or
 * one she has to bring).
 */
export type ConnectorKind = 'walkway' | 'hatch';

export interface Connector {
  id: string;
  kind: ConnectorKind;
  /** Walkways: `from` is the left area, `to` the right one. Hatches: `from` is the upper area, `to` the lower one. */
  from: AreaId;
  to: AreaId;
  lockId?: LockId;
  /** Hatches: the slot it opens at, the same in both areas. */
  slot?: number;
}

export type Guard =
  | { type: 'exit'; objectId: ObjectId }
  | { type: 'container'; objectId: ObjectId }
  | { type: 'connector'; connectorId: string }
  /**
   * Worked at a panel in one place, felt somewhere else: a fuse box that
   * brings the lights back on in a dark room (`areaId`), or valves that drain
   * a basin (`objectId`, opened like a container).
   */
  | { type: 'remote'; panelId: ObjectId; objectId?: ObjectId; areaId?: AreaId };

/** What an item lock looks like, and so what kind of item opens it. */
export type Fixture = 'keyhole' | 'padlock' | 'screws' | 'nails' | 'socket' | 'ladder' | 'gears' | 'fuse' | 'lens'
  /** A music box's empty winding hole: a little winding key turns it. */
  | 'winder'
  /** A wilted plant in dry soil: a watering can brings it back. */
  | 'water';

/** Opened by using one item on it: a key in a keyhole, a screwdriver on screws, a crowbar on nails. */
export interface ItemLock {
  id: LockId;
  kind: 'item';
  guard: Guard;
  itemId: ItemId;
  /** Gear trains: every one of these has to be fitted before it turns (itemId is the first). */
  itemIds?: ItemId[];
  fixture: Fixture;
  /** Keyholes and padlocks: the shape engraved on the lock plate, matching the key's bow. */
  emblem?: Emblem;
}

/** Shapes on key bows and lock plates. Matching them is the puzzle; nothing is labelled. */
export type Emblem = 'star' | 'heart' | 'diamond' | 'ring' | 'triangle' | 'cross';

/** Small pictures on keypad buttons and in paintings, for picture codes. */
export type Motif = 'sun' | 'moon' | 'boat' | 'tree' | 'house' | 'bird' | 'fish' | 'flower';

/** Colors used by count puzzles. Each also has a shape, so color is never the only cue. */
export type PropColor = 'red' | 'blue' | 'green' | 'yellow';

/**
 * How the code is worked out. Nothing ever says how: the room shows things,
 * and she has to connect them.
 * - count: keypad buttons are colored; count the props of each color in the lock's area.
 * - picture: keypad buttons carry small pictures; paintings and cards around the
 *   house show those pictures, each with a small number in the corner.
 * - clock: the keypad has a small clock engraved on it; one clock has stopped at a time.
 */
export type CodeScheme =
  /**
   * From v20 several kinds of lock need an order as well (`orderId`): their
   * parts go by the order of the colors on a string of flags somewhere in the
   * house, and the lock itself shows no colors.
   */
  | { type: 'count'; colors: PropColor[]; areaId: AreaId; orderId?: ClueId }
  /** Colored dials again, but set from small colored tiles with dots, found around the house. */
  | { type: 'tiles'; colors: PropColor[]; tileIds: ClueId[]; orderId?: ClueId }
  /** Color wheels: set to the colors of the bottles on one shelf, left to right. Code digits are COLORS indices. */
  | { type: 'shelf'; shelfId: ObjectId; colors: PropColor[] }
  /** Color wheels: set to the colors a watered plant blooms in, left to right. Code digits are COLORS indices. */
  | { type: 'bloom'; potId: ObjectId; clueId: ClueId }
  /**
   * The drawing in the steam on a mirror, read left to right: pictures for
   * the picture wheels, arrows for the arrow lock, numbers for the number pad.
   */
  | { type: 'mirror'; clueId: ClueId; face: 'wheels' | 'arrows' | 'keypad' }
  /** A tall clock set to the hour the moon rises (v22): hours, then minutes as two digits. */
  | { type: 'moon'; clueId: ClueId }
  /** A canvas painted in the colors of the stained glass (v22). Code digits are PAINTS indices: sun, sky, hill, water. */
  | { type: 'canvas'; clueId: ClueId }
  /** Color wheels labelled with pictures: each set to the ring its picture sits in on the glass slides. Code digits are COLORS indices. */
  | { type: 'slidecolor'; motifs: Motif[] }
  /** Arrow lock: the route drawn on the plan of the house, room by room. Code letters are U, D, L, R (up and down a floor). */
  | { type: 'route'; mapId: ClueId }
  /** Picture wheels: set them to the paintings hung in one area, left to right. Code digits are MOTIFS indices. */
  | { type: 'picture'; motifs: Motif[]; areaId: AreaId; rings?: PropColor[]; orderId?: ClueId }
  /** From v20 the time is split: one clock has only its hour hand, another (`minuteId`) only its minute hand. */
  | { type: 'clock'; clockId: ObjectId; minuteId?: ObjectId }
  /** Arrow lock: press the way the footprints in the dust go, step by step. Code letters are U, D, L, R. */
  | { type: 'trail'; objectId: ObjectId }
  /**
   * Colored valves turned in the order the water runs through them: followed
   * along the pipe on the panel, or (pipes boxed in) on a drawing of them.
   * Code digits are COLORS indices.
   */
  | { type: 'valves'; panelId: ObjectId; colors: PropColor[]; diagramId?: ClueId }
  /** Number pad: digits hidden in red scribbles on a poster, readable through a red glass lens. */
  | { type: 'ink'; clueId: ClueId }
  /** Number pad: the volume numbers of the books sticking out of a shelf, left to right. */
  | { type: 'volumes'; rowId: ObjectId; orderId?: ClueId }
  /**
   * Piano: the clean keys among the dusty ones say which keys were played;
   * the notes on a sheet of music, or the pins on a music box's cylinder
   * (`sheetId` names either clue), low to high, say in what order. Code
   * characters are white-key indices from the left (pianoKeyChar).
   */
  | { type: 'piano'; pianoId: ObjectId; sheetId: ClueId };

/** A step on a trail of footprints, as seen from the doorway: up is away, towards the back wall. */
export type Dir = 'U' | 'D' | 'L' | 'R';

export interface CodeLock {
  id: LockId;
  kind: 'code';
  guard: Guard;
  /** Digits as a string, one per slot, e.g. "407" (arrow locks: letters, e.g. "RULD"). */
  code: string;
  scheme: CodeScheme;
  /** Flags it needs before it can be worked at all (a clock without its pendulum), and what she hears till then (v22). */
  needs?: string[];
  not?: string;
  /** Flags it sets once it is right, and what happens (v22). */
  sets?: string[];
  says?: string;
}

export type Lock = ItemLock | CodeLock;

export interface ItemDef {
  id: ItemId;
  kind: 'key' | 'screwdriver' | 'crowbar' | 'handle' | 'ladder' | 'gear' | 'fuse' | 'lens' | 'winder' | 'can'
    /** Set pieces (v17): the kettle, empty and full; matches; a broom; the handle off a tap. */
    | 'kettle' | 'kettle-full' | 'matches' | 'broom' | 'tap-handle'
    /** v18: a magnet and a curtain cord (together, a line to fish with), a pierced lampshade, an oil can. */
    | 'magnet' | 'cord' | 'line' | 'shade' | 'oil'
    /** v22. Casting a key: the soap with its print, a spoon and a ladle, then the ladle with the spoon in it, melted, and the filled mould. */
    | 'soap' | 'spoon' | 'ladle' | 'ladle-spoon' | 'molten' | 'mould'
    /** A clockwork mouse, wound, and with a magnet on it. A newspaper and a needle for a key on the wrong side of a door. */
    | 'mouse' | 'mouse-wound' | 'mouse-magnet' | 'newspaper' | 'needle'
    /** A sealed letter and the blank page in it; a clock's pendulum and a telescope's eyepiece. */
    | 'letter' | 'letter-blank' | 'pendulum' | 'eyepiece'
    /** Paints and a brush; a bucket with a hole, the candle that stops it, and the bucket made good. */
    | 'paintbox' | 'brush' | 'bucket' | 'candle' | 'bucket-sound';
  /** Describes the item's look, never which lock it opens. */
  name: string;
  lockId: LockId;
  /** Rooms made before generator v9 only: the shape of the bow. Kept so an old saved room still draws. */
  emblem?: Emblem;
}

export type Clue =
  /** A picture with a small number: painted in a painting, or a card tucked away somewhere. */
  | { id: ClueId; kind: 'card'; motif: Motif; digit: number }
  /** The time a stopped clock shows. */
  | { id: ClueId; kind: 'time'; hour: number; minute: number }
  /** A number that feeds no lock. */
  | { id: ClueId; kind: 'herring'; text: string }
  /**
   * A glass slide. One carries pictures, the other colored rings at the same
   * places: each alone says little, laid together each picture sits in a ring.
   */
  | { id: ClueId; kind: 'slide'; layer: 'pictures' | 'rings'; marks: SlideMark[] }
  /**
   * One torn piece of a photograph of an area, with one thing in it circled.
   * Each piece shows its own strip; together they show the whole picture.
   */
  | { id: ClueId; kind: 'photo'; areaId: AreaId; markId: ObjectId; piece: number; of: number }
  /**
   * A plan of the house, every room drawn in place. It may carry an X at one
   * spot on one floor, a dotted route from room to room, or both.
   */
  | { id: ClueId; kind: 'map'; areaId?: AreaId; slot?: number; route?: { from: AreaId; dirs: Dir[] } }
  /** A small tile in one color with dots on it, like a domino half. */
  | { id: ClueId; kind: 'tile'; color: PropColor; pips: number }
  /** A painting of a room that differs from the room in one thing (the painting is the clue). */
  | { id: ClueId; kind: 'scene' }
  /** A drawing of the pipes behind a valve panel's boxing: where the water runs, valve by valve. */
  | { id: ClueId; kind: 'pipes'; panelId: ObjectId }
  /** Numbers in blue under red scribbles: only a red lens shows them. */
  | { id: ClueId; kind: 'ink'; digits: string }
  /** A page of sheet music: one note per beat, each at its own height. `notes` are white-key indices, in playing order. */
  | { id: ClueId; kind: 'sheet'; notes: number[] }
  /**
   * A music box's cylinder, seen once it is wound and its lid lifts: pins in
   * a row, each at the height of the comb tooth it plucks. `notes` are piano
   * white-key indices, in playing order, like a sheet's.
   */
  | { id: ClueId; kind: 'pins'; notes: number[] }
  /** The flowers a wilted plant puts out once watered: one per stem, left to right. */
  | { id: ClueId; kind: 'bloom'; colors: PropColor[] }
  /** The colors on a string of flags, left to right: the order other puzzles go by. */
  | { id: ClueId; kind: 'order'; colors: PropColor[] }
  /** A page of an almanac: a moon over a clock face, the time it rises (v22). */
  | { id: ClueId; kind: 'almanac'; hour: number; minute: number }
  /** The colors of a small scene in stained glass: sun, sky, hill, water (v22). */
  | { id: ClueId; kind: 'study'; colors: Paint[] }
  /** A drawing a finger left on a mirror, shown by steam: pictures, arrows or numbers. */
  | { id: ClueId; kind: 'steam'; motifs?: Motif[]; dirs?: Dir[]; digits?: string }
  /** Where a portrait's eyes are looking: the hiding place beside it. */
  | { id: ClueId; kind: 'gaze' };

/** One spot on a pair of glass slides: a picture, a ring, or both (when laid together). */
export interface SlideMark {
  x: number;
  y: number;
  motif?: Motif;
  ring?: PropColor;
}

export type Content = { type: 'item'; id: ItemId } | { type: 'clue'; id: ClueId };

export type ObjectKind =
  | 'exit-door'
  | 'cabinet'
  | 'desk'
  | 'locker'
  | 'safe'
  | 'toolbox'
  | 'painting'
  | 'poster'
  | 'clock'
  | 'whiteboard'
  | 'plant'
  | 'bookshelf'
  | 'crate'
  | 'specimen-tank'
  | 'workbench'
  | 'filing-cabinet'
  | 'wall-shelf'
  | 'wall-panel'
  /** A small lift for dishes, in a shaft between floors, wound up by a winch. */
  | 'dumbwaiter'
  /** On the floor in front: a rug, footprints in the dust, one loose floorboard. */
  | 'rug'
  | 'footprints'
  | 'floorboard'
  /** A wooden case on the wall with a gear train in it; gears are missing. */
  | 'gear-box'
  /** A fuse box on the wall: one fuse holder stands empty and the power is off. */
  | 'fuse-box'
  /** Colored valves on a pipe, on a board on the wall. */
  | 'valve-panel'
  /** A stone basin full of murky water, drained by valves somewhere. */
  | 'basin'
  /** A painted portrait of someone in the family. Most look straight out. */
  | 'portrait'
  /** An upright piano, its keys under years of dust except where someone played. */
  | 'piano'
  /** A shelf of numbered volumes on the wall, some pushed in further than others. */
  | 'book-row'
  /** A wooden music box on a little stand. Wound with its key, its lid lifts and its cylinder turns. */
  | 'music-box'
  /** A plant in a pot, wilted for want of water. */
  | 'flowerpot'
  /** A stone sink with a brass tap (v17). Its handle may be missing. */
  | 'sink'
  /** An iron cooking stove (v17), cold until lit. */
  | 'cookstove'
  /** A mirror on the wall (v17): faint smudges that steam would show. */
  | 'mirror'
  /** A tall, narrow-necked vase on the floor (v17). */
  | 'urn'
  /** A chimney breast in an upper room (v17), with a brick ledge inside. */
  | 'chimney'
  /** A fireplace (v17): things that fall down the chimney land in its ash. From v18 a fire may be burning in it. */
  | 'fireplace'
  /** v18: a window with curtains and a cord; a standing oil lamp; a drain in the floor; a winch, and the chandelier it lowers into the room below. */
  | 'window'
  | 'lamp'
  | 'drain'
  | 'winch'
  | 'chandelier'
  /** A string of colored flags on the wall (v20). */
  | 'bunting'
  /** v21: something standing or lying by itself where it would be kept: a broom against the wall, a ladder along the floor. Gone once taken. */
  | 'leaning'
  | 'lying'
  /** v22: a mouse hole in the skirting; a key on the floor of a locked room; a tall clock; a telescope at a window; an easel; a stained-glass window; an iron shutter on a rope. */
  | 'mousehole'
  | 'floorkey'
  | 'tallclock'
  | 'telescope'
  | 'easel'
  | 'stainedglass'
  | 'shutter';

/** Something tucked into one part of a searchable object (one drawer, one shelf). */
export interface Hidden {
  content: Content;
  part: number;
}

export interface RoomObject {
  id: ObjectId;
  kind: ObjectKind;
  name: string;
  areaId: AreaId;
  /** Horizontal slot in the area, 0 = leftmost. */
  slot: number;
  /** Clues drawn on the object, visible to anyone in the area. */
  surface: ClueId[];
  /** True when the object can be searched (drawers, plant pot, shelves). */
  searchable: boolean;
  /** How many separately searchable parts it has (drawers, shelves). */
  parts: number;
  /** What is tucked in which part. Empty for a dead end. */
  hidden: Hidden[];
  /** Present when the object opens (cabinet door, safe, crate lid). */
  container?: { lockId?: LockId; contents: Content[] };
  /** Paintings: what they show. Picture-code paintings show a motif; others a plain landscape. */
  motif?: Motif;
  /** Paintings: hang slightly askew. A tell: something is hidden behind it. */
  tilt?: boolean;
  /** Heavy furniture: drag marks on the floor beside it. A tell: it slides aside. */
  scuff?: boolean;
  /** What the tell hides: found by lifting the painting or sliding the furniture. */
  secret?: Content[];
  /** A loose part sticking out (a handle that came off): visible, and picked up directly. */
  loose?: Content[];
  /** Hand-made rooms: what the close-up says about it, in place of the kind's description. */
  caption?: string;
  /** Clocks: ticking (a moving second hand) or cracked glass and stopped. */
  clockStyle?: 'ticking' | 'cracked';
  /** Paintings of another area of the house, as it was at one moment. */
  scene?: Scene;
  /** The bottom of a dumbwaiter's shaft: shows that dumbwaiter's car until it is wound up. */
  shaftOf?: ObjectId;
  /**
   * A hiding place with no tell of its own: these clues (a torn photo, a plan
   * of the house, a painting of the room) show where it is.
   */
  markedBy?: ClueId[];
  /** Footprints: the way they go, step by step. */
  trail?: Dir[];
  /** Valve panels: each valve's color and place on the board, in the order the pipe runs through them. */
  valves?: { color: PropColor; x: number; y: number }[];
  /** Valve panels: the pipes are boxed in, so only a drawing shows where they run. */
  boxed?: boolean;
  /** Portraits: which way the eyes are turned (looking out when absent). */
  gaze?: 'L' | 'R';
  /** Pianos: the white keys with no dust on them, by index from the left. */
  clean?: number[];
  /** Book rows: each volume's number, left to right, and whether it sticks out. */
  books?: { n: number; out: boolean; color?: PropColor }[];
  /** Paintings: the color of the frame (v20). */
  tint?: PropColor;
  /** Clocks with a hand missing: the one that is left (v20). */
  hand?: 'hour' | 'minute';
  /** Things only a use gets at (something floating in a vase, a key in the ash after it fell down the chimney). */
  held?: Content[];
  /** Things lying on top of it in plain sight, there to be picked up. */
  out?: Content[];
  /** A chimney breast: the room below whose fireplace things fall into. */
  fallsTo?: ObjectId;
}

/**
 * Something that happens by itself once everything it needs is so, in
 * whatever order she brought it about: the shadow on the wall once the lamp
 * is lit, shaded and the curtain drawn.
 */
export interface Reaction {
  id: string;
  needs: string[];
  /** Where it happens. */
  at: ObjectId;
  sets?: string[];
  reveals?: Content[];
  shows?: ClueId[];
  says: string;
}

/**
 * A use: holding `item` and clicking `target` does something. With no item it
 * is done with empty hands (draw the curtain); with `with` instead of a
 * target, two things in her bag go together (a magnet on a cord). Uses only ever
 * add (flags, things in her bag, things to take, clues seen), so a greedy
 * solver that applies whatever it can always finds the way.
 */
export interface Use {
  id: string;
  item?: ItemId;
  target?: ObjectId;
  with?: ItemId;
  /** A door instead of an object (v22). */
  door?: string;
  /** Flags that must already be set, or the use does not work yet. */
  needs?: string[];
  /** Flags it sets: the stove lit, the tap running, steam on the mirror. */
  sets?: string[];
  /** Into her bag: the full kettle. */
  gives?: ItemId[];
  /** She keeps what she used while it still has another use (the kettle still has water in it). */
  keep?: boolean;
  /** Things that show at an object, to be taken there. */
  reveals?: Content[];
  /** Clues she sees there and then: the drawing in the steam. */
  shows?: ClueId[];
  /** Papers that go straight into her bag, read (v22). */
  gets?: ClueId[];
  /** What happens, said when it works. */
  says: string;
  /** Said when a need is missing ("The stove is cold."). */
  not?: string;
  /** Three hint steps, nudge first. */
  hint: [string, string, string];
}

/** A painting of an area: its own furniture, with some things open and every clock at one time. */
export interface Scene {
  areaId: AreaId;
  open: ObjectId[];
  /** Every clock in the picture shows this time; without it, clocks show their own. */
  time?: { hour: number; minute: number };
  /** Things painted moved: a painting lifted, furniture slid aside. */
  moved?: ObjectId[];
}

/** A small colored item drawn on a holder object, for count puzzles. */
export interface Prop {
  id: string;
  areaId: AreaId;
  holderId: ObjectId;
  color: PropColor;
}

export interface RecentRoom {
  mechanics: string[];
}

export interface Room {
  generatorVersion: number;
  runSeed: number;
  roomNumber: number;
  /** Seed actually used, after fairness retries. */
  seed: number;
  attempts: number;
  theme: 'lab';
  areas: Area[];
  connectors: Connector[];
  objects: RoomObject[];
  props: Prop[];
  locks: Lock[];
  items: ItemDef[];
  clues: Clue[];
  startArea: AreaId;
  exitObjectId: ObjectId;
  /** Every one must be opened to escape; each heads its own line of clues. */
  exitLockIds: LockId[];
  mechanics: string[];
  difficulty: number;
  /** True when the 20-retry limit was hit and a simple room was built. */
  fallback: boolean;
  /** Uses (from generator v17): hold this, click that. Older rooms have none. */
  uses?: Use[];
  /** What follows from several uses together (from v18). */
  reactions?: Reaction[];
}

/** What the player (or the solver) has done in the current room. */
export interface RoomState {
  currentArea: AreaId;
  visitedAreas: AreaId[];
  inventory: ItemId[];
  /** Keys are not consumed, but used keys are greyed out in the UI. */
  usedItems: ItemId[];
  openedLocks: LockId[];
  openedContainers: ObjectId[];
  /** Searched parts, as "objectId:part". */
  searched: string[];
  /** Contents she has uncovered but not picked up yet (content ids). */
  revealed: string[];
  /** Paintings lifted and furniture slid aside. */
  moved: ObjectId[];
  /** Clues she has seen: on walls of visited areas, or picked up. */
  knownClues: ClueId[];
  /** Clues she picked up (found by searching or opening). These go in the notes tray. */
  pickedUp: ClueId[];
  escaped: boolean;
  /** Uses done, and the flags they set (saves from before v17 have neither). */
  usesDone?: string[];
  flags?: string[];
}
