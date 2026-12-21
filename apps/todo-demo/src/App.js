import elii from 'elii';
import { Composer } from './components/Composer.js';
import { Toolbar } from './components/Toolbar.js';
import { TodoList } from './components/TodoList.js';

const { html, css } = elii(import.meta.url);

export function App() {
  return html`
  <main class="app">
    <h1 class="title">Todo</h1>
    <p class="lede">elii 検証用 — コンポーネント分割 + state / computed / each / html / css</p>
    ${Composer()} ${Toolbar()} ${TodoList()}
  </main>`;
}

css`
  .app {
    width: min(34rem, calc(100% - 2rem));
    margin: 0 auto;
    padding: 3rem 0 4rem;
  }

  .title {
    margin: 0 0 0.35rem;
    font-size: clamp(1.8rem, 4vw, 2.4rem);
    font-weight: 600;
    letter-spacing: -0.03em;
  }

  .lede {
    margin: 0 0 1.75rem;
    color: #5a6b6e;
    font-size: 0.95rem;
  }
`;
