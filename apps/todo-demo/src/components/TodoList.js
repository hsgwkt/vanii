import elii, { computed, each } from 'elii';
import { visible } from '../model.js';
import { TodoItem } from './TodoItem.js';

const { html, css } = elii(import.meta.url);

const items = each(
  visible,
  (t) => t.id,
  (item) => TodoItem(item),
);

export function TodoList() {
  return html`
  <ul class="list">
    ${items}
    ${computed(() => (visible.get().length === 0 ? html`<li class="empty">No items</li>` : null))}
  </ul>`;
}

css`
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    border: 1px solid #c5d2d0;
    border-radius: 0.5rem;
    background: #fff;
    overflow: hidden;
  }

  .empty {
    margin: 0;
    padding: 1.25rem 0.75rem;
    color: #7a8a8d;
    text-align: center;
  }
`;
