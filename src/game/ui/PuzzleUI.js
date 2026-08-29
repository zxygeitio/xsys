import { UIComponent } from './UIComponent.js';
import { Logger } from '../../utils/Logger.js';

const logger = new Logger('PuzzleUI');

/**
 * PuzzleUI - 谜题 UI 基类
 * 提供通用功能：标题、计时器、提示按钮、提交、退出
 * @class
 * @abstract
 */
export class PuzzleUI extends UIComponent {
  /** @type {import('../puzzles/PuzzleBase.js').PuzzleBase} */ puzzle;
  /** @type {HTMLElement|null} */ #titleEl;
  /** @type {HTMLElement|null} */ #timerEl;
  /** @type {HTMLElement|null} */ #attemptsEl;
  /** @type {HTMLElement|null} */ #hintEl;
  /** @type {HTMLElement|null} */ #contentEl;
  /** @type {HTMLElement|null} */ #statusEl;
  /** @type {number} */ #elapsedSeconds = 0;
  /** @type {number|null} */ #timerInterval = null;
  /** @type {number|null} */ #timeLimitTimer = null;
  /** @type {number|null} */ #completeTimer = null;
  /** @type {number|null} */ #failTimer = null;
  /** @type {boolean} */ #destroyed = false;
  /** @type {Function|null} */ #onComplete;
  /** @type {Function|null} */ #onAbandon;

  /**
   * @param {import('../puzzles/PuzzleBase.js').PuzzleBase} puzzle
   * @param {Function} onComplete
   * @param {Function} [onAbandon]
   */
  constructor(puzzle, onComplete, onAbandon) {
    super();
    this.puzzle = puzzle;
    this.#onComplete = onComplete;
    this.#onAbandon = onAbandon;
  }

