// What she carries: a slim strip of slots along the bottom of the game frame,
// on top of the room and of close-ups. Nothing is written in it.
// Tapping an item takes it in hand (tap again to put it away); then tapping a
// lock tries that item on it. Notes and glass slides are held up large to look at.

import { useEffect, useState } from 'preact/hooks';
import { combineFor } from '../core/play';
import { nearPair } from '../core/state';
import type { Clue, ItemDef, Room, RoomState } from '../core/types';
import { MapView, PhotoView } from './Papers';
import { AlmanacPage, WarmedPage } from './Makings';
import { SheetMusic } from './Parlour';
import { PipesDrawing } from './Systems';
import { ItemArt, NoteArt, PhotoScrap, SlideArt } from './Things';

type PhotoClue = Extract<Clue, { kind: 'photo' }>;
type Held = { kind: 'item'; item: ItemDef } | { kind: 'clue'; clue: Clue } | { kind: 'pair'; a: Clue; b: Clue } | { kind: 'photo'; pieces: PhotoClue[] };

/** Everything held, in the order it was picked up. Two glass slides lie one on the other. */
function heldThings(room: Room, rs: RoomState): Held[] {
  const items: Held[] = rs.inventory.flatMap((id) => {
    const item = room.items.find((i) => i.id === id);
    return item ? [{ kind: 'item' as const, item }] : [];
  });
  const clues = room.clues.filter((c) => rs.pickedUp.includes(c.id) && c.kind !== 'time');
  const slides = clues.filter((c) => c.kind === 'slide');
  // Pieces of one photograph go together, laid where they belong.
  const pieces = clues.filter((c): c is PhotoClue => c.kind === 'photo').sort((a, b) => a.piece - b.piece);
  const rest = clues.filter((c) => c.kind !== 'photo');
  const notes: Held[] = slides.length === 2 && slides[0] && slides[1]
    ? [{ kind: 'pair', a: slides[0], b: slides[1] }, ...rest.filter((c) => c.kind !== 'slide').map((clue) => ({ kind: 'clue' as const, clue }))]
    : rest.map((clue) => ({ kind: 'clue' as const, clue }));
  return [...items, ...(pieces.length ? [{ kind: 'photo' as const, pieces }] : []), ...notes];
}

function keyOf(h: Held): string {
  return h.kind === 'item' ? h.item.id : h.kind === 'clue' ? h.clue.id : h.kind;
}

function labelOf(h: Held): string {
  if (h.kind === 'item') return h.item.name;
  if (h.kind === 'photo') {
    const of = h.pieces[0]?.of ?? 3;
    return h.pieces.length === of ? 'An old photograph, torn in pieces and laid back together. Something in it is circled.' : `Torn pieces of an old photograph: ${h.pieces.length} of ${of}`;
  }
  if (h.kind === 'pair') {
    const marks = h.a.kind === 'slide' ? h.a.marks.filter((m) => m.motif && m.ring) : [];
    return `Two glass slides laid together: ${marks.map((m) => `a ${m.motif} in a ${m.ring} ring`).join(', ')}, and a sun outside the rings`;
  }
  const c = h.clue;
  if (c.kind === 'slide') return c.layer === 'pictures' ? 'A glass slide etched with small pictures' : 'A glass slide etched with colored rings';
  if (c.kind === 'card') return `A picture card: a ${c.motif}, numbered ${c.digit}`;
  if (c.kind === 'map') return `A folded plan of the house${c.route ? ', with a dotted route drawn on it' : ''}${c.areaId ? `${c.route ? ' and' : ','} an X marked on it` : ''}`;
  if (c.kind === 'almanac') return 'A page from an almanac: the moon rising, and beside it a clock face';
  if (c.kind === 'steam') return 'The page from the letter, with a drawing browned onto it';
  if (c.kind === 'sheet') return `A page of sheet music: ${c.notes.length} notes, each at its own height`;
  if (c.kind === 'pipes') return 'A drawing of pipes: water from a basin runs through colored valves, one after another, to a drain';
  if (c.kind === 'tile') return `A small ${c.color} tile with ${c.pips} dot${c.pips === 1 ? '' : 's'}`;
  return c.kind === 'herring' ? `A scrap of paper: ${c.text}` : 'A note';
}

