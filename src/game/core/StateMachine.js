import { Logger } from '../../utils/Logger.js';

const logger = new Logger('StateMachine');

/**
 * StateMachine - 全局游戏状态机
 * @class
 */
export class StateMachine {
  /** @type {string} 当前状态 */
  #current = 'BOOT';

  /** @type {Map<string, StateConfig>} */
  #states = new Map();

  /** @type {EventBus} */
  #eventBus;

  /**
   * @typedef {Object} StateConfig
   * @property {(prevState: string) => void} [onEnter]
   * @property {(nextState: string) => void} [onExit]
   * @property {(dt: number) => void} [onUpdate]
   * @property {string[]} [allowedTransitions]
   */

  /**
   * @param {EventBus} eventBus
   */
  constructor(eventBus) {
    this.#eventBus = eventBus;
  }

  /**
   * 注册状态
   * @param {string} state
   * @param {StateConfig} config
   */
  register(state, config) {
    this.#states.set(state, config);
  }

  /**
   * 转换状态
   * @param {string} to
   * @param {any} [payload]
   * @returns {boolean} 是否成功
   */
  transition(to, payload) {
    if (!this.#states.has(to)) {
      logger.error(`未知游戏状态：${to}`);
      return false;
    }

    const from = this.#current;
    if (from === to) return true;

    const fromConfig = this.#states.get(from);
    const toConfig = this.#states.get(to);

    // 检查允许的转换（从 from 的允许列表检查）
    if (fromConfig.allowedTransitions && !fromConfig.allowedTransitions.includes(to)) {
      logger.warn(`不允许从 ${from} 切换到 ${to}`);
      return false;
    }

    // 退出旧状态
    if (fromConfig?.onExit) {
      try {
        fromConfig.onExit(to);
      } catch (err) {
        logger.error(`退出状态 ${from} 时发生异常`, err);
      }
    }

    this.#current = to;

    // 进入新状态
    if (toConfig.onEnter) {
      try {
        toConfig.onEnter(from);
      } catch (err) {
        logger.error(`进入状态 ${to} 时发生异常`, err);
      }
    }

    this.#eventBus?.emit('state:change', { from, to, payload });
    return true;
  }

  /**
   * 获取当前状态
   * @returns {string}
   */
  getCurrent() {
    return this.#current;
  }

  /**
   * 检查是否可以转换
   * @param {string} to
   * @returns {boolean}
   */
  canTransition(to) {
    const config = this.#states.get(to);
    if (!config) return false;
    const fromConfig = this.#states.get(this.#current);
    if (!fromConfig.allowedTransitions) return true;
    return fromConfig.allowedTransitions.includes(to);
  }

  /**
   * 更新
   * @param {number} dt
   */
  update(dt) {
    const config = this.#states.get(this.#current);
    if (config?.onUpdate) {
      config.onUpdate(dt);
    }
  }
}
