/** @import { Filter } from "../model.js" */
import elii, { computed } from 'elii';
import { clearCompleted, filter, hasCompleted, remaining } from '../model.js';

const { html, css } = elii(import.meta.url);

/**
 * @param {string} label
 * @param {Filter} value
 */
function FilterButton(label, value) {
  return html`
  <button
    type="button"
    class="btnSecondary"
    aria-pressed=${computed(() => (filter.get() === value ? 'true' : 'false'))}
    onclick=${() => {
      filter.set(value);
    }}
  >
    ${label}
  </button>`;
}

export function Toolbar() {
  return html`
  <div class="toolbar">
    <span>${remaining} left</span>
    <div class="filters">${FilterButton('All', 'all')} ${FilterButton('Active', 'active')} ${FilterButton('Completed', 'completed')}</div>
    ${computed(() => (hasCompleted.get() ? html`<button type="button" class="btnSecondary" onclick=${clearCompleted}>Clear completed</button>` : null))}
  </div>`;
}

css`
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    margin-bottom: 0.75rem;
    font-size: 0.9rem;
  }

  .filters {
    display: flex;
    gap: 0.25rem;
    margin-left: auto;
  }

  .btnSecondary {
    padding: 0.7rem 1rem;
    border: 0;
    border-radius: 0.4rem;
    background: transparent;
    color: #5a6b6e;
    font: inherit;
    font-weight: 500;
    cursor: pointer;
  }

  .btnSecondary:hover {
    background: #e4eeec;
    color: #1a2b2e;
  }

  .btnSecondary[aria-pressed='true'] {
    background: #d7ebe7;
    color: #1a2b2e;
  }
`;
