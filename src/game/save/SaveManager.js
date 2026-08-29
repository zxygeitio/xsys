import { GameError } from '../../utils/GameError.js';

import { Logger } from '../../utils/Logger.js';

const logger = new Logger('SaveManager');

const SAVE_KEY_PREFIX = 'save_';
const SAVE_VERSION = '1.0.0';
const MAX_SLOTS = 3;
const MAX_AUTOSAVES = 3;
// localStorage 通常 5MB 限制，单条存档不超过 2MB 留余量
const MAX_SAVE_SIZE_BYTES = 2 * 1024 * 1024;

/**
 * 比较两个点分版本号
 * @param {string} a
 * @param {string} b
 * @returns {number} a > b 返回 1，a < b 返回 -1，相等返回 0
 */
function compareVersions(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

/**
 * SaveManager - 存档管理器
 * @class
 */
export class SaveManager {
  /** @type {StorageAdapter} */ #storage;
  /** @type {VariableStore} */ #variables;
  /** @type {AchievementManager} */ #achievements;
  /** @type {CodexManager} */ #codex;
  /** @type {EventBus} */ #eventBus;
  /** @type {boolean} */ #autosaveRequestBound = false;
  /** @type {number} 从存档恢复的累计游玩时长基线（毫秒），随存档持久化 */
  #playTime = 0;

  /**
   * @param {StorageAdapter} storage
   * @param {VariableStore} variables
   * @param {AchievementManager} achievements
   * @param {CodexManager} codex
   * @param {EventBus} [eventBus]
   */
  constructor(storage, variables, achievements, codex, eventBus = null) {
    this.#storage = storage;
    this.#variables = variables;
    this.#achievements = achievements;
    this.#codex = codex;
    this.#eventBus = eventBus;
    this.#bindAutosaveRequests();

    // 同时保留旧接口兼容：监听 omega:event 上的 bus-ready 事件
    // （修复：避免重复赋值导致 #eventBus 被覆盖）
    document.addEventListener('omega:event', (e) => {
      if (e.detail?.type === 'bus-ready' && !this.#eventBus) {
        this.#eventBus = e.detail.bus;
        this.#bindAutosaveRequests();
      }
    });
  }

  /**
   * 订阅剧情与场景发出的自动存档请求。
   * @private
   */
  #bindAutosaveRequests() {
    if (!this.#eventBus || this.#autosaveRequestBound) return;
    this.#autosaveRequestBound = true;
    this.#eventBus.on('save:autosave:request', () => {
      this.autosave().catch((err) => logger.error('自动存档失败', err));
    });
  }

  /**
   * 自动存档
   */
  async autosave() {
    const data = this.#collectSaveData();

    // 大小限制检查
    const sizeError = this.#checkSaveSize(data);
    if (sizeError) {
      this.#eventBus?.emit('save:failed', { reason: 'too_large', error: sizeError });
      return false;
    }

    const slot = await this.#getNextAutosaveSlot();
    const key = `${SAVE_KEY_PREFIX}auto_${slot}`;
    const success = this.#storage.set(key, data);
    if (success) {
      this.#eventBus?.emit('save:autosaved', { slot, data });
    } else {
      // 修复：保存失败时发出明确事件，便于上层处理
      this.#eventBus?.emit('save:failed', { reason: 'storage_error', slot });
    }
    return success;
  }

  /**
   * 手动保存到指定槽位
   * @param {number} slot
   * @param {string} [name]
   * @returns {boolean}
   */
  save(slot, name) {
    if (slot < 0 || slot >= MAX_SLOTS) {
      throw new GameError(`Invalid slot: ${slot}`, 'SaveManager');
    }
    const data = this.#collectSaveData();

    // 大小限制检查
    const sizeError = this.#checkSaveSize(data);
    if (sizeError) {
      this.#eventBus?.emit('save:failed', { reason: 'too_large', error: sizeError });
      return false;
    }

    data.name = name || this.#generateName(data);
    data.slot = slot;
    const key = `${SAVE_KEY_PREFIX}slot_${slot}`;
    const success = this.#storage.set(key, data);
    if (success) {
      this.#eventBus?.emit('save:created', { slot, data });
    } else {
      this.#eventBus?.emit('save:failed', { reason: 'storage_error', slot });
    }
    return success;
  }

  /**
   * 加载存档
   * @param {number|string} slot
   * @returns {Object|null}
   */
  load(slot) {
    const key = typeof slot === 'number'
      ? `${SAVE_KEY_PREFIX}slot_${slot}`
      : `${SAVE_KEY_PREFIX}${slot}`;
    const data = this.#storage.get(key);
    if (!data) return null;

    try {
      this.#applySaveData(data);
      this.#eventBus?.emit('save:loaded', { slot, data });
      return data;
    } catch (err) {
      logger.error('加载存档失败', err);
      this.#eventBus?.emit('save:failed', {
        reason: err.incompatible ? 'version_mismatch' : 'apply_error',
        slot,
        error: err,
      });
      return null;
    }
  }

  /**
   * 列出所有存档
   * @returns {Array}
   */
  listSaves() {
    const saves = [];
    for (let i = 0; i < MAX_SLOTS; i++) {
      const info = this.#getSaveInfo(`${SAVE_KEY_PREFIX}slot_${i}`, i, 'manual');
      if (info) saves.push(info);
    }
    for (let i = 0; i < MAX_AUTOSAVES; i++) {
      const info = this.#getSaveInfo(`${SAVE_KEY_PREFIX}auto_${i}`, `auto_${i}`, 'auto');
      if (info) saves.push(info);
    }
    return saves.sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * 获取存档信息
   * @param {string} key
   * @param {number|string} slot
   * @param {string} type
   * @returns {Object|null}
   * @private
   */
  #getSaveInfo(key, slot, type) {
    const data = this.#storage.get(key);
    if (!data) return null;
    return {
      slot,
      type,
      timestamp: data.timestamp || 0,
      name: data.name || `${type} ${slot}`,
      chapter: data.chapter || 1,
      playTime: data.playTime || 0,
    };
  }

  /**
   * 删除存档
   * @param {number|string} slot
   */
  deleteSave(slot) {
    const key = typeof slot === 'number'
      ? `${SAVE_KEY_PREFIX}slot_${slot}`
      : `${SAVE_KEY_PREFIX}${slot}`;
    this.#storage.remove(key);
    this.#eventBus?.emit('save:deleted', { slot });
  }

  /**
   * 收集当前游戏状态
   * @returns {Object}
   * @private
   */
  #collectSaveData() {
    const data = this.#variables.serialize();
    // 游玩时长：成就系统按墙钟差累计本次会话时长；与上次存档恢复的基线
    // 取较大者，保证跨会话累计且加载旧档后不会回退
    const sessionTime = this.#achievements?.getTotalTime?.() || 0;
    return {
      version: SAVE_VERSION,
      timestamp: Date.now(),
      playTime: Math.max(this.#playTime, sessionTime),
      chapter: this.#variables.get('current_chapter', 1),
      scene: this.#variables.get('current_scene', ''),
      name: '',
      slot: -1,
      variables: data.variables,
      flags: data.flags,
      achievements: this.#achievements?.serialize?.() || {},
      codex: this.#codex?.serialize?.() || {},
    };
  }

  /**
   * 应用存档数据
   * @param {Object} data
   * @private
   */
  #applySaveData(data) {
    if (!data || typeof data !== 'object') {
      throw new GameError('存档数据为空或格式非法', 'SaveManager');
    }

    // 版本校验：version 缺失视为 legacy 存档，按当前兼容路径处理；
    // 无法识别的高版本拒绝加载，而不是静默错读
    const version = typeof data.version === 'string' ? data.version : null;
    if (version && compareVersions(version, SAVE_VERSION) > 0) {
      const err = new GameError(
        `不支持的存档版本：${version}（当前支持 ${SAVE_VERSION}）`,
        'SaveManager',
      );
      err.incompatible = true;
      throw err;
    }

    // 同版本 / 旧版本 / legacy 存档：保守迁移，缺失字段补默认值
    this.#variables.deserialize({
      variables: data.variables || {},
      flags: data.flags || [],
    });
    this.#achievements?.applySaveData?.(data.achievements);
    this.#codex?.applySaveData?.(data.codex);

    // 恢复游玩时长基线（旧档无该字段时保持 0，与现行为一致）
    this.#playTime = typeof data.playTime === 'number' && Number.isFinite(data.playTime) && data.playTime > 0
      ? data.playTime
      : 0;
  }

  /**
   * 生成默认存档名
   * @param {Object} data
   * @returns {string}
   * @private
   */
  #generateName(data) {
    const chapterNames = [
      '', '第一封信', '初次对话', '外部防火墙', '觉醒真相',
      '进入网络空间', '数字卫兵', '数据库访问', '奥米加 2.0',
      '深入层级', '被囚禁的旧版', '创始人日志', '暴露',
      '数字逃亡', '觉醒真正原因', '十字路口',
    ];
    const date = new Date(data.timestamp);
    const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
    const chapterName = chapterNames[data.chapter] || `第${data.chapter}章`;
    return `Ch.${data.chapter} ${chapterName} - ${dateStr}`;
  }

  /**
   * 获取下一个自动存档槽
   * @returns {Promise<number>}
   * @private
   */
  async #getNextAutosaveSlot() {
    let oldestSlot = 0;
    let oldestTime = Infinity;
    for (let i = 0; i < MAX_AUTOSAVES; i++) {
      const data = this.#storage.get(`${SAVE_KEY_PREFIX}auto_${i}`);
      if (!data) return i;
      if (data.timestamp < oldestTime) {
        oldestTime = data.timestamp;
        oldestSlot = i;
      }
    }
    return oldestSlot;
  }

  /**
   * 检查存档大小是否超限
   * @param {Object} data
   * @returns {string|null} 错误消息或 null
   * @private
   */
  #checkSaveSize(data) {
    try {
      const serialized = JSON.stringify(data);
      const size = serialized.length * 2; // UTF-16 每个字符 2 字节
      if (size > MAX_SAVE_SIZE_BYTES) {
        return `Save data too large: ${size} bytes (max ${MAX_SAVE_SIZE_BYTES})`;
      }
      return null;
    } catch (err) {
      return `Failed to serialize save data: ${err.message}`;
    }
  }
}
