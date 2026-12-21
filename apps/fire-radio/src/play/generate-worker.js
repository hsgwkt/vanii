import { generatePuzzleForProfile } from './profile-generate.js';

/**
 * @typedef {{ profile: StageProfile, onPuzzle: (puzzle: Puzzle) => void, onError: (error: Error) => void }} GenerateHandlers
 */

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  const worker = /** @type {DedicatedWorkerGlobalScope} */ (self);

  worker.addEventListener('message', (event) => {
    const { spec, seed, profile } = /** @type {{ spec: Spec, seed: number, profile: StageProfile }} */ (event.data);
    try {
      const puzzle = generatePuzzleForProfile(spec, seed, profile);
      if (puzzle == null) throw new Error('no puzzle matched the profile');
      worker.postMessage({ type: 'puzzle', puzzle });
    } catch (error) {
      worker.postMessage({
        type: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  });
}

/**
 * @param {Spec} spec
 * @param {number} seed
 * @param {GenerateHandlers} handlers
 * @returns {{ terminate: () => void }}
 */
export function generatePuzzleInWorker(spec, seed, { profile, onPuzzle, onError }) {
  /** @type {Worker | null} */
  let worker = null;
  let finished = false;

  const terminate = () => {
    if (finished) return;
    finished = true;
    worker?.terminate();
  };

  /** @param {unknown} error */
  const fail = (error) => {
    if (finished) return;
    finished = true;
    worker?.terminate();
    onError(error instanceof Error ? error : new Error(String(error)));
  };

  try {
    worker = new Worker(new URL('./generate-worker.js', import.meta.url), { type: 'module' });
  } catch (error) {
    fail(error);
    return { terminate };
  }

  worker.addEventListener('message', (event) => {
    if (finished) return;
    const data = /** @type {{ type: 'puzzle', puzzle: Puzzle } | { type: 'error', message: string }} */ (event.data);
    if (data.type === 'error') {
      fail(new Error(data.message));
      return;
    }
    if (data.type !== 'puzzle') {
      fail(new Error('invalid worker response'));
      return;
    }

    finished = true;
    worker?.terminate();
    try {
      onPuzzle(data.puzzle);
    } catch (error) {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  });
  worker.addEventListener('error', (event) => fail(new Error(event.message)));
  worker.addEventListener('messageerror', () => fail(new Error('invalid worker message')));

  try {
    worker.postMessage({ spec, seed, profile });
  } catch (error) {
    fail(error);
  }

  return { terminate };
}
