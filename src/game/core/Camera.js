/**
 * Camera - 2D 摄像机
 * @class
 */
export class Camera {
  /** @type {number} */
  #x = 0;

  /** @type {number} */
  #y = 0;

  /** @type {number} */
  #zoom = 1;

  /** @type {number} */
  #targetX = 0;

  /** @type {number} */
  #targetY = 0;

  /** @type {number} */
  #targetZoom = 1;

  /** @type {number} */
  #smoothness = 0.1;

  /**
   * 设置位置
   * @param {number} x
   * @param {number} y
   */
  setPosition(x, y) {
    this.#x = x;
    this.#y = y;
    this.#targetX = x;
    this.#targetY = y;
  }

  /**
   * 平滑移动到目标
   * @param {number} x
   * @param {number} y
   */
  moveTo(x, y) {
    this.#targetX = x;
    this.#targetY = y;
  }

  /**
   * 立即跳转
   * @param {number} x
   * @param {number} y
   */
  jumpTo(x, y) {
    this.#x = x;
    this.#y = y;
    this.#targetX = x;
    this.#targetY = y;
  }

  /**
   * 震屏效果
   * @param {number} intensity
   * @param {number} duration
   */
  shake(intensity = 5, duration = 300) {
    const startTime = performance.now();
    const originalX = this.#x;
    const originalY = this.#y;

    const shakeStep = () => {
      const elapsed = performance.now() - startTime;
      if (elapsed >= duration) {
        this.#x = originalX;
        this.#y = originalY;
        return;
      }
      const ratio = 1 - elapsed / duration;
      this.#x = originalX + (Math.random() - 0.5) * intensity * ratio;
      this.#y = originalY + (Math.random() - 0.5) * intensity * ratio;
      requestAnimationFrame(shakeStep);
    };
    shakeStep();
  }

  /**
   * 更新（平滑跟随）
   * @param {number} dt
   */
  update(_dt) {
    this.#x += (this.#targetX - this.#x) * this.#smoothness;
    this.#y += (this.#targetY - this.#y) * this.#smoothness;
    this.#zoom += (this.#targetZoom - this.#zoom) * this.#smoothness;
  }

  get x() { return this.#x; }
  get y() { return this.#y; }
  get zoom() { return this.#zoom; }

  /**
   * 应用到上下文
   * @param {CanvasRenderingContext2D} ctx
   */
  apply(ctx) {
    ctx.translate(-this.#x, -this.#y);
    ctx.scale(this.#zoom, this.#zoom);
  }
}
