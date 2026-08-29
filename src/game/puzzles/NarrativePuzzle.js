import { PuzzleBase } from './PuzzleBase.js';

/**
 * NarrativePuzzle - 叙事谜题基类
 * @abstract
 * @extends PuzzleBase
 */
export class NarrativePuzzle extends PuzzleBase {}

/**
 * CodeLogReader - 代码日志阅读
 * @extends NarrativePuzzle
 */
export class CodeLogReader extends NarrativePuzzle {
  /** @type {Set<number>} */ #marked = new Set();

  start() {
    super.start();
    this.#marked = new Set();
  }

  /**
   * 标记日志行为异常
   * @param {number} index
   * @returns {boolean}
   */
  markAnomaly(index) {
    return this.setMarked(index, true);
  }

  /**
   * 同步玩家当前的标记状态，支持撤销误点。
   * @param {number} index
   * @param {boolean} marked
   * @returns {boolean}
   */
  setMarked(index, marked) {
    const logs = this.data.logs || [];
    const log = logs[index];
    if (!log) return false;

    if (marked) this.#marked.add(index);
    else this.#marked.delete(index);
    this.eventBus?.emit('puzzle:log-marked', { index, isAnomaly: log.isAnomaly, marked });
    return log.isAnomaly === true;
  }

  validate() {
    // UI（CodeLogReaderPuzzleUI）按数组下标标记，验证必须使用同一口径；
    // 现有关卡数据（level-04 等）的 index 字段与数组下标一致，行为保持兼容。
    const logs = this.data.logs || [];
    const anomalies = new Set(
      logs
        .map((log, idx) => (log.isAnomaly ? idx : -1))
        .filter((idx) => idx >= 0),
    );
    return anomalies.size === this.#marked.size &&
      [...anomalies].every((idx) => this.#marked.has(idx));
  }

  getMarkedCount() {
    return this.#marked.size;
  }

  getAnomalyCount() {
    const logs = this.data.logs || [];
    return logs.filter((l) => l.isAnomaly).length;
  }
}

/**
 * FileCompare - 文件对比
 * @extends NarrativePuzzle
 */
export class FileCompare extends NarrativePuzzle {
  /** @type {Set<number>} */ #marked = new Set();

  start() {
    super.start();
    this.#marked = new Set();
  }

  /**
   * 标记不同的行
   * @param {number} lineIndex
   * @returns {boolean}
   */
  markDifference(lineIndex) {
    const differences = this.data.differences || [];
    const diff = differences.find((d) => d.line === lineIndex);
    if (!diff) return false;
    this.#marked.add(lineIndex);
    return true;
  }

  validate() {
    const differences = this.data.differences || [];
    return differences.length === this.#marked.size &&
      differences.every((d) => this.#marked.has(d.line));
  }
}

/**
 * TimelineReconstruct - 时间线重构
 * @extends NarrativePuzzle
 */
export class TimelineReconstruct extends NarrativePuzzle {
  /** @type {Map<string, string>} */ #placed = new Map();

  start() {
    super.start();
    this.#placed = new Map();
  }

  /**
   * 放置事件
   * @param {string} eventId
   * @param {string} position
   */
  placeEvent(eventId, position) {
    this.#placed.set(eventId, position);
  }

  /**
   * 撤销放置（UI 把卡取回卡堆或替换槽位中的原卡时调用），
   * 否则 validate 会把已取回的卡仍当作已放置。
   * @param {string} eventId
   */
  removeEvent(eventId) {
    this.#placed.delete(eventId);
  }

  validate() {
    const events = this.data.events || [];
    return events.every((e) => this.#placed.get(e.id) === e.correctPosition);
  }
}
