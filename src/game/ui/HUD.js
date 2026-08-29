import { UIComponent } from './UIComponent.js';

/**
 * 可见章节总数。第 21 章是隐藏章节；当章节数 > 20 时分母仍使用 20，
 * 隐藏章进度封顶（显示为 100%）。
 */
const VISIBLE_CHAPTER_TOTAL = 20;

/**
 * 隐藏章节（21：轮回）使用的章节名。仅在 UI 文案中展示，
 * 真实章节进度仍以 20 为分母。
 */
const HIDDEN_CHAPTER_NAMES = { 21: '轮回' };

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
  /** @type {HTMLElement|null} */ #saveFailureIndicator;
  /** @type {HTMLElement|null} */ #pauseBtn;
  /** @type {Game} */ game;
  /** @type {number} */ #chapter = 1;
  /** @type {number} */ #elapsedSeconds = 0;
  /** @type {number|null} */ #timerInterval = null;
  /** @type {Function|null} */ #escHandler = null;
  /** @type {Function|null} */ #autosaveUnsubscribe = null;
  /** @type {Function|null} */ #saveFailedUnsubscribe = null;
  /** @type {Function|null} */ #hintUsedUnsubscribe = null;
  /** @type {Function|null} */ #keymapUnsubscribe = null;
  /** @type {number|null} */ #saveIndicatorTimer = null;
  /** @type {number|null} */ #saveFailureTimer = null;
  /** @type {number} */ #hintRemaining = 3;
  /** @type {boolean} */ #destroyed = false;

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
      // 分母逻辑：常规章节 1-20 用 20；进入隐藏章节（21+）时分母切换为 21，
      // 让 21/21 进度条保持满格且文案完整可读。
      const total = chapter <= VISIBLE_CHAPTER_TOTAL ? VISIBLE_CHAPTER_TOTAL : VISIBLE_CHAPTER_TOTAL + 1;
      const blocks = chapter <= VISIBLE_CHAPTER_TOTAL
        ? Math.min(10, Math.floor((chapter / total) * 10))
        : 10; // 隐藏章进度封顶
      const progress = '█'.repeat(blocks) + '░'.repeat(10 - blocks);
      // 章节名查找：先查正章字典，再查隐藏章节字典，最后回落到原值。
      const chapterName = names[chapter] || HIDDEN_CHAPTER_NAMES[chapter] || `第 ${chapter} 章`;
      this.#chapterEl.innerHTML = `
        <span class="hud-chapter-num">第 ${chapter} / ${total} 章</span>
        <span class="hud-chapter-name">${chapterName}</span>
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

    this.#saveFailureIndicator = document.createElement('div');
    this.#saveFailureIndicator.className = 'hud-save-indicator hud-save-indicator--failure hidden';
    this.#saveFailureIndicator.textContent = 'SAVE FAILED · TAP RETRY';

    this.#pauseBtn = document.createElement('button');
    this.#pauseBtn.className = 'hud-btn hud-btn-pause';
    this.#pauseBtn.innerHTML = 'PAUSE';
    this.#pauseBtn.title = '暂停 (Esc)';
    this.#pauseBtn.addEventListener('click', () => this.#onPauseClick());

    controls.appendChild(this.#hintBtn);
    controls.appendChild(this.#saveIndicator);
    controls.appendChild(this.#saveFailureIndicator);
    controls.appendChild(this.#pauseBtn);

    hud.appendChild(topBar);
    hud.appendChild(controls);

    // 启动计时器
    this.#startTimer();

    // 监听存档事件，并在 HUD 销毁时释放订阅，避免章节重建后重复响应。
    this.#autosaveUnsubscribe?.();
    this.#autosaveUnsubscribe = this.game.eventBus?.on('save:autosaved', () => this.#showSaveIndicator()) || null;

    // 监听存档失败事件，HUD 上展示红色失败提示（3 秒）。
    this.#saveFailedUnsubscribe?.();
    this.#saveFailedUnsubscribe = this.game.eventBus?.on('save:failed', (payload) => this.#showSaveFailureIndicator(payload)) || null;

    // 监听提示消耗事件，更新 HUD 上的剩余提示数。
    this.#hintUsedUnsubscribe?.();
    this.#hintUsedUnsubscribe = this.game.eventBus?.on('hint:used', (payload) => {
      const remaining = typeof payload?.remaining === 'number' ? payload.remaining : null;
      if (remaining !== null) {
        this.#hintRemaining = remaining;
        this.updateHintCount(remaining);
      }
    }) || null;

    // 允许 PauseScene / 其他场景通过事件触发再唤起键位提示。
    // 仅当 HUD 自身可见时响应，避免菜单场景的按钮误触发。
    this.#keymapUnsubscribe?.();
    this.#keymapUnsubscribe = this.game.eventBus?.on('hud:show-keymap', () => {
      if (this.element && !this.element.classList.contains('hidden')) {
        this.showKeyboardHint();
      }
    }) || null;

    // Esc 键暂停（单一消费语义，见 #isEscConsumedByOverlay）
    const escHandler = (e) => {
      if (e.key !== 'Escape') return;
      if (this.#isEscConsumedByOverlay()) return;
      this.#onPauseClick();
    };
    window.addEventListener('keydown', escHandler);
    // 存储为私有字段，确保 destroy 时一定能清理
    this.#escHandler = escHandler;

    return hud;
  }

  /**
   * 判断本次 Esc 是否已被更上层的覆盖层消费：
   * - 暂停覆盖层打开时，Esc 由 PauseScene 处理（恢复游戏）。
   *   HUD 若仍发出 pause:request，会触发 SceneManager 的重复压栈警告。
   * - 对话框可见时，Esc 由对话层处理（跳过当前节点）。
   *   一个按键只允许产生一个副作用。
   * 注意：谜题激活时样式层将对话框收起（visibility:hidden），
   * 此时 Esc 仍归 HUD（打开暂停层），维持既有行为。
   * @returns {boolean}
   * @private
   */
  #isEscConsumedByOverlay() {
    if (document.querySelector('.pause-overlay')) return true;
    return this.#isDialogueBoxVisible();
  }

  /**
   * 对话框（#dialog-box-instance）是否处于可见状态。
   * @returns {boolean}
   * @private
   */
  #isDialogueBoxVisible() {
    const box = document.getElementById('dialog-box-instance');
    if (!box || box.classList.contains('hidden')) return false;
    const style = typeof window.getComputedStyle === 'function'
      ? window.getComputedStyle(box)
      : null;
    if (style && (style.visibility === 'hidden' || style.display === 'none')) {
      return false;
    }
    return true;
  }

  /**
   * 启动计时器
   * @private
   */
  #startTimer() {
    if (this.#destroyed) return;
    this.#timerInterval = setInterval(() => {
      this.#elapsedSeconds++;
      const min = String(Math.floor(this.#elapsedSeconds / 60)).padStart(2, '0');
      const sec = String(this.#elapsedSeconds % 60).padStart(2, '0');
      if (this.#timeEl) this.#timeEl.textContent = `${min}:${sec}`;
    }, 1000);
  }

  /**
   * 暂停章节计时（宿主场景被对话/谜题/暂停覆盖层压栈时调用）。
   * 已累计的秒数保留，恢复时继续累加。
   */
  pauseTimer() {
    if (this.#timerInterval) {
      clearInterval(this.#timerInterval);
      this.#timerInterval = null;
    }
  }

  /**
   * 恢复章节计时（宿主场景回到栈顶时调用）。
   */
  resumeTimer() {
    if (this.#destroyed || this.#timerInterval) return;
    this.#startTimer();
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
   * 显示存档失败指示（红色变体）。仅在收到 save:failed 事件时触发；
   * 持续 3 秒后自动消失，避免永久占用 HUD 控件区。
   * @param {{reason?: string, slot?: number}} [payload]
   * @private
   */
  #showSaveFailureIndicator(payload) {
    if (!this.#saveFailureIndicator) return;
    // 失败指示与成功指示互斥：展示失败时隐藏 SAVED，避免两者语义重叠。
    if (this.#saveIndicatorTimer) {
      clearTimeout(this.#saveIndicatorTimer);
      this.#saveIndicatorTimer = null;
      this.#saveIndicator?.classList.remove('visible');
      this.#saveIndicator?.classList.add('hidden');
    }
    this.#saveFailureIndicator.classList.remove('hidden');
    this.#saveFailureIndicator.classList.add('visible');
    if (this.#saveFailureTimer) clearTimeout(this.#saveFailureTimer);
    this.#saveFailureTimer = setTimeout(() => {
      this.#saveFailureIndicator?.classList.remove('visible');
      this.#saveFailureIndicator?.classList.add('hidden');
      this.#saveFailureTimer = null;
    }, 3000);
    // 失败原因写入 dataset 便于调试与未来扩展（例如自动重试）
    if (payload?.reason) {
      this.#saveFailureIndicator.dataset.reason = String(payload.reason);
    }
  }

  /**
   * 更新提示点
   * @param {number} count
   */
  updateHintCount(count) {
    if (typeof count === 'number') {
      this.#hintRemaining = count;
    }
    const span = this.#hintBtn?.querySelector('.hint-count');
    if (span) span.textContent = String(this.#hintRemaining);
  }

  /**
   * 公共接口：再唤起键位提示。
   * PauseScene 的 VIEW KEYMAP 按钮调用此接口，让玩家在暂停状态下也能随时查看键位。
   * 重新生成（克隆式）DOM，避免与初次 6 秒自动消失的旧节点冲突。
   */
  showKeyboardHint() {
    // 移除当前可能仍在淡出的旧提示，避免堆叠。
    document.querySelectorAll('.keyboard-hint').forEach((el) => el.remove());
    this.#showKeyboardHint(5000);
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
   * @param {number} [duration=6000] 持续时间（毫秒），便于外部触发时缩短
   * @private
   */
  #showKeyboardHint(duration = 6000) {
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

    // N 秒后淡出。PauseScene 再唤起时用 5000ms 短一些，避免长时间遮挡菜单。
    setTimeout(() => {
      hint.classList.add('fading');
      setTimeout(() => hint.remove(), 1500);
    }, duration);
  }

  onHide() {
    if (this.#timerInterval) {
      clearInterval(this.#timerInterval);
      this.#timerInterval = null;
    }
  }

  destroy() {
    this.#destroyed = true;
    this.onHide();
    // 清理 Esc 键监听器，防止泄漏
    if (this.#escHandler) {
      window.removeEventListener('keydown', this.#escHandler);
      this.#escHandler = null;
    }
    this.#autosaveUnsubscribe?.();
    this.#autosaveUnsubscribe = null;
    this.#saveFailedUnsubscribe?.();
    this.#saveFailedUnsubscribe = null;
    this.#hintUsedUnsubscribe?.();
    this.#hintUsedUnsubscribe = null;
    this.#keymapUnsubscribe?.();
    this.#keymapUnsubscribe = null;
    if (this.#saveIndicatorTimer) {
      clearTimeout(this.#saveIndicatorTimer);
      this.#saveIndicatorTimer = null;
    }
    if (this.#saveFailureTimer) {
      clearTimeout(this.#saveFailureTimer);
      this.#saveFailureTimer = null;
    }
    super.destroy();
  }
}
