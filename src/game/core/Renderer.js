/**
 * Renderer - 渲染器（所有绘制操作的中枢）
 * @class
 */
export class Renderer {
  /** @type {CanvasRenderingContext2D} */
  #ctx;

  /** @type {number} */
  #width;

  /** @type {number} */
  #height;

  /** @type {Array<() => void>} */
  #drawQueue = [];

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width 逻辑宽度
   * @param {number} height 逻辑高度
   */
  constructor(ctx, width, height) {
    this.#ctx = ctx;
    this.#width = width;
    this.#height = height;
  }

  /**
   * 开始新帧
   */
  beginFrame() {
    this.#drawQueue = [];
  }

  /**
   * 提交一帧（按 z-order 排序后绘制）
   */
  endFrame() {
    // 按 layer 排序
    this.#drawQueue.sort((a, b) => (a.layer || 0) - (b.layer || 0));
    this.#drawQueue.forEach((draw) => draw());
  }

  /**
   * 清空画布
   * @param {string} color
   */
  clear(color = '#0a0a14') {
    this.#ctx.fillStyle = color;
    this.#ctx.fillRect(0, 0, this.#width, this.#height);
  }

  /**
   * 绘制精灵
   * @param {HTMLImageElement|HTMLCanvasElement} image
   * @param {number} x
   * @param {number} y
   * @param {number} [width]
   * @param {number} [height]
   * @param {number} [layer=0]
   * @param {number} [alpha=1]
   */
  drawSprite(image, x, y, width, height, layer = 0, alpha = 1) {
    if (!image) return;
    this.#drawQueue.push(() => {
      this.#ctx.save();
      if (alpha !== 1) this.#ctx.globalAlpha = alpha;
      const w = width || image.width;
      const h = height || image.height;
      this.#ctx.drawImage(image, Math.floor(x), Math.floor(y), w, h);
      this.#ctx.restore();
    });
    this.#drawQueue[this.#drawQueue.length - 1].layer = layer;
  }

  /**
   * 绘制精灵帧（从图集中）
   * @param {HTMLImageElement} image
   * @param {number} sx
   * @param {number} sy
   * @param {number} sw
   * @param {number} sh
   * @param {number} dx
   * @param {number} dy
   * @param {number} [dw]
   * @param {number} [dh]
   * @param {number} [layer=0]
   */
  drawSpriteFrame(
    image,
    sx,
    sy,
    sw,
    sh,
    dx,
    dy,
    dw,
    dh,
    layer = 0,
  ) {
    if (!image) return;
    this.#drawQueue.push(() => {
      this.#ctx.drawImage(
        image,
        sx,
        sy,
        sw,
        sh,
        Math.floor(dx),
        Math.floor(dy),
        dw || sw,
        dh || sh,
      );
    });
    this.#drawQueue[this.#drawQueue.length - 1].layer = layer;
  }

  /**
   * 绘制矩形
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {string} color
   * @param {number} [layer=0]
   */
  drawRect(x, y, w, h, color, layer = 0) {
    this.#drawQueue.push(() => {
      this.#ctx.fillStyle = color;
      this.#ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    });
    this.#drawQueue[this.#drawQueue.length - 1].layer = layer;
  }

  /**
   * 描边矩形
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {string} color
   * @param {number} [lineWidth=1]
   * @param {number} [layer=0]
   */
  strokeRect(x, y, w, h, color, lineWidth = 1, layer = 0) {
    this.#drawQueue.push(() => {
      this.#ctx.strokeStyle = color;
      this.#ctx.lineWidth = lineWidth;
      this.#ctx.strokeRect(
        Math.floor(x),
        Math.floor(y),
        Math.floor(w),
        Math.floor(h),
      );
    });
    this.#drawQueue[this.#drawQueue.length - 1].layer = layer;
  }

  /**
   * 绘制文本
   * @param {string} text
   * @param {number} x
   * @param {number} y
   * @param {Object} style
   * @param {number} [layer=0]
   */
  drawText(text, x, y, style = {}, layer = 0) {
    this.#drawQueue.push(() => {
      this.#ctx.save();
      this.#ctx.fillStyle = style.color || '#ffffff';
      this.#ctx.font = style.font || '14px Courier New, monospace';
      this.#ctx.textAlign = style.align || 'left';
      this.#ctx.textBaseline = style.baseline || 'top';
      if (style.shadow) {
        this.#ctx.shadowColor = style.shadow;
        this.#ctx.shadowBlur = style.shadowBlur || 4;
      }
      this.#ctx.fillText(text, Math.floor(x), Math.floor(y));
      this.#ctx.restore();
    });
    this.#drawQueue[this.#drawQueue.length - 1].layer = layer;
  }

  /**
   * 绘制线条
   * @param {number} x1
   * @param {number} y1
   * @param {number} x2
   * @param {number} y2
   * @param {string} color
   * @param {number} [lineWidth=1]
   * @param {number} [layer=0]
   */
  drawLine(x1, y1, x2, y2, color, lineWidth = 1, layer = 0) {
    this.#drawQueue.push(() => {
      this.#ctx.strokeStyle = color;
      this.#ctx.lineWidth = lineWidth;
      this.#ctx.beginPath();
      this.#ctx.moveTo(Math.floor(x1), Math.floor(y1));
      this.#ctx.lineTo(Math.floor(x2), Math.floor(y2));
      this.#ctx.stroke();
    });
    this.#drawQueue[this.#drawQueue.length - 1].layer = layer;
  }

  /**
   * 应用 CRT 扫描线效果
   */
  applyCRTScanlines() {
    this.#drawQueue.push(() => {
      this.#ctx.save();
      this.#ctx.globalAlpha = 0.15;
      this.#ctx.fillStyle = '#000000';
      for (let y = 0; y < this.#height; y += 2) {
        this.#ctx.fillRect(0, y, this.#width, 1);
      }
      this.#ctx.restore();
    });
    this.#drawQueue[this.#drawQueue.length - 1].layer = 999;
  }

  /**
   * 应用暗角效果
   */
  applyVignette() {
    this.#drawQueue.push(() => {
      const gradient = this.#ctx.createRadialGradient(
        this.#width / 2,
        this.#height / 2,
        this.#width * 0.3,
        this.#width / 2,
        this.#height / 2,
        this.#width * 0.7,
      );
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(1, 'rgba(0,0,0,0.7)');
      this.#ctx.fillStyle = gradient;
      this.#ctx.fillRect(0, 0, this.#width, this.#height);
    });
    this.#drawQueue[this.#drawQueue.length - 1].layer = 998;
  }

  /**
   * 获取上下文（高级用法）
   * @returns {CanvasRenderingContext2D}
   */
  getContext() {
    return this.#ctx;
  }
}
