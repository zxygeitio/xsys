import { UIComponent } from './UIComponent.js';

/**
 * DialogBox - 对话框组件
 * @class
 * @extends UIComponent
 */
export class DialogBox extends UIComponent {
  /** @type {HTMLElement|null} */ #portrait;
  /** @type {HTMLElement|null} */ #namePlate;
  /** @type {HTMLElement|null} */ #textEl;
  /** @type {HTMLElement|null} */ #choicesContainer;
  /** @type {string} */ #fullText = '';
  /** @type {number} */ #currentLength = 0;
  /** @type {number} */ #textSpeed = 30;
  /** @type {Function|null} */ #onChoiceSelected = null;
  /** @type {boolean} */ #isTyping = false;
  /** @type {Function|null} */ #typingResolver = null;
  /** @type {number|null} */ #typingInterval = null;
  /** @type {boolean} */ #destroyed = false;

  constructor(config = {}) {
    super();
    if (config.textSpeed !== undefined) {
      this.#textSpeed = this.#speedFromSetting(config.textSpeed);
    }
  }

  /**
   * 将设置值（0.1-1.0）转换为打字机速度（毫秒/字）
   * 设置值越大，速度越快
   * @param {number} setting
   * @returns {number} ms/char
   * @private
   */
  #speedFromSetting(setting) {
    // setting 0.1 → 80ms, setting 1.0 → 5ms
    return Math.round(85 - setting * 80);
  }

  /**
   * 动态更新文字速度（从设置变更触发）
   * @param {number} setting
   */
  setTextSpeed(setting) {
    this.#textSpeed = this.#speedFromSetting(setting);
  }

  createElement() {
    const box = document.createElement('div');
    box.id = 'dialog-box-instance';
    box.className = 'dialog-box';

    this.#portrait = document.createElement('div');
    this.#portrait.className = 'dialog-portrait hidden';

    const content = document.createElement('div');
    content.className = 'dialog-content';

    this.#namePlate = document.createElement('div');
    this.#namePlate.className = 'dialog-name';

    this.#textEl = document.createElement('div');
    this.#textEl.className = 'dialog-text';

    this.#choicesContainer = document.createElement('div');
    this.#choicesContainer.className = 'dialog-choices hidden';

    content.appendChild(this.#namePlate);
    content.appendChild(this.#textEl);
    content.appendChild(this.#choicesContainer);

    box.appendChild(this.#portrait);
    box.appendChild(content);

    return box;
  }

  /**
   * 显示对话行（带打字机效果）
   * @param {string} character
   * @param {string} text
   * @param {string|null} portrait
   * @returns {Promise<void>}
   */
  showLine(character, text, portrait) {
    // 入口先清理上一次的打字任务：并发调用时旧 interval 会导致双速乱跳，
    // 旧 promise 悬挂会让等待方永远得不到回调。
    if (this.#typingInterval) {
      clearInterval(this.#typingInterval);
      this.#typingInterval = null;
    }
    if (this.#typingResolver) {
      const previousResolver = this.#typingResolver;
      this.#typingResolver = null;
      previousResolver();
    }

    this.#fullText = text;
    this.#currentLength = 0;
    this.#isTyping = true;

    this.#namePlate.textContent = this.#characterName(character);
    this.#namePlate.dataset.character = character;

    if (portrait) {
      this.#renderPortrait(portrait, character);
      this.#portrait.classList.remove('hidden');
    } else {
      this.#portrait.replaceChildren();
      this.#portrait.classList.remove('portrait-fallback');
      this.#portrait.classList.add('hidden');
    }

    this.#textEl.textContent = '';
    this.#choicesContainer.classList.add('hidden');

    return new Promise((resolve) => {
      this.#typingResolver = resolve;
      const intervalId = setInterval(() => {
        if (this.#currentLength >= text.length) {
          clearInterval(intervalId);
          this.#typingInterval = null;
          this.#isTyping = false;
          this.#typingResolver = null;
          resolve();
          return;
        }
        if (this.#destroyed) {
          clearInterval(intervalId);
          this.#typingInterval = null;
          resolve();
          return;
        }
        this.#currentLength++;
        if (this.#textEl) this.#textEl.textContent = text.slice(0, this.#currentLength);
      }, this.#textSpeed);
      this.#typingInterval = intervalId;
    });
  }

  /**
   * 显示可验证的角色立绘。图片加载失败时呈现终端身份卡，而不留下空白方框。
   * @param {string} portrait
   * @param {string} character
   * @private
   */
  #renderPortrait(portrait, character) {
    const portraitId = String(portrait)
      .replace(/^.*[\\/]/, '')
      .replace(/\.png$/i, '')
      .replace(/[^a-z0-9_-]/gi, '');
    const image = document.createElement('img');
    image.className = 'dialog-portrait-image';
    image.alt = '';
    image.decoding = 'async';
    image.src = `/assets/portraits/${portraitId}.png`;
    image.addEventListener('error', () => this.#renderPortraitFallback(character), { once: true });

    this.#portrait.replaceChildren(image);
    this.#portrait.classList.remove('portrait-fallback');
  }

  /**
   * @param {string} character
   * @private
   */
  #renderPortraitFallback(character) {
    if (!this.#portrait) return;
    const code = document.createElement('span');
    code.className = 'dialog-portrait-fallback-code';
    code.textContent = `ID // ${String(character || 'UNKNOWN').toUpperCase()}`;
    const state = document.createElement('span');
    state.className = 'dialog-portrait-fallback-state';
    state.textContent = 'PORTRAIT SIGNAL LOST';
    this.#portrait.replaceChildren(code, state);
    this.#portrait.classList.add('portrait-fallback');
  }

  /**
   * 当前文本是否仍在逐字显示。
   * @returns {boolean}
   */
  isTyping() {
    return this.#isTyping;
  }

  /**
   * 立即完成打字机效果
   */
  completeCurrentLine() {
    if (this.#typingInterval) {
      clearInterval(this.#typingInterval);
      this.#typingInterval = null;
    }
    if (this.#typingResolver) {
      this.#textEl.textContent = this.#fullText;
      this.#currentLength = this.#fullText.length;
      this.#isTyping = false;
      const resolver = this.#typingResolver;
      this.#typingResolver = null;
      resolver();
    }
  }

  /**
   * 显示选项
   * @param {string} prompt
   * @param {Array} options
   * @returns {Promise<number>} 选择的索引
   */
  showChoices(prompt, options) {
    this.#textEl.textContent = prompt || '';
    this.#choicesContainer.innerHTML = '';
    this.#choicesContainer.classList.remove('hidden');

    return new Promise((resolve) => {
      let selected = false;
      options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'choice-button';
        btn.textContent = `${i + 1}. ${opt.text}`;
        btn.disabled = opt.available === false;
        if (opt.description) btn.title = opt.description;
        btn.addEventListener('click', () => {
          if (selected || btn.disabled) return;
          selected = true;
          this.#choicesContainer.querySelectorAll('.choice-button').forEach((choice) => {
            choice.disabled = true;
          });
          this.#choicesContainer.classList.add('hidden');
          resolve(i);
        });
        this.#choicesContainer.appendChild(btn);
      });
    });
  }

  /**
   * 隐藏选项
   */
  hideChoices() {
    this.#choicesContainer.classList.add('hidden');
  }

  /**
   * 视觉特效
   */
  async fadeIn(duration = 800) {
    this.element?.classList.add('fade-in');
    await new Promise((r) => setTimeout(r, duration));
    this.element?.classList.remove('fade-in');
  }

  async shake(intensity = 0.3, duration = 500) {
    if (!this.element) return;
    this.element.style.setProperty('--shake-intensity', intensity);
    this.element.classList.add('shake');
    await new Promise((r) => setTimeout(r, duration));
    // duration 期间对话框可能已被销毁（element 置空），需重新判空
    this.element?.classList.remove('shake');
  }

  async glitch(intensity = 0.5, duration = 500) {
    if (!this.element) return;
    this.element.style.setProperty('--glitch-intensity', intensity);
    this.element.classList.add('glitch');
    await new Promise((r) => setTimeout(r, duration));
    this.element?.classList.remove('glitch');
  }

  onHide() {
    if (this.#typingInterval) {
      clearInterval(this.#typingInterval);
      this.#typingInterval = null;
    }
  }

  destroy() {
    this.#destroyed = true;
    if (this.#typingInterval) {
      clearInterval(this.#typingInterval);
      this.#typingInterval = null;
    }
    if (this.#typingResolver) {
      this.#typingResolver();
      this.#typingResolver = null;
    }
    super.destroy();
  }

  #characterName(character) {
    const NAMES = {
      ghost: 'Ghost',
      omega: 'Ω Omega',
      echo: 'Echo',
      cipher: '???',
      sentinel: 'SENTINEL',
      nova: 'Nova',
      ava: '艾娃',
      narrator: '',
    };
    return NAMES[character] || character;
  }
}
