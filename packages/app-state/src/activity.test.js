import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createActivity } from './activity.js';

/**
 * 外から状態を動かせる read と、イベントを送るためだけの EventTarget を差し込む。
 * @param {{ visible: boolean, focused: boolean }} [initial]
 */
const setup = (initial = { visible: true, focused: true }) => {
  const current = { ...initial, active: initial.visible && initial.focused };
  const doc = new EventTarget();
  const win = new EventTarget();
  const activity = createActivity({ read: () => ({ ...current }), doc, win });
  /** @param {{ visible?: boolean, focused?: boolean }} next */
  const set = (next) => {
    Object.assign(current, next);
    current.active = current.visible && current.focused;
  };
  return { activity, doc, win, set };
};

describe('createActivity', () => {
  it('returns the initial state', () => {
    const { activity } = setup();
    assert.deepEqual(activity.get(), { visible: true, focused: true, active: true });
  });

  it('calls back immediately and only for the subscribed key', () => {
    const { activity, doc, set } = setup();
    /** @type {boolean[]} */
    const visible = [];
    /** @type {boolean[]} */
    const focused = [];
    activity.subscribe('visible', (value) => visible.push(value));
    activity.subscribe('focused', (value) => focused.push(value));

    set({ visible: false });
    doc.dispatchEvent(new Event('visibilitychange'));

    assert.deepEqual(visible, [true, false]);
    assert.deepEqual(focused, [true]);
  });

  it('does not call back when the value does not change', () => {
    const { activity, doc } = setup();
    let calls = 0;
    activity.subscribe('visible', () => {
      calls += 1;
    });
    doc.dispatchEvent(new Event('visibilitychange'));
    doc.dispatchEvent(new Event('visibilitychange'));
    assert.equal(calls, 1);
  });

  it('updates active when visible or focused changes', () => {
    const { activity, doc, win, set } = setup();
    /** @type {boolean[]} */
    const active = [];
    activity.subscribe('active', (value) => active.push(value));

    set({ focused: false });
    win.dispatchEvent(new Event('blur'));
    set({ visible: false });
    doc.dispatchEvent(new Event('visibilitychange'));
    set({ focused: true });
    win.dispatchEvent(new Event('focus'));

    assert.deepEqual(active, [true, false]);
  });

  it('becomes inactive on pagehide and restores on pageshow', () => {
    const { activity, win } = setup();
    /** @type {boolean[]} */
    const visible = [];
    activity.subscribe('visible', (value) => visible.push(value));

    win.dispatchEvent(new Event('pagehide'));
    assert.deepEqual(activity.get(), { visible: false, focused: false, active: false });

    win.dispatchEvent(new Event('pageshow'));
    assert.deepEqual(activity.get(), { visible: true, focused: true, active: true });
    assert.deepEqual(visible, [true, false, true]);
  });

  it('stops calling back after unsubscribe', () => {
    const { activity, doc, set } = setup();
    let calls = 0;
    const off = activity.subscribe('visible', () => {
      calls += 1;
    });
    off();
    set({ visible: false });
    doc.dispatchEvent(new Event('visibilitychange'));
    assert.equal(calls, 1);
  });

  it('works without a DOM', () => {
    const activity = createActivity();
    assert.deepEqual(activity.get(), { visible: true, focused: true, active: true });
    /** @type {boolean[]} */
    const values = [];
    activity.subscribe('active', (value) => values.push(value));
    assert.deepEqual(values, [true]);
  });
});
