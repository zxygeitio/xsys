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
  /** @type {HTMLElement|null} */ #creditsOverlay = null;
  /** @type {Function|null} */ #creditsEscHandler = null;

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
              <div><dt>PROFILE</dt><dd>OPERATOR / ${this.#profileLabel()}</dd></div>
              <div><dt>ARCHIVE</dt><dd>${this.#archiveLabel()}</dd></div>
              <div><dt>PROTOCOL</dt><dd>${this.#protocolLabel()}</dd></div>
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
    const chapterSelectAvailable = this.#isChapterSelectAvailable();

    const buttons = [
      {
        text: hasSave ? '继续游戏' : '开始游戏',
        onClick: () => this.#startGame(),
      },
      ...(hasSave ? [{
        text: '读取存档',
        onClick: () => this.#showLoadDialog(),
      }] : []),
      ...(chapterSelectAvailable ? [{
        text: 'CHAPTER SELECT',
        onClick: () => this.#showChapterSelect(),
      }] : []),
      {
        text: 'CODEX 知识库',
        onClick: () => this.#emitPlaceholder('menu:open', { view: 'codex' }),
      },
      {
        text: 'ACHIEVEMENTS',
        onClick: () => this.#emitPlaceholder('menu:open', { view: 'achievements' }),
      },
      {
        text: '设置',
        onClick: () => this.#showSettings(),
      },
      {
        text: '制作人员',
        onClick: () => this.#showCredits(),
      },
      {
        text: 'EXIT',
        onClick: () => this.#handleExit(),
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
   * 章节选择是否可用
   * 条件：通关过第 20 章（chapter_20_cleared = true）或 ?debug 模式
   * @returns {boolean}
   * @private
   */
  #isChapterSelectAvailable() {
    if (typeof window !== 'undefined' && window.location?.search?.includes('debug')) {
      return true;
    }
    return Boolean(this.game.variables?.get?.('chapter_20_cleared'));
  }

  /**
   * 通关前的玩家档案标签
   * @returns {string}
   * @private
   */
  #profileLabel() {
    return this.game.variables?.get?.('chapter_20_cleared') ? 'OPERATOR / CLEARED' : 'OPERATOR / GUEST';
  }

  /**
   * 档案可读状态
   * @returns {string}
   * @private
   */
  #archiveLabel() {
    if (this.game.variables?.get?.('chapter_20_cleared')) return 'LOCAL // ARCHIVED';
    return 'LOCAL // READY';
  }

  /**
   * 协议当前状态
   * @returns {string}
   * @private
   */
  #protocolLabel() {
    const route = this.game.variables?.get?.('final_ending_id');
    if (route) return `OMEGA-0${route}`;
    return 'OMEGA-01';
  }

  /**
   * 显示章节选择覆盖层（最小可用形态）
   * 当前直接 toast 提示"章节选择暂未开放"——文档/UI 智能体后续接入完整覆盖层。
   * @private
   */
  #showChapterSelect() {
    this.game.eventBus?.emit('menu:open', { view: 'chapter-select' });
    this.game.eventBus?.emit('toast:show', {
      title: 'CHAPTER SELECT',
      message: '章节选择界面暂未开放，请稍后。',
      icon: '◇',
    });
  }

  /**
   * 通用占位处理器：CODEX / ACHIEVEMENTS / 章节选择等按钮先发语义事件，
   * 完整覆盖层由其他智能体后续实现。本任务只让按钮形态落地，并 toast 提示。
   * @param {string} eventName
   * @param {{view: string}} payload
   * @private
   */
  #emitPlaceholder(eventName, payload) {
    this.game.eventBus?.emit(eventName, payload);
    const labelMap = {
      codex: 'CODEX VIEW · COMING IN NEXT SESSION',
      achievements: 'ACHIEVEMENTS VIEW · COMING IN NEXT SESSION',
      'chapter-select': 'CHAPTER SELECT · COMING IN NEXT SESSION',
    };
    const label = labelMap[payload?.view] || `${payload?.view || 'VIEW'} · COMING IN NEXT SESSION`;
    this.game.eventBus?.emit('toast:show', {
      title: payload?.view?.toUpperCase?.() || 'VIEW',
      message: label,
      icon: '◇',
    });
  }

  /**
   * 退出按钮：浏览器环境关闭窗口；非浏览器/Tauri/Cordova 等场景直接 reload。
   * 使用 confirm 防止误触。
   * @private
   */
  #handleExit() {
    const confirmed = confirm('确定要退出 OMEGA PROTOCOL 吗？');
    if (!confirmed) return;
    // 尝试关闭窗口；浏览器安全策略可能拒绝。
    try {
      window.close();
    } catch (err) {
      logger.warn('window.close() failed:', err);
    }
    // 兜底：跳到一个空页面避免玩家停留在半透明菜单
    setTimeout(() => {
      try {
        window.location.href = 'about:blank';
      } catch (err) {
        // 忽略
      }
    }, 50);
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
    // await import 期间菜单可能已退场（onExit 已执行），此时不再挂载覆盖层。
    if (!this.#menuEl) return;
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
    // 同 #showLoadDialog：import 完成时菜单可能已退场。
    if (!this.#menuEl) return;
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

    // 等下一帧再 appendChild，确保 CSS 动画能播放。
    // 若这一帧内覆盖层被关闭（#closeOverlay 置空宿主），跳过挂载，避免 TypeError。
    requestAnimationFrame(() => {
      this.#overlayHost?.appendChild(component.element);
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
    // 防重复打开：先清理上一次的覆盖层与监听
    this.#closeCredits();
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
    this.#creditsOverlay = overlay;

    const escHandler = (e) => {
      if (e.key === 'Escape') this.#closeCredits();
    };
    overlay.querySelector('.credits-close').addEventListener('click', () => this.#closeCredits());
    window.addEventListener('keydown', escHandler);
    this.#creditsEscHandler = escHandler;
  }

  /**
   * 关闭制作人员覆盖层并解除其 window 监听。
   * @private
   */
  #closeCredits() {
    if (this.#creditsEscHandler) {
      window.removeEventListener('keydown', this.#creditsEscHandler);
      this.#creditsEscHandler = null;
    }
    this.#creditsOverlay?.remove();
    this.#creditsOverlay = null;
  }

  onExit() {
    this.#readyUnsubscribe?.();
    this.#readyUnsubscribe = null;
    this.#closeOverlay();
    this.#closeCredits();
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
