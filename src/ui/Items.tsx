import type { GameAction, GameState } from '../core/state';

/** Items as buttons: choose one to hold, then click a lock in a close-up to try it. */
export function ItemButtons({ state, dispatch }: { state: GameState; dispatch: (a: GameAction) => void }) {
  const { room, roomState: rs, ui } = state;
  if (!room || !rs) return null;
  const items = room.items.filter((i) => rs.inventory.includes(i.id));
  if (!items.length) return <p class="quiet">Nothing yet.</p>;
  return (
    <ul class="items">
      {items.map((i) => (
        <li key={i.id}>
          <button
            class={`item ${ui.selectedItem === i.id ? 'held' : ''} ${rs.usedItems.includes(i.id) ? 'used' : ''}`}
            aria-pressed={ui.selectedItem === i.id}
            onClick={() => dispatch({ type: 'select-item', itemId: i.id })}
          >
            {i.name}
          </button>
        </li>
      ))}
    </ul>
  );
}
