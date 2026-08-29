import { UIComponent } from './UIComponent.js';

/**
 * SettingsMenu - 设置菜单
 * 音量、文本速度、辅助功能等
 * @class
 * @extends UIComponent
 */
export class SettingsMenu extends UIComponent {
  /** @type {Game} */ game;
  /** @type {Object} */ #settings;
  /** @type {(() => void)|null} */ #onClose;
  /** @type {boolean} */ #dirty = false;

  /**
   * @param {Game} game
   */
  constructor(game, onClose = null) {
    super();
    this.game = game;
    this.#onClose = typeof onClose === 'function' ? onClose : null;
    this.#settings = this.#loadSettings();
  }

  /**
   * 加载设置
   * @private
   */
  #loadSettings() {
    const saved = this.game.storage?.get('settings') || {};
    return {
      musicVolume: saved.musicVolume ?? 0.5,
      sfxVolume: saved.sfxVolume ?? 0.7,
      textSpeed: saved.textSpeed ?? 0.5,
      fullscreen: saved.fullscreen ?? false,
      colorblind: saved.colorblind ?? false,
      reducedMotion: saved.reducedMotion ?? false,
      language: saved.language ?? 'zh-CN',
      showHints: saved.showHints ?? true,
      autoSave: saved.autoSave ?? true,
    };
  }

  /**
   * 保存设置
   * @private
   */
  #saveSettings() {
    this.game.storage?.set('settings', this.#settings);
  }

  createElement() {
    const root = document.createElement('div');
    root.className = 'settings-overlay';
    root.innerHTML = `
      <div class="settings-backdrop"></div>
      <div class="settings-container">
        <div class="settings-header">
          <h1 class="settings-title">SYSTEM SETTINGS</h1>
          <div class="settings-header-actions">
            <span class="settings-exit-hint" aria-hidden="true">ESC // RETURN</span>
            <button class="settings-close" type="button" data-action="close" aria-label="关闭设置并返回">
              <span class="settings-close-icon" aria-hidden="true">×</span>
              <span class="settings-close-text">EXIT</span>
            </button>
          </div>
        </div>
        <div class="settings-body">
          <!-- 音频 -->
          <section class="settings-section">
            <h2 class="settings-section-title">AUDIO CHANNELS</h2>
            <div class="settings-row">
              <label>音乐音量</label>
              <input type="range" data-setting="musicVolume" min="0" max="1" step="0.05" value="${this.#settings.musicVolume}">
              <span class="settings-value" data-value="musicVolume">${Math.round(this.#settings.musicVolume * 100)}%</span>
            </div>
            <div class="settings-row">
              <label>音效音量</label>
              <input type="range" data-setting="sfxVolume" min="0" max="1" step="0.05" value="${this.#settings.sfxVolume}">
              <span class="settings-value" data-value="sfxVolume">${Math.round(this.#settings.sfxVolume * 100)}%</span>
            </div>
          </section>

          <!-- 显示 -->
          <section class="settings-section">
            <h2 class="settings-section-title">DISPLAY OUTPUT</h2>
            <div class="settings-row">
              <label>文字速度</label>
              <input type="range" data-setting="textSpeed" min="0.1" max="1" step="0.1" value="${this.#settings.textSpeed}">
              <span class="settings-value" data-value="textSpeed">${Math.round(this.#settings.textSpeed * 10)}</span>
            </div>
            <div class="settings-row">
              <label>减少动画</label>
              <input type="checkbox" data-setting="reducedMotion" ${this.#settings.reducedMotion ? 'checked' : ''}>
            </div>
            <div class="settings-row">
              <label>全屏</label>
              <input type="checkbox" data-setting="fullscreen" ${this.#settings.fullscreen ? 'checked' : ''}>
            </div>
          </section>

          <!-- 辅助 -->
          <section class="settings-section">
            <h2 class="settings-section-title">ACCESSIBILITY</h2>
            <div class="settings-row">
              <label>色盲模式</label>
              <input type="checkbox" data-setting="colorblind" ${this.#settings.colorblind ? 'checked' : ''}>
            </div>
            <div class="settings-row">
              <label>显示提示按钮</label>
              <input type="checkbox" data-setting="showHints" ${this.#settings.showHints ? 'checked' : ''}>
            </div>
          </section>

          <!-- 游戏 -->
          <section class="settings-section">
            <h2 class="settings-section-title">SESSION OPTIONS</h2>
            <div class="settings-row">
              <label>自动存档</label>
              <input type="checkbox" data-setting="autoSave" ${this.#settings.autoSave ? 'checked' : ''}>
            </div>
            <div class="settings-row">
              <label>语言</label>
              <select data-setting="language">
                <option value="zh-CN" ${this.#settings.language === 'zh-CN' ? 'selected' : ''}>简体中文</option>
                <option value="en-US" ${this.#settings.language === 'en-US' ? 'selected' : ''}>English</option>
              </select>
            </div>
          </section>
        </div>
        <div class="settings-footer">
          <button class="settings-btn settings-btn-primary" data-action="save">SAVE CONFIG</button>
          <button class="settings-btn" data-action="reset">RESET DEFAULTS</button>
        </div>
      </div>
    `;

    // 绑定事件
    this.#bindEvents(root);

    return root;
  }

  /**
   * 绑定事件
   * @private
   */
  #bindEvents(root) {
    // 滑块/复选框/选择
    root.querySelectorAll('[data-setting]').forEach((el) => {
      const key = el.dataset.setting;
      el.addEventListener('input', () => {
        const value = el.type === 'checkbox' ? el.checked : el.value;
        if (el.type === 'range') {
          this.#settings[key] = parseFloat(value);
        } else if (el.type === 'checkbox') {
          this.#settings[key] = value;
        } else {
          this.#settings[key] = value;
        }
        // 标记有未持久化的变更：经 Esc/宿主直接关闭时在 destroy 中落盘
        this.#dirty = true;
        this.#updateValueDisplay(root, key, el);
        this.#applySetting(key);
      });
    });

    // 按钮
    root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => this.#handleAction(btn.dataset.action));
    });
  }

  /**
   * 更新值显示
   * @private
   */
  #updateValueDisplay(root, key, el) {
    const valueEl = root.querySelector(`[data-value="${key}"]`);
    if (!valueEl) return;
    if (el.type === 'range') {
      if (key === 'textSpeed') {
        valueEl.textContent = Math.round(parseFloat(el.value) * 10).toString();
      } else {
        valueEl.textContent = `${Math.round(parseFloat(el.value) * 100)}%`;
      }
    }
  }

  /**
   * 应用单个设置（实时生效）
   * @private
   */
  #applySetting(key) {
    const value = this.#settings[key];

    switch (key) {
      case 'musicVolume':
      case 'sfxVolume':
        this.game.audioManager?.setVolume(this.#settings.musicVolume, this.#settings.sfxVolume);
        break;
      case 'fullscreen':
        if (value) {
          try {
            const request = document.documentElement.requestFullscreen?.();
            // requestFullscreen 返回 Promise；用户拒绝或环境限制时会产生
            // rejection，必须处理，否则控制台出现未捕获的 unhandledrejection。
            request?.catch?.(() => {});
          } catch (err) {
            // 忽略 - 某些环境不允许
          }
        } else {
          try {
            if (document.fullscreenElement) {
              document.exitFullscreen?.();
            }
          } catch (err) {
            // 忽略 - document 可能 not active
          }
        }
        // 触发 resize
        window.dispatchEvent(new Event('resize'));
        break;
      case 'reducedMotion':
        document.body.classList.toggle('reduced-motion', value);
        break;
      case 'colorblind':
        document.body.classList.toggle('colorblind', value);
        break;
    }
  }

  /**
   * 处理按钮动作
   * @private
   */
  #handleAction(action) {
    switch (action) {
      case 'close':
      case 'save':
        this.#saveSettings();
        this.#dirty = false;
        // 触发设置变化事件，让其他系统（DialogBox、AudioManager）实时应用
        this.game.eventBus?.emit('settings:changed', this.#settings);
        this.game.eventBus?.emit('settings:applied', this.#settings);
        this.game.eventBus?.emit('toast:show', {
          title: '✓ 设置已保存',
          message: '设置已应用',
        });
        if (action === 'close') this.#close();
        break;
      case 'reset':
        if (confirm('确定要恢复默认设置吗？')) {
          this.#reset();
        }
        break;
    }
  }

  /**
   * 重置为默认
   * @private
   */
  #reset() {
    this.#settings = {
      musicVolume: 0.5,
      sfxVolume: 0.7,
      textSpeed: 0.5,
      fullscreen: false,
      colorblind: false,
      reducedMotion: false,
      language: 'zh-CN',
      showHints: true,
      autoSave: true,
    };
    this.#saveSettings();
    this.#dirty = false;
    // 重新渲染
    const newRoot = this.createElement();
    this.element.replaceWith(newRoot);
    this.element = newRoot;
  }

  /**
   * 关闭
   * @private
   */
  #close() {
    this.game.eventBus?.emit('settings:close');
    if (this.#onClose) {
      this.#onClose();
      return;
    }
    this.destroy();
  }

  onMount() {
    // 应用当前设置
    Object.keys(this.#settings).forEach((key) => this.#applySetting(key));
  }

  /**
   * 销毁前持久化未保存的变更。
   * 经 Esc / 宿主直接关闭时设置已实时生效但没有落盘，重开后会丢失；
   * 只在有变更时写入，避免未改动时的多余 localStorage IO。
   */
  destroy() {
    if (this.#dirty) {
      this.#dirty = false;
      this.#saveSettings();
      // 与 SAVE CONFIG 路径保持一致：通知运行中的系统（如 DialogBox 文字速度）
      this.game.eventBus?.emit('settings:changed', this.#settings);
    }
    super.destroy();
  }
}
