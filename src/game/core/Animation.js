/**
 * Animation - 动画帧管理
 * @class
 */
export class Animation {
  /** @type {string[]} */
  #frames;

  /** @type {number} */
  #fps;

  /** @type {boolean} */
  #loop;

  /** @type {number} */
  #currentFrame = 0;

  /** @type {number} */
  #elapsed = 0;

  /** @type {boolean} */
  #playing = true;

  /** @type {Function|null} */
  #onComplete = null;

  /**
   * @param {Object} config
   * @param {string[]} config.frames 帧名称列表
   * @param {number} config.fps 每秒帧数
   * @param {boolean} [config.loop=true] 是否循环
   */
  constructor(config) {
    this.#frames = config.frames;
    this.#fps = config.fps;
    this.#loop = config.loop !== false;
  }

  /**
   * 更新
   * @param {number} dt 毫秒
   */
  update(dt) {
    if (!this.#playing || this.#frames.length === 0) return;

    this.#elapsed += dt;
    const frameDuration = 1000 / this.#fps;

    while (this.#elapsed >= frameDuration) {
      this.#elapsed -= frameDuration;
      this.#currentFrame++;

      if (this.#currentFrame >= this.#frames.length) {
        if (this.#loop) {
          this.#currentFrame = 0;
        } else {
          this.#currentFrame = this.#frames.length - 1;
          this.#playing = false;
          if (this.#onComplete) this.#onComplete();
          break;
        }
      }
    }
  }

  /**
   * 获取当前帧名
   * @returns {string}
   */
  getCurrentFrame() {
    return this.#frames[this.#currentFrame];
  }

  /**
   * 获取当前帧索引
   * @returns {number}
   */
  getCurrentFrameIndex() {
    return this.#currentFrame;
  }

  /**
   * 重置
   */
  reset() {
    this.#currentFrame = 0;
    this.#elapsed = 0;
    this.#playing = true;
  }

  /**
   * 播放
   */
  play() {
    this.#playing = true;
  }

  /**
   * 暂停
   */
  pause() {
    this.#playing = false;
  }

  /**
   * 设置完成回调
   * @param {Function} callback
   */
  onComplete(callback) {
    this.#onComplete = callback;
  }

  /**
   * 检查是否播放完毕
   * @returns {boolean}
   */
  isFinished() {
    return !this.#loop && this.#currentFrame >= this.#frames.length - 1;
  }
}
