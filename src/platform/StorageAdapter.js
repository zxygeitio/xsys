import { Logger } from '../utils/Logger.js';

const logger = new Logger('StorageAdapter');

/**
 * StorageAdapter - localStorage 封装（带错误处理）
 *
 * 隐私模式 / 禁用存储的环境下，访问 localStorage 可能抛 SecurityError，
 * 此时回退到内存 Map 实现：游戏仍可运行，只是数据不持久化。
 * @class
 */
export class StorageAdapter {
  /** @type {Storage|null} */
  #storage = null;

  /** @type {Map<string, string>|null} 内存回退存储 */
  #memoryFallback = null;

  /** @type {string} */
  #prefix;

  /**
   * @param {Storage} [storage=null] 显式传入的存储后端；不传则使用全局 localStorage
   * @param {string} [prefix='omega_']
   */
  constructor(storage = null, prefix = 'omega_') {
    this.#prefix = prefix;
    this.#storage = this.#resolveStorage(storage);
    if (!this.#storage) {
      logger.warn('本地存储不可用，已回退到内存存储（数据不会持久化）');
      this.#memoryFallback = new Map();
    }
  }

  /**
   * 解析可用的存储后端；不可用时返回 null
   * @param {Storage|null} storage
   * @returns {Storage|null}
   * @private
   */
  #resolveStorage(storage) {
    let backend = storage;
    if (!backend) {
      try {
        // 访问全局 localStorage 本身就可能抛 SecurityError（隐私模式）
        backend = globalThis.localStorage;
      } catch (err) {
        logger.warn('访问 localStorage 被拒绝', err);
        return null;
      }
    }
    if (!backend) return null;

    // 可用性探测：部分浏览器访问属性不抛错，但读写会抛 SecurityError
    try {
      const probeKey = `${this.#prefix}__probe__`;
      backend.setItem(probeKey, '1');
      backend.removeItem(probeKey);
      return backend;
    } catch (err) {
      logger.warn('localStorage 写入探测失败', err);
      return null;
    }
  }

  /**
   * 设置值
   * @param {string} key
   * @param {any} value
   * @returns {boolean}
   */
  set(key, value) {
    let serialized;
    try {
      serialized = JSON.stringify(value);
    } catch (err) {
      logger.error('序列化写入数据失败', err);
      return false;
    }
    if (this.#memoryFallback) {
      this.#memoryFallback.set(this.#prefix + key, serialized);
      return true;
    }
    try {
      this.#storage.setItem(this.#prefix + key, serialized);
      return true;
    } catch (err) {
      if (err.name === 'QuotaExceededError') {
        logger.warn('本地存储空间不足，正在清理非关键数据', err);
        this.#cleanup();
        // 重试一次
        try {
          this.#storage.setItem(this.#prefix + key, serialized);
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
      const raw = this.#memoryFallback
        ? (this.#memoryFallback.get(this.#prefix + key) ?? null)
        : this.#storage.getItem(this.#prefix + key);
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
    try {
      if (this.#memoryFallback) {
        this.#memoryFallback.delete(this.#prefix + key);
      } else {
        this.#storage.removeItem(this.#prefix + key);
      }
    } catch (err) {
      logger.error('删除本地存储失败', err);
    }
  }

  /**
   * 检查是否存在
   * @param {string} key
   * @returns {boolean}
   */
  has(key) {
    try {
      const raw = this.#memoryFallback
        ? (this.#memoryFallback.get(this.#prefix + key) ?? null)
        : this.#storage.getItem(this.#prefix + key);
      return raw !== null;
    } catch (err) {
      logger.error('检查本地存储失败', err);
      return false;
    }
  }

  /**
   * 获取所有匹配的键
   * @param {string} [pattern]
   * @returns {string[]}
   */
  keys(pattern = '') {
    try {
      const keys = [];
      const re = pattern ? new RegExp(pattern) : null;
      const collect = (storageKey) => {
        if (storageKey && storageKey.startsWith(this.#prefix)) {
          const cleanKey = storageKey.slice(this.#prefix.length);
          if (!re || re.test(cleanKey)) {
            keys.push(cleanKey);
          }
        }
      };

      if (this.#memoryFallback) {
        for (const storageKey of this.#memoryFallback.keys()) {
          collect(storageKey);
        }
      } else {
        for (let i = 0; i < this.#storage.length; i++) {
          collect(this.#storage.key(i));
        }
      }
      return keys;
    } catch (err) {
      logger.error('枚举本地存储键失败', err);
      return [];
    }
  }

  /**
   * 清理过期数据（保留最近 N 个）
   *
   * 配额不足时只清理非关键数据：设置、成就与玩家存档
   * （SaveManager 使用的 save_slot_* / save_auto_*）必须保留。
   * @private
   */
  #cleanup() {
    const keys = this.keys();
    const removable = keys.filter(
      (k) => !k.startsWith('settings')
        && !k.startsWith('achievements')
        && !k.startsWith('save_'),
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
