/**
 * Random - 可种子化的随机数生成器（用于谜题生成）
 */

export class Random {
  /** @type {number} */
  #seed;

  /**
   * @param {number} [seed]
   */
  constructor(seed = Date.now()) {
    this.#seed = seed >>> 0;
  }

  /**
   * 设置种子
   * @param {number} seed
   */
  setSeed(seed) {
    this.#seed = seed >>> 0;
  }

  /**
   * [0, 1) 浮点数
   * @returns {number}
   */
  next() {
    // mulberry32 算法
    this.#seed = (this.#seed + 0x6d2b79f5) >>> 0;
    let t = this.#seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * [min, max) 整数
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  int(min, max) {
    return Math.floor(this.next() * (max - min)) + min;
  }

  /**
   * [min, max) 浮点
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  float(min, max) {
    return this.next() * (max - min) + min;
  }

  /**
   * 随机选择数组中的一个元素
   * @template T
   * @param {T[]} array
   * @returns {T}
   */
  pick(array) {
    if (array.length === 0) return undefined;
    return array[this.int(0, array.length)];
  }

  /**
   * 洗牌（Fisher-Yates）
   * @template T
   * @param {T[]} array
   * @returns {T[]} 新数组
   */
  shuffle(array) {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.int(0, i + 1);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /**
   * 抛硬币（true/false）
   * @param {number} [probability] 0-1
   * @returns {boolean}
   */
  coin(probability = 0.5) {
    return this.next() < probability;
  }
}
