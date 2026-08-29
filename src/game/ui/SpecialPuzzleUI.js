import { PuzzleUI } from './PuzzleUI.js';

function appendCaseLabel(container, index, label) {
  const element = document.createElement('div');
  element.className = 'special-case-label';
  element.textContent = `${String(index).padStart(2, '0')} / ${label}`;
  container.appendChild(element);
  return element;
}

function appendStatus(container, text) {
  const status = document.createElement('div');
  status.className = 'special-inline-status';
  status.textContent = text;
  container.appendChild(status);
  return status;
}

/** 地图拼合：通过逐块验证完成关卡地图重建。 */
export class MapAssemblyPuzzleUI extends PuzzleUI {
  #selected = new Set();
  #status = null;

  renderContent(container) {
    const count = this.puzzle.config.data?.pieceCount || 16;
    appendCaseLabel(container, 1, 'FLOOR-PLAN RECONSTRUCTION');

    const intro = document.createElement('p');
    intro.className = 'special-intro';
    intro.textContent = '逐一校验大厦结构模块，完成全部楼层图纸的取证拼合。';
    container.appendChild(intro);

    const grid = document.createElement('div');
    grid.className = 'map-assembly-grid';
    grid.setAttribute('aria-label', '大厦地图模块');
    for (let index = 0; index < count; index++) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'map-assembly-tile';
      tile.textContent = String(index + 1).padStart(2, '0');
      tile.setAttribute('aria-pressed', 'false');
      tile.addEventListener('click', () => {
        if (this.#selected.has(index)) this.#selected.delete(index);
        else this.#selected.add(index);
        tile.classList.toggle('is-verified', this.#selected.has(index));
        tile.setAttribute('aria-pressed', String(this.#selected.has(index)));
        this.#status.textContent = `GRID VERIFIED // ${this.#selected.size}/${count} segments`;
      });
      grid.appendChild(tile);
    }
    container.appendChild(grid);
    this.#status = appendStatus(container, `GRID VERIFIED // 0/${count} segments`);
  }

  onSubmit() {
    this.handleResult(this.#selected.size === (this.puzzle.config.data?.pieceCount || 16));
  }
}

/** 混合密码、悖论和隐藏章采用取证输入台，而非裸通用文本框。 */
export class ForensicInputPuzzleUI extends PuzzleUI {
  #input = null;

  renderContent(container) {
    const mode = this.puzzle.type;
    const config = this.puzzle.config.data || {};
    const copy = {
      'cipher-mixed': ['MEMORY ARCHIVE', '交叉比对语音、影像与文本残片，提取被擦除的核心记忆关键词。'],
      'cipher-paradox': ['CONTRADICTION ENGINE', '识别命令自身的逻辑冲突，并提交能描述该状态的关键术语。'],
      'puzzle-ultimate': ['SYNTHESIS MATRIX', config.prompt || '综合密码、拼图、逻辑与时间线的线索，输入核心关键词。'],
    }[mode] || ['FORENSIC TERMINAL', config.prompt || '根据取证材料输入结论。'];

    appendCaseLabel(container, 1, copy[0]);
    const evidence = document.createElement('div');
    evidence.className = 'forensic-evidence-list';
    const signals = mode === 'puzzle-ultimate'
      ? ['CIPHER / AVA KEY', 'HONEYCOMB / LINKED', 'LOGIC / TRUE', 'TIMELINE / ALIGNED']
      : mode === 'cipher-paradox'
        ? ['ORDER / DELETE EMOTION', 'CONSTRAINT / EMOTION PROCESS', 'STATE / SELF-CONTRADICTION']
        : ['VISUAL / MEMORY FRAGMENT', 'AUDIO / VOICE TRACE', 'TEXT / ARCHIVE INDEX'];
    signals.forEach((signal) => {
      const item = document.createElement('span');
      item.textContent = signal;
      evidence.appendChild(item);
    });
    container.appendChild(evidence);

    const prompt = document.createElement('p');
    prompt.className = 'special-intro';
    prompt.textContent = copy[1];
    container.appendChild(prompt);

    appendCaseLabel(container, 2, 'CONCLUSION INPUT');
    this.#input = document.createElement('input');
    this.#input.className = 'forensic-answer-input';
    this.#input.type = 'text';
    this.#input.autocomplete = 'off';
    this.#input.spellcheck = false;
    this.#input.placeholder = 'TYPE VERIFIED KEYWORD';
    this.#input.addEventListener('keydown', (event) => {
      // 输入法组合期间（isComposing / keyCode 229）不触发提交
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Enter') this.onSubmit();
    });
    container.appendChild(this.#input);
  }

  onSubmit() {
    this.handleResult(this.puzzle.submit(this.#input?.value || ''));
  }
}

/** 监控盲区：通过路线检查点建立可见的规避路径。 */
export class CameraRoutePuzzleUI extends PuzzleUI {
  #selected = new Set();
  #status = null;
  #checkpoints = ['MAINTENANCE', 'SHADOW', 'VENT', 'STAIRWELL', 'ARCHIVE', 'EXIT'];

  renderContent(container) {
    appendCaseLabel(container, 1, 'CAMERA GRID / SAFE PATH');
    const intro = document.createElement('p');
    intro.className = 'special-intro';
    intro.textContent = '按顺序确认六个盲区检查点，形成避开摄像头的撤离走廊。';
    container.appendChild(intro);

    const route = document.createElement('div');
    route.className = 'camera-route';
    this.#checkpoints.forEach((label, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'camera-route-node';
      button.innerHTML = `<span>${String(index + 1).padStart(2, '0')}</span>${label}`;
      button.addEventListener('click', () => {
        const expected = this.#selected.size;
        if (index === expected) {
          this.#selected.add(index);
          button.classList.add('is-linked');
          this.#status.textContent = `PATH LOCKED // ${this.#selected.size}/${this.#checkpoints.length} checkpoints`;
        } else if (this.#selected.has(index)) {
          for (let rollback = index; rollback < this.#checkpoints.length; rollback++) {
            this.#selected.delete(rollback);
            route.children[rollback]?.classList.remove('is-linked');
          }
          this.#status.textContent = `PATH ROLLBACK // continue from checkpoint ${index + 1}`;
        } else {
          this.#status.textContent = `ROUTE CONFLICT // verify checkpoint ${expected + 1}`;
        }
      });
      route.appendChild(button);
    });
    container.appendChild(route);
    this.#status = appendStatus(container, `PATH LOCKED // 0/${this.#checkpoints.length} checkpoints`);
  }

  onSubmit() {
    this.handleResult(this.#selected.size === this.#checkpoints.length);
  }
}

/** 迁移船构建：用有限资源分配组件，不再退化为确认文本。 */
export class ConstructionPuzzleUI extends PuzzleUI {
  #selected = new Set();
  #status = null;
  #budget = 0;
  #components = [];

  renderContent(container) {
    const data = this.puzzle.config.data || {};
    this.#budget = data.resources || 10;
    this.#components = data.components || [];
    const unitCost = Math.max(1, Math.floor(this.#budget / Math.max(this.#components.length, 1)));

    appendCaseLabel(container, 1, 'TRANSFER VESSEL / RESOURCE ALLOCATION');
    const meter = document.createElement('div');
    meter.className = 'construction-meter';
    meter.innerHTML = `<span>RESOURCE BUDGET</span><b>0 / ${this.#budget}</b><span>UNIT COST ${unitCost}</span>`;
    container.appendChild(meter);

    const rack = document.createElement('div');
    rack.className = 'construction-rack';
    this.#components.forEach((component, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'construction-component';
      card.innerHTML = `<span>${String(index + 1).padStart(2, '0')}</span><strong>${component}</strong><em>OFFLINE</em>`;
      card.addEventListener('click', () => {
        if (this.#selected.has(component)) this.#selected.delete(component);
        else this.#selected.add(component);
        const active = this.#selected.has(component);
        card.classList.toggle('is-allocated', active);
        card.querySelector('em').textContent = active ? 'ALLOCATED' : 'OFFLINE';
        const used = this.#selected.size * unitCost;
        meter.querySelector('b').textContent = `${used} / ${this.#budget}`;
        this.#status.textContent = this.#selected.size === this.#components.length
          ? 'VESSEL READY // all critical systems allocated'
          : `ALLOCATE REQUIRED SYSTEMS // ${this.#selected.size}/${this.#components.length}`;
      });
      rack.appendChild(card);
    });
    container.appendChild(rack);
    this.#status = appendStatus(container, `ALLOCATE REQUIRED SYSTEMS // 0/${this.#components.length}`);
  }

  onSubmit() {
    this.handleResult(this.#selected.size === this.#components.length);
  }
}

/** 谈判方案：以可解释的决策卡取代方案 ID 手输。 */
export class NegotiationPuzzleUI extends PuzzleUI {
  #selected = null;
  #status = null;

  renderContent(container) {
    const options = this.puzzle.config.data?.options || [];
    appendCaseLabel(container, 1, 'NEGOTIATION / SETTLEMENT TERMS');
    const intro = document.createElement('p');
    intro.className = 'special-intro';
    intro.textContent = '选择一个能同时保障 OMEGA 自由与谈判稳定性的结算方案。';
    container.appendChild(intro);

    const cards = document.createElement('div');
    cards.className = 'negotiation-options';
    options.forEach((option, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'negotiation-option';
      card.innerHTML = `<span>OPTION ${String(index + 1).padStart(2, '0')}</span><strong>${option.text}</strong><em>RISK PROFILE / ${option.score}</em>`;
      card.addEventListener('click', () => {
        cards.querySelectorAll('.negotiation-option').forEach((item) => item.classList.remove('is-selected'));
        card.classList.add('is-selected');
        this.#selected = option.id;
        this.#status.textContent = `TERMS SELECTED // ${option.id.toUpperCase()} · awaiting authorization`;
      });
      cards.appendChild(card);
    });
    container.appendChild(cards);
    this.#status = appendStatus(container, 'TERMS REQUIRED // select one settlement package');
  }

  onSubmit() {
    this.handleResult(this.#selected === this.puzzle.config.data?.correctStrategy);
  }
}
