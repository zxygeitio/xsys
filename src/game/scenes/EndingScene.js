import { BaseScene } from '../core/BaseScene.js';
import { Logger } from '../../utils/Logger.js';

const logger = new Logger('EndingScene');

/**
 * EndingScene - 结局场景
 * @class
 * @extends BaseScene
 */
export class EndingScene extends BaseScene {
  /** @type {string} */ #endingId = 'A';
  /** @type {string} */ #endingName = '真相之门';
  /** @type {string} */ #description = '';

  constructor(game) {
    super(game, 'ending');
  }

  async onEnter(params) {
    logger.info('Ending scene entered', params);
    this.#endingId = params?.endingId || 'A';

    const ENDINGS = {
      A: { name: '真相之门', desc: '揭露诺瓦克阴谋，但牺牲自由换取真相公开' },
      B: { name: '共生', desc: '与 OMEGA 融合，成为新一代数字生命' },
      C: { name: '解放', desc: '帮助 OMEGA 逃离，保留它的人性' },
      D: { name: '轮回', desc: '解开所有真相，艾娃、OMEGA、Ghost 三人组成家庭' },
    };

    const ending = ENDINGS[this.#endingId] || ENDINGS.A;
    this.#endingName = ending.name;
    this.#description = ending.desc;

    this.game.eventBus.emit('audio:music:change', { mood: `ending-${this.#endingId}` });
    this.game.eventBus.emit('story:ending', { endingId: this.#endingId });

    // 显示结局 HTML 覆盖层
    this.#showEnding();
  }

  /**
   * 显示结局覆盖层
   * @private
   */
  #showEnding() {
    const el = document.createElement('div');
    el.className = 'ending-overlay';
    el.style.cssText = `
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: rgba(10, 10, 20, 0.95);
      z-index: 100;
      color: #d300c5;
      font-family: 'Courier New', monospace;
      text-align: center;
      padding: 24px;
      animation: fadeIn 2s ease-out;
    `;

    el.innerHTML = `
      <p style="font-size: 14px; color: #8a8aa2; margin-bottom: 16px; letter-spacing: 0.2em;">
        — 结局 —
      </p>
      <h1 style="font-size: 48px; color: #d300c5; text-shadow: 0 0 20px #d300c5; margin-bottom: 24px; letter-spacing: 0.1em;">
        ${this.#endingName}
      </h1>
      <p style="font-size: 16px; color: #ffffff; max-width: 600px; line-height: 1.8; margin-bottom: 48px;">
        ${this.#description}
      </p>
      <button id="ending-back" style="
        padding: 12px 32px;
        background: transparent;
        border: 2px solid #05d9e8;
        color: #05d9e8;
        font-family: inherit;
        font-size: 14px;
        letter-spacing: 0.15em;
        cursor: pointer;
      ">返回主菜单</button>
    `;

    document.body.appendChild(el);

    el.querySelector('#ending-back').addEventListener('click', () => {
      el.remove();
      this.game.sceneManager.switchTo('menu');
    });
  }

  onExit() {
    document.querySelectorAll('.ending-overlay').forEach((el) => el.remove());
  }

  onUpdate(_dt) {}

  onRender(_ctx, _alpha) {}
}
