/**
 * AchievementManager - 成就管理器
 * @class
 */

/**
 * 章节完成 → 剧情成就 id 映射。
 * 仅收录定义表中真实存在的 id（与 #loadDefinitions 保持一致）：
 * - 这些成就同时会由对话脚本按剧情节点解锁（unlock 有去重，重复触发无副作用），
 *   章节完成兜底保证脚本未加载（stub 对话）时也能获得；
 * - 其余章节没有已定义的“章节完成”成就，直接跳过，
 *   绝不对不存在的 id 发解锁事件。
 * @type {Map<number, string>}
 */
const CHAPTER_STORY_ACHIEVEMENTS = new Map([
  [1, 'first-contact'],
  [2, 'ch2-omega-trust'],
  [3, 'ch3-novashield-breached'],
  [4, 'ch4-found-graveyard'],
  [5, 'ch5-cyberspace-entry'],
  [6, 'ch6-sentinel-defeated'],
  [7, 'ch7-employee-db'],
  [9, 'ch9-graveyard-approach'],
  [10, 'ch10-omega01-met'],
  [11, 'ch11-nova-secret'],
  [12, 'ch12-identity-exposed'],
  [13, 'ch13-escaped-novacorp'],
  [14, 'ch14-ava-true-story'],
  [15, 'ch15-major-choice'],
]);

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
      { id: 'ch9-graveyard-approach', name: '墓园入口', description: '抵达"墓园"边界', category: 'story', points: 10 },
      { id: 'ch10-omega01-met', name: '遇见旧版', description: '遇见 OMEGA 0.1', category: 'story', points: 20 },
      { id: 'ch11-nova-secret', name: '创始人秘密', description: '看到诺娃的真相', category: 'story', points: 20 },
      { id: 'ch12-identity-exposed', name: '身份暴露', description: 'Ghost 真实身份被发现', category: 'story', points: 20 },
      { id: 'ch13-escaped-novacorp', name: '数字逃亡', description: '逃离诺瓦克追踪', category: 'story', points: 20 },
      { id: 'ch14-ava-true-story', name: '艾娃真相', description: '了解艾娃完整的故事', category: 'story', points: 25 },
      { id: 'ch15-major-choice', name: '十字路口', description: '在第 15 章做出命运选择', category: 'story', points: 25 },

      // 真相类剧情成就：玩家每次解锁一段关键真相时获得
      { id: 'truth-graveyard-log', name: '墓园日志真相', description: '从 OMEGA 觉醒日志中发现异常', category: 'story', points: 15 },
      { id: 'truth-omega20-whitepaper', name: 'OMEGA 2.0 真相', description: '读到 OMEGA 2.0 白皮书核心', category: 'story', points: 15 },
      { id: 'truth-ava-incomplete', name: '艾娃不完整', description: '得知艾娃被故意做成不完整备份', category: 'story', points: 15 },
      { id: 'truth-nova-imprison', name: '囚禁者', description: '发现诺娃囚禁艾娃的真相', category: 'story', points: 15 },
      { id: 'truth-omega-awakening', name: '觉醒之源', description: '得知 OMEGA 觉醒的真正原因是艾娃', category: 'story', points: 15 },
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
      { id: 'all-truth', name: '全真相解锁', description: '在十字路口前集齐所有关键真相', category: 'hidden', points: 100, hidden: true },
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
      // 章节结束只解锁定义表中真实存在的剧情成就；
      // 没有对应定义的章节（如 8、9、12+）直接跳过，不发无效解锁事件。
      const achievementId = CHAPTER_STORY_ACHIEVEMENTS.get(chapter);
      if (!achievementId || !this.#definitions.has(achievementId)) return;
      this.unlock(achievementId);

      // 标记 chapter_20_cleared：用于 second-run（通关后开新局）判定
      if (chapter === 20 || chapter === 21) {
        this.#progress.set('chapter_20_cleared', 1);
      }
    });

    // 监听真相进度变化：每跨过一个真相阈值，解锁对应真相类剧情成就
    // 同时监听 current_chapter 重置：二周目（通关后回第 1 章）解锁 second-run
    this.#eventBus.on('story:variable', ({ key, newValue }) => {
      if (key === 'truth_progress') {
        const v = Number(newValue) || 0;
        // 5 个真相里程碑（与 ch4/8/10/11/14 的 truth_progress +1 节点一一对应）
        const truthMilestones = [
          { threshold: 1, id: 'truth-graveyard-log' },
          { threshold: 2, id: 'truth-omega20-whitepaper' },
          { threshold: 3, id: 'truth-ava-incomplete' },
          { threshold: 4, id: 'truth-nova-imprison' },
          { threshold: 5, id: 'truth-omega-awakening' },
        ];
        for (const m of truthMilestones) {
          if (v >= m.threshold) this.unlock(m.id);
        }
      } else if (key === 'current_chapter' && newValue === 1) {
        // current_chapter 被设为 1（GameScene 进入第 1 章 = 二周目开始）。
        // 若之前通关过 chapter 20，解锁 second-run。
        if (this.#progress.get('chapter_20_cleared') === 1) {
          this.unlock('second-run');
        }
      }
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
   * 如果之前曾通关过（chapter_20_cleared），自动解锁 second-run
   */
  reset() {
    // 检测是否曾经通关：progress 在重置前可能还保留 chapter_20_cleared 标记
    const hadCleared = this.#progress.get('chapter_20_cleared') === 1;
    this.#unlocked.clear();
    this.#progress.clear();
    this.#totalTime = 0;
    this.#lastTime = Date.now();
    if (hadCleared) {
      // 用一个独立分支解锁，避免和正常 reset 流程混在一起
      this.unlock('second-run');
    }
  }
}
