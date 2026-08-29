import { BaseScene } from '../core/BaseScene.js';
import { Logger } from '../../utils/Logger.js';

const logger = new Logger('EndingScene');

/**
 * EndingScene - 结局场景
 *
 * 显示结局覆盖层，并提供 4 个收尾按钮：
 *   - ENTER CODEX       → 跳到 MenuScene + 触发 codex 视图
 *   - VIEW ACHIEVEMENTS → 跳到 MenuScene + 触发 achievements 视图
 *   - NEW GAME+         → 重置 variables/achievements（保留 second-run 隐藏成就）并回到 MenuScene
 *   - CONTINUE SAVED    → 读取最近一次存档，跳到对应章节
 *
 * 注意：完整的新覆盖层 UI 由文档智能体后续实现；当前按钮先放上并用语义事件
 * （menu:open / chapter:select / game:reset 等）打通接口。
 * @class
 * @extends BaseScene
 */
export class EndingScene extends BaseScene {
  /** @type {string} */ #endingId = 'A';
  /** @type {string} */ #endingName = '真相之门';
  /** @type {string} */ #description = '';
  /** @type {HTMLElement|null} */ #overlay = null;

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
    // chapter-20.json 已经在每个结局分支末尾 emit 了 story:ending；此处再发一次
    // 也会被 AchievementManager 去重，不会产生副作用。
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
      <div class="ending-actions" style="display: flex; flex-direction: column; gap: 10px; align-items: center;">
        ${this.#renderButton('ending-codex', 'ENTER CODEX', '#05d9e8')}
        ${this.#renderButton('ending-achievements', 'VIEW ACHIEVEMENTS', '#05d9e8')}
        ${this.#renderButton('ending-new-game', 'NEW GAME+', '#d300c5')}
        ${this.#renderButton('ending-continue', 'CONTINUE SAVED', '#8a8aa2')}
        ${this.#renderButton('ending-back', 'RETURN TO MENU', '#8a8aa2')}
      </div>
    `;

    document.body.appendChild(el);
    this.#overlay = el;

    el.querySelector('#ending-codex').addEventListener('click', () => this.#openCodex());
    el.querySelector('#ending-achievements').addEventListener('click', () => this.#openAchievements());
    el.querySelector('#ending-new-game').addEventListener('click', () => this.#newGamePlus());
    el.querySelector('#ending-continue').addEventListener('click', () => this.#continueSaved());
    el.querySelector('#ending-back').addEventListener('click', () => this.#backToMenu());
  }

  /**
   * 渲染按钮 HTML（统一风格）
   * @param {string} id
   * @param {string} label
   * @param {string} color
   * @returns {string}
   * @private
   */
  #renderButton(id, label, color) {
    return `
      <button id="${id}" class="ending-button" style="
        padding: 12px 32px;
        background: transparent;
        border: 2px solid ${color};
        color: ${color};
        font-family: inherit;
        font-size: 14px;
        letter-spacing: 0.15em;
        cursor: pointer;
        min-width: 280px;
        transition: all 0.2s;
      ">${label}</button>
    `;
  }

  /**
   * 打开 CODEX 视图
   * @private
   */
  async #openCodex() {
    logger.info('Open codex from ending');
    this.#removeOverlay();
    // 发出语义事件，由 MenuScene 接住后展示覆盖层
    this.game.eventBus?.emit('menu:open', { view: 'codex' });
    await this.game.sceneManager.switchTo('menu');
  }

  /**
   * 打开成就墙
   * @private
   */
  async #openAchievements() {
    logger.info('Open achievements from ending');
    this.#removeOverlay();
    this.game.eventBus?.emit('menu:open', { view: 'achievements' });
    await this.game.sceneManager.switchTo('menu');
  }

  /**
   * New Game+：重置变量/图鉴/成就（保留 second-run 隐藏成就）并回到主菜单
   * @private
   */
  async #newGamePlus() {
    logger.info('Starting new game plus');
    this.#removeOverlay();

    // 保留 second-run 隐藏成就 —— 用于追踪"通关后开始新游戏"
    const secondRunId = 'second-run';
    const hadSecondRun = this.game.achievements?.getUnlocked?.().includes(secondRunId);

    // 重置变量与图鉴
    this.game.variables?.reset?.();
    this.game.codex?.reset?.();

    // 重置成就，保留 second-run（如果曾经解锁过）
    this.game.achievements?.reset?.();
    if (hadSecondRun) {
      this.game.achievements?.unlock?.(secondRunId);
    }

    this.game.eventBus?.emit('game:reset', { mode: 'new-game-plus' });
    this.game.eventBus?.emit('toast:show', {
      title: 'New Game+',
      message: hadSecondRun ? '隐藏成就 second-run 已保留' : '新轮回开始',
      icon: '↻',
    });
    await this.game.sceneManager.switchTo('menu');
  }

  /**
   * 继续最近的存档
   * @private
   */
  async #continueSaved() {
    logger.info('Continue from latest save');
    const saves = this.game.saveManager?.listSaves?.() || [];
    if (!saves.length) {
      this.game.eventBus?.emit('toast:show', {
        title: '无存档',
        message: '当前没有可用的存档。',
        icon: '⚠',
      });
      return;
    }

    // 列表已按时间戳降序，第一个即最新
    const latest = saves[0];
    const slot = latest.slot;

    // 加载存档到当前游戏状态
    const data = this.game.saveManager.load(slot);
    if (!data) {
      this.game.eventBus?.emit('toast:show', {
        title: '读取失败',
        message: '存档读取失败，请稍后重试。',
        icon: '⚠',
      });
      return;
    }

    this.#removeOverlay();
    const targetChapter = data?.chapter || 1;
    this.game.eventBus?.emit('chapter:select', { chapter: targetChapter });
    await this.game.sceneManager.switchTo('game', { chapter: targetChapter });
  }

  /**
   * 返回主菜单
   * @private
   */
  async #backToMenu() {
    logger.info('Back to menu from ending');
    this.#removeOverlay();
    await this.game.sceneManager.switchTo('menu');
  }

  /**
   * 移除覆盖层
   * @private
   */
  #removeOverlay() {
    if (this.#overlay) {
      this.#overlay.remove();
      this.#overlay = null;
    } else {
      document.querySelectorAll('.ending-overlay').forEach((el) => el.remove());
    }
  }

  onExit() {
    this.#removeOverlay();
  }

  onUpdate(_dt) {}

  onRender(_ctx, _alpha) {}
}