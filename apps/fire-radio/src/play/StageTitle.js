import elii from 'elii';

const { html, css } = elii(import.meta.url);

/**
 * プレイ画面のポラロイド下余白に表示するステージ名とサブタイトル。
 *
 * @param {Pick<Stage, 'name' | 'subtitle'>} props
 */
export function StageTitle({ name, subtitle }) {
  return html`
  <div class="stage-title">${name}<wbr /> ${subtitle}</div>`;
}

css`
  .stage-title {
    font-size: 1.05rem;
    line-height: 1.2;
    letter-spacing: 0.03em;
    color: var(--border);
  }
`;
