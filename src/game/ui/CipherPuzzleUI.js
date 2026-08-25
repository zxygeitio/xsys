import { PuzzleUI } from './PuzzleUI.js';
import { CaesarCipher, VigenereCipher, Base64Cipher, MorseCode, BinaryCipher } from '../puzzles/CipherPuzzle.js';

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
      this.#currentShift = this.puzzle.config.data.shift || 0;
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

    // 控件可能在预览区创建前完成初始化；此处统一刷新，确保默认参数立即可见。
    this.#updatePreview(type === 'cipher-vigenere' ? this.puzzle.config.data.key : undefined);

    // Enter 提交
    this.#inputEl.addEventListener('keydown', (e) => {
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
    keyInput.value = this.puzzle.config.data.key || '';
    keyInput.addEventListener('input', (e) => {
      this.#updatePreview(e.target.value);
    });

    wrap.appendChild(label);
    wrap.appendChild(keyInput);
    container.appendChild(wrap);

    this.#updatePreview(this.puzzle.config.data.key);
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

    // 默认预览
    this.#updatePreview();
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
   * 播放摩斯电码
   * @private
   */
  #playMorse() {
    const morse = this.puzzle.config.data.morse || MorseCode.encode(this.puzzle.config.data.ciphertext);
    const tokens = morse.split('');

    const ctx = new (window.AudioContext || window.webkitAudioContext)();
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
  }

  /**
   * 更新预览
   * @param {string} [key]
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
    } else if (type === 'cipher-base64') {
      preview = Base64Cipher.decode(this.puzzle.config.data.ciphertext);
    } else if (type === 'cipher-morse') {
      preview = MorseCode.decode(this.puzzle.config.data.morse || MorseCode.encode(this.puzzle.config.data.ciphertext));
    } else if (type === 'cipher-binary') {
      const encoding = this.puzzle.config.data.encoding || 'binary';
      preview = encoding === 'hex'
        ? BinaryCipher.hexToText(this.puzzle.config.data.ciphertext)
        : BinaryCipher.binaryToText(this.puzzle.config.data.ciphertext);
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
