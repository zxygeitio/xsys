/**
 * AchievementManager - 成就管理器
 * @class
 */
export class AchievementManager {
  /** @type {Map<string, AchievementDef>} */ #definitions = new Map();
  /** @type {Set<string>} */ #unlocked = new Set();
  /** @type {Map<string, number>} */ #progress = new Map();
  /** @type {EventBus|null} */ #eventBus;
  /** @type {number} */ #totalTime = 0;
  /** @type {number} */ #lastTime = 0;

  /**
   * @param {EventBus} [eventBus]
   */
  constructor(eventBus) {
    this.#eventBus = eventBus;
    this.#lastTime = Date.now();
    this.#loadDefinitions();
    this.#setupListeners();
  }

  /**
   * 加载成就定义（内联，避免外部依赖）
   * @private
   */
  #loadDefinitions() {
    const ACHIEVEMENTS = [
      // 剧情类
      { id: 'first-contact', name: '第一次接触', description: '完成第 1 章', category: 'story', points: 5 },
      { id: 'ch2-omega-trust', name: '初步信任', description: '完成第 2 章', category: 'story', points: 5 },
      { id: 'ch3-novashield-breached', name: '破盾者', description: '突破诺瓦盾', category: 'story', points: 10 },
      { id: 'ch4-found-graveyard', name: '真相碎片', description: '找到"墓园"', category: 'story', points: 10 },
      { id: 'ch5-cyberspace-entry', name: '进入网络', description: '进入网络空间', category: 'story', points: 10 },
      { id: 'ch6-sentinel-defeated', name: '击败哨兵', description: '击败 Sentinel', category: 'story', points: 15 },
      { id: 'ch7-employee-db', name: '数据猎手', description: '访问员工数据库', category: 'story', points: 10 },
      { id: 'ch10-omega01-met', name: '遇见旧版', description: '遇见 OMEGA 0.1', category: 'story', points: 20 },
      { id: 'ch11-nova-secret', name: '创始人秘密', description: '看到诺娃的真相', category: 'story', points: 20 },
      { id: 'ending-A-truth', name: '真相之门', description: '揭露诺瓦克阴谋', category: 'ending', points: 50 },
      { id: 'ending-B-merge', name: '共生', description: '与 OMEGA 融合', category: 'ending', points: 50 },
      { id: 'ending-C-free', name: '解放', description: '帮助 OMEGA 自由', category: 'ending', points: 50 },
      { id: 'ending-D-reincarnation', name: '轮回', description: '解开所有真相', category: 'ending', points: 100, hidden: true },

      // 谜题类
      { id: 'first-decryption', name: '第一次解密', description: '破解第一个密码', category: 'puzzle', points: 5 },
      { id: 'cipher-master', name: '密码大师', description: '破解 10 个密码', category: 'puzzle', points: 30 },
      { id: 'puzzle-master', name: '谜题大师', description: '解开所有谜题', category: 'puzzle', points: 50 },
      { id: 'puzzle-novice', name: '解谜新手', description: '完成 10 个谜题', category: 'puzzle', points: 10 },
      { id: 'perfect-puzzle', name: '完美解谜', description: '一个谜题 0 错误 0 提示', category: 'puzzle', points: 20 },
      { id: 'no-hints-needed', name: '不需提示', description: '全程不使用提示通关', category: 'puzzle', points: 30 },
      { id: 'speed-runner', name: '速度猎手', description: '5 分钟内完成任一章节', category: 'puzzle', points: 15 },
      { id: 'puzzle-100-percent', name: '100% 解谜', description: '解开所有谜题', category: 'puzzle', points: 100 },

      // 探索类
      { id: 'explorer', name: '探索者', description: '访问所有场景', category: 'explore', points: 30 },
      { id: 'codex-25', name: '知识 25%', description: '收集 25% 图鉴', category: 'explore', points: 10 },
      { id: 'codex-50', name: '知识 50%', description: '收集 50% 图鉴', category: 'explore', points: 20 },
      { id: 'codex-100', name: '完美知识', description: '收集所有图鉴', category: 'explore', points: 50 },
      { id: 'all-files', name: '文件收集者', description: '阅读所有文件', category: 'explore', points: 30 },
      { id: 'all-characters', name: '角色百科', description: '认识所有角色', category: 'explore', points: 30 },

      // 隐藏类
      { id: 'pi-secret', name: 'π 的秘密', description: '发现 π 的真正含义', category: 'hidden', points: 50, hidden: true },
      { id: 'all-truth', name: '真相全貌', description: '完成所有真相线索', category: 'hidden', points: 50, hidden: true },
      { id: 'second-run', name: '第二次开始', description: '通关后开始新游戏', category: 'hidden', points: 20, hidden: true },
    ];

