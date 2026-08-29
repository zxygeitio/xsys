import { PuzzleUI } from './PuzzleUI.js';
import { CaesarCipher, VigenereCipher, MorseCode } from '../puzzles/CipherPuzzle.js';

/**
 * CipherPuzzleUI - 加密密码谜题 UI
 * 支持 Caesar、Vigenere、Base64、Morse、Binary
 * @class
 * @extends PuzzleUI
 */
export class CipherPuzzleUI extends PuzzleUI {
  /** @type {HTMLElement|null} */ #inputEl;
  /** @type {HTMLElement|null} */ #previewEl;
  /** @type {HTMLElement|null} */ #ciphertextEl;
  /** @type {HTMLElement|null} */ #shiftContainer;
  /** @type {HTMLElement|null} */ #shiftSlider;
  /** @type {HTMLElement|null} */ #shiftValue;
  /** @type {HTMLElement|null} */ #morsePlayer;
  /** @type {number} */ #currentShift = 0;
  /** @type {AudioContext|null} */ #audioCtx = null;
  /** @type {OscillatorNode[]} */ #scheduledOscillators = [];
  /** @type {number|null} */ #morseIdleTimer = null;

  renderContent(container) {
    const type = this.puzzle.config.type || 'cipher-caesar';

    // 密文显示
    this.#ciphertextEl = document.createElement('div');
    this.#ciphertextEl.className = 'cipher-ciphertext';

    if (type === 'cipher-morse') {
      const morse = this.puzzle.config.data.morse || MorseCode.encode(this.puzzle.config.data.ciphertext || '');
      this.#ciphertextEl.innerHTML = `<span class="cipher-label">摩斯电码</span><div class="morse-code">${this.#formatMorse(morse)}</div>`;
    } else {
      this.#ciphertextEl.innerHTML = `<span class="cipher-label">密文</span><pre class="cipher-text">${this.puzzle.config.data.ciphertext}</pre>`;
    }

    container.appendChild(this.#ciphertextEl);

    // Caesar：shift 滑块 + 实时预览
    if (type === 'cipher-caesar') {
      // 滑块必须从 0 开始：若直接用谜底的移位初始化，预览区会立刻显示完整明文
      this.#currentShift = 0;
      this.#renderCaesarControls(container);
    } else if (type === 'cipher-vigenere') {
      this.#renderVigenereControls(container);
    } else if (type === 'cipher-morse') {
      this.#renderMorseControls(container);
    } else if (type === 'cipher-binary') {
      this.#renderBinaryControls(container);
    }

    // 实时预览区
    this.#previewEl = document.createElement('div');
    this.#previewEl.className = 'cipher-preview hidden';

    // 输入框
    this.#inputEl = document.createElement('textarea');
    this.#inputEl.className = 'cipher-input';
    this.#inputEl.placeholder = this.#getPlaceholder(type);
    this.#inputEl.rows = 2;
    this.#inputEl.spellcheck = false;
    this.#inputEl.autocomplete = 'off';
    container.appendChild(this.#inputEl);

    container.appendChild(this.#previewEl);

    // 控件可能在预览区创建前完成初始化；此处统一刷新一次。
    // 防泄露约定：凯撒按当前滑块值预览（初始为 0，显示的仍是密文）；
    // vigenere 在玩家未输入密钥、base64/morse/binary 无自动解码分支时预览保持隐藏。
    this.#updatePreview();

    // Enter 提交
    this.#inputEl.addEventListener('keydown', (e) => {
      // 输入法组合期间（isComposing / keyCode 229）不触发提交
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.element?.querySelector('.puzzle-btn-submit')?.click();
      }
    });

    // 聚焦输入框
    setTimeout(() => this.#inputEl?.focus(), 100);
  }

  onSubmit() {
    const input = this.#inputEl.value;
    if (!input.trim()) {
      this.#showInputError('请输入答案');
      return;
    }
    const correct = this.puzzle.submit(input);
    this.handleResult(correct);
  }

  /**
   * 渲染 Caesar 控件（shift 滑块 + 实时解码）
   * @private
   */
  #renderCaesarControls(container) {
    this.#shiftContainer = document.createElement('div');
    this.#shiftContainer.className = 'cipher-shift-control';

    const label = document.createElement('label');
    label.textContent = '移位（Shift）';

    this.#shiftSlider = document.createElement('input');
    this.#shiftSlider.type = 'range';
    this.#shiftSlider.min = '0';
    this.#shiftSlider.max = '25';
    this.#shiftSlider.value = String(this.#currentShift);
    this.#shiftSlider.className = 'cipher-shift-slider';

    this.#shiftValue = document.createElement('span');
    this.#shiftValue.className = 'cipher-shift-value';
    this.#shiftValue.textContent = String(this.#currentShift);

    this.#shiftSlider.addEventListener('input', (e) => {
      this.#currentShift = parseInt(e.target.value, 10);
      this.#shiftValue.textContent = String(this.#currentShift);
      this.#updatePreview();
    });

    this.#shiftContainer.appendChild(label);
    this.#shiftContainer.appendChild(this.#shiftSlider);
    this.#shiftContainer.appendChild(this.#shiftValue);

    container.appendChild(this.#shiftContainer);
    this.#updatePreview();
  }

  /**
   * 渲染 Vigenere 控件（密钥输入）
   * @private
   */
  #renderVigenereControls(container) {
    const wrap = document.createElement('div');
    wrap.className = 'cipher-key-control';

    const label = document.createElement('label');
    label.textContent = '密钥（Key）';

    const keyInput = document.createElement('input');
    keyInput.type = 'text';
    keyInput.className = 'cipher-key-input';
    keyInput.placeholder = '输入密钥';
    // 密钥必须由玩家推理得出（如 level-11 vigenere-2 的 key 本身就是谜题目标），
    // 绝不能用 config.data.key 预填输入框或初始化预览。
    keyInput.value = '';
    keyInput.addEventListener('input', (e) => {
      this.#updatePreview(e.target.value);
    });

    wrap.appendChild(label);
    wrap.appendChild(keyInput);
    container.appendChild(wrap);
  }

  /**
   * 渲染 Morse 控件（点击播放）
   * @private
   */
  #renderMorseControls(container) {
    this.#morsePlayer = document.createElement('div');
    this.#morsePlayer.className = 'morse-player';

    const playBtn = document.createElement('button');
    playBtn.className = 'puzzle-btn puzzle-btn-secondary';
    playBtn.textContent = '▶ 播放摩斯电码';
    playBtn.addEventListener('click', () => this.#playMorse());

    this.#morsePlayer.appendChild(playBtn);

    const reference = document.createElement('details');
    reference.className = 'morse-reference';
    reference.innerHTML = `
      <summary>📖 参考表</summary>
      <div class="morse-table">
        ${Object.entries(MorseCode.MORSE_MAP)
          .slice(0, 26)
          .map(([letter, code]) => `<span><b>${letter}</b> ${code}</span>`)
          .join('')}
      </div>
    `;

    this.#morsePlayer.appendChild(reference);
    container.appendChild(this.#morsePlayer);
  }

  /**
   * 渲染 Binary 控件
   * @private
   */
  #renderBinaryControls(container) {
    const info = document.createElement('div');
    info.className = 'binary-info';
    const encoding = this.puzzle.config.data.encoding || 'binary';
    info.innerHTML = `
      <p>编码格式：<b>${encoding === 'hex' ? '十六进制' : '二进制'}</b></p>
      <p>每组代表一个字符（${encoding === 'hex' ? '2 位' : '8 位'}）</p>
      <p class="binary-hint">提示：用 ASCII 码表转换</p>
    `;
    container.appendChild(info);
  }

  /**
   * 获取（或复用）AudioContext。
   * 浏览器对 AudioContext 实例数量有上限，反复 new 超过 6 个后播放会静默失效。
   * @returns {AudioContext}
   * @private
   */
  #getAudioContext() {
    if (!this.#audioCtx || this.#audioCtx.state === 'closed') {
      this.#audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } else if (this.#audioCtx.state === 'suspended') {
      this.#audioCtx.resume?.().catch(() => {});
    }
    return this.#audioCtx;
  }

  /**
   * 播放摩斯电码
   * @private
   */
  #playMorse() {
    const morse = this.puzzle.config.data.morse || MorseCode.encode(this.puzzle.config.data.ciphertext);
    const tokens = morse.split('');

    const ctx = this.#getAudioContext();
    let time = ctx.currentTime;

    tokens.forEach((token) => {
      if (token === '.') {
        this.#beep(ctx, time, 0.1, 800);
        time += 0.15;
      } else if (token === '-') {
        this.#beep(ctx, time, 0.3, 800);
        time += 0.35;
      } else if (token === ' ') {
        time += 0.2;
      } else if (token === '/') {
        time += 0.4;
      }
    });

    // 播放结束后挂起上下文释放资源；再次播放时 #getAudioContext 会自动 resume。
    if (this.#morseIdleTimer) clearTimeout(this.#morseIdleTimer);
    const idleMs = Math.max(0, Math.ceil((time - ctx.currentTime) * 1000) + 200);
    this.#morseIdleTimer = setTimeout(() => {
      this.#morseIdleTimer = null;
      if (this.#audioCtx && this.#audioCtx.state === 'running') {
        this.#audioCtx.suspend?.().catch(() => {});
      }
    }, idleMs);
  }

  /**
   * 蜂鸣音
   * @private
   */
  #beep(ctx, when, duration, freq) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(0.3, when + 0.01);
    gain.gain.linearRampToValueAtTime(0, when + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + duration + 0.01);

    // 记录已排程的振荡器，销毁/停止播放时统一终止
    this.#scheduledOscillators.push(osc);
    osc.onended = () => {
      this.#scheduledOscillators = this.#scheduledOscillators.filter((item) => item !== osc);
      try {
        osc.disconnect();
      } catch {
        // 已断开
      }
      try {
        gain.disconnect();
      } catch {
        // 已断开
      }
    };
  }

  /**
   * 停止摩斯播放并释放音频资源（destroy 与页面离开时调用）
   * @private
   */
  #stopMorseAudio() {
    if (this.#morseIdleTimer) {
      clearTimeout(this.#morseIdleTimer);
      this.#morseIdleTimer = null;
    }
    this.#scheduledOscillators.forEach((osc) => {
      try {
        osc.stop(0);
      } catch {
        // 已停止
      }
      try {
        osc.disconnect();
      } catch {
        // 已断开
      }
    });
    this.#scheduledOscillators = [];

    const ctx = this.#audioCtx;
    this.#audioCtx = null;
    if (ctx && ctx.state !== 'closed') {
      ctx.close?.().catch(() => {});
    }
  }

  destroy() {
    this.#stopMorseAudio();
    super.destroy();
  }

  /**
   * 更新预览
   * 仅凯撒（按玩家调节的 shift）与 vigenere（按玩家实际输入的 key）提供实时解码预览；
   * base64/morse/binary 不做自动解码预览，避免打开谜题即显示完整明文。
   * @param {string} [key] 玩家在密钥输入框中实际输入的密钥
   * @private
   */
  #updatePreview(key) {
    if (!this.#previewEl) return;

    const type = this.puzzle.config.type || 'cipher-caesar';
    let preview = '';

    if (type === 'cipher-caesar') {
      preview = CaesarCipher.decode(this.puzzle.config.data.ciphertext, this.#currentShift);
    } else if (type === 'cipher-vigenere' && key) {
      preview = VigenereCipher.decode(this.puzzle.config.data.ciphertext, key);
    }

    if (preview) {
      this.#previewEl.textContent = `预览: ${preview}`;
      this.#previewEl.classList.remove('hidden');
    } else {
      this.#previewEl.classList.add('hidden');
    }
  }

  /**
   * 格式化摩斯电码（点显示为圆点，划显示为横线）
   * @param {string} morse
   * @private
   */
  #formatMorse(morse) {
    return morse
      .split('')
      .map((c) => {
        if (c === '.') return '<span class="dot">●</span>';
        if (c === '-') return '<span class="dash">▬</span>';
        if (c === '/') return '<span class="sep">/</span>';
        return '<span class="space"> </span>';
      })
      .join('');
  }

  /**
   * 获取占位符
   * @private
   */
  #getPlaceholder(type) {
    const map = {
      'cipher-caesar': '输入解密后的明文...',
      'cipher-vigenere': '输入解密后的明文...',
      'cipher-base64': '输入解码后的文本...',
      'cipher-morse': '输入解码后的字母...',
      'cipher-binary': '输入转换后的字符...',
    };
    return map[type] || '输入答案...';
  }

  /**
   * 显示输入错误
   * @private
   */
  #showInputError(msg) {
    if (!this.#inputEl) return;
    this.#inputEl.classList.add('error');
    setTimeout(() => this.#inputEl?.classList.remove('error'), 500);
    // 统一复用 PuzzleUI 已挂载的提示区，避免每次空输入额外创建孤立反馈节点。
    this.showMessage(msg);
  }
}
