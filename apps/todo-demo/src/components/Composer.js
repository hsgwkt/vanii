import { draft, addTodo } from '../model.js';
import elii from 'elii';

const { html, css } = elii(import.meta.url);

export function Composer() {
  return html`
  <form
    class="composer"
    onsubmit=${
      /**
       * @param {SubmitEvent} e
       */
      (e) => {
        e.preventDefault();
        addTodo();
      }
    }
  >
    <input
      class="field"
      name="title"
      placeholder="What needs doing?"
      autocomplete="off"
      value=${draft}
      oninput=${
        /**
         * @param {Event} e
         */
        (e) => {
          draft.set(/** @type {HTMLInputElement} */ (e.target).value);
        }
      }
    />
    <button class="btn" type="submit">Add</button>
  </form>`;
}

css`
  .composer {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 1rem;
  }

  .field {
    flex: 1;
    min-width: 0;
    padding: 0.7rem 0.85rem;
    border: 1px solid #c5d2d0;
    border-radius: 0.4rem;
    background: #fff;
    font: inherit;
    color: inherit;
  }

  .field:focus {
    outline: 2px solid #2a9d8f;
    outline-offset: 1px;
    border-color: transparent;
  }

  .btn {
    padding: 0.7rem 1rem;
    border: 0;
    border-radius: 0.4rem;
    background: #2a9d8f;
    color: #fff;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .btn:hover {
    background: #238b7f;
  }
`;