    ACHIEVEMENTS.forEach((def) => {
      this.#definitions.set(def.id, def);
    });
  }

  /**
   * 设置事件监听
   * @private
   */
  #setupListeners() {
    if (!this.#eventBus) return;

    this.#eventBus.on('achievement:unlock', ({ id }) => {
      this.unlock(id);
    });

    this.#eventBus.on('chapter:end', ({ chapter }) => {
      this.unlock(`ch${chapter}-omega-trust`);
    });

    this.#eventBus.on('puzzle:solved', () => {
      const count = (this.#progress.get('puzzles-solved') || 0) + 1;
      this.#progress.set('puzzles-solved', count);
      this.unlock('first-decryption');
      if (count >= 10) this.unlock('puzzle-novice');
    });

    this.#eventBus.on('story:ending', ({ endingId }) => {
      this.unlock(`ending-${endingId}`);
    });

    this.#eventBus.on('codex:discovered', () => {
      const count = (this.#progress.get('codex-discovered') || 0) + 1;
      this.#progress.set('codex-discovered', count);
    });
  }

  /**
   * 解锁成就
   * @param {string} id
   */
  unlock(id) {
    if (this.#unlocked.has(id)) return;
    const def = this.#definitions.get(id);
    if (!def) return;

    this.#unlocked.add(id);

    const achievement = {
      id,
      name: def.name,
      description: def.description,
      category: def.category,
      points: def.points,
      hidden: def.hidden,
    };

    this.#eventBus?.emit('achievement:unlocked', achievement);

    // 触发显示事件（AchievementNotification 监听）
    window.dispatchEvent(new CustomEvent('achievement:show', {
      detail: achievement,
    }));
  }

  /**
   * 更新进度
   * @param {string} id
   * @param {number} value
   * @param {number} [target]
   */
  updateProgress(id, value, target) {
    const current = this.#progress.get(id) || 0;
    const newValue = Math.max(current, value);
    this.#progress.set(id, newValue);
    if (target !== undefined && newValue >= target) {
      this.unlock(id);
    }
  }

  /**
   * 获取所有成就状态
   * @returns {Array}
   */
  getAll() {
    return Array.from(this.#definitions.entries()).map(([id, def]) => ({
      id,
      ...def,
      unlocked: this.#unlocked.has(id),
      progress: this.#progress.get(id) || 0,
    }));
  }

  /**
   * 获取解锁成就
   * @returns {string[]}
   */
  getUnlocked() {
    return Array.from(this.#unlocked);
  }

  /**
   * 获取解锁数
   * @returns {number}
   */
  getUnlockedCount() {
    return this.#unlocked.size;
  }

  /**
   * 获取总成就数
   * @returns {number}
   */
  getTotalCount() {
    return this.#definitions.size;
  }

  /**
   * 获取总点数
   * @returns {number}
   */
  getTotalPoints() {
    let total = 0;
    this.#unlocked.forEach((id) => {
      total += this.#definitions.get(id)?.points || 0;
    });
    return total;
  }

  /**
   * 获取进度
   * @param {string} key
   * @returns {number}
   */
  getProgress(key) {
    return this.#progress.get(key) || 0;
  }

  /**
   * 获取总游玩时间
   * @returns {number}
   */
  getTotalTime() {
    const now = Date.now();
    this.#totalTime += now - this.#lastTime;
    this.#lastTime = now;
    return this.#totalTime;
  }

  /**
   * 序列化
   * @returns {Object}
   */
  serialize() {
    return {
      unlocked: Array.from(this.#unlocked),
      progress: Object.fromEntries(this.#progress),
    };
  }

  /**
   * 应用存档
   * @param {Object} data
   */
  applySaveData(data) {
    if (!data) return;
    this.#unlocked = new Set(data.unlocked || []);
    this.#progress = new Map(Object.entries(data.progress || {}));
  }

  /**
   * 重置（新游戏）
   */
  reset() {
    this.#unlocked.clear();
    this.#progress.clear();
    this.#totalTime = 0;
    this.#lastTime = Date.now();
  }
}
