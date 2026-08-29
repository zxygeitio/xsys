import { DisplayConfig } from './DisplayConfig.js';

import { Logger } from '../../utils/Logger.js';

const logger = new Logger('GameLoop');

/**
 * GameLoop - 主循环（固定步长 + 可变帧率渲染）
 * @class
 */
export class GameLoop {
  /** @type {number} */
  #rafId = 0;

  /** @type {number} */
  #lastTime = 0;

  /** @type {number} */
  #accumulator = 0;

  /** @type {number} */
  #fps = 0;

  /** @type {number} */
  #frameCount = 0;

  /** @type {number} */
  #fpsLastUpdate = 0;

  /** @type {boolean} */
  #isPaused = false;

  /** @type {boolean} */
  #autoPaused = false;

  /** @type {Function|null} */
  #onUpdate = null;

  /** @type {Function|null} */
  #onRender = null;

  /** @type {Function|null} */
  #onFpsUpdate = null;

  /** @type {Function|null} */
  #onBlur = null;

  static FIXED_DELTA = 1000 / DisplayConfig.TARGET_FPS;
  static MAX_DELTA = 250; // 防止大跳变

  /**
   * 设置更新回调
   * @param {(dt: number) => void} callback
   */
  setUpdateCallback(callback) {
    this.#onUpdate = callback;
  }

  /**
   * 设置渲染回调
   * @param {(alpha: number) => void} callback
   */
  setRenderCallback(callback) {
    this.#onRender = callback;
  }

  /**
   * 设置 FPS 回调
   * @param {(fps: number) => void} callback
   */
  setFpsCallback(callback) {
    this.#onFpsUpdate = callback;
  }

  /**
   * 设置失焦回调
   * @param {(paused: boolean) => void} callback
   */
  setBlurCallback(callback) {
    this.#onBlur = callback;
  }

  /**
   * 启动循环
   */
  start() {
    if (this.#rafId !== 0) return;
    this.#lastTime = performance.now();
    this.#fpsLastUpdate = this.#lastTime;
    this.#frameCount = 0;
    this.#bindAutoPause();
    this.#tick();
  }

  /**
   * 停止循环
   */
  stop() {
    if (this.#rafId !== 0) {
      cancelAnimationFrame(this.#rafId);
      this.#rafId = 0;
    }
  }

  /**
   * 暂停循环
   */
  pause() {
    this.#isPaused = true;
  }

  /**
   * 恢复循环
   */
  resume() {
    if (!this.#isPaused) return;
    this.#isPaused = false;
    this.#lastTime = performance.now();
  }

  /**
   * 绑定自动暂停（窗口失焦）
   * @private
   */
  #bindAutoPause() {
    if (typeof window === 'undefined') return;

    const onBlur = () => {
      if (!this.#isPaused && !this.#autoPaused) {
        this.#autoPaused = true;
        this.pause();
        // 通知外部（便于暂停音频等）
        if (this.#onBlur) {
          try { this.#onBlur(true); } catch (err) { logger.error('失焦回调执行失败', err); }
        }
      }
    };

    const onFocus = () => {
      if (this.#autoPaused) {
        this.#autoPaused = false;
        // 失焦导致的自动暂停在重新聚焦时恢复，否则主循环会永久冻结
        this.resume();
        // 通知外部对称恢复（音频等）
        if (this.#onBlur) {
          try { this.#onBlur(false); } catch (err) { logger.error('聚焦回调执行失败', err); }
        }
      }
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        onBlur();
      } else {
        onFocus();
      }
    });
  }

  /**
   * 主循环帧
   * @private
   */
  #tick = () => {
    this.#rafId = requestAnimationFrame(this.#tick);

    if (this.#isPaused) return;

    const now = performance.now();
    let delta = now - this.#lastTime;
    this.#lastTime = now;

    // 防止大跳变（标签页切换）
    if (delta > GameLoop.MAX_DELTA) delta = GameLoop.MAX_DELTA;

    // 固定步长更新
    this.#accumulator += delta;
    while (this.#accumulator >= GameLoop.FIXED_DELTA) {
      if (this.#onUpdate) {
        this.#onUpdate(GameLoop.FIXED_DELTA);
      }
      this.#accumulator -= GameLoop.FIXED_DELTA;
    }

    // 可变帧率渲染
    const alpha = this.#accumulator / GameLoop.FIXED_DELTA;
    if (this.#onRender) {
      this.#onRender(alpha);
    }

    // FPS 统计
    this.#frameCount++;
    if (now - this.#fpsLastUpdate >= 1000) {
      this.#fps = this.#frameCount;
      this.#frameCount = 0;
      this.#fpsLastUpdate = now;
      if (this.#onFpsUpdate) {
        this.#onFpsUpdate(this.#fps);
      }
    }
  };

  /**
   * 获取当前 FPS
   * @returns {number}
   */
  getFps() {
    return this.#fps;
  }
}
