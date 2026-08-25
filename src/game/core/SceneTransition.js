/**
 * SceneTransition - 场景转场效果
 * 提供多种转场：淡入淡出、CRT 扫描、Glitch 等
 */
export class SceneTransition {
  /** @type {HTMLCanvasElement} */ canvas;
  /** @type {CanvasRenderingContext2D} */ ctx;
  /** @type {number} */ width;
  /** @type {number} */ height;

  constructor(canvas, ctx, width = 1280, height = 720) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = width;
    this.height = height;
  }

  /**
   * 淡入（黑色 → 透明）
   * @param {number} duration ms
   * @returns {Promise<void>}
   */
  async fadeIn(duration = 800) {
    const steps = 30;
    const stepDuration = duration / steps;

    for (let i = 0; i <= steps; i++) {
      const alpha = 1 - i / steps;
      await this.#wait(stepDuration);
      this.#drawOverlay(`rgba(10, 10, 20, ${alpha})`);
    }
  }

  /**
   * 淡出（透明 → 黑色）
   * @param {number} duration ms
   * @returns {Promise<void>}
   */
  async fadeOut(duration = 800) {
    const steps = 30;
    const stepDuration = duration / steps;

    for (let i = 0; i <= steps; i++) {
      const alpha = i / steps;
      await this.#wait(stepDuration);
      this.#drawOverlay(`rgba(10, 10, 20, ${alpha})`);
    }
  }

  /**
   * CRT 扫描线转场（模拟开机）
   * @param {number} duration
   * @returns {Promise<void>}
   */
  async crtBoot(duration = 1000) {
    const steps = 20;
    const stepDuration = duration / steps;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;

      this.ctx.fillStyle = '#0a0a14';
      this.ctx.fillRect(0, 0, this.width, this.height);

      // 扫描线位置
      const scanlineY = t * this.height;

      // 扫描线
      this.ctx.fillStyle = 'rgba(5, 217, 232, 0.3)';
      this.ctx.fillRect(0, scanlineY - 2, this.width, 4);

      // 渐变扫描
      const gradient = this.ctx.createLinearGradient(0, scanlineY - 50, 0, scanlineY);
      gradient.addColorStop(0, 'rgba(5, 217, 232, 0)');
      gradient.addColorStop(1, 'rgba(5, 217, 232, 0.4)');
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, scanlineY - 50, this.width, 50);

      await this.#wait(stepDuration);
    }
  }

  /**
   * Glitch 转场
   * @param {number} duration
   * @returns {Promise<void>}
   */
  async glitch(duration = 600) {
    const steps = 12;
    const stepDuration = duration / steps;

    for (let i = 0; i < steps; i++) {
      const t = i / steps;

      // 黑色背景
      this.ctx.fillStyle = '#0a0a14';
      this.ctx.fillRect(0, 0, this.width, this.height);

      // 随机 RGB 偏移色块
      for (let j = 0; j < 10; j++) {
        const y = Math.random() * this.height;
        const h = Math.random() * 40 + 10;
        const offset = (Math.random() - 0.5) * 30 * (1 - t);

        // 红色通道
        this.ctx.fillStyle = `rgba(255, 42, 109, ${0.3 * (1 - t)})`;
        this.ctx.fillRect(offset - 3, y, this.width, h);

        // 青色通道
        this.ctx.fillStyle = `rgba(5, 217, 232, ${0.3 * (1 - t)})`;
        this.ctx.fillRect(offset + 3, y, this.width, h);

        // 紫色噪点
        this.ctx.fillStyle = `rgba(211, 0, 197, ${0.5 * (1 - t)})`;
        this.ctx.fillRect(offset, y, this.width, h);
      }

      await this.#wait(stepDuration);
    }

    // 清空到干净状态
    this.ctx.fillStyle = '#0a0a14';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  /**
   * 数据流转场（粒子从下往上）
   * @param {number} duration
   * @returns {Promise<void>}
   */
  async dataStream(duration = 1000) {
    const steps = 40;
    const stepDuration = duration / steps;

    // 预生成粒子
    const particles = [];
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        speed: Math.random() * 3 + 2,
        char: String.fromCharCode(0x30 + Math.floor(Math.random() * 10)),
        size: Math.random() * 8 + 8,
      });
    }

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;

      // 背景渐变到目标
      const bgAlpha = t < 0.5 ? t * 2 : 1;
      this.ctx.fillStyle = `rgba(10, 10, 20, ${bgAlpha})`;
      this.ctx.fillRect(0, 0, this.width, this.height);

      // 粒子
      this.ctx.font = '12px monospace';
      this.ctx.textAlign = 'center';
      particles.forEach((p) => {
        p.y -= p.speed * 4;
        if (p.y < -10) p.y = this.height + 10;

        const alpha = Math.min(1, (this.height - p.y) / 200);
        this.ctx.fillStyle = `rgba(5, 217, 232, ${alpha})`;
        this.ctx.fillText(p.char, p.x, p.y);
      });

      await this.#wait(stepDuration);
    }
  }

  /**
   * 圆圈收缩/扩张
   * @param {'in'|'out'} direction
   * @param {number} duration
   * @returns {Promise<void>}
   */
  async iris(direction = 'in', duration = 800) {
    const steps = 30;
    const stepDuration = duration / steps;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const radius = direction === 'in'
        ? (1 - t) * Math.max(this.width, this.height)
        : t * Math.max(this.width, this.height);

      this.ctx.fillStyle = '#0a0a14';
      this.ctx.fillRect(0, 0, this.width, this.height);

      // 圆孔
      this.ctx.globalCompositeOperation = 'destination-out';
      this.ctx.beginPath();
      this.ctx.arc(this.width / 2, this.height / 2, radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.globalCompositeOperation = 'source-over';

      await this.#wait(stepDuration);
    }
  }

  /**
   * 绘制半透明覆盖层
   * @param {string} color
   * @private
   */
  #drawOverlay(color) {
    this.ctx.save();
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.ctx.restore();
  }

  /**
   * 等待
   * @param {number} ms
   * @private
   */
  #wait(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
}

/**
 * 转场工厂
 */
export class TransitionFactory {
  /** @type {SceneTransition} */ transition;

  constructor(transition) {
    this.transition = transition;
  }

  /**
   * 通用转场执行
   * @param {string} type
   * @param {Object} options
   * @returns {Promise<void>}
   */
  async play(type, options = {}) {
    switch (type) {
      case 'fade-in':
        return this.transition.fadeIn(options.duration);
      case 'fade-out':
        return this.transition.fadeOut(options.duration);
      case 'crt':
        return this.transition.crtBoot(options.duration);
      case 'glitch':
        return this.transition.glitch(options.duration);
      case 'data-stream':
        return this.transition.dataStream(options.duration);
      case 'iris-in':
        return this.transition.iris('in', options.duration);
      case 'iris-out':
        return this.transition.iris('out', options.duration);
      default:
        return this.transition.fadeIn(options.duration || 500);
    }
  }
}
