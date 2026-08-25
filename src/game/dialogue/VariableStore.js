/**
 * VariableStore - 剧情变量存储
 * @class
 */
export class VariableStore {
  /** @type {Map<string, any>} */
  #variables = new Map();

  /** @type {Set<string>} */
  #flags = new Set();

  /** @type {EventBus|null} */
  #eventBus;

  /**
   * @param {EventBus} [eventBus]
   */
  constructor(eventBus) {
    this.#eventBus = eventBus;
  }

  /**
   * 设置变量
   * @param {string} key
   * @param {any} value
   */
  set(key, value) {
    const old = this.#variables.get(key);
    this.#variables.set(key, value);
    this.#eventBus?.emit('story:variable', { key, oldValue: old, newValue: value });
  }

  /**
   * 获取变量
   * @param {string} key
   * @param {any} [defaultValue=null]
   * @returns {any}
   */
  get(key, defaultValue = null) {
    return this.#variables.has(key) ? this.#variables.get(key) : defaultValue;
  }

  /**
   * 检查变量是否存在
   * @param {string} key
   * @returns {boolean}
   */
  has(key) {
    return this.#variables.has(key);
  }

  /**
   * 增加数值变量
   * @param {string} key
   * @param {number} value
   */
  incr(key, value = 1) {
    this.set(key, (this.get(key) || 0) + value);
  }

  /**
   * 减少数值变量
   * @param {string} key
   * @param {number} value
   */
  decr(key, value = 1) {
    this.set(key, (this.get(key) || 0) - value);
  }

  /**
   * 设置布尔标志
   * @param {string} flag
   * @param {boolean} [value=true]
   */
  setFlag(flag, value = true) {
    if (value) {
      this.#flags.add(flag);
      this.#eventBus?.emit('story:flag', { key: flag, value: true });
    } else {
      this.#flags.delete(flag);
      this.#eventBus?.emit('story:flag', { key: flag, value: false });
    }
  }

  /**
   * 检查标志
   * @param {string} flag
   * @returns {boolean}
   */
  hasFlag(flag) {
    return this.#flags.has(flag);
  }

  /**
   * 切换布尔标志
   * @param {string} flag
   */
  toggleFlag(flag) {
    this.setFlag(flag, !this.hasFlag(flag));
  }

  /**
   * 评估条件表达式
   * @param {Condition} condition
   * @returns {boolean}
   */
  evaluate(condition) {
    if (!condition || typeof condition !== 'object') return true;

    if (condition.all) {
      return condition.all.every((c) => this.evaluate(c));
    }
    if (condition.any) {
      return condition.any.some((c) => this.evaluate(c));
    }
    if (condition.not) {
      return !this.evaluate(condition.not);
    }
    if (condition.flag !== undefined) {
      return this.hasFlag(condition.flag);
    }
    if (condition.variable !== undefined) {
      const value = this.get(condition.variable);
      if ('equals' in condition) return value === condition.equals;
      if ('neq' in condition) return value !== condition.neq;
      if ('gt' in condition) return value > condition.gt;
      if ('gte' in condition) return value >= condition.gte;
      if ('lt' in condition) return value < condition.lt;
      if ('lte' in condition) return value <= condition.lte;
    }
    return false;
  }

  /**
   * 序列化
   * @returns {{variables: Object, flags: string[]}}
   */
  serialize() {
    return {
      variables: Object.fromEntries(this.#variables),
      flags: Array.from(this.#flags),
    };
  }

  /**
   * 反序列化
   * @param {Object} data
   */
  deserialize(data) {
    if (!data) return;
    this.#variables = new Map(Object.entries(data.variables || {}));
    this.#flags = new Set(data.flags || []);
  }

  /**
   * 重置
   */
  reset() {
    this.#variables.clear();
    this.#flags.clear();
  }
}

/**
 * @typedef {Object} Condition
 * @property {string} [variable]
 * @property {any} [equals]
 * @property {any} [neq]
 * @property {number} [gt]
 * @property {number} [gte]
 * @property {number} [lt]
 * @property {number} [lte]
 * @property {string} [flag]
 * @property {Condition[]} [all]
 * @property {Condition[]} [any]
 * @property {Condition} [not]
 */
