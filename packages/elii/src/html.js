/**
 * @typedef {(strings: TemplateStringsArray, ...values: unknown[]) => HTMLElement | SVGElement} HtmlTag
 */
/**
 * @typedef {(name: string) => string} ClassTransform
 */
/**
 * @typedef {object} EventBinding
 * @property {EventListener} handler
 * @property {AddEventListenerOptions | boolean} [options]
 */
/**
 * @typedef {object} CreateHtmlOptions
 * @property {ClassTransform} [transformClass]
 */
import { build } from 'h-tag';
import { effect, isSignal, toValue, untrack } from 'signals';
import { isPlainObject, moveBefore } from './utils.js';
export const html = createHtml();

const svgTags = [
  // 'a',
  'animate',
  'circle',
  'defs',
  'desc',
  'ellipse',
  'filter',
  'g',
  'image',
  'line',
  'marker',
  'mask',
  'metadata',
  'mpath',
  'path',
  'pattern',
  'polygon',
  'polyline',
  'rect',
  // 'script',
  'set',
  'stop',
  // 'style',
  'svg',
  'switch',
  'symbol',
  'text',
  // 'title',
  'tspan',
  'use',
  'view',
];

/**
 * @param {CreateHtmlOptions} [options]
 * @returns {HtmlTag}
 */
export function createHtml(options) {
  const transformClass = options?.transformClass ?? ((x) => x);

  return build.bind((type, props, ...children) => {
    const tag = String(type);
    const isSvg = svgTags.includes(tag) || /.[A-Z]/.test(tag);
    const el = isSvg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
    for (const [name, value] of Object.entries(props)) {
      effect(() => setAttr(el, name, toValue(value), transformClass), { immediate: true });
    }
    appendPart(el, null, children);
    return el;
  });
}

/**
 * @param {HTMLElement | SVGElement} el
 * @param {string} name
 * @param {unknown} value
 * @param {ClassTransform} transformClass
 */
function setAttr(el, name, value, transformClass) {
  if (name.startsWith('on')) {
    if (typeof value === 'function') {
      setEvent(el, name.slice(2), /** @type {EventBinding} */ ({ handler: value }));
    } else if (isPlainObject(value) && typeof value.handler === 'function') {
      setEvent(el, name.slice(2), /** @type {EventBinding} */ (value));
    }
  } else if (name === 'ref') {
    if (typeof value === 'function') untrack(() => value(el));
  } else if (name === 'class') {
    const classes = classTokens(value).map(transformClass).join(' ');
    if (!classes) el.removeAttribute('class');
    else if (el instanceof HTMLElement) el.className = classes;
    else el.setAttribute('class', classes);
  } else if (name === 'style') {
    if (isPlainObject(value)) {
      el.style.cssText = '';
      for (const [k, v] of Object.entries(value)) {
        if (v == null) continue;
        if (k in el.style) Object.assign(el.style, { [k]: String(v) });
        else el.style.setProperty(k, String(v));
      }
    } else el.style.cssText = String(value ?? '');
  } else if (name in el && el instanceof HTMLElement) {
    /** @type {HTMLElement & Record<string, unknown>} */ (el)[name] = value;
  } else {
    if (value === true) el.setAttribute(name, '');
    else if (value === false || value == null) el.removeAttribute(name);
    else el.setAttribute(name, String(value));
  }
}

const listeners = /** @type {WeakMap<Element, Map<string, EventBinding>>} */ (new WeakMap());

/**
 * @param {Element} el
 * @param {string} type
 * @param {EventBinding} binding
 */
function setEvent(el, type, binding) {
  let map = listeners.get(el);
  if (!map) listeners.set(el, (map = new Map()));
  const prev = map.get(type);
  if (prev) el.removeEventListener(type, prev.handler, prev.options);
  map.set(type, binding);
  el.addEventListener(type, binding.handler, binding.options);
}

/**
 * @param {unknown} value
 * @returns {string[]}
 */
function classTokens(value) {
  if (typeof value === 'string') return value.split(/\s+/).filter(Boolean);
  if (Array.isArray(value)) return value.flatMap((v) => classTokens(toValue(v)));
  if (isPlainObject(value)) return Object.keys(value).filter((key) => toValue(value[key]));
  return [];
}

/**
 * @param {ParentNode} parent
 * @param {Node | null} before
 * @param {unknown} part
 * @returns {Node | null}
 */
function appendPart(parent, before, part) {
  if (part == null || part === '') return null;
  if (part instanceof DocumentFragment) return [...part.childNodes].reduce((acc, p) => insertAfter(parent, acc, p), before);
  if (part instanceof Node) return insertAfter(parent, before, part);
  if (Array.isArray(part)) return part.reduce((acc, p) => appendPart(parent, acc, p) ?? acc, before);
  if (isSignal(part)) {
    const [start, end] = [document.createComment(''), document.createComment('')];
    appendPart(parent, before, [start, end]);
    const apply = () => {
      if (!start.parentNode) return;
      let last = appendPart(start.parentNode, start, part.get()) ?? start;
      while (last.nextSibling && last.nextSibling !== end) last.nextSibling.remove();
    };
    effect(apply, { immediate: true });
    return end;
  }
  return insertAfter(parent, before, String(part));
}

/**
 * @param {ParentNode} parent
 * @param {Node | null} before
 * @param {Node | string} value
 * @returns {Node | null}
 */
function insertAfter(parent, before, value) {
  const next = before ? before.nextSibling : parent.firstChild;
  if (next instanceof Text && typeof value === 'string') {
    next.nodeValue = value;
    return next;
  }
  const node = typeof value === 'string' ? document.createTextNode(value) : value;
  if (next !== node) moveBefore(parent, node, next);
  return node;
}
