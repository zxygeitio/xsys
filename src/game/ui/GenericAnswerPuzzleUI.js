import { PuzzleUI } from './PuzzleUI.js';

/**
 * GenericAnswerPuzzleUI - 特殊谜题的通用文本作答界面。
 */
export class GenericAnswerPuzzleUI extends PuzzleUI {
  /** @type {HTMLTextAreaElement|null} */ #inputEl = null;

  renderContent(container) {
    const data = this.puzzle.config.data || {};
    const intro = document.createElement('p');
    intro.className = 'generic-puzzle-intro';
    intro.textContent = data.prompt || data.description || '分析已知线索，输入你的答案。';
    container.appendChild(intro);

    const clueEntries = [
      ['密文', data.ciphertext],
      ['线索', data.clue],
      ['组件', Array.isArray(data.components) ? data.components.join(' · ') : null],
      ['任务', Array.isArray(data.subPuzzles) ? data.subPuzzles.map((item) => item.type).join(' · ') : null],
    ].filter(([, value]) => value);

    if (clueEntries.length > 0) {
      const clues = document.createElement('dl');
      clues.className = 'generic-puzzle-clues';
      for (const [label, value] of clueEntries) {
        const term = document.createElement('dt');
        term.textContent = label;
        const detail = document.createElement('dd');
        detail.textContent = String(value);
        clues.append(term, detail);
      }
      container.appendChild(clues);
    }

    if (Array.isArray(data.options)) {
      const options = document.createElement('div');
      options.className = 'generic-puzzle-options';
      data.options.forEach((option) => {
        const button = document.createElement('button');
        button.className = 'puzzle-btn puzzle-btn-secondary';
        button.textContent = option.text;
        button.addEventListener('click', () => this.handleResult(this.puzzle.submit(option.id)));
        options.appendChild(button);
      });
      container.appendChild(options);
    }

    if (Array.isArray(data.components) && !data.answer && !data.correctAnswer) {
      const confirmButton = document.createElement('button');
      confirmButton.className = 'puzzle-btn puzzle-btn-secondary';
      confirmButton.textContent = '确认完成建造';
      confirmButton.addEventListener('click', () => this.handleResult(this.puzzle.submit('CONFIRM')));
      container.appendChild(confirmButton);
    }

    this.#inputEl = document.createElement('textarea');
    this.#inputEl.className = 'generic-answer-input';
    this.#inputEl.rows = 2;
    this.#inputEl.placeholder = '输入你的答案…';
    this.#inputEl.autocomplete = 'off';
    this.#inputEl.addEventListener('keydown', (event) => {
      // 输入法组合期间（isComposing / keyCode 229）不触发提交
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        this.element?.querySelector('.puzzle-btn-submit')?.click();
      }
    });
    container.appendChild(this.#inputEl);
    setTimeout(() => this.#inputEl?.focus(), 100);
  }

  onSubmit() {
    const answer = this.#inputEl?.value || '';
    if (!answer.trim()) {
      this.showMessage('请输入答案后再提交。', 'error');
      return;
    }
    this.handleResult(this.puzzle.submit(answer));
  }
}
