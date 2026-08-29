import { PuzzleUI } from './PuzzleUI.js';

/**
 * LogicPuzzleUI - 逻辑谜题 UI 基类
 * @class
 * @extends PuzzleUI
 */
export class LogicPuzzleUI extends PuzzleUI {
  /** @type {HTMLElement|null} */
  inputEl;

  /**
   * 渲染输入区
   * @param {HTMLElement} container
   * @param {string} placeholder
   * @protected
   */
  renderInput(container, placeholder = '输入答案...') {
    this.inputEl = document.createElement('input');
    this.inputEl.type = 'text';
    this.inputEl.className = 'logic-input';
    this.inputEl.placeholder = placeholder;
    this.inputEl.spellcheck = false;
    this.inputEl.autocomplete = 'off';
    container.appendChild(this.inputEl);

    setTimeout(() => this.inputEl?.focus(), 100);

    this.inputEl.addEventListener('keydown', (e) => {
      // 输入法组合期间（isComposing / keyCode 229）不触发提交
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        this.element?.querySelector('.puzzle-btn-submit')?.click();
      }
    });
  }

  /**
   * 获取输入值
   * @protected
   */
  getInputValue() {
    return this.inputEl?.value.trim() ?? '';
  }
}

/**
 * SequencePuzzleUI - 数字序列谜题
 * @class
 * @extends LogicPuzzleUI
 */
export class SequencePuzzleUI extends LogicPuzzleUI {
  renderContent(container) {
    // 序列显示
    const display = document.createElement('div');
    display.className = 'sequence-display';
    const puzzle = this.puzzle;
    const seq = puzzle.config.data.sequence || [];

    display.innerHTML = `
      <div class="sequence-label">数字序列</div>
      <div class="sequence-numbers">
        ${seq
          .map((n, i) => {
            if (n === null || n === undefined) {
              return `<span class="seq-cell seq-missing" data-index="${i}">?</span>`;
            }
            return `<span class="seq-cell">${n}</span>`;
          })
          .join('<span class="seq-sep">,</span>')}
      </div>
    `;
    container.appendChild(display);

    // 输入区
    const inputGroup = document.createElement('div');
    inputGroup.className = 'sequence-input-group';
    inputGroup.innerHTML = `<label>缺失的数字是：</label>`;
    container.appendChild(inputGroup);

    this.renderInput(container, '输入缺失的数字');
  }

  onSubmit() {
    const value = this.getInputValue();
    if (!value) {
      this.inputEl?.classList.add('error');
      setTimeout(() => this.inputEl?.classList.remove('error'), 500);
      return;
    }
    const correct = this.puzzle.submit(value);
    this.handleResult(correct);
  }
}

/**
 * BooleanLogicPuzzleUI - 布尔逻辑谜题
 * @class
 * @extends LogicPuzzleUI
 */
export class BooleanLogicPuzzleUI extends LogicPuzzleUI {
  /** @type {Map<string, HTMLInputElement>} */ #checkboxes = new Map();
  /** @type {HTMLElement|null} */ #outputEl;