/** The thing itself, centred at the origin, about 100 units across. Held up close, papers show in full. */
function Art({ h, room, large = false }: { h: Held; room: Room; large?: boolean }) {
  if (h.kind === 'item') return <ItemArt item={h.item} x={0} y={0} s={1.15} />;
  if (h.kind === 'photo') {
    if (large) return <PhotoView room={room} pieces={h.pieces} x={-58} y={-36} w={116} />;
    return (
      <g>
        {h.pieces.map((p, i) => (
          <g key={p.piece} transform={`translate(${(i - (h.pieces.length - 1) / 2) * 22} ${i * 3}) rotate(${(i - 1) * 6})`}>
            <PhotoScrap piece={p.piece} of={p.of} />
          </g>
        ))}
      </g>
    );
  }
  if (h.kind === 'clue' && h.clue.kind === 'map' && large) return <MapView room={room} clue={h.clue} x={-56} y={-39} w={112} />;
  if (h.kind === 'clue' && h.clue.kind === 'almanac' && large) return <AlmanacPage hour={h.clue.hour} minute={h.clue.minute} x={-56} y={-40} w={112} />;
  if (h.kind === 'clue' && h.clue.kind === 'steam' && large) return <WarmedPage d={h.clue} x={-56} y={-37} w={112} />;
  if (h.kind === 'clue' && h.clue.kind === 'sheet' && large) return <SheetMusic notes={h.clue.notes} x={-56} y={-40} w={112} />;
  if (h.kind === 'clue' && h.clue.kind === 'pipes' && large) {
    const panelId = h.clue.panelId;
    const board = room.objects.find((o) => o.id === panelId);
    return <PipesDrawing valves={board?.valves ?? []} x={-56} y={-42} w={112} />;
  }
  if (h.kind === 'pair' && h.a.kind === 'slide' && h.b.kind === 'slide') {
    return (
      <>
        <SlideArt marks={h.a.marks} layers={[h.a.layer]} x={-3} y={-2} w={104} h={66} />
        <SlideArt marks={h.b.marks} layers={[h.b.layer]} x={3} y={2} w={104} h={66} top />
      </>
    );
  }
  if (h.kind === 'clue' && h.clue.kind === 'slide') return <SlideArt marks={h.clue.marks} layers={[h.clue.layer]} x={0} y={0} w={104} h={66} />;
  if (h.kind === 'clue') return <NoteArt clue={h.clue} x={0} y={0} s={1.5} />;
  return null;
}

export function Inventory({ room, rs, selected, onSelect, onCombine }: { room: Room; rs: RoomState; selected: string | null; onSelect: (itemId: string | null) => void; onCombine: (a: string, b: string) => void }) {
  const held = heldThings(room, rs);
  const [look, setLook] = useState<string | null>(null);
  const looking = held.find((h) => keyOf(h) === look);
  // Holding something up close: Esc puts it back first.
  useEffect(() => {
    if (!looking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        setLook(null);
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [looking]);
  return (
    <>
      {held.length > 0 && (
        <ul class="inventory" aria-label="What you are carrying">
          {held.map((h) => (
            <li key={keyOf(h)}>
              <button
                class={`slot ${look === keyOf(h) || (h.kind === 'item' && selected === h.item.id) ? 'held' : ''}`}
                aria-label={labelOf(h)}
                aria-pressed={h.kind === 'item' ? selected === h.item.id : undefined}
                // Holding one thing and tapping another puts them together, if they go together.
                onClick={() => (h.kind === 'item' ? (selected && selected !== h.item.id && (combineFor(room, rs, selected, h.item.id) || nearPair(room, selected, h.item.id)) ? onCombine(selected, h.item.id) : onSelect(h.item.id)) : setLook(look === keyOf(h) ? null : keyOf(h)))}
              >
                <svg viewBox="-60 -40 120 80" aria-hidden="true">
                  <Art h={h} room={room} />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      {looking && (
        <div class="examine" role="dialog" aria-label={labelOf(looking)} onClick={() => setLook(null)}>
          <svg viewBox="-62 -42 124 84" aria-hidden="true">
            <Art h={looking} room={room} large />
          </svg>
        </div>
      )}
    </>
  );
}
