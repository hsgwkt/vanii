import elii, { computed } from 'elii';
import { helpUnlocked, settings } from '../../app/model.js';
import { se } from '../../audio.js';
import { Icon } from '../ui/Icon.js';
import { Modal } from '../ui/Modal.js';

const { html, css } = elii(import.meta.url);

let radioGroupSerial = 0;

const supportItems = /** @type {const} */ ([
  { level: /** @type {SupportLevel} */ ('min'), label: '最小', desc: '操作ガイドのみ表示します。' },
  { level: /** @type {SupportLevel} */ ('normal'), label: '標準', desc: '関連するマスを強調し、無効なメモを淡色にします。' },
  { level: /** @type {SupportLevel} */ ('max'), label: '最大', desc: '操作ガイドを置けるものだけに限定します。' },
]);

/**
 * @param {number} value
 * @returns {number}
 */
function snapVolume(value) {
  return Math.max(0, Math.min(100, Math.round(value / 10) * 10));
}

/**
 * @param {Event} event
 * @param {'sound' | 'bgm'} key
 */
function onVolumeInput(event, key) {
  const value = snapVolume(Number(/** @type {HTMLInputElement} */ (event.currentTarget).value));
  const current = settings.get();
  if (key === 'sound') {
    if (current.sound === value) return;
    settings.set({ ...current, sound: value });
    if (value > 0) queueMicrotask(() => se.click.play());
  } else {
    if (current.bgm === value) return;
    settings.set({ ...current, bgm: value });
  }
}

/**
 * @param {string} label
 * @param {'sound' | 'bgm'} key
 */
function volumeRow(label, key) {
  const value = computed(() => snapVolume(key === 'sound' ? settings.get().sound : settings.get().bgm));
  const fillStyle = computed(() => ({ width: `${value.get()}%` }));
  const thumbStyle = computed(() => ({ left: `calc(0.32rem + (100% - 0.64rem) * ${value.get() / 100})` }));

  return html`
  <label class="vol-item">
    <span class="vol-label">${label}</span>
    <span class="slider">
      <span class="ticks" aria-hidden="true">
        ${Array.from({ length: 11 }, (_, i) => html`<span class=${{ tick: true, major: i === 0 || i === 5 || i === 10 }}></span>`)}
      </span>
      <span class="rail" aria-hidden="true">
        <span class="rail-fill" style=${fillStyle}></span>
      </span>
      <span class="thumb" aria-hidden="true" style=${thumbStyle}></span>
      <input
        class="range"
        type="range"
        min="0"
        max="100"
        step="10"
        value=${value}
        oninput=${(/** @type {Event} */ event) => onVolumeInput(event, key)}
      />
    </span>
  </label>`;
}

export function Settings() {
  const radioName = `settings-support-${++radioGroupSerial}`;
  const supportIndex = computed(() => {
    const level = settings.get().support;
    const index = supportItems.findIndex((item) => item.level === level);
    return index === -1 ? 1 : index;
  });
  const supportUnlocked = computed(() => helpUnlocked.get().ids.includes('assist'));

  return Modal({
    dismiss: true,
    content: html`
    <div class="settings">
      <div class="head">
        <span class="tower" aria-hidden="true">${Icon('tower')}</span>
        <h2 class="title">設定</h2>
        <span class="dots" aria-hidden="true"></span>
      </div>
      <div class="body">
        <div class="vol-block">
          ${volumeRow('効果音', 'sound')}
          ${volumeRow('BGM', 'bgm')}
        </div>
        ${computed(() =>
          supportUnlocked.get()
            ? html`
          <div class="support-wrap">
            <div class="divider" aria-hidden="true"></div>
            <div class="support">
              <h3 class="display">サポート表示</h3>
              <fieldset class="radio-list">
                ${supportItems.map((item, i) => {
                  const checked = computed(() => supportIndex.get() === i);
                  return html`
                  <label class=${computed(() => ({ 'radio-opt': true, checked: checked.get() }))}>
                    <input
                      class="radio-input"
                      type="radio"
                      name=${radioName}
                      value=${item.level}
                      checked=${checked}
                      onchange=${() => {
                        settings.set({ ...settings.get(), support: item.level });
                        se.click.play();
                      }}
                    />
                    <span class="radio-rail" aria-hidden="true"><span class="radio-dot"></span></span>
                    <span class="radio-copy">
                      <span class="radio-name">${item.label}</span>
                      <span class="radio-desc">${item.desc}</span>
                    </span>
                  </label>`;
                })}
              </fieldset>
            </div>
          </div>`
            : null,
        )}
      </div>
    </div>`,
  });
}

