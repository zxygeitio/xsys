import { BaseScene } from '../core/BaseScene.js';
import { Logger } from '../../utils/Logger.js';
import { Button } from '../ui/Button.js';

const logger = new Logger('MenuScene');

/**
 * MenuScene - 主菜单
 * @class
 * @extends BaseScene
 */
export class MenuScene extends BaseScene {
  /** @type {HTMLDivElement|null} */ #menuEl;
  /** @type {Button[]} */ #buttons = [];
  /** @type {Object|null} */ #saveLoadMenu = null;
  /** @type {Object|null} */ #settingsMenu = null;
  /** @type {HTMLElement|null} */ #overlayHost = null;
  /** @type {Function|null} */ #overlayEscHandler = null;
  /** @type {Function|null} */ #readyUnsubscribe = null;

  constructor(game) {
    super(game, 'menu');
  }

  async onEnter() {
    logger.info('Menu scene entered');
    try {
      this.#createUI();
      this.game.audioManager?.init();
      this.game.eventBus?.emit('audio:music:change', { mood: 'menu' });
      this.game.eventBus?.emit('state:menu');
      logger.info('Menu UI created');
    } catch (err) {
      logger.error('Menu onEnter error:', err);
    }
  }

  /**
   * 创建菜单 UI
   * @private
   */
  #createUI() {
    this.#menuEl = document.createElement('div');
    this.#menuEl.className = 'menu-container';
    this.#menuEl.innerHTML = `
      <div class="menu-bg"></div>
      <div class="menu-content">
        <header class="menu-masthead">
          <div>
            <h1 class="menu-title">OMEGA PROTOCOL</h1>
            <p class="menu-subtitle">DECRYPTION SHELL // OPERATOR CONSOLE</p>
          </div>
          <p class="menu-session-badge">GUEST // NODE_01</p>
        </header>
        <div class="menu-workspace">
          <section class="menu-control-panel" aria-label="会话操作">
            <p class="menu-section-label">SESSION CONTROL</p>
            <div class="menu-buttons"></div>
          </section>
          <aside class="menu-readout" aria-label="系统状态">
            <p class="menu-section-label">SYSTEM READOUT</p>
            <dl>
              <div><dt>LINK</dt><dd><span class="menu-status-dot"></span>SECURE</dd></div>
              <div><dt>PROFILE</dt><dd>OPERATOR / GUEST</dd></div>
              <div><dt>ARCHIVE</dt><dd>LOCAL // READY</dd></div>
              <div><dt>PROTOCOL</dt><dd>OMEGA-01</dd></div>
            </dl>
            <p class="menu-readout-note">SELECT A COMMAND TO INITIALIZE A SESSION.</p>
          </aside>
        </div>
        <p class="menu-footer">BUILD 1.0.0 // LOCAL SESSION</p>
      </div>
    `;
    this.#menuEl.style.cssText = `
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #070907;
      z-index: 50;
      font-family: 'Courier New', monospace;
      animation: fadeIn 1s ease-out;
      pointer-events: none;
    `;
    this.#menuEl.setAttribute('aria-busy', 'true');

    document.body.appendChild(this.#menuEl);

    const buttonsContainer = this.#menuEl.querySelector('.menu-buttons');

    // 场景切换的淡入结束后再开启交互，防止用户在遮罩覆盖期间点击导致操作丢失。
    this.#readyUnsubscribe = this.game.eventBus?.on('scene:ready', ({ name }) => {
      if (name !== 'menu') return;
      this.#menuEl?.style.setProperty('pointer-events', 'auto');
      this.#menuEl?.setAttribute('aria-busy', 'false');
      this.#readyUnsubscribe?.();
      this.#readyUnsubscribe = null;
    }) || null;

    const hasSave = this.#hasSave();

    const buttons = [
      {
        text: hasSave ? '继续游戏' : '开始游戏',
        onClick: () => this.#startGame(),
      },
      ...(hasSave ? [{
        text: '读取存档',
        onClick: () => this.#showLoadDialog(),
      }] : []),
      {
        text: '设置',
        onClick: () => this.#showSettings(),
      },
      {
        text: '制作人员',
        onClick: () => this.#showCredits(),
      },
    ];

    buttons.forEach((config) => {
      const btn = new Button(config);
      btn.element = btn.createElement();
      btn.element.classList.add('menu-button');
      btn.element.style.cssText = `
        display: block;
        width: 240px;
        margin: 8px auto;
        padding: 14px 24px;
        background: transparent;
        border: 0;
        color: inherit;
        font-family: inherit;
        font-size: 16px;
        letter-spacing: 0.15em;
        cursor: pointer;
        text-align: center;
        transition: all 0.2s;
      `;
      btn.show();
      buttonsContainer.appendChild(btn.element);
      this.#buttons.push(btn);
    });
  }

  /**
   * 检查是否有存档
   * @returns {boolean}
   * @private
   */
  #hasSave() {
    const saves = this.game.saveManager.listSaves();
    return saves.length > 0;
  }

  /**
   * 开始游戏
   * @private
   */
  async #startGame() {
    logger.info('Starting game');
    await this.game.sceneManager.switchTo('game', { chapter: 1 });
  }

  /**
   * 显示读档对话框
   * @private
   */
  async #showLoadDialog() {
    const { SaveLoadMenu } = await import('../ui/SaveLoadMenu.js');
    if (this.#saveLoadMenu) {
      this.#saveLoadMenu.destroy();
    }
    this.#saveLoadMenu = new SaveLoadMenu(this.game, 'load', () => this.#closeOverlay());
    this.#openOverlay(this.#saveLoadMenu);
  }

  /**
   * 显示设置
   * @private
   */
  async #showSettings() {
    const { SettingsMenu } = await import('../ui/SettingsMenu.js');
    if (this.#settingsMenu) {
      this.#settingsMenu.destroy();
    }
    this.#settingsMenu = new SettingsMenu(this.game, () => this.#closeOverlay());
    this.#openOverlay(this.#settingsMenu);
  }

  /**
   * 打开覆盖层（统一管理）
   * @param {Object} component
   * @private
   */
  #openOverlay(component) {
    if (this.#overlayHost) {
      this.#overlayHost.remove();
    }
    component.show();
    this.#overlayHost = document.createElement('div');
    this.#overlayHost.className = 'overlay-host';
    document.body.appendChild(this.#overlayHost);

    // 等下一帧再 appendChild，确保 CSS 动画能播放
    requestAnimationFrame(() => {
      this.#overlayHost.appendChild(component.element);
    });

    // Esc 关闭
    this.#overlayEscHandler = (e) => {
      if (e.key === 'Escape') {
        this.#closeOverlay();
      }
    };
    window.addEventListener('keydown', this.#overlayEscHandler);
  }

  /**
   * 关闭覆盖层
   * @private
   */
  #closeOverlay() {
    if (this.#overlayHost) {
      this.#overlayHost.remove();
      this.#overlayHost = null;
    }
    if (this.#saveLoadMenu) {
      this.#saveLoadMenu.destroy();
      this.#saveLoadMenu = null;
    }
    if (this.#settingsMenu) {
      this.#settingsMenu.destroy();
      this.#settingsMenu = null;
    }
    if (this.#overlayEscHandler) {
      window.removeEventListener('keydown', this.#overlayEscHandler);
      this.#overlayEscHandler = null;
    }
  }

  /**
   * 显示制作人员
   * @private
   */
  #showCredits() {
    const overlay = document.createElement('div');
    overlay.className = 'credits-overlay';
    overlay.innerHTML = `
      <div class="credits-backdrop"></div>
      <div class="credits-container">
        <h2 class="credits-title">OMEGA PROTOCOL</h2>
        <p class="credits-subtitle">SYSTEM ARCHIVE // CREDITS</p>
        <div class="credits-section">
          <h3>开发</h3>
          <p>游戏设计 / 程序 / 美术 / 剧情</p>
        </div>
        <div class="credits-section">
          <h3>设计方向</h3>
          <p>命令行终端 · 数字档案 · 故障分析</p>
        </div>
        <div class="credits-section">
          <h3>技术栈</h3>
          <p>纯 JavaScript + HTML5 Canvas + Web Audio API</p>
        </div>
        <p class="credits-version">v1.0.0 · 2026</p>
        <button class="credits-close">关闭</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const close = () => {
      overlay.remove();
      window.removeEventListener('keydown', escHandler);
    };
    overlay.querySelector('.credits-close').addEventListener('click', close);
    const escHandler = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', escHandler);
  }

  onExit() {
    this.#readyUnsubscribe?.();
    this.#readyUnsubscribe = null;
    this.#closeOverlay();
    this.#buttons.forEach((btn) => btn.destroy());
    this.#buttons = [];
    this.#menuEl?.remove();
    this.#menuEl = null;
  }

  onUpdate(_dt) {}

  onRender(_ctx, _alpha) {
    // 主菜单不需要 Canvas 渲染（UI 都在 HTML 中）
  }
}
