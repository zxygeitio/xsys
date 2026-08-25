/**
 * PuzzleBase - 谜题基类
 * @abstract
 */
export class PuzzleBase {
  /** @type {string} */ id;
  /** @type {string} */ type;
  /** @type {Object} */ config;
  /** @type {EventBus|null} */ eventBus;
  /** @type {number} */ startTime = 0;
  /** @type {number} */ attempts = 0;
  /** @type {number} */ hintsUsed = 0;
  /** @type {boolean} */ isSolved = false;
  /** @type {boolean} */ isActive = false;
  /** @type {number} */ currentHintIndex = 0;

  /**
   * @param {Object} config
   * @param {string} config.id
   * @param {string} config.type
   * @param {Object} config.data
   * @param {Object} [config.ui]
   * @param {string[]} [config.hints]
   * @param {number} [config.maxAttempts=10]
   * @param {number} [config.maxHints=3]
   */
  constructor(config) {
    this.id = config.id;
    this.type = config.type;
    this.config = config;
    this.data = config.data;
    this.ui = config.ui || {};
    this.hints = config.hints || [];
    this.maxAttempts = config.maxAttempts ?? 10;
    this.maxHints = config.maxHints ?? this.hints.length;
  }

  /**
   * 启动谜题
   */
  start() {
    this.startTime = Date.now();
    this.isActive = true;
    // `puzzle:start` 由剧情动作消费，用于请求 GameScene 打开覆盖层。
    // 实例自身启动若重用该事件，会被当成新的剧情请求并触发重复 push。
    this.eventBus?.emit('puzzle:activated', {
      puzzleId: this.id,
      type: this.type,
    });
  }

  /**
   * 验证答案（子类必须实现）
   * @param {*} input
   * @returns {boolean}
   */
  validate(_input) {
    throw new Error('validate() must be implemented');
  }

  /**
   * 提交答案
   * @param {*} input
   * @returns {boolean}
   */
  submit(input) {
    if (!this.isActive || this.isSolved) return false;

    this.attempts++;
    const correct = this.validate(input);

    if (correct) {
      this.solve();
    } else {
      this.eventBus?.emit('puzzle:wrong', {
        puzzleId: this.id,
        attempts: this.attempts,
        maxAttempts: this.maxAttempts,
      });
      if (this.attempts >= this.maxAttempts) {
        this.fail();
      }
    }

    return correct;
  }

  /**
   * 解决
   */
  solve() {
    this.isSolved = true;
    this.isActive = false;
    this.eventBus?.emit('puzzle:solved', {
      puzzleId: this.id,
      timeMs: Date.now() - this.startTime,
      attempts: this.attempts,
      hintsUsed: this.hintsUsed,
    });
  }

  /**
   * 失败
   */
  fail() {
    this.isActive = false;
    this.eventBus?.emit('puzzle:failed', {
      puzzleId: this.id,
      reason: 'max-attempts',
    });
  }

  /**
   * 放弃
   */
  abandon() {
    this.isActive = false;
    this.eventBus?.emit('puzzle:abandoned', { puzzleId: this.id });
  }

  /**
   * 获取提示
   * @returns {string|null}
   */
  getHint() {
    if (this.hintsUsed >= this.maxHints) return null;
    if (this.currentHintIndex >= this.hints.length) return null;

    const hint = this.hints[this.currentHintIndex];
    this.hintsUsed++;
    this.currentHintIndex++;
    this.eventBus?.emit('puzzle:hint', {
      puzzleId: this.id,
      hintIndex: this.currentHintIndex - 1,
      hint,
    });
    return hint;
  }

  /**
   * 获取剩余提示数
   * @returns {number}
   */
  getRemainingHints() {
    return Math.max(0, this.maxHints - this.hintsUsed);
  }

  /**
   * 获取尝试次数
   * @returns {number}
   */
  getAttempts() {
    return this.attempts;
  }

  /**
   * 获取最大尝试次数
   * @returns {number}
   */
  getMaxAttempts() {
    return this.maxAttempts;
  }
}
