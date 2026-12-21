/** @import { Signal } from "elii" */
/** @import { Todo } from "../model.js" */
import elii, { computed } from 'elii';
import { removeTodo, toggleTodo } from '../model.js';

const { html, css } = elii(import.meta.url);

/**
 * @param {Signal<Todo>} item
 */
export function TodoItem(item) {
  return html`
  <li class=${computed(() => (item.get().done ? 'item done' : 'item'))}>
    <label class="itemLabel">
      <input type="checkbox" checked=${computed(() => item.get().done)} onchange=${() => toggleTodo(item.get().id)} />
      <span class="itemTitle">${computed(() => item.get().title)}</span>
    </label>
    <button type="button" class="remove" aria-label="Delete" onclick=${() => removeTodo(item.get().id)}>×</button>
  </li>`;
}

css`
  .item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.65rem 0.75rem;
    border-bottom: 1px solid #e4eeec;
  }

  .item:last-child {
    border-bottom: 0;
  }

  .itemLabel {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    flex: 1;
    min-width: 0;
    cursor: pointer;
  }

  .itemTitle {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .done .itemTitle {
    color: #7a8a8d;
    text-decoration: line-through;
  }

  .remove {
    flex: none;
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: 0.35rem;
    background: transparent;
    color: #7a8a8d;
    font: inherit;
    font-size: 1.2rem;
    line-height: 1;
    cursor: pointer;
  }

  .remove:hover {
    background: #f0dede;
    color: #8b3a3a;
  }
`;
