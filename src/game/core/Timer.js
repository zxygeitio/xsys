/**
 * Timer - 时间管理（播放时间、章节时间等）
 * @class
 */
export class Timer {
  /** @type {number} 累计毫秒数 */
  #elapsed = 0;

  /** @type {number|null} 章节开始时间戳 */
  #chapterStart = null;

  /** @type {number} 总游玩时间（跨章节） */
  #totalPlayTime = 0;

  /**
   * 更新
   * @param {number} dt 毫秒
   */
  update(dt) {
    this.#elapsed += dt;
    this.#totalPlayTime += dt;
  }

  /**
   * 获取当前章节时间
   * @returns {number} 毫秒
   */
  getChapterTime() {
    return this.#elapsed;
  }

  /**
   * 获取总游玩时间
   * @returns {number} 毫秒
   */
  getTotalTime() {
    return this.#totalPlayTime;
  }

  /**
   * 开始新章节（重置章节计时）
   */
  startChapter() {
    this.#chapterStart = Date.now();
    this.#elapsed = 0;
  }

  /**
   * 格式化时间显示
   * @param {number} ms
   * @returns {string} "2h 35m" / "35m 12s" / "12s"
   */
  static format(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  /**
   * 重置（用于新游戏）
   */
  reset() {
    this.#elapsed = 0;
    this.#totalPlayTime = 0;
    this.#chapterStart = null;
  }
}
