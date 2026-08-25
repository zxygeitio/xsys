import { Logger } from '../utils/Logger.js';

const logger = new Logger('StorageAdapter');

/**
 * StorageAdapter - localStorage 封装（带错误处理）
 * @class
 */
export class StorageAdapter {
  /** @type {Storage} */
  #storage;

  /** @type {string} */
  #prefix;

  /**
   * @param {Storage} [storage=localStorage]
   * @param {string} [prefix='omega_']
   */
  constructor(storage = localStorage, prefix = 'omega_') {
    this.#storage = storage;
    this.#prefix = prefix;
  }

  /**
   * 设置值
   * @param {string} key
   * @param {any} value
   * @returns {boolean}
   */
  set(key, value) {
    try {
      const serialized = JSON.stringify(value);
      this.#storage.setItem(this.#prefix + key, serialized);
      return true;
    } catch (err) {
      if (err.name === 'QuotaExceededError') {
        logger.warn('本地存储空间不足，正在清理非关键数据', err);
        this.#cleanup();
        // 重试一次
        try {
          this.#storage.setItem(this.#prefix + key, JSON.stringify(value));
          return true;
        } catch (e) {
          return false;
        }
      }
      logger.error('写入本地存储失败', err);
      return false;
    }
  }

  /**
   * 获取值
   * @template T
   * @param {string} key
   * @param {T} [defaultValue]
   * @returns {T}
   */
  get(key, defaultValue = null) {
    try {
      const raw = this.#storage.getItem(this.#prefix + key);
      if (raw === null) return defaultValue;
      return JSON.parse(raw);
    } catch (err) {
      logger.error('读取本地存储失败', err);
      return defaultValue;
    }
  }

  /**
   * 删除值
   * @param {string} key
   */
  remove(key) {
    this.#storage.removeItem(this.#prefix + key);
  }

  /**
   * 检查是否存在
   * @param {string} key
   * @returns {boolean}
   */
  has(key) {
    return this.#storage.getItem(this.#prefix + key) !== null;
  }

  /**
   * 获取所有匹配的键
   * @param {string} [pattern]
   * @returns {string[]}
   */
  keys(pattern = '') {
    const keys = [];
    const re = pattern ? new RegExp(pattern) : null;
    for (let i = 0; i < this.#storage.length; i++) {
      const key = this.#storage.key(i);
      if (key && key.startsWith(this.#prefix)) {
        const cleanKey = key.slice(this.#prefix.length);
        if (!re || re.test(cleanKey)) {
          keys.push(cleanKey);
        }
      }
    }
    return keys;
  }

  /**
   * 清理过期数据（保留最近 N 个）
   * @private
   */
  #cleanup() {
    // 简单实现：清理所有 omega_ 开头的键
    // 实际应用可保留重要键（achievements、settings）
    const keys = this.keys();
    const removable = keys.filter(
      (k) => !k.startsWith('settings') && !k.startsWith('achievements'),
    );
    // 删除一半
    const toRemove = removable.slice(0, Math.ceil(removable.length / 2));
    toRemove.forEach((k) => this.remove(k));
  }

  /**
   * 清除所有数据
   */
  clearAll() {
    this.keys().forEach((k) => this.remove(k));
  }
}
