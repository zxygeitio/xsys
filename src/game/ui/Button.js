import { UIComponent } from './UIComponent.js';

/**
 * Button - 按钮组件
 * @class
 * @extends UIComponent
 */
export class Button extends UIComponent {
  /**
   * @param {Object} config
   * @param {string} config.text
   * @param {Function} config.onClick
   * @param {string} [config.className]
   * @param {boolean} [config.disabled]
   */
  constructor(config) {
    super();
    this.config = config;
  }

  createElement() {
    const btn = document.createElement('button');
    btn.className = `ui-button ${this.config.className || ''}`;
    btn.textContent = this.config.text;
    if (this.config.disabled) btn.disabled = true;
    if (this.config.hint) {
      btn.title = this.config.hint;
    }

    // 添加触感反馈：按下时缩放
    const handleDown = () => btn.classList.add('pressed');
    const handleUp = () => btn.classList.remove('pressed');
    btn.addEventListener('mousedown', handleDown);
    btn.addEventListener('mouseup', handleUp);
    btn.addEventListener('mouseleave', handleUp);
    btn.addEventListener('touchstart', handleDown, { passive: true });
    btn.addEventListener('touchend', handleUp);

    btn.addEventListener('click', () => {
      if (!btn.disabled) {
        this.config.onClick?.();
        // 触发全局点击音效
        window.dispatchEvent(new CustomEvent('omega:button-click'));
      }
    });

    return btn;
  }

  /**
   * 设置禁用状态
   * @param {boolean} disabled
   */
  setDisabled(disabled) {
    this.config.disabled = disabled;
    if (this.element) this.element.disabled = disabled;
  }

  /**
   * 设置文本
   * @param {string} text
   */
  setText(text) {
    this.config.text = text;
    if (this.element) this.element.textContent = text;
  }
}