css`
  .settings {
    display: flex;
    flex-direction: column;
    max-height: 100%;
    font-family: var(--font-ui);
    background: #f7f5ee;
    border: 0.11rem solid var(--border);
    border-radius: 0.85rem;
    box-shadow:
      0 0 0 0.09rem #fff,
      0.34rem 0.34rem 0 0.09rem var(--photo-shadow, #3c497a);
    overflow: hidden;
  }

  .head {
    flex: none;
    display: flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.65rem 0.9rem;
    background: linear-gradient(180deg, #f7f5ee 0 50%, #e9e6dc 50% 100%);
    border-bottom: 0.09rem solid rgb(89 99 125 / 0.42);
  }

  .tower {
    display: block;
    width: 0.95rem;
    height: 0.95rem;
    color: var(--border);
    flex: none;

    > svg {
      width: 100%;
      height: 100%;
    }
  }

  .title {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--border);
    letter-spacing: 0.04em;
  }

  .dots {
    margin-left: auto;
    width: 1.7rem;
    height: 0.88rem;
    opacity: 0.55;
    background-image: radial-gradient(#7d879e 0.08rem, transparent 0.08rem);
    background-size: 0.34rem 0.34rem;
  }

  .body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    display: grid;
    gap: 0.82rem;
    padding: 0.9rem 0.95rem 1rem;
  }

  /* 音量スライダー：10 刻み目盛り横線＋左側太線＋無地の長細い矩形つまみ */
  .vol-block {
    display: grid;
    gap: 0.68rem;
  }

  .vol-item {
    display: grid;
    gap: 0.24rem;
  }

  .vol-label {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--border);
  }

  .slider {
    position: relative;
    height: 1.65rem;
    display: flex;
    align-items: center;
  }

  .rail {
    position: relative;
    width: 100%;
    height: 0.1rem;
    margin-inline: 0.32rem;
    background: rgb(89 99 125 / 0.52);
    border-radius: 999px;
  }

  .rail-fill {
    position: absolute;
    left: 0;
    top: 50%;
    height: 0.18rem;
    transform: translateY(-50%);
    background: var(--border);
    border-radius: 999px;
  }

  .ticks {
    position: absolute;
    inset: 0 0.32rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    pointer-events: none;
  }

  .tick {
    width: 0.08rem;
    height: 0.5rem;
    background: rgb(89 99 125 / 0.48);
    border-radius: 999px;

    &.major {
      height: 0.76rem;
      background: rgb(89 99 125 / 0.78);
    }
  }

  .thumb {
    position: absolute;
    top: 50%;
    width: 0.64rem;
    height: 1.38rem;
    transform: translate(-50%, -50%);
    border-radius: 0.18rem;
    background: #fff;
    border: 0.09rem solid var(--border);
    box-shadow: 0.1rem 0.1rem 0 var(--note-shadow, #c5cee2);
    pointer-events: none;
  }

  .range {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .slider:has(.range:focus-visible) .thumb {
    outline: 0.12rem solid var(--border);
    outline-offset: 0.1rem;
  }

  /* サポート表示：枠なし縦 3 段ラジオボタン＋縦線繋ぎ＋選択白丸／非選択中点 */
  .support-wrap {
    display: grid;
    gap: 0.82rem;
  }

  .divider {
    height: 0.09rem;
    background: rgb(89 99 125 / 0.35);
    margin-inline: -0.95rem;
  }

  .support {
    display: grid;
    gap: 0.62rem;
  }

  .display {
    margin: 0;
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--border);
  }

  .radio-list {
    border: 0;
    margin: 0;
    padding: 0;
    display: grid;
  }

  .radio-opt {
    position: relative;
    display: grid;
    grid-template-columns: 1.25rem minmax(0, 1fr);
    align-items: stretch;
    column-gap: 0.42rem;
    cursor: pointer;
  }

  .radio-input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .radio-rail {
    position: relative;
    display: block;
  }

  .radio-opt:not(:first-child) .radio-rail::before {
    content: '';
    position: absolute;
    left: 50%;
    top: 0;
    height: 0.48rem;
    width: 0.1rem;
    transform: translateX(-50%);
    background: rgb(89 99 125 / 0.52);
  }

  .radio-opt:not(:last-child) .radio-rail::after {
    content: '';
    position: absolute;
    left: 50%;
    top: 0.48rem;
    bottom: 0;
    width: 0.1rem;
    transform: translateX(-50%);
    background: rgb(89 99 125 / 0.52);
  }

  .radio-dot {
    position: absolute;
    left: 50%;
    top: 0.48rem;
    width: 0.36rem;
    height: 0.36rem;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: var(--border);
    z-index: 1;
  }

  .radio-opt.checked .radio-dot {
    width: 0.92rem;
    height: 0.92rem;
    background: #fff;
    border: 0.09rem solid var(--border);
    box-shadow: 0.09rem 0.09rem 0 var(--note-shadow, #c5cee2);
  }

  .radio-opt:has(.radio-input:focus-visible) .radio-dot {
    outline: 0.12rem solid var(--border);
    outline-offset: 0.1rem;
  }

  .radio-copy {
    display: grid;
    gap: 0.2rem;
    padding-bottom: 0.72rem;
  }

  .radio-opt:last-child .radio-copy {
    padding-bottom: 0.1rem;
  }

  .radio-name {
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--border);
    opacity: 0.72;
    line-height: 1.15;
  }

  .radio-desc {
    font-size: 0.7rem;
    color: var(--border);
    opacity: 0.58;
    line-height: 1.44;
  }

  .radio-opt.checked .radio-name {
    color: var(--border);
    opacity: 1;
  }

  .radio-opt.checked .radio-desc {
    color: var(--border);
    opacity: 0.85;
  }
`;
