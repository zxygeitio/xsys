/**
 * GameError - 自定义错误类
 * @class
 * @extends Error
 */
export class GameError extends Error {
  /**
   * @param {string} message
   * @param {string} source 出错的模块名
   * @param {'fatal'|'recoverable'|'warning'} [level='recoverable']
   */
  constructor(message, source, level = 'recoverable') {
    super(message);
    this.name = 'GameError';
    this.source = source;
    this.level = level;
    this.timestamp = Date.now();
  }
}
