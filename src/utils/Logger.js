/**
 * Logger - 统一日志输出
 * @class
 */
export class Logger {
  /** @type {string} */
  #context;

  /** @type {boolean} */
  #debugEnabled;

  /**
   * @param {string} context 日志上下文名（模块名）
   */
  constructor(context = 'App') {
    this.#context = context;
    this.#debugEnabled = new URLSearchParams(window.location.search).has('debug');
  }

  /**
   * 普通日志
   * @param {string} message
   * @param  {...any} args
   */
  log(message, ...args) {
    console.log(`[${this.#context}]`, message, ...args);
  }

  /**
   * 信息日志
   * @param {string} message
   * @param  {...any} args
   */
  info(message, ...args) {
    console.info(`[${this.#context}]`, message, ...args);
  }

  /**
   * 调试日志（仅 debug 模式）
   * @param {string} message
   * @param  {...any} args
   */
  debug(message, ...args) {
    if (this.#debugEnabled) {
      console.debug(`[${this.#context}]`, message, ...args);
    }
  }

  /**
   * 警告
   * @param {string} message
   * @param  {...any} args
   */
  warn(message, ...args) {
    console.warn(`[${this.#context}] ⚠`, message, ...args);
  }

  /**
   * 错误
   * @param {string} message
   * @param {Error} [error]
   */
  error(message, error) {
    console.error(`[${this.#context}] ✖`, message, error);
    if (error && this.#debugEnabled) {
      console.trace();
    }
  }
}
