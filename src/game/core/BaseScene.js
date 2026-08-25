/**
 * BaseScene - 场景基类
 * @abstract
 */
export class BaseScene {
  /** @type {string} */
  name;

  /** @type {Game} */
  game;

  /**
   * @param {Game} game
   * @param {string} name
   */
  constructor(game, name) {
    this.game = game;
    this.name = name;
  }

  /**
   * 进入场景时调用
   * @param {Object} [params]
   */
  onEnter(_params) {}

  /**
   * 退出场景时调用
   */
  onExit() {}

  /**
   * 被压栈暂停时调用
   */
  onPause() {}

  /**
   * 恢复时调用
   */
  onResume() {}

  /**
   * 更新（固定步长）
   * @param {number} dt
   */
  onUpdate(_dt) {}

  /**
   * 渲染
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} alpha
   */
  onRender(_ctx, _alpha) {}

  /**
   * 窗口尺寸变化
   * @param {number} width
   * @param {number} height
   */
  onResize(_width, _height) {}
}