  createElement() {
    const root = document.createElement('div');
    root.className = 'puzzle-ui';

    // 顶部信息栏
    const header = document.createElement('div');
    header.className = 'puzzle-header';

    this.#titleEl = document.createElement('h2');
    this.#titleEl.className = 'puzzle-title';
    this.#titleEl.textContent = this.puzzle.config.title || '谜题';

    const meta = document.createElement('div');
    meta.className = 'puzzle-meta';

    this.#timerEl = document.createElement('span');
    this.#timerEl.className = 'puzzle-timer';
    this.#timerEl.textContent = 'T+ 00:00';

    this.#attemptsEl = document.createElement('span');
    this.#attemptsEl.className = 'puzzle-attempts';
    this.#attemptsEl.textContent = `尝试: 0/${this.puzzle.getMaxAttempts()}`;

    meta.appendChild(this.#timerEl);
    meta.appendChild(this.#attemptsEl);

    header.appendChild(this.#titleEl);
    header.appendChild(meta);

    // 题目描述
    if (this.puzzle.config.data?.description) {
      const desc = document.createElement('p');
      desc.className = 'puzzle-description';
      desc.textContent = this.puzzle.config.data.description;
      header.appendChild(desc);
    }

    // 主内容区（子类实现）
    this.#contentEl = document.createElement('div');
    this.#contentEl.className = 'puzzle-content';
    this.renderContent(this.#contentEl);

    // 提示区
    this.#hintEl = document.createElement('div');
    this.#hintEl.className = 'puzzle-hint hidden';

    // 状态消息
    this.#statusEl = document.createElement('div');
    this.#statusEl.className = 'puzzle-status hidden';

    // 底部按钮栏
    const footer = document.createElement('div');
    footer.className = 'puzzle-footer';

    const hintButton = document.createElement('button');
    hintButton.className = 'puzzle-btn puzzle-btn-hint';
    hintButton.textContent = `HINT (${this.puzzle.getRemainingHints()})`;
    hintButton.disabled = this.puzzle.getRemainingHints() === 0;
    hintButton.addEventListener('click', () => this.#showHint());

    const submitButton = document.createElement('button');
    submitButton.className = 'puzzle-btn puzzle-btn-submit';
    submitButton.textContent = 'SUBMIT';
    submitButton.addEventListener('click', () => this.#onSubmit());

    const abandonButton = document.createElement('button');
    abandonButton.className = 'puzzle-btn puzzle-btn-abandon';
    abandonButton.textContent = 'ABORT';
    abandonButton.addEventListener('click', () => this.#onAbandonClick());

    footer.appendChild(hintButton);
    footer.appendChild(submitButton);
    footer.appendChild(abandonButton);

    root.appendChild(header);
    root.appendChild(this.#contentEl);
    root.appendChild(this.#hintEl);
    root.appendChild(this.#statusEl);
    root.appendChild(footer);

    // 启动计时器
    this.#startTimer();

    return root;
  }

  onMount() {
    // 启动时间限制（如果有）
    const timeLimit = this.puzzle.config.timeLimit;
    if (timeLimit) {
      this.#timeLimitTimer = setTimeout(() => {
        if (this.#destroyed) return;
        this.#showStatus('TIME LIMIT REACHED', 'error');
        this.#failTimer = setTimeout(() => this.#failPuzzle(), 1500);
      }, timeLimit);
    }
  }

  /**
   * 渲染谜题内容（子类必须实现）
   * @param {HTMLElement} container
   * @abstract
   */
  renderContent(_container) {
    throw new Error('renderContent() must be implemented');
  }

  /**
   * 提交答案（子类必须实现）
   * @abstract
   */
  onSubmit() {
    throw new Error('onSubmit() must be implemented');
  }

  /**
   * 启动计时器
   * @private
   */
  #startTimer() {
    // 防重入：onShow 可能触发多次，先清理旧 interval，避免双倍计时。
    if (this.#timerInterval) {
      clearInterval(this.#timerInterval);
      this.#timerInterval = null;
    }
    this.#timerInterval = setInterval(() => {
      this.#elapsedSeconds++;
      const min = String(Math.floor(this.#elapsedSeconds / 60)).padStart(2, '0');
      const sec = String(this.#elapsedSeconds % 60).padStart(2, '0');
      this.#timerEl.textContent = `T+ ${min}:${sec}`;

      // 时间限制警告
      const timeLimit = this.puzzle.config.timeLimit;
      if (timeLimit) {
        const remaining = (timeLimit / 1000) - this.#elapsedSeconds;
        if (remaining <= 10 && remaining > 0) {
          this.#timerEl.classList.add('warning');
        }
      }
    }, 1000);
  }

  /**
   * 停止计时器并清理所有挂起的定时器
   * @private
   */
  #stopTimer() {
    if (this.#timerInterval) {
      clearInterval(this.#timerInterval);
      this.#timerInterval = null;
    }
    if (this.#timeLimitTimer) {
      clearTimeout(this.#timeLimitTimer);
      this.#timeLimitTimer = null;
    }
    if (this.#completeTimer) {
      clearTimeout(this.#completeTimer);
      this.#completeTimer = null;
    }
    if (this.#failTimer) {
      clearTimeout(this.#failTimer);
      this.#failTimer = null;
    }
  }

  /**
   * 显示提示
   * @private
   */
  #showHint() {
    const hint = this.puzzle.getHint();
    if (!hint) {
      this.#showStatus('没有更多提示了', 'warning');
      return;
    }

    this.#hintEl.textContent = `HINT // ${hint}`;
    this.#hintEl.classList.remove('hidden');
    this.#hintEl.classList.add('visible');

    // 更新按钮
    const btn = this.element?.querySelector('.puzzle-btn-hint');
    if (btn) {
      btn.textContent = `HINT (${this.puzzle.getRemainingHints()})`;
      btn.disabled = this.puzzle.getRemainingHints() === 0;
    }
  }

  /**
   * 显示状态消息
   * @param {string} msg
   * @param {'success'|'error'|'warning'|'info'} type
   * @private
   */
  #showStatus(msg, type = 'info') {
    if (!this.#statusEl) return;
    this.#statusEl.textContent = msg;
    this.#statusEl.className = `puzzle-status puzzle-status-${type} visible`;
  }

  /**
   * 在提示区显示消息（供子类使用）
   * @param {string} msg
   * @protected
   */
  showMessage(msg) {
    if (!this.#hintEl) return;
    this.#hintEl.textContent = msg;
    this.#hintEl.className = 'puzzle-hint visible error-hint';
  }

  /**
   * 更新尝试次数显示
   * @private
   */
  #updateAttempts() {
    if (!this.#attemptsEl) return;
    this.#attemptsEl.textContent = `尝试: ${this.puzzle.attempts}/${this.puzzle.getMaxAttempts()}`;
  }

  /**
   * 处理谜题提交结果
   * @param {boolean} correct
   * @protected
   */
  handleResult(correct) {
    if (this.#destroyed) return;
    this.#updateAttempts();
    if (correct) {
      this.#showStatus('✓ 正确！', 'success');
      this.#completeTimer = setTimeout(() => this.#completePuzzle(), 800);
    } else {
      const remaining = this.puzzle.getMaxAttempts() - this.puzzle.attempts;
      if (remaining > 0) {
        this.#showStatus(`✗ 错误。还剩 ${remaining} 次尝试。`, 'error');
      } else {
        this.#showStatus('✗ 用尽所有尝试次数。', 'error');
        this.#failTimer = setTimeout(() => this.#failPuzzle(), 1500);
      }
    }
  }

  /**
   * 谜题完成
   * @private
   */
  #completePuzzle() {
    if (this.#destroyed) return;
    this.#stopTimer();
    if (this.#onComplete) this.#onComplete();
  }

  /**
   * 谜题失败
   * @private
   */
  #failPuzzle() {
    if (this.#destroyed) return;
    this.#stopTimer();
    this.puzzle.fail();
    if (this.#onAbandon) this.#onAbandon();
  }

  /**
   * 玩家主动放弃
   * @private
   */
  #onAbandonClick() {
    if (!confirm('确定要放弃这个谜题吗？')) return;
    this.#stopTimer();
    this.puzzle.abandon();
    if (this.#onAbandon) this.#onAbandon();
  }

  /**
   * 处理提交（包装）
   * @private
   */
  #onSubmit() {
    try {
      this.onSubmit();
    } catch (err) {
      logger.error('谜题提交失败', err);
      this.#showStatus('提交失败：' + err.message, 'error');
    }
  }

  onHide() {
    this.#stopTimer();
  }

  onShow() {
    if (this.#destroyed) return;
    if (this.puzzle.isActive) {
      this.#startTimer();
    }
  }

  destroy() {
    // 置位后，所有挂起的定时器回调都会在入口处直接返回，
    // 不会在销毁后再触发 #completePuzzle/#failPuzzle。
    this.#destroyed = true;
    this.#stopTimer();
    super.destroy();
  }
}
