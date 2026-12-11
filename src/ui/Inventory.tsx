// What she carries: a slim strip of slots along the bottom of the game frame,
// on top of the room and of close-ups. Nothing is written in it.
// Tapping an item takes it in hand (tap again to put it away); then tapping a
// lock tries that item on it. Notes and glass slides are held up large to look at.

import { useEffect, useState } from 'preact/hooks';
import type { Clue, ItemDef, Room, RoomState } from '../core/types';
import { ItemArt, NoteArt, SlideArt } from './Things';

type Held = { kind: 'item'; item: ItemDef } | { kind: 'clue'; clue: Clue } | { kind: 'pair'; a: Clue; b: Clue };

/** Everything held, in the order it was picked up. Two glass slides lie one on the other. */
function heldThings(room: Room, rs: RoomState): Held[] {
  const items: Held[] = rs.inventory.flatMap((id) => {
    const item = room.items.find((i) => i.id === id);
    return item ? [{ kind: 'item' as const, item }] : [];
  });
  const clues = room.clues.filter((c) => rs.pickedUp.includes(c.id) && c.kind !== 'time');
  const slides = clues.filter((c) => c.kind === 'slide');
  const notes: Held[] = slides.length === 2 && slides[0] && slides[1]
    ? [{ kind: 'pair', a: slides[0], b: slides[1] }, ...clues.filter((c) => c.kind !== 'slide').map((clue) => ({ kind: 'clue' as const, clue }))]
    : clues.map((clue) => ({ kind: 'clue' as const, clue }));
  return [...items, ...notes];
}

function keyOf(h: Held): string {
  return h.kind === 'item' ? h.item.id : h.kind === 'clue' ? h.clue.id : 'pair';
}

function labelOf(h: Held): string {
  if (h.kind === 'item') return h.item.name;
  if (h.kind === 'pair') {
    const marks = h.a.kind === 'slide' ? h.a.marks.filter((m) => m.motif && m.ring) : [];
    return `Two glass slides laid together: ${marks.map((m) => `a ${m.motif} in a ${m.ring} ring`).join(', ')}, and a sun outside the rings`;
  }
  const c = h.clue;
  if (c.kind === 'slide') return c.layer === 'pictures' ? 'A glass slide etched with small pictures' : 'A glass slide etched with colored rings';
  if (c.kind === 'card') return `A picture card: a ${c.motif}, numbered ${c.digit}`;
  return c.kind === 'herring' ? `A scrap of paper: ${c.text}` : 'A note';
}

/** The thing itself, centred at the origin, about 100 units across. */
function Art({ h }: { h: Held }) {
  if (h.kind === 'item') return <ItemArt item={h.item} x={0} y={0} s={1.15} />;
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

export function Inventory({ room, rs, selected, onSelect }: { room: Room; rs: RoomState; selected: string | null; onSelect: (itemId: string | null) => void }) {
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
                onClick={() => (h.kind === 'item' ? onSelect(h.item.id) : setLook(look === keyOf(h) ? null : keyOf(h)))}
              >
                <svg viewBox="-60 -40 120 80" aria-hidden="true">
                  <Art h={h} />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      {looking && (
        <div class="examine" role="dialog" aria-label={labelOf(looking)} onClick={() => setLook(null)}>
          <svg viewBox="-62 -42 124 84" aria-hidden="true">
            <Art h={looking} />
          </svg>
        </div>
      )}
    </>
  );
}
