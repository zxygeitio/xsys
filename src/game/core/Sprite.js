/**
 * Sprite - 精灵实体
 * @class
 */
export class Sprite {
  /** @type {SpriteSheet} */
  #sheet;

  /** @type {string} */
  #currentAnim;

  /** @type {Animation|null} */
  #animation;

  /** @type {number} */
  #x = 0;

  /** @type {number} */
  #y = 0;

  /** @type {number} */
  #alpha = 1;

  /** @type {number} */
  #scale = 1;

  /** @type {boolean} */
  #flipX = false;

  /** @type {boolean} */
  #visible = true;

  /**
   * @param {SpriteSheet} sheet
   * @param {string} [initialAnimation='idle']
   */
  constructor(sheet, initialAnimation = 'idle') {
    this.#sheet = sheet;
    this.#currentAnim = initialAnimation;
    this.#animation = sheet.createAnimation(initialAnimation);
  }

  /**
   * 设置动画
   * @param {string} name
   */
  setAnimation(name) {
    if (name === this.#currentAnim) return;
    this.#currentAnim = name;
    this.#animation = this.#sheet.createAnimation(name);
  }

  /**
   * 更新
   * @param {number} dt
   */
  update(dt) {
    this.#animation?.update(dt);
  }

  /**
   * 绘制
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   */
  draw(ctx, x, y) {
    if (!this.#visible || !this.#animation) return;

    const frameName = this.#animation.getCurrentFrame();
    const frame = this.#sheet.getFrame(frameName);
    if (!frame) return;

    const image = this.#sheet.getImage();

    ctx.save();
    ctx.globalAlpha = this.#alpha;

    const drawX = x + (frame.anchorX || 0) * this.#scale;
    const drawY = y + (frame.anchorY || 0) * this.#scale;
    const w = frame.w * this.#scale;
    const h = frame.h * this.#scale;

    if (this.#flipX) {
      ctx.scale(-1, 1);
      ctx.drawImage(image, frame.x, frame.y, frame.w, frame.h, -drawX - w, drawY, w, h);
    } else {
      ctx.drawImage(image, frame.x, frame.y, frame.w, frame.h, drawX, drawY, w, h);
    }

    ctx.restore();
  }

  // Getters / Setters
  get x() { return this.#x; }
  set x(v) { this.#x = v; }
  get y() { return this.#y; }
  set y(v) { this.#y = v; }
  get alpha() { return this.#alpha; }
  set alpha(v) { this.#alpha = v; }
  get scale() { return this.#scale; }
  set scale(v) { this.#scale = v; }
  get flipX() { return this.#flipX; }
  set flipX(v) { this.#flipX = v; }
  get visible() { return this.#visible; }
  set visible(v) { this.#visible = v; }
  get animationName() { return this.#currentAnim; }
}
