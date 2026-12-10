import type { GameAction, GameState } from '../core/state';

/**
 * What she is carrying. There is nothing to select: clicking a lock tries
 * whatever fits, so using a key is one click on the keyhole.
 */
export function ItemButtons({ state }: { state: GameState; dispatch?: (a: GameAction) => void }) {
  const { room, roomState: rs } = state;
  if (!room || !rs) return null;
  const items = room.items.filter((i) => rs.inventory.includes(i.id));
  if (!items.length) return <p class="quiet">Nothing yet.</p>;
  return (
    <ul class="items">
      {items.map((i) => (
        <li key={i.id} class="item">
          {i.name}
        </li>
      ))}
    </ul>
  );
}
