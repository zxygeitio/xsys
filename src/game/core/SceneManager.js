import { Logger } from '../../utils/Logger.js';

const logger = new Logger('SceneManager');

/**
 * SceneManager - 场景管理
 * @class
 */
export class SceneManager {
  /** @type {Map<string, BaseScene>} */
  #scenes = new Map();

  /** @type {BaseScene|null} */
  #current = null;

  /** @type {BaseScene[]} */
  #stack = [];

  /** @type {Game} */
  #game;

  /** @type {boolean} */
  #transitioning = false;

  /**
   * @param {Game} game
   */
  constructor(game) {
    this.#game = game;
  }

  /**
   * 注册场景
   * @param {string} name
   * @param {BaseScene} scene
   */
  register(name, scene) {
    this.#scenes.set(name, scene);
  }

  /**
   * 切换场景（带可选转场）
   * @param {string} name
   * @param {Object} [params]
   * @param {string} [transition='fade'] - 'fade'|'crt'|'glitch'|'none'
   * @returns {Promise<void>}
   */
  async switchTo(name, params, transition = 'fade') {
    if (this.#transitioning) return;
    this.#transitioning = true;

    try {
      logger.debug(`开始切换到场景：${name}`, { availableScenes: Array.from(this.#scenes.keys()) });
      const next = this.#scenes.get(name);
      if (!next) {
        const error = new Error(`Scene not found: ${name}`);
        logger.error(`场景不存在，可用场景：${Array.from(this.#scenes.keys()).join(', ')}`, error);
        throw error;
      }

      // 转场：淡出
      if (transition !== 'none') {
        await this.#playTransition(transition, 'out');
      }

      // 退出旧场景
      if (this.#current) {
        this.#current.onExit();
      }

      const previous = this.#current;
      this.#current = next;

      // 进入新场景
      try {
        await next.onEnter(params || {});
      } catch (err) {
        logger.error(`场景 ${name} 初始化失败`, err);
        throw err;
      }
      next.onResize?.(this.#game.canvasAdapter.getWidth(), this.#game.canvasAdapter.getHeight());

      this.#game.eventBus.emit('scene:change', { from: previous?.name, to: name });

      // 转场：淡入
      if (transition !== 'none') {
        await this.#playTransition(transition, 'in');
      }

      // 只有视觉转场彻底结束后，界面才应响应输入。
      this.#game.eventBus.emit('scene:ready', { from: previous?.name, name });
    } finally {
      this.#transitioning = false;
    }
  }

  /**
   * 压栈（用于暂停叠加层，不带转场）
   * @param {string} name
   * @param {Object} [params]
   * @returns {Promise<void>}
   */
  async push(name, params) {
    const next = this.#scenes.get(name);
    if (!next) throw new Error(`Scene not found: ${name}`);

    // 所有注册场景都是单例。若同一覆盖层仍处于当前栈顶，重复 push 会再次
    // 执行 onEnter 并在 DOM 中挂载第二个面板；忽略这类重入请求。
    if (this.#current === next) {
      logger.warn(`忽略重复压栈请求：${name}`);
      return;
    }

    if (this.#current) {
      this.#current.onPause();
      this.#stack.push(this.#current);
    }

    this.#current = next;
    await next.onEnter(params || {});
    next.onResize?.(this.#game.canvasAdapter.getWidth(), this.#game.canvasAdapter.getHeight());

    this.#game.eventBus.emit('scene:push', { name });
  }

  /**
   * 出栈
   * @returns {Promise<void>}
   */
  async pop() {
    if (this.#stack.length === 0) return;

    this.#current.onExit();

    const previous = this.#stack.pop();
    this.#current = previous;
    this.#current.onResume();

    this.#game.eventBus.emit('scene:pop', {});
  }

  /**
   * 播放转场效果
   * @param {string} type
   * @param {'in'|'out'} direction
   * @private
   */
  async #playTransition(type, direction) {
    // 简化版本：直接用 DOM 覆盖层做淡入淡出
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.style.cssText = `
        position: fixed;
        inset: 0;
        background: #0a0a14;
        z-index: 9999;
        pointer-events: none;
        transition: opacity 0.3s ease-in-out;
        opacity: ${direction === 'in' ? 1 : 0};
      `;
      document.body.appendChild(overlay);

      requestAnimationFrame(() => {
        overlay.style.opacity = direction === 'in' ? 0 : 1;
      });

      setTimeout(() => {
        overlay.remove();
        resolve();
      }, 320);
    });
  }

  /**
   * 获取当前场景
   * @returns {BaseScene|null}
   */
  getCurrent() {
    return this.#current;
  }

  /**
   * 更新
   * @param {number} dt
   */
  update(dt) {
    this.#current?.onUpdate(dt);
  }

  /**
   * 渲染
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} alpha
   */
  render(ctx, alpha) {
    this.#current?.onRender(ctx, alpha);
  }
}
