import { Logger } from '../../utils/Logger.js';

const logger = new Logger('EventBus');

/**
 * EventBus - 事件总线（跨模块通信的核心）
 * @class
 */
export class EventBus {
  /** @type {Map<string, Set<Function>>} */
  #listeners = new Map();

  /**
   * 订阅事件
   * @param {string} event 事件名（namespace:action）
   * @param {Function} listener 监听器
   * @returns {() => void} 取消订阅函数
   */
  on(event, listener) {
    if (!this.#listeners.has(event)) {
      this.#listeners.set(event, new Set());
    }
    this.#listeners.get(event).add(listener);

    return () => this.off(event, listener);
  }

  /**
   * 一次性订阅
   * @param {string} event
   * @param {Function} listener
   */
  once(event, listener) {
    const unsubscribe = this.on(event, (...args) => {
      unsubscribe();
      listener(...args);
    });
  }

  /**
   * 取消订阅
   * @param {string} event
   * @param {Function} listener
   */
  off(event, listener) {
    const set = this.#listeners.get(event);
    if (set) set.delete(listener);
  }

  /**
   * 发射事件
   * @param {string} event
   * @param  {...any} args
   */
  emit(event, ...args) {
    const set = this.#listeners.get(event);
    if (!set) return;
    set.forEach((listener) => {
      try {
        listener(...args);
      } catch (err) {
        logger.error(`事件监听器执行失败：${event}`, err);
      }
    });
  }

  /**
   * 移除所有监听器
   * @param {string} [event] 不传则清除所有
   */
  removeAll(event) {
    if (event) {
      this.#listeners.delete(event);
    } else {
      this.#listeners.clear();
    }
  }

  /**
   * 获取事件监听数
   * @param {string} event
   * @returns {number}
   */
  listenerCount(event) {
    return this.#listeners.get(event)?.size || 0;
  }
}
