import type { GameAction, GameState } from '../core/state';
import { ItemArt } from './Things';

/**
 * What she is carrying, drawn: a key's bow shows its shape, so she can compare
 * it with lock plates. Nothing to select here; locks ask which key to try.
 */
export function ItemButtons({ state }: { state: GameState; dispatch?: (a: GameAction) => void }) {
  const { room, roomState: rs } = state;
  if (!room || !rs) return null;
  const items = room.items.filter((i) => rs.inventory.includes(i.id));
  if (!items.length) return <p class="quiet">Nothing yet.</p>;
  return (
    <ul class="items">
      {items.map((i) => (
        <li key={i.id} class="item" title={i.name}>
          <svg width="80" height="40" viewBox="-48 -22 96 44" role="img" aria-label={i.name}>
            <ItemArt item={i} x={0} y={0} s={0.9} />
          </svg>
        </li>
      ))}
    </ul>
  );
}
