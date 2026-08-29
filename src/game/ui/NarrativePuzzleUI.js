import { PuzzleUI } from './PuzzleUI.js';

/**
 * NarrativePuzzleUI - 叙事谜题 UI 基类
 * @class
 * @extends PuzzleUI
 */
export class NarrativePuzzleUI extends PuzzleUI {}

/**
 * CodeLogReaderPuzzleUI - 代码日志阅读
 * 玩家点击异常行
 * @class
 * @extends NarrativePuzzleUI
 */
export class CodeLogReaderPuzzleUI extends NarrativePuzzleUI {
  #logContainer = null;
  #markedAnomalies = new Set();
  #markedNormal = new Set();
  #progressEl = null;

  renderContent(container) {
    const intro = document.createElement('p');
    intro.className = 'puzzle-instruction';
    intro.textContent =
      this.puzzle.config.data.instruction ||
      '阅读 OMEGA 系统日志。点击所有异常的日志行（系统输出中的非正常语句）。';
    container.appendChild(intro);

    // 进度
    const progress = document.createElement('div');
    progress.className = 'log-progress';
    progress.innerHTML = `<span>已标记：<b>${this.#markedAnomalies.size}</b> 个异常</span>`;
    container.appendChild(progress);
    this.#progressEl = progress;

    // 终端框
    const terminal = document.createElement('div');
    terminal.className = 'code-log-terminal';

    // 头部
    const header = document.createElement('div');
    header.className = 'code-log-header';
    header.innerHTML = `
      <span class="terminal-dot red"></span>
      <span class="terminal-dot yellow"></span>
      <span class="terminal-dot green"></span>
      <span class="terminal-title">OMEGA SYSTEM LOG - 2087.08.14</span>
    `;
    terminal.appendChild(header);

    // 日志行
    const logBody = document.createElement('div');
    logBody.className = 'code-log-body';

    const logs = this.puzzle.config.data.logs || [];
    logs.forEach((log, idx) => {
      const line = document.createElement('div');
      line.className = 'code-log-line';
      line.dataset.index = String(idx);

      const ts = document.createElement('span');
      ts.className = 'code-log-timestamp';
      ts.textContent = log.timestamp || '';

      const content = document.createElement('span');
      content.className = 'code-log-content';
      content.textContent = log.content || '';

      const marker = document.createElement('span');
      marker.className = 'code-log-marker';
      marker.textContent = this.#getMarkerState(idx);

      line.appendChild(ts);
      line.appendChild(content);
      line.appendChild(marker);

      line.addEventListener('click', () => this.#markLine(idx));

      logBody.appendChild(line);
    });

    terminal.appendChild(logBody);
    this.#logContainer = logBody;
    container.appendChild(terminal);

    // 视觉提示
    const tip = document.createElement('p');
    tip.className = 'log-tip';
    tip.innerHTML = '💡 注意：异常行通常包含 <code>⚠</code> 或系统不该使用的第一人称代词';
    container.appendChild(tip);

    this.#updateProgress();
  }

  onSubmit() {
    // 检查所有标记是否正确
    const correct = this.puzzle.validate();
    this.handleResult(correct);
  }

  /**
   * 获取标记状态显示
   * @param {number} index
   * @private
   */
  #getMarkerState(index) {
    if (this.#markedAnomalies.has(index)) return '⚠';
    if (this.#markedNormal.has(index)) return '✓';
    return '?';
  }

  /**
   * 标记一行
   * @param {number} index
   * @private
   */
  #markLine(index) {
    const log = this.puzzle.config.data.logs[index];
    if (!log) return;

    // 三态循环：未标记 → 异常 → 正常 → 未标记
    if (!this.#markedAnomalies.has(index) && !this.#markedNormal.has(index)) {
      this.#markedAnomalies.add(index);
    } else if (this.#markedAnomalies.has(index)) {
      this.#markedAnomalies.delete(index);
      this.#markedNormal.add(index);
    } else {
      this.#markedNormal.delete(index);
    }

    // 同步谜题内部状态；只有当前处于“异常”状态的行会参与验证。
    this.puzzle.setMarked?.(index, this.#markedAnomalies.has(index));
    // 注意：不要把标记数写进 puzzle.attempts —— 尝试次数只能由错误提交产生，
    // 进度展示统一走 #updateProgress 计数。

    this.#refreshLogDisplay();
    this.#updateProgress();
  }

  /**
   * 刷新日志显示
   * @private
   */
  #refreshLogDisplay() {
    if (!this.#logContainer) return;
    const lines = this.#logContainer.querySelectorAll('.code-log-line');
    lines.forEach((line, idx) => {
      const isAnomalyMark = this.#markedAnomalies.has(idx);
      const isNormalMark = this.#markedNormal.has(idx);
      line.classList.toggle('marked-anomaly', isAnomalyMark);
      line.classList.toggle('marked-normal', isNormalMark);

      const marker = line.querySelector('.code-log-marker');
      if (marker) marker.textContent = this.#getMarkerState(idx);
    });
  }

  /**
   * 更新进度
   * @private
   */
  #updateProgress() {
    if (!this.#progressEl) return;
    const logs = this.puzzle.config.data.logs || [];
    const anomalies = logs.filter((l) => l.isAnomaly).length;
    this.#progressEl.innerHTML = `<span>已标记：<b>${this.#markedAnomalies.size}</b> 个异常 / 共 ${anomalies} 个</span>`;
  }
}

/**
 * FileComparePuzzleUI - 文件对比
 * @class
 * @extends NarrativePuzzleUI
 */
export class FileComparePuzzleUI extends NarrativePuzzleUI {
  #markedLines = new Set();
  #markedSame = new Set();
  #progressEl = null;

  renderContent(container) {
    const intro = document.createElement('p');
    intro.className = 'puzzle-instruction';
    intro.textContent =
      this.puzzle.config.data.instruction ||
      '对比两个文件版本，找出所有被修改的行（双击标记）。';
    container.appendChild(intro);

    // 双栏对比
    const comparison = document.createElement('div');
    comparison.className = 'file-compare';

    // 文件 A
    const fileA = this.#renderFile('版本 A（公开）', 'A', this.puzzle.config.data.fileA);
    const fileB = this.#renderFile('版本 B（内部）', 'B', this.puzzle.config.data.fileB);

    comparison.appendChild(fileA);
    comparison.appendChild(fileB);

    container.appendChild(comparison);

    // 进度
    const progress = document.createElement('div');
    progress.className = 'compare-progress';
    progress.innerHTML = `<span>已标记差异：<b>0</b></span>`;
    container.appendChild(progress);
    this.#progressEl = progress;
  }

  onSubmit() {
    const correct = this.puzzle.validate();
    this.handleResult(correct);
  }

  /**
   * 渲染文件栏
   * @private
   */
  #renderFile(title, id, content) {
    const file = document.createElement('div');
    file.className = 'file-compare-pane';

    const header = document.createElement('div');
    header.className = 'file-compare-header';
    header.textContent = title;
    file.appendChild(header);

    const body = document.createElement('div');
    body.className = 'file-compare-body';

    const sourceLines = String(content || '').split('\n');
    const differences = this.puzzle.config.data.differences || [];
    const maxDifferenceLine = differences.reduce((max, difference) => Math.max(max, Number(difference.line) || 0), 0);
    const lineCount = Math.max(sourceLines.length, maxDifferenceLine + 1, 3);
    const differenceByLine = new Map(differences.map((difference) => [Number(difference.line), difference.content]));

    for (let idx = 0; idx < lineCount; idx++) {
      const lineEl = document.createElement('div');
      lineEl.className = 'file-compare-line';
      lineEl.dataset.line = String(idx);
      const source = sourceLines[idx];
      const changedContent = differenceByLine.get(idx);
      const display = source || (id === 'B' && changedContent ? changedContent : `// 第 ${idx + 1} 行：未修改`);
      lineEl.textContent = `${String(idx + 1).padStart(2, '0')}  ${display}`;
      lineEl.addEventListener('click', () => this.#markLine(idx));
      body.appendChild(lineEl);
    }

    file.appendChild(body);
    return file;
  }

  /**
   * 标记行
   * @private
   */
  #markLine(lineIdx) {
    if (this.#markedLines.has(lineIdx)) {
      this.#markedLines.delete(lineIdx);
    } else if (this.#markedSame.has(lineIdx)) {
      this.#markedSame.delete(lineIdx);
    } else {
      this.#markedLines.add(lineIdx);
    }

    this.puzzle.markDifference(lineIdx);

    // 更新显示
    const fileBody = this.element?.querySelectorAll('.file-compare-body');
    if (fileBody) {
      fileBody.forEach((body) => {
        const lines = body.querySelectorAll('.file-compare-line');
        lines.forEach((line) => {
          const idx = parseInt(line.dataset.line, 10);
          line.classList.toggle('diff', this.#markedLines.has(idx));
        });
      });
    }

    if (this.#progressEl) {
      this.#progressEl.innerHTML = `<span>已标记差异：<b>${this.#markedLines.size}</b></span>`;
    }
  }
}

/**
 * TimelinePuzzleUI - 时间线重构
 * @class
 * @extends NarrativePuzzleUI
 */
export class TimelinePuzzleUI extends NarrativePuzzleUI {
  /** @type {Array} */ #events = [];
  /** @type {Map<string, string>} */ #placements = new Map();
  /** @type {HTMLElement|null} */ #cardsEl = null;

  renderContent(container) {
    const intro = document.createElement('p');
    intro.className = 'puzzle-instruction';
    intro.textContent =
      this.puzzle.config.data.instruction ||
      '将事件拖到正确的时间位置，按时间顺序排列。';
    container.appendChild(intro);

    // 时间轴
    const timeline = document.createElement('div');
    timeline.className = 'timeline-track';

    const events = this.puzzle.config.data.events || [];
    this.#events = [...events].sort(() => Math.random() - 0.5);

    // 时间标尺
    const scale = document.createElement('div');
    scale.className = 'timeline-scale';
    scale.innerHTML = `
      <div class="timeline-mark">2025</div>
      <div class="timeline-mark">2085</div>
      <div class="timeline-mark">2087</div>
    `;
    timeline.appendChild(scale);

    // 事件卡
    const cards = document.createElement('div');
    cards.className = 'timeline-cards';
    this.#cardsEl = cards;

    this.#events.forEach((event) => {
      const card = document.createElement('div');
      card.className = 'timeline-card';
      card.draggable = true;
      card.dataset.eventId = event.id;
      // 卡面只展示中性信息：correctPosition 就是槽位的正确答案，直接渲染即泄露。
      card.innerHTML = `
        <div class="timeline-card-title">${event.title}</div>
        <div class="timeline-card-hint">${event.hint || '拖放到对应的时间点'}</div>
      `;
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('event-id', event.id);
      });
      // 点击已放置的卡可将其取回底部卡堆，避免放错后被槽位永久卡住（软锁）。
      card.addEventListener('click', () => this.#returnCardToPile(card));
      cards.appendChild(card);
    });

