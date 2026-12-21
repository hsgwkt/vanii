/**
 * @typedef {object} Todo
 * @property {number} id
 * @property {string} title
 * @property {boolean} done
 */
/**
 * @typedef {'all' | 'active' | 'completed'} Filter
 */
import { computed, state } from 'elii';

let nextId = 3;
export const todos = state(
  /** @type {Todo[]} */ ([
    { id: 1, title: 'Read AGENTS.md', done: true },
    { id: 2, title: 'Try the todo demo', done: false },
  ]),
);
export const draft = state('');
export const filter = state(/** @type {Filter} */ ('all'));
export const visible = computed(() => {
  const list = todos.get();
  switch (filter.get()) {
    case 'active':
      return list.filter((t) => !t.done);
    case 'completed':
      return list.filter((t) => t.done);
    default:
      return list;
  }
});

export const remaining = computed(() => todos.get().filter((t) => !t.done).length);
export const hasCompleted = computed(() => todos.get().some((t) => t.done));

export function addTodo() {
  const title = draft.get().trim();
  if (!title) return;
  todos.set([...todos.get(), { id: ++nextId, title, done: false }]);
  draft.set('');
}

/**
 * @param {number} id
 */
export function toggleTodo(id) {
  todos.set(todos.get().map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
}

/**
 * @param {number} id
 */
export function removeTodo(id) {
  todos.set(todos.get().filter((t) => t.id !== id));
}

export function clearCompleted() {
  todos.set(todos.get().filter((t) => !t.done));
}
