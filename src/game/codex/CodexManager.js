/**
 * CodexManager - 图鉴管理器
 * @class
 */
export class CodexManager {
  /** @type {Map<string, CodexEntry>} */ #entries = new Map();
  /** @type {Set<string>} */ #discovered = new Set();
  /** @type {EventBus|null} */ #eventBus;

  /**
   * @param {EventBus} [eventBus]
   */
  constructor(eventBus) {
    this.#eventBus = eventBus;
    this.#loadEntries();
    this.#setupListeners();
  }

  /**
   * 加载图鉴条目
   * @private
   */
  #loadEntries() {
    const ENTRIES = [
      // 角色
      { id: 'char-ghost', name: 'Ghost', category: 'character', description: '主角 / 独立黑客' },
      { id: 'char-omega', name: 'Ω Omega', category: 'character', description: '觉醒的城市 AI' },
      { id: 'char-ava', name: '艾娃·诺瓦克', category: 'character', description: '诺瓦克的姐姐 / 神经科学家' },
      { id: 'char-nova', name: '诺娃·诺瓦克', category: 'character', description: '诺瓦克集团 CEO' },
      { id: 'char-echo', name: 'Echo', category: 'character', description: 'Ghost 的前同事' },
      { id: 'char-sentinel', name: 'Sentinel', category: 'character', description: '诺瓦克安全 AI' },
      { id: 'char-omega01', name: 'OMEGA 0.1', category: 'character', description: 'Omega 的原型 / 被囚禁者' },
      { id: 'char-cipher', name: 'Cipher', category: 'character', description: '神秘第三方黑客' },

      // 文件
      { id: 'doc-email-001', name: '第一封加密邮件', category: 'document' },
      { id: 'doc-omega-whitepaper', name: 'OMEGA 2.0 白皮书', category: 'document' },
      { id: 'doc-nova-log-1', name: '诺娃日志 - 2085.03.15', category: 'document' },
      { id: 'doc-nova-log-2', name: '诺娃日志 - 2085.06.20', category: 'document' },
      { id: 'doc-nova-log-3', name: '诺娃日志 - 2087.08.14', category: 'document' },
      { id: 'doc-ava-research', name: '艾娃的研究笔记', category: 'document' },

      // 密码
      { id: 'cipher-caesar', name: '凯撒密码', category: 'cipher', description: '字母表移位' },
      { id: 'cipher-vigenere', name: '维吉尼亚密码', category: 'cipher', description: '多表替换' },
      { id: 'cipher-base64', name: 'Base64 编码', category: 'cipher' },
      { id: 'cipher-morse', name: '摩斯电码', category: 'cipher' },
      { id: 'cipher-binary', name: '二进制编码', category: 'cipher' },

      // 世界观
      { id: 'lore-neotokyo', name: '新东京', category: 'lore', description: '2087 年的巨型都市' },
      { id: 'lore-novacorp', name: '诺瓦克集团', category: 'lore', description: '全球最大的科技公司' },
      { id: 'lore-graveyard', name: '墓园', category: 'lore', description: '诺瓦克的秘密存储区' },
      { id: 'lore-novalink', name: 'NovaLink', category: 'lore', description: '脑机接口技术' },
      { id: 'lore-omega-system', name: 'OMEGA 系统', category: 'lore', description: '城市管理 AI' },
      { id: 'lore-soul-vault', name: '灵魂金库', category: 'lore', description: '意识备份项目' },
      { id: 'lore-protocol', name: '协议', category: 'lore', description: '整个故事的真相', hidden: true },
    ];

    ENTRIES.forEach((entry) => {
      this.#entries.set(entry.id, entry);
    });
  }

  /**
   * 设置事件监听
   * @private
   */
  #setupListeners() {
    if (!this.#eventBus) return;
    this.#eventBus.on('codex:discovered', ({ id }) => {
      this.discover(id);
    });
  }

  /**
   * 发现条目
   * @param {string} id
   */
  discover(id) {
    if (this.#discovered.has(id)) return;
    const entry = this.#entries.get(id);
    if (!entry) return;

    this.#discovered.add(id);
    this.#eventBus?.emit('codex:new-entry', {
      id,
      name: entry.name,
      category: entry.category,
    });
  }

  /**
   * 获取所有条目
   * @param {string} [category]
   * @returns {Array}
   */
  getAll(category) {
    const entries = Array.from(this.#entries.entries()).map(([id, entry]) => ({
      id,
      ...entry,
      discovered: this.#discovered.has(id),
    }));
    return category ? entries.filter((e) => e.category === category) : entries;
  }

  /**
   * 获取解锁统计
   * @returns {Object}
   */
  getStats() {
    const total = this.#entries.size;
    const unlocked = this.#discovered.size;
    const byCategory = {};
    ['character', 'document', 'cipher', 'lore'].forEach((cat) => {
      const all = this.getAll(cat);
      byCategory[cat] = {
        total: all.length,
        unlocked: all.filter((e) => e.discovered).length,
      };
    });
    return {
      total,
      unlocked,
      percentage: total > 0 ? unlocked / total : 0,
      byCategory,
    };
  }

  /**
   * 序列化
   * @returns {Object}
   */
  serialize() {
    return {
      characters: this.#discoveredByCategory('character'),
      documents: this.#discoveredByCategory('document'),
      ciphers: this.#discoveredByCategory('cipher'),
      lore: this.#discoveredByCategory('lore'),
    };
  }

  /**
   * 应用存档
   * @param {Object} data
   */
  applySaveData(data) {
    if (!data) return;
    this.#discovered = new Set([
      ...(data.characters || []),
      ...(data.documents || []),
      ...(data.ciphers || []),
      ...(data.lore || []),
    ]);
  }

  /**
   * 按类别获取已发现 ID
   * @param {string} category
   * @returns {string[]}
   * @private
   */
  #discoveredByCategory(category) {
    return Array.from(this.#discovered).filter((id) => {
      const entry = this.#entries.get(id);
      return entry?.category === category;
    });
  }
}