    // 拖回卡堆：把已放置的卡拖出槽位即可撤销。
    cards.addEventListener('dragover', (e) => e.preventDefault());
    cards.addEventListener('drop', (e) => {
      e.preventDefault();
      const eventId = e.dataTransfer.getData('event-id');
      const card = cards.querySelector(`[data-event-id="${eventId}"]`);
      if (card) this.#returnCardToPile(card);
    });

    timeline.appendChild(cards);
    container.appendChild(timeline);

    // 时间槽
    const slots = document.createElement('div');
    slots.className = 'timeline-slots';
    const positions = [...new Set(events.map((event) => event.correctPosition).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b)));
    positions.forEach((position) => {
      const slot = document.createElement('div');
      slot.className = 'timeline-slot';
      slot.dataset.year = position;
      slot.innerHTML = `<span class="timeline-slot-label">${position}</span>`;
      slot.addEventListener('dragover', (e) => e.preventDefault());
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        const eventId = e.dataTransfer.getData('event-id');
        const card = cards.querySelector(`[data-event-id="${eventId}"]`);
        if (!card) return;
        // 槽位已有其他卡时，先让原卡退回卡堆，槽位内永不叠放；
        // 重复把同一张卡放进同一槽位也只是幂等地重新放置。
        const existing = slot.querySelector('.timeline-card');
        if (existing && existing !== card) this.#returnCardToPile(existing);
        slot.appendChild(card);
        this.#placements.set(eventId, position);
        this.puzzle.placeEvent(eventId, position);
      });
      slots.appendChild(slot);
    });

    container.appendChild(slots);
  }

  onSubmit() {
    const correct = this.puzzle.validate();
    this.handleResult(correct);
  }

  /**
   * 把卡退回底部卡堆，并同步清除谜题模型中的放置记录。
   * @param {HTMLElement} card
   * @private
   */
  #returnCardToPile(card) {
    if (!this.#cardsEl) return;
    if (card.parentElement === this.#cardsEl) return;
    this.#cardsEl.appendChild(card);
    const eventId = card.dataset.eventId;
    this.#placements.delete(eventId);
    this.puzzle.removeEvent?.(eventId);
  }
}
