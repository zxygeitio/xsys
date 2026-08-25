/**
 * CanvasAdapter - Canvas + DPR 适配
 * @class
 */
export class CanvasAdapter {
  /** @type {HTMLCanvasElement} */
  #canvas;

  /** @type {CanvasRenderingContext2D} */
  #ctx;

  /** @type {number} 逻辑宽度 */
  #width;

  /** @type {number} 逻辑高度 */
  #height;

  /** @type {number} 缩放系数 */
  #scale;

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {number} logicalWidth
   * @param {number} logicalHeight
   */
  constructor(canvas, logicalWidth = 1280, logicalHeight = 720) {
    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d', { alpha: false });
    this.#width = logicalWidth;
    this.#height = logicalHeight;
    this.#scale = 1;
    this.#resize();
    window.addEventListener('resize', () => this.#resize());
  }

  /**
   * 调整尺寸（响应式 + DPR）
   * @private
   */
  #resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.#canvas.getBoundingClientRect();

    // 计算适合的缩放（保持整数倍以保证像素清晰）
    const scaleX = rect.width / this.#width;
    const scaleY = rect.height / this.#height;
    const scale = Math.min(scaleX, scaleY);
    this.#scale = Math.max(1, Math.floor(scale));

    // Canvas 物理尺寸 = 逻辑尺寸 × scale × DPR
    const physicalWidth = Math.floor(this.#width * this.#scale * dpr);
    const physicalHeight = Math.floor(this.#height * this.#scale * dpr);
    this.#canvas.width = physicalWidth;
    this.#canvas.height = physicalHeight;

    // CSS 尺寸 = 逻辑尺寸 × scale
    this.#canvas.style.width = `${Math.floor(this.#width * this.#scale)}px`;
    this.#canvas.style.height = `${Math.floor(this.#height * this.#scale)}px`;

    // 缩放 context 使坐标系统回到逻辑尺寸
    this.#ctx.setTransform(
      this.#scale * dpr,
      0,
      0,
      this.#scale * dpr,
      0,
      0,
    );
  }

  /**
   * 清空画布
   * @param {string} [color='#0a0a14']
   */
  clear(color = '#0a0a14') {
    this.#ctx.fillStyle = color;
    this.#ctx.fillRect(0, 0, this.#width, this.#height);
  }

  /**
   * 获取 2D 上下文
   * @returns {CanvasRenderingContext2D}
   */
  getContext() {
    return this.#ctx;
  }

  /**
   * 获取 Canvas 元素
   * @returns {HTMLCanvasElement}
   */
  getCanvas() {
    return this.#canvas;
  }

  /**
   * 获取逻辑宽度
   * @returns {number}
   */
  getWidth() {
    return this.#width;
  }

  /**
   * 获取逻辑高度
   * @returns {number}
   */
  getHeight() {
    return this.#height;
  }

  /**
   * 获取缩放系数
   * @returns {number}
   */
  getScale() {
    return this.#scale;
  }

  /**
   * 屏幕坐标转逻辑坐标
   * @param {number} screenX
   * @param {number} screenY
   * @returns {{x: number, y: number}}
   */
  screenToLogical(screenX, screenY) {
    const rect = this.#canvas.getBoundingClientRect();
    const x = ((screenX - rect.left) / rect.width) * this.#width;
    const y = ((screenY - rect.top) / rect.height) * this.#height;
    return { x, y };
  }
}
