/**
 * UIComponent - UI 组件基类
 * @abstract
 */
export class UIComponent {
  /** @type {HTMLElement} */ element;
  /** @type {boolean} */ #visible = false;

  /**
   * 创建元素
   * @returns {HTMLElement}
   * @abstract
   */
  createElement() {
    throw new Error('createElement() must be implemented');
  }

  /**
   * 显示
   */
  show() {
    if (!this.element) {
      this.element = this.createElement();
      this.onMount?.();
    }
    this.element.classList.remove('hidden');
    this.#visible = true;
    this.onShow?.();
  }

  /**
   * 隐藏
   */
  hide() {
    this.element?.classList.add('hidden');
    this.#visible = false;
    this.onHide?.();
  }

  /**
   * 检查是否可见
   * @returns {boolean}
   */
  isVisible() {
    return this.#visible;
  }

  /**
   * 挂载后调用（子类可重写）
   */
  onMount() {}

  /**
   * 显示时调用（子类可重写）
   */
  onShow() {}

  /**
   * 隐藏时调用（子类可重写）
   */
  onHide() {}

  /**
   * 销毁
   */
  destroy() {
    this.element?.remove();
    this.element = null;
  }
}
