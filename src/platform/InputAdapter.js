/**
 * InputAdapter - 输入事件处理
 * @class
 */
export class InputAdapter {
  /** @type {HTMLCanvasElement} */
  #canvas;

  /** @type {CanvasAdapter} */
  #canvasAdapter;

  /** @type {Function[]} */
  #listeners = [];

  /** @type {boolean} */
  #enabled = true;

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasAdapter} canvasAdapter
   */
  constructor(canvas, canvasAdapter) {
    this.#canvas = canvas;
    this.#canvasAdapter = canvasAdapter;
    this.#bind();
  }

  /**
   * 绑定事件
   * @private
   */
  #bind() {
    const handlers = {
      click: (e) => this.#handleClick(e),
      mousemove: (e) => this.#handleMove(e),
      mousedown: (e) => this.#handleMouseDown(e),
      mouseup: (e) => this.#handleMouseUp(e),
      keydown: (e) => this.#handleKeyDown(e),
      keyup: (e) => this.#handleKeyUp(e),
      touchstart: (e) => this.#handleTouchStart(e),
      touchmove: (e) => this.#handleTouchMove(e),
      touchend: (e) => this.#handleTouchEnd(e),
      contextmenu: (e) => e.preventDefault(),
    };

    Object.entries(handlers).forEach(([event, handler]) => {
      const target =
        event.startsWith('touch') || event === 'contextmenu'
          ? this.#canvas
          : event.startsWith('key')
            ? window
            : this.#canvas;
      target.addEventListener(event, handler, { passive: false });
      this.#listeners.push(() =>
        target.removeEventListener(event, handler),
      );
    });
  }

  /**
   * 处理点击
   * @param {MouseEvent} e
   * @private
   */
  #handleClick(e) {
    if (!this.#enabled) return;
    const { x, y } = this.#canvasAdapter.screenToLogical(e.clientX, e.clientY);
    this.#emit({
      type: 'click',
      x,
      y,
      button: e.button,
      shift: e.shiftKey,
      ctrl: e.ctrlKey,
      alt: e.altKey,
    });
  }

  /**
   * 处理鼠标移动
   * @param {MouseEvent} e
   * @private
   */
  #handleMove(e) {
    if (!this.#enabled) return;
    const { x, y } = this.#canvasAdapter.screenToLogical(e.clientX, e.clientY);
    this.#emit({ type: 'mousemove', x, y });
  }

  /**
   * 处理鼠标按下
   * @param {MouseEvent} e
   * @private
   */
  #handleMouseDown(e) {
    if (!this.#enabled) return;
    const { x, y } = this.#canvasAdapter.screenToLogical(e.clientX, e.clientY);
    this.#emit({ type: 'mousedown', x, y, button: e.button });
  }

  /**
   * 处理鼠标松开
   * @param {MouseEvent} e
   * @private
   */
  #handleMouseUp(e) {
    if (!this.#enabled) return;
    const { x, y } = this.#canvasAdapter.screenToLogical(e.clientX, e.clientY);
    this.#emit({ type: 'mouseup', x, y, button: e.button });
  }

  /**
   * 处理键盘按下
   * @param {KeyboardEvent} e
   * @private
   */
  #handleKeyDown(e) {
    if (!this.#enabled) return;
    this.#emit({
      type: 'keydown',
      key: e.key,
      code: e.code,
      shift: e.shiftKey,
      ctrl: e.ctrlKey,
      alt: e.altKey,
      meta: e.metaKey,
    });
  }

  /**
   * 处理键盘松开
   * @param {KeyboardEvent} e
   * @private
   */
  #handleKeyUp(e) {
    if (!this.#enabled) return;
    this.#emit({ type: 'keyup', key: e.key, code: e.code });
  }

  /**
   * 处理触摸开始
   * @param {TouchEvent} e
   * @private
   */
  #handleTouchStart(e) {
    e.preventDefault();
    if (!this.#enabled) return;
    const touch = e.touches[0];
    const { x, y } = this.#canvasAdapter.screenToLogical(
      touch.clientX,
      touch.clientY,
    );
    this.#emit({ type: 'touchstart', x, y, touchId: touch.identifier });
  }

  /**
   * 处理触摸移动
   * @param {TouchEvent} e
   * @private
   */
  #handleTouchMove(e) {
    e.preventDefault();
    if (!this.#enabled) return;
    const touch = e.touches[0];
    const { x, y } = this.#canvasAdapter.screenToLogical(
      touch.clientX,
      touch.clientY,
    );
    this.#emit({ type: 'touchmove', x, y });
  }

  /**
   * 处理触摸结束
   * @param {TouchEvent} e
   * @private
   */
  #handleTouchEnd(e) {
    e.preventDefault();
    if (!this.#enabled) return;
    this.#emit({ type: 'touchend' });
  }

  /**
   * 发射事件
   * @param {Object} event
   * @private
   */
  #emit(event) {
    window.dispatchEvent(new CustomEvent('omega:input', { detail: event }));
  }

  /**
   * 监听输入事件
   * @param {(event: any) => void} callback
   * @returns {() => void} 取消订阅
   */
  onInput(callback) {
    const handler = (e) => callback(e.detail);
    window.addEventListener('omega:input', handler);
    return () => window.removeEventListener('omega:input', handler);
  }

  /**
   * 启用/禁用输入
   * @param {boolean} enabled
   */
  setEnabled(enabled) {
    this.#enabled = enabled;
  }

  /**
   * 销毁
   */
  destroy() {
    this.#listeners.forEach((unbind) => unbind());
    this.#listeners = [];
  }
}
