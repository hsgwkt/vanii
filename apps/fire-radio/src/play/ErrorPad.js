import elii from 'elii';
import { IconButton } from '../shared/ui/IconButton.js';

const { html, css } = elii(import.meta.url);

/**
 * 盤面生成に失敗したときの操作段。上下極薄ツートンの「マップへ」ボタンのみを出す。
 *
 * @param {{ onBack: () => void }} props
 */
export function ErrorPad({ onBack }) {
  return html`
  <div class="error-pad">
    ${IconButton({
      icon: 'back',
      label: 'マップへ戻る',
      text: 'マップへ',
      border: true,
      shadow: true,
      twoTone: true,
      onclick: onBack,
    })}
  </div>`;
}

css`
  .error-pad {
    display: grid;
    place-items: center;
    padding-top: 0.5rem;
    --icon-color: #f7f5ee;
    --icon-bot: #e9e6dc;
  }

  @media (orientation: landscape) {
    .error-pad {
      padding-top: 0;
    }
  }
`;
