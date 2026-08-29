import { BaseScene } from '../core/BaseScene.js';
import { Logger } from '../../utils/Logger.js';

const logger = new Logger('BootScene');

/**
 * BootScene - 启动场景（加载资源）
 * @class
 * @extends BaseScene
 */
export class BootScene extends BaseScene {
  /** @type {Array} */ #assets = [];
  /** @type {HTMLElement|null} */ #progressFill;
  /** @type {HTMLElement|null} */ #progressText;

  constructor(game) {
    super(game, 'boot');
  }

  async onEnter() {
    logger.info('Boot scene entered');

    // 资源准备完成前始终保留加载屏，避免向玩家暴露空白画布。
    const loading = document.getElementById('loading-screen');
    const canvasWrapper = document.getElementById('game-canvas-wrapper');
    loading?.classList.remove('hidden');
    canvasWrapper?.classList.add('hidden');

    this.#progressFill = document.getElementById('progress-fill');
    this.#progressText = document.getElementById('progress-text');

    this.#setupAssets();
    this.#setupListeners();

    // 加载超时保护（30 秒）
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('资源加载超时（30秒）')), 30000);
    });

    try {
      logger.info('开始加载资源...');
      await Promise.race([this.#loadAll(), timeoutPromise]);
      logger.info('资源加载完成');
    } catch (err) {
      logger.warn('Asset loading issue:', err.message);
      // 超时或致命错误：暴露错误屏，让玩家可以重试。
      // index.html 默认隐藏 #error-screen；此处移除 hidden 显示。
      this.#showErrorScreen(err?.message || '资源加载失败');
      // 错误屏出来后，主流程终止，不再进入主菜单。
      return;
    }

    // 即使非关键资源不可用，也应给出清晰的完成反馈并平滑进入主菜单。
    if (this.#progressFill) {
      this.#progressFill.style.width = '100%';
      this.#progressFill.parentElement?.setAttribute('aria-valuenow', '100');
    }
    if (this.#progressText) this.#progressText.textContent = '准备就绪...';
    await this.#delay(350);

    loading?.setAttribute('aria-busy', 'false');
    loading?.classList.add('hidden');
    canvasWrapper?.classList.remove('hidden');
    logger.info('启动完成，发送 boot:complete 事件');

    // 通知 Game.start 切换到主菜单
    this.game.eventBus?.emit('boot:complete');
  }

  /**
   * 设置资源列表
   * @private
   */
  #setupAssets() {
    this.#assets = [
      { id: 'atlas-ghost', type: 'image', src: '/assets/sprites/ghost/ghost-idle.png', required: false },
      { id: 'atlas-omega', type: 'image', src: '/assets/sprites/omega/omega-idle.png', required: false },
      { id: 'bg-apartment', type: 'image', src: '/assets/backgrounds/apartment-interior.png', required: false },
    ];
  }

  /**
   * 设置事件监听
   * @private
   */
  #setupListeners() {
    this.game.assetLoader.onProgress((progress, _current) => {
      const percent = Math.round(progress * 100);
      if (this.#progressFill) {
        this.#progressFill.style.width = `${percent}%`;
        this.#progressFill.parentElement?.setAttribute('aria-valuenow', String(percent));
      }
      if (this.#progressText) {
        this.#progressText.textContent = `加载中... ${percent}%`;
      }
    });
  }

  /**
   * 加载所有资源
   * @private
   */
  async #loadAll() {
    try {
      await this.game.assetLoader.load(this.#assets);
    } catch (err) {
      logger.warn('Some assets failed to load, continuing with placeholders', err);
    }
  }

  onUpdate(_dt) {}

  onRender(_ctx, _alpha) {
    // 启动场景不做渲染
  }

  /**
   * 显示错误屏：取消加载屏可见性并暴露 #error-screen。
   * 错误屏的 retry 按钮由 index.html 中绑定到 location.reload()，
   * 保证玩家在浏览器策略拦截 / 网络断流 / 资源失败时可重试。
   * @param {string} message
   * @private
   */
  #showErrorScreen(message) {
    const loading = document.getElementById('loading-screen');
    loading?.classList.add('hidden');
    const errorScreen = document.getElementById('error-screen');
    const errorMessage = document.getElementById('error-message');
    if (errorMessage) errorMessage.textContent = message;
    errorScreen?.classList.remove('hidden');
  }

  #delay(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
}
