import elii from 'elii';
import { helpIdsFor, helpPage } from '../game/help.js';
import { Button } from '../shared/ui/Button.js';
import { Icon } from '../shared/ui/Icon.js';
import { Help } from '../shared/modals/Help.js';

const { html, css } = elii(import.meta.url);

/**
 * @param {{ spec: Spec }} props
 */
export function Rules({ spec }) {
  const ids = helpIdsFor(spec).filter((id) => id !== 'basic' && id !== 'size6' && id !== 'secret');
  if (ids.length === 0) return null;
  return html`
  <div class="rules">
    ${ids.map((id) => rule(id))}
  </div>`;
}

/**
 * @param {HelpId} id
 */
function rule(id) {
  const page = helpPage(id);
  const title = page?.title ?? '';
  const dialog = Help({ ids: [id], start: 0, mode: 'single' });
  return html`
  <span class="rule">
    ${Button({
      label: `${title || 'ルール'}のヘルプ`,
      command: 'show-modal',
      commandfor: dialog.id,
      children: [Icon('help', { border: true }), html`<span class="title">${title}</span>`],
    })}
    ${dialog}
  </span>`;
}

css`
  .rules {
    display: flex;
    flex-wrap: wrap-reverse;
    row-gap: 0.35rem;
  }

  .rule {
    position: relative;
    z-index: calc(sibling-count() - sibling-index() + 1);
    display: inline-flex;
    isolation: isolate;

    &:not(:first-child) {
      margin-left: -0.45rem;
    }

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 0;
      border-radius: 0.14rem;
      background: var(--photo-shadow, #294673);
      transform-origin: 0% 100%;
      transform: translate(0.03rem, 0.02rem) rotate(2deg);
      pointer-events: none;
    }

    &:nth-child(odd) {
      transform: rotate(-6.2deg);
    }

    &:nth-child(even) {
      transform: rotate(-4.8deg);
    }

    &:nth-child(3n) {
      transform: rotate(-5.5deg);
    }

    @supports (rotate: random(0deg, 1deg)) {
      &:nth-child(n) {
        transform: none;
        rotate: random(-7.5deg, -4.5deg);
        translate: 0 random(-0.06rem, 0.06rem);
      }
    }

    > button {
      position: relative;
      z-index: 1;
      display: inline-flex;
      align-items: center;
      gap: 0.18rem;
      padding: 0.28rem 0.48rem 0.28rem 0.54rem;
      border: 0.08rem solid var(--border);
      border-radius: 0.14rem;
      background: var(--note-bg, #fff3a8);
      color: var(--border);
      font-size: 0.75rem;
      line-height: 1;
      white-space: nowrap;
      overflow: hidden;

      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 0.22rem;
        background: var(--sticky-tab, color-mix(in srgb, var(--note-bg, #fff3a8) 55%, var(--border)));
        border-right: 0.06rem solid rgb(from var(--border) r g b / 0.38);
        pointer-events: none;
      }

      > svg {
        display: block;
        width: 0.9rem;
        height: 0.9rem;
        flex: none;
        color: #fff;
      }
    }
  }
`;
