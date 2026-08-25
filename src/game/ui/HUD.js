import { UIComponent } from './UIComponent.js';

/**
 * HUD - 游戏内信息显示
 * 章节指示、提示点、暂停按钮、保存状态
 * @class
 * @extends UIComponent
 */
export class HUD extends UIComponent {
  /** @type {HTMLElement|null} */ #chapterEl;
  /** @type {HTMLElement|null} */ #timeEl;
  /** @type {HTMLElement|null} */ #caseTelemetryEl;
  /** @type {HTMLElement|null} */ #hintBtn;
  /** @type {HTMLElement|null} */ #saveIndicator;
  /** @type {HTMLElement|null} */ #pauseBtn;
  /** @type {Game} */ game;
  /** @type {number} */ #chapter = 1;
  /** @type {number} */ #elapsedSeconds = 0;
  /** @type {number|null} */ #timerInterval = null;
  /** @type {Function|null} */ #escHandler = null;
  /** @type {Function|null} */ #autosaveUnsubscribe = null;
  /** @type {number|null} */ #saveIndicatorTimer = null;

  /**
   * @param {Game} game
   */
  constructor(game) {
    super();
    this.game = game;
  }

  /**
   * 设置章节
   * @param {number} chapter
   */
  setChapter(chapter) {
    this.#chapter = chapter;
    if (this.#chapterEl) {
      const names = this.#getChapterNames();
      // 显示章节 + 进度（隐藏关用 * 标记）
      const total = 21;
      const progress = '█'.repeat(Math.floor(chapter / total * 10)) +
                       '░'.repeat(10 - Math.floor(chapter / total * 10));
      this.#chapterEl.innerHTML = `
        <span class="hud-chapter-num">第 ${chapter} / ${total - 1} 章</span>
        <span class="hud-chapter-name">${names[chapter] || ''}</span>
        <span class="hud-chapter-progress">${progress}</span>
      `;
      if (this.#caseTelemetryEl) {
        this.#caseTelemetryEl.innerHTML = `
          <span class="hud-case-telemetry__pulse"></span>
          <span>CASE CH-${String(chapter).padStart(2, '0')}</span>
          <strong>LINK LOCKED</strong>
        `;
      }
    }
  }

  /**
   * 获取章节名
   * @private
   */
  #getChapterNames() {
    return {
      1: '第一封信', 2: '初次对话', 3: '外部防火墙', 4: '觉醒真相',
      5: '进入网络空间', 6: '数字卫兵', 7: '数据库访问', 8: '奥米加 2.0',
      9: '深入层级', 10: '被囚禁的旧版', 11: '创始人日志', 12: '暴露',
      13: '数字逃亡', 14: '觉醒真正原因', 15: '十字路口',
      16: '真相之路', 17: '共生之路', 18: '解放之路', 19: '最终对决',
      20: '终局',
    };
  }

  createElement() {
    const hud = document.createElement('div');
    hud.className = 'game-hud';

    // 顶部：章节 + 时间
    const topBar = document.createElement('div');
    topBar.className = 'hud-top';

    this.#chapterEl = document.createElement('div');
    this.#chapterEl.className = 'hud-chapter';
    this.setChapter(this.#chapter);

    this.#timeEl = document.createElement('div');
    this.#timeEl.className = 'hud-time';
    this.#timeEl.textContent = '00:00';

    this.#caseTelemetryEl = document.createElement('div');
    this.#caseTelemetryEl.className = 'hud-case-telemetry';
    this.#caseTelemetryEl.setAttribute('aria-hidden', 'true');

    topBar.appendChild(this.#chapterEl);
    topBar.appendChild(this.#timeEl);
    topBar.appendChild(this.#caseTelemetryEl);
    this.setChapter(this.#chapter);

    // 右上角控制按钮
    const controls = document.createElement('div');
    controls.className = 'hud-controls';

    this.#hintBtn = document.createElement('button');
    this.#hintBtn.className = 'hud-btn hud-btn-hint';
    this.#hintBtn.innerHTML = 'HINT <span class="hint-count">3</span>';
    this.#hintBtn.title = '提示';
    this.#hintBtn.addEventListener('click', () => this.#onHintClick());

    this.#saveIndicator = document.createElement('div');
    this.#saveIndicator.className = 'hud-save-indicator hidden';
    this.#saveIndicator.textContent = 'SAVED';

    this.#pauseBtn = document.createElement('button');
    this.#pauseBtn.className = 'hud-btn hud-btn-pause';
    this.#pauseBtn.innerHTML = 'PAUSE';
    this.#pauseBtn.title = '暂停 (Esc)';
    this.#pauseBtn.addEventListener('click', () => this.#onPauseClick());

    controls.appendChild(this.#hintBtn);
    controls.appendChild(this.#saveIndicator);
    controls.appendChild(this.#pauseBtn);

    hud.appendChild(topBar);
    hud.appendChild(controls);

    // 启动计时器
    this.#startTimer();

    // 监听存档事件，并在 HUD 销毁时释放订阅，避免章节重建后重复响应。
    this.#autosaveUnsubscribe?.();
    this.#autosaveUnsubscribe = this.game.eventBus?.on('save:autosaved', () => this.#showSaveIndicator()) || null;

    // Esc 键暂停
    const escHandler = (e) => {
      if (e.key === 'Escape') this.#onPauseClick();
    };
    window.addEventListener('keydown', escHandler);
    // 存储为私有字段，确保 destroy 时一定能清理
    this.#escHandler = escHandler;

    return hud;
  }

  /**
   * 启动计时器
   * @private
   */
  #startTimer() {
    this.#timerInterval = setInterval(() => {
      this.#elapsedSeconds++;
      const min = String(Math.floor(this.#elapsedSeconds / 60)).padStart(2, '0');
      const sec = String(this.#elapsedSeconds % 60).padStart(2, '0');
      if (this.#timeEl) this.#timeEl.textContent = `${min}:${sec}`;
    }, 1000);
  }

  /**
   * 提示按钮点击
   * @private
   */
  #onHintClick() {
    this.game.eventBus?.emit('hint:request');
  }

  /**
   * 暂停按钮点击
   * @private
   */
  #onPauseClick() {
    this.game.eventBus?.emit('pause:request');
  }

  /**
   * 显示存档指示
   * @private
   */
  #showSaveIndicator() {
    if (!this.#saveIndicator) return;
    this.#saveIndicator.classList.remove('hidden');
    this.#saveIndicator.classList.add('visible');
    if (this.#saveIndicatorTimer) clearTimeout(this.#saveIndicatorTimer);
    this.#saveIndicatorTimer = setTimeout(() => {
      this.#saveIndicator?.classList.remove('visible');
      this.#saveIndicator?.classList.add('hidden');
      this.#saveIndicatorTimer = null;
    }, 2000);
  }

  /**
   * 更新提示点
   * @param {number} count
   */
  updateHintCount(count) {
    const span = this.#hintBtn?.querySelector('.hint-count');
    if (span) span.textContent = String(count);
  }

  onShow() {
    if (!this.#timerInterval) {
      this.#startTimer();
    }
    // 添加键盘快捷键提示（首次显示）
    if (!document.querySelector('.keyboard-hint')) {
      this.#showKeyboardHint();
    }
  }

  /**
   * 显示键盘快捷键提示
   * @private
   */
  #showKeyboardHint() {
    const hint = document.createElement('div');
    hint.className = 'keyboard-hint';
    hint.innerHTML = `
      <span class="hint-title">KEYMAP</span>
      <span class="hint-item"><kbd>Space</kbd> 继续</span>
      <span class="hint-item"><kbd>S</kbd> 快速跳过</span>
      <span class="hint-item"><kbd>1-9</kbd> 选项</span>
      <span class="hint-item"><kbd>Esc</kbd> 暂停</span>
    `;
    document.body.appendChild(hint);

    // 5 秒后淡出
    setTimeout(() => {
      hint.classList.add('fading');
      setTimeout(() => hint.remove(), 1500);
    }, 6000);
  }

  onHide() {
    if (this.#timerInterval) {
      clearInterval(this.#timerInterval);
      this.#timerInterval = null;
    }
  }

  destroy() {
    this.onHide();
    // 清理 Esc 键监听器，防止泄漏
    if (this.#escHandler) {
      window.removeEventListener('keydown', this.#escHandler);
      this.#escHandler = null;
    }
    this.#autosaveUnsubscribe?.();
    this.#autosaveUnsubscribe = null;
    if (this.#saveIndicatorTimer) {
      clearTimeout(this.#saveIndicatorTimer);
      this.#saveIndicatorTimer = null;
    }
    super.destroy();
  }
}