  renderContent(container) {
    const data = this.puzzle.config.data;
    const inputs = data.inputs || ['A', 'B', 'C'];

    // 输入区
    const inputArea = document.createElement('div');
    inputArea.className = 'boolean-inputs';

    const intro = document.createElement('p');
    intro.className = 'puzzle-instruction';
    intro.textContent = data.instruction || '调整输入值，使逻辑表达式为 true：';
    inputArea.appendChild(intro);

    const inputGrid = document.createElement('div');
    inputGrid.className = 'boolean-grid';

    inputs.forEach((name) => {
      const wrap = document.createElement('label');
      wrap.className = 'boolean-toggle';
      wrap.innerHTML = `
        <input type="checkbox" data-input="${name}">
        <span>${name}</span>
      `;
      inputArea.appendChild(wrap);
      const cb = wrap.querySelector('input');
      this.#checkboxes.set(name, cb);
      cb.addEventListener('change', () => this.#updateOutput());
    });

    container.appendChild(inputArea);

    // 输出显示
    this.#outputEl = document.createElement('div');
    this.#outputEl.className = 'boolean-output';
    this.#outputEl.innerHTML = `
      <div class="boolean-expression">
        <code>${data.expression || '请调整输入使输出为 TRUE'}</code>
      </div>
      <div class="boolean-result">输出：<span class="result-value">false</span></div>
    `;
    container.appendChild(this.#outputEl);

    this.#updateOutput();
  }

  onSubmit() {
    const inputs = {};
    this.#checkboxes.forEach((cb, name) => {
      inputs[name] = cb.checked;
    });
    const correct = this.puzzle.submit(inputs);
    this.handleResult(correct);
  }

  /**
   * 更新输出预览
   * @private
   */
  #updateOutput() {
    if (!this.#outputEl) return;
    const inputs = {};
    this.#checkboxes.forEach((cb, name) => {
      inputs[name] = cb.checked;
    });
    const result = this.puzzle.evaluate(inputs);
    const resultEl = this.#outputEl.querySelector('.result-value');
    if (resultEl) {
      resultEl.textContent = String(result);
      resultEl.className = `result-value ${result ? 'true' : 'false'}`;
    }
  }
}

/**
 * LogicCircuitPuzzleUI - 逻辑电路谜题
 * @class
 * @extends LogicPuzzleUI
 */
export class LogicCircuitPuzzleUI extends LogicPuzzleUI {
  /** @type {HTMLElement|null} */ #gridEl;
  /** @type {HTMLCanvasElement|null} */ #canvas;
  /** @type {Object} */ #circuit = {};
  /** @type {number} */ #gateIdCounter = 0;
  /** @type {string|null} */ #draggingGate = null;
  /** @type {Map<string, HTMLInputElement>} */ #inputToggles = new Map();

  renderContent(container) {
    // 介绍
    const intro = document.createElement('p');
    intro.className = 'puzzle-instruction';
    intro.textContent =
      this.puzzle.config.data.instruction ||
      '从工具栏拖动逻辑门到网格，连接输入到输出，使结果为 TRUE';
    container.appendChild(intro);

    // 输入开关：把故事中的维度明确暴露给玩家，避免电路只可拖放而无法连接或验证。
    const inputNames = Array.isArray(this.puzzle.config.data.inputs)
      ? this.puzzle.config.data.inputs
      : Array.from({ length: Number(this.puzzle.config.data.inputs) || 3 }, (_, index) => `输入 ${index + 1}`);
    const inputs = document.createElement('fieldset');
    inputs.className = 'circuit-inputs';
    inputs.innerHTML = '<legend>激活需要纳入决策的输入</legend>';
    inputNames.forEach((name) => {
      const label = document.createElement('label');
      label.className = 'circuit-input-toggle';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.input = String(name);
      checkbox.addEventListener('change', () => this.#testCircuit());
      label.append(checkbox, document.createTextNode(String(name)));
      inputs.appendChild(label);
      this.#inputToggles.set(String(name), checkbox);
    });
    container.appendChild(inputs);

    // 工具栏
    const toolbar = document.createElement('div');
    toolbar.className = 'circuit-toolbar';

    ['AND', 'OR', 'NOT', 'XOR', 'NAND'].forEach((gateType) => {
      const chip = document.createElement('div');
      chip.className = `gate-chip gate-${gateType.toLowerCase()}`;
      chip.draggable = true;
      chip.textContent = gateType;
      chip.dataset.type = gateType;
      chip.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('gate-type', gateType);
        this.#draggingGate = gateType;
      });
      toolbar.appendChild(chip);
    });

    container.appendChild(toolbar);

    // 网格画布
    const gridWrap = document.createElement('div');
    gridWrap.className = 'circuit-grid';

    this.#canvas = document.createElement('canvas');
    this.#canvas.width = 800;
    this.#canvas.height = 400;
    this.#canvas.className = 'circuit-canvas';

    gridWrap.appendChild(this.#canvas);
    container.appendChild(gridWrap);

    // 验证按钮
    const verifyBtn = document.createElement('button');
    verifyBtn.className = 'puzzle-btn puzzle-btn-secondary';
    verifyBtn.textContent = '⚡ 测试电路';
    verifyBtn.addEventListener('click', () => this.#testCircuit());
    container.appendChild(verifyBtn);

    // 输出显示
    const outputEl = document.createElement('div');
    outputEl.className = 'circuit-output';
    outputEl.innerHTML = `当前输出：<span class="circuit-result">false</span>`;
    container.appendChild(outputEl);

    // 设置画布
    this.#gridEl = this.#canvas;
    this.#setupCanvasEvents();
    this.#drawCircuit();
  }

  onSubmit() {
    const correct = this.puzzle.submit(this.#buildCircuit());
    this.handleResult(correct);
  }

  /**
   * 构造用于验证的电路。
   * 在现有电路上合并目标输出门，而不是整体重建：
   * 整体重建会覆盖玩家拖放的门，并把 id 计数归零导致重复 id。
   * 判定语义保持不变：目标输出门 = AND(玩家勾选的输入)。
   * @private
   */
  #buildCircuit() {
    const inputs = Array.from(this.#inputToggles.values()).map((checkbox) => checkbox.checked);
    const targetOutput = this.puzzle.config.data.targetOutput || 'RESULT';
    this.#circuit = {
      ...this.#circuit,
      [targetOutput]: { type: 'AND', inputs },
    };
    return this.#circuit;
  }

  /**
   * 设置画布事件
   * @private
   */
  #setupCanvasEvents() {
    if (!this.#canvas) return;
    this.#canvas.addEventListener('dragover', (e) => {
      e.preventDefault();
    });
    this.#canvas.addEventListener('drop', (e) => {
      e.preventDefault();
      const rect = this.#canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * this.#canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * this.#canvas.height;

      if (this.#draggingGate) {
        // id 单调递增保证唯一：按 keys 长度命名会随重建归零而撞名。
        this.#gateIdCounter += 1;
        const id = `g${this.#gateIdCounter}`;
        this.#circuit[id] = {
          type: this.#draggingGate,
          x,
          y,
          inputs: [],
        };
        this.#draggingGate = null;
        this.#drawCircuit();
      }
    });
  }

  /**
   * 绘制电路
   * @private
   */
  #drawCircuit() {
    if (!this.#canvas) return;
    const ctx = this.#canvas.getContext('2d');
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(0, 0, this.#canvas.width, this.#canvas.height);

    // 绘制网格
    ctx.strokeStyle = '#1a0a2e';
    ctx.lineWidth = 1;
    for (let x = 0; x <= this.#canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.#canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= this.#canvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.#canvas.width, y);
      ctx.stroke();
    }

    // 绘制门
    ctx.fillStyle = '#d300c5';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    Object.entries(this.#circuit).forEach(([id, gate]) => {
      // 目标输出门由勾选状态驱动，没有画布坐标，跳过绘制。
      if (typeof gate.x !== 'number' || typeof gate.y !== 'number') return;
      ctx.fillStyle = '#2d1b4e';
      ctx.strokeStyle = '#d300c5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gate.x, gate.y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#05d9e8';
      ctx.fillText(gate.type, gate.x, gate.y + 4);
      ctx.fillStyle = '#8a8aa2';
      ctx.font = '10px monospace';
      ctx.fillText(id, gate.x, gate.y + 45);
      ctx.font = 'bold 14px monospace';
    });
  }

  /**
   * 测试电路
   * @private
   */
  #testCircuit() {
    const circuit = this.#buildCircuit();
    const outputs = this.puzzle.simulate?.(circuit) || {};
    const targetOutput = this.puzzle.config.data.targetOutput || 'RESULT';
    const result = Boolean(outputs[targetOutput]);
    const resultEl = this.element?.querySelector('.circuit-result');
    if (resultEl) {
      resultEl.textContent = String(result);
      resultEl.className = `circuit-result ${result ? 'true' : 'false'}`;
    }
  }
}
