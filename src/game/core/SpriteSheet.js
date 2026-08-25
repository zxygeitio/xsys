/**
 * SpriteSheet - 精灵图集
 * @class
 */
export class SpriteSheet {
  /** @type {HTMLImageElement} */
  #image;

  /** @type {Object<string, Frame>} */
  #frames = {};

  /** @type {Object<string, AnimationDef>} */
  #animations = {};

  /**
   * @param {HTMLImageElement} image
   * @param {Object} data
   * @param {Object<string, Frame>} data.frames
   * @param {Object<string, AnimationDef>} [data.animations]
   */
  constructor(image, data) {
    this.#image = image;
    this.#frames = data.frames || {};
    this.#animations = data.animations || {};
  }

  /**
   * 获取帧定义
   * @param {string} name
   * @returns {Frame | null}
   */
  getFrame(name) {
    return this.#frames[name] || null;
  }

  /**
   * 创建动画
   * @param {string} name
   * @returns {Animation | null}
   */
  createAnimation(name) {
    const def = this.#animations[name];
    if (!def) return null;
    return new Animation({
      frames: def.frames,
      fps: def.fps,
      loop: def.loop,
    });
  }

  /**
   * 获取所有动画名
   * @returns {string[]}
   */
  getAnimationNames() {
    return Object.keys(this.#animations);
  }

  /**
   * 获取图像
   * @returns {HTMLImageElement}
   */
  getImage() {
    return this.#image;
  }
}

/**
 * @typedef {Object} Frame
 * @property {number} x
 * @property {number} y
 * @property {number} w
 * @property {number} h
 * @property {number} [anchorX]
 * @property {number} [anchorY]
 */

/**
 * @typedef {Object} AnimationDef
 * @property {string[]} frames
 * @property {number} fps
 * @property {boolean} [loop]
 */
