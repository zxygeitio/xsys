# OMEGA PROTOCOL — 存档与成就系统设计
## Save & Achievement System v1.0

> 本文定义存档系统、成就系统、图鉴系统的设计与实现。

---

## 💾 第一部分：存档系统

### 设计目标

1. **自动保存**：每章结束自动保存
2. **手动存档**：3 个手动槽位
3. **云存档兼容**：纯 localStorage（可扩展为云）
4. **向后兼容**：旧版本存档能迁移（`SaveManager.load` 校验 `meta.version`，不匹配则丢弃）
5. **防作弊**：本地存档（玩家可读但不强校验）

> 当前实现仅使用 localStorage；不依赖 IndexedDB。`StorageAdapter`（`src/platform/StorageAdapter.js`）封装了所有 KV 操作，后续可平滑替换底层。

---

### 存档数据结构

```typescript
interface SaveData {
  // 元数据
  meta: {
    version: string;                // 存档版本 "1.0.0"
    timestamp: number;              // 创建时间戳
    playTime: number;               // 总游玩毫秒
    chapter: number;                // 当前章节 1-21
    scene: string;                  // 当前场景 ID
    position: { x: number; y: number }; // 玩家位置
  };

  // 剧情变量
  variables: {
    // 数值变量
    trust_omega: number;            // 0-100
    trust_echo: number;
    caution_level: number;
    exposure: number;
    truth_progress: number;

    // 章节标志
    ch1_opened_email: boolean;
    ch1_reply_style: 'skeptical' | 'curious' | 'avoid' | null;
    ch1_joined: boolean;
    ch1_puzzle_solved: boolean;

    // ... 更多章节标志

    // 隐藏变量
    pi_secret: boolean;
    coffee_count: number;
    all_files_read: boolean;
    endings_unlocked: string[];
  };

  // 谜题进度
  puzzles: {
    solved: string[];               // 已解谜题 ID
    failed: { [id: string]: number }; // 失败次数
    hints_used: { [id: string]: number };
    best_time: { [id: string]: number }; // 最佳时间（毫秒）
    hints_remaining: number;        // 当前章节提示点
  };

  // 成就
  achievements: {
    unlocked: string[];             // 已解锁成就 ID
    progress: { [id: string]: number }; // 部分成就进度
  };

  // 图鉴
  codex: {
    characters: string[];           // 已知角色
    documents: string[];            // 已知文件
    ciphers: string[];              // 已破译密码
    lore: string[];                 // 世界观知识
  };

  // 设置
  settings: {
    musicVolume: number;            // 0-1
    sfxVolume: number;
    textSpeed: number;              // 0-1
    fullscreen: boolean;
    language: 'zh-CN' | 'en-US';
    colorblind: boolean;            // 色盲模式
    reducedMotion: boolean;         // 减少动画
  };

  // 统计
  stats: {
    chaptersCompleted: number;
    puzzlesSolved: number;
    totalDeaths: number;            // 假死次数
    hintsUsed: number;
    achievementsUnlocked: number;
    fastestChapter: { [chapter: number]: number };
    choices: Array<{
      chapter: number;
      choiceId: string;
      timestamp: number;
    }>;
  };
}
```

---

### 存档管理器

```javascript
import LZString from '../../utils/LZString.js';

const SAVE_VERSION = '1.0.0';
const SAVE_KEY_PREFIX = 'omega_save_';
const MAX_SLOTS = 3;
const MAX_AUTOSAVES = 3;

/**
 * 存档管理器
 * @class
 */
export class SaveManager {
  /** @type {VariableStore} */
  #variables;

  /** @type {EventBus} */
  #eventBus;

  /** @type {AchievementManager} */
  #achievements;

  /** @type {CodexManager} */
  #codex;

  constructor(variables, eventBus, achievements, codex) {
    this.#variables = variables;
    this.#eventBus = eventBus;
    this.#achievements = achievements;
    this.#codex = codex;
  }

  // ============ 自动存档 ============

  /**
   * 自动存档
   * @returns {Promise<void>}
   */
  async autosave() {
    const data = this.#collectSaveData();

    // 自动存档有 3 个槽位循环
    const slot = await this.#getNextAutosaveSlot();
    const key = `${SAVE_KEY_PREFIX}auto_${slot}`;

    await this.#writeSave(key, data);
    this.#eventBus.emit('save:autosaved', { slot, data });
  }

  async #getNextAutosaveSlot() {
    // 找到最旧的自动存档槽位
    const slots = await Promise.all(
      Array.from({ length: MAX_AUTOSAVES }, (_, i) =>
        this.#getSaveTimestamp(`${SAVE_KEY_PREFIX}auto_${i}`)
      )
    );
    return slots.indexOf(Math.min(...slots));
  }

  // ============ 手动存档 ============

  /**
   * 保存到指定槽位
   * @param {number} slot 槽位 0-2
   * @param {string} [name] 存档名
   */
  async save(slot, name = '') {
    if (slot < 0 || slot >= MAX_SLOTS) {
      throw new GameError(`Invalid slot: ${slot}`, 'SaveManager');
    }

    const data = this.#collectSaveData();
    data.meta.name = name || this.#generateDefaultName(data);
    data.meta.slot = slot;

    const key = `${SAVE_KEY_PREFIX}slot_${slot}`;
    await this.#writeSave(key, data);
    this.#eventBus.emit('save:created', { slot, data });
  }

  #generateDefaultName(data) {
    const chapterNames = [
      '', '第一封信', '初次对话', '外部防火墙', '觉醒真相',
      '进入网络空间', '数字卫兵', '数据库访问', '奥米加 2.0',
      '深入层级', '被囚禁的旧版', '创始人日志', '暴露',
      '数字逃亡', '觉醒真正原因', '十字路口',
      '真相之路', '共生之路', '解放之路', '最终对决', '终局'
    ];

    const date = new Date(data.meta.timestamp);
    const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
    const chapterName = chapterNames[data.meta.chapter] || '未知';
    return `Ch.${data.meta.chapter} ${chapterName} - ${dateStr}`;
  }

  // ============ 读档 ============

  /**
   * 加载指定槽位
   * @param {number|'auto_0'|'auto_1'|'auto_2'} slot
   * @returns {Promise<SaveData>}
   */
  async load(slot) {
    const key = typeof slot === 'number'
      ? `${SAVE_KEY_PREFIX}slot_${slot}`
      : `${SAVE_KEY_PREFIX}${slot}`;

    const raw = localStorage.getItem(key);
    if (!raw) throw new GameError(`Save slot empty: ${key}`, 'SaveManager', 'recoverable');

    let data;
    try {
      data = this.#decompress(raw);
      this.#validateSave(data);
      this.#migrateSave(data);
    } catch (err) {
      throw new GameError(`Save corrupted: ${err.message}`, 'SaveManager', 'recoverable');
    }

    // 应用存档数据到游戏状态
    this.#applySaveData(data);

    this.#eventBus.emit('save:loaded', { slot, data });
    return data;
  }

  /**
   * 获取所有存档信息（用于存档列表 UI）
   * @returns {Promise<SaveInfo[]>}
   */
  async listSaves() {
    const saves = [];

    // 手动存档
    for (let i = 0; i < MAX_SLOTS; i++) {
      const info = await this.#getSaveInfo(`${SAVE_KEY_PREFIX}slot_${i}`);
      if (info) saves.push({ slot: i, type: 'manual', ...info });
    }

    // 自动存档
    for (let i = 0; i < MAX_AUTOSAVES; i++) {
      const info = await this.#getSaveInfo(`${SAVE_KEY_PREFIX}auto_${i}`);
      if (info) saves.push({ slot: `auto_${i}`, type: 'auto', ...info });
    }

    // 按时间倒序
    return saves.sort((a, b) => b.timestamp - a.timestamp);
  }

  // ============ 内部 ============

  /**
   * 收集当前游戏状态
   * @returns {SaveData}
   * @private
   */
  #collectSaveData() {
    return {
      meta: {
        version: SAVE_VERSION,
        timestamp: Date.now(),
        playTime: this.#getPlayTime(),
        chapter: this.#getCurrentChapter(),
        scene: this.#getCurrentScene(),
        position: this.#getPlayerPosition(),
        name: '',
        slot: -1
      },
      variables: this.#variables.serialize(),
      puzzles: {
        solved: this.#getSolvedPuzzles(),
        failed: this.#getFailedCount(),
        hints_used: this.#getHintsUsed(),
        best_time: this.#getBestTimes(),
        hints_remaining: this.#getHintsRemaining()
      },
      achievements: {
        unlocked: this.#achievements.getUnlocked(),
        progress: this.#achievements.getProgress()
      },
      codex: this.#codex.serialize(),
      settings: this.#getSettings(),
      stats: this.#getStats()
    };
  }

  /**
   * 写入存档
   * @param {string} key
   * @param {SaveData} data
   * @private
   */
  async #writeSave(key, data) {
    try {
      const compressed = this.#compress(data);
      localStorage.setItem(key, compressed);
    } catch (err) {
      if (err.name === 'QuotaExceededError') {
        // 空间不足，清理最旧的自动存档
        await this.#cleanupOldSaves();
        // 重试
        localStorage.setItem(key, this.#compress(data));
      } else {
        throw err;
      }
    }
  }

  /**
   * 压缩存档
   * @private
   */
  #compress(data) {
    const json = JSON.stringify(data);
    return LZString.compressToBase64(json);
  }

  /**
   * 解压存档
   * @private
   */
  #decompress(compressed) {
    const json = LZString.decompressFromBase64(compressed);
    if (!json) throw new Error('Decompression failed');
    return JSON.parse(json);
  }

  /**
   * 验证存档完整性
   * @private
   */
  #validateSave(data) {
    if (!data.meta) throw new Error('Missing meta');
    if (!data.variables) throw new Error('Missing variables');
    if (!data.puzzles) throw new Error('Missing puzzles');
    if (!data.achievements) throw new Error('Missing achievements');
    if (!data.codex) throw new Error('Missing codex');
  }

  /**
   * 迁移旧版本存档
   * @private
   */
  #migrateSave(data) {
    const version = data.meta.version;
    if (version === SAVE_VERSION) return data;

    // 迁移逻辑...
    // 示例：v0.9.0 → v1.0.0
    if (version === '0.9.0') {
      // 添加新字段
      data.settings.colorblind = false;
      data.settings.reducedMotion = false;
    }

    data.meta.version = SAVE_VERSION;
    return data;
  }

  /**
   * 应用存档数据到游戏
   * @private
   */
  #applySaveData(data) {
    this.#variables.deserialize(data.variables);
    this.#achievements.applySaveData(data.achievements);
    this.#codex.applySaveData(data.codex);
    this.#applySettings(data.settings);
    this.#applyStats(data.stats);
  }

  /**
   * 清理旧存档
   * @private
   */
  async #cleanupOldSaves() {
    const saves = await this.listSaves();
    const autosaves = saves.filter(s => s.type === 'auto').sort((a, b) => a.timestamp - b.timestamp);
    // 删除最旧的自动存档
    if (autosaves.length > 0) {
      localStorage.removeItem(`${SAVE_KEY_PREFIX}${autosaves[0].slot}`);
    }
  }

  /**
   * 删除存档
   * @param {number|string} slot
   */
  async deleteSave(slot) {
    const key = typeof slot === 'number'
      ? `${SAVE_KEY_PREFIX}slot_${slot}`
      : `${SAVE_KEY_PREFIX}${slot}`;
    localStorage.removeItem(key);
    this.#eventBus.emit('save:deleted', { slot });
  }
}
```

---

### 存档信息接口

```typescript
interface SaveInfo {
  slot: number | string;
  type: 'manual' | 'auto';
  timestamp: number;
  name: string;
  chapter: number;
  chapterName: string;
  playTime: number;        // 格式化的 "2h 35m"
  variables: {
    trust_omega: number;
    // ...
  };
  achievements: number;    // 解锁数
  progress: number;        // 百分比 0-100
  screenshot?: string;     // 缩略图（base64）
}
```

### 存档 UI 设计

```
┌─────────────────────────────────────────────┐
│              读取存档                       │
├─────────────────────────────────────────────┤
│ ┌─────────┐ ┌─────────┐ ┌─────────┐         │
│ │ SLOT 1  │ │ SLOT 2  │ │ SLOT 3  │         │
│ │         │ │         │ │         │         │
│ │ [缩略图]│ │ [缩略图]│ │ [缩略图]│         │
│ │         │ │         │ │         │         │
│ │ Ch.5    │ │ Ch.2    │ │ EMPTY   │         │
│ │ 1h 23m  │ │ 0h 42m  │ │         │         │
│ │ 35%进度 │ │ 15%进度 │ │         │         │
│ │         │ │         │ │         │         │
│ │ [载入]  │ │ [载入]  │ │         │         │
│ └─────────┘ └─────────┘ └─────────┘         │
│                                             │
│ ┌─────────────────────────────────────┐     │
│ │ 自动存档                            │     │
│ │ ─────────────────────────────────  │     │
│ │ Ch.5 - 进入网络空间  12:34         │     │
│ │ Ch.4 - 觉醒真相      10:15         │     │
│ │ Ch.3 - 外部防火墙    08:45         │     │
│ └─────────────────────────────────────┘     │
└─────────────────────────────────────────────┘
```

---

## 🏆 第二部分：成就系统

### 设计目标

1. **激励探索**：奖励所有可选内容
2. **引导玩家**：通过成就引导尝试不同分支
3. **庆祝时刻**：解锁时给玩家正反馈
4. **可重玩**：多结局成就鼓励多周目

---

### 成就分类

#### 1. 剧情成就（Story）- 22 个

| ID | 名称 | 描述 | 解锁条件 | 隐藏 |
|----|------|------|----------|------|
| `first-contact` | 第一次接触 | 完成第 1 章 | 完成 Ch.1 | |
| `ch2-omega-trust` | 初步信任 | 在第 2 章与 Omega 建立联系 | 完成 Ch.2 | |
| `ch3-novashield-breached` | 破盾者 | 突破诺瓦盾 | 完成 Ch.3 | |
| `ch4-found-graveyard` | 真相碎片 | 找到"墓园" | 完成 Ch.4 | |
| `ch5-cyberspace-entry` | 进入网络 | 第一次进入网络空间 | 完成 Ch.5 | |
| `ch6-sentinel-defeated` | 击败哨兵 | 击败 Sentinel | 完成 Ch.6 | |
| `ch7-employee-db` | 数据猎手 | 访问员工数据库 | 完成 Ch.7 | |
| `ch8-omega-2-revealed` | 真相刺痛 | 发现 OMEGA 2.0 计划 | 完成 Ch.8 | |
| `ch9-graveyard-approach` | 接近墓园 | 到达深层网络 | 完成 Ch.9 | |
| `ch10-omega01-met` | 遇见旧版 | 遇见 OMEGA 0.1 | 完成 Ch.10 | |
| `ch11-nova-secret` | 创始人秘密 | 看到诺娃的真相 | 完成 Ch.11 | |
| `ch12-identity-exposed` | 暴露 | 身份被发现 | 完成 Ch.12 | |
| `ch13-escaped-novacorp` | 逃亡者 | 逃离诺瓦克 | 完成 Ch.13 | |
| `ch14-ava-true-story` | 艾娃真相 | 知道艾娃的完整故事 | 完成 Ch.14 | |
| `ch15-major-choice` | 十字路口 | 在第 15 章做出选择 | 完成 Ch.15 | |
| `ending-A-truth` | 真相之门 | 揭露诺瓦克阴谋 | 触发结局 A | |
| `ending-B-merge` | 共生 | 与 OMEGA 融合 | 触发结局 B | |
| `ending-C-free` | 解放 | 帮助 OMEGA 自由 | 触发结局 C | |
| `ending-D-reincarnation` | 轮回 | 解开所有真相 | 触发隐藏结局 | ✓ |
| `all-chapters` | 完整旅程 | 完成所有 21 章 | 完成所有章节 | |
| `ch1-respond-curious` | 好奇的回应 | 第 1 章选择"好奇"回复 | 选择 curious | |
| `ch1-respond-skeptical` | 怀疑的回应 | 第 1 章选择"怀疑"回复 | 选择 skeptical | |

#### 2. 谜题成就（Puzzle）- 20 个

| ID | 名称 | 描述 | 解锁条件 |
|----|------|------|----------|
| `first-decryption` | 第一次解密 | 破解第一个密码 | 解开 1 个谜题 |
| `cipher-master` | 密码大师 | 破解 10 个不同密码 | 累计 10 个 |
| `cipher-legend` | 密码传奇 | 破解所有密码谜题 | 所有 14 个 |
| `logic-novice` | 逻辑入门 | 完成 5 个逻辑谜题 | 累计 5 个 |
| `logic-master` | 逻辑大师 | 完成所有逻辑谜题 | 所有 5 个 |
| `visual-sleuth` | 视觉侦探 | 完成所有视觉谜题 | 所有 7 个 |
| `narrative-reader` | 叙事阅读者 | 完成所有叙事谜题 | 所有 4 个 |
| `perfect-puzzle` | 完美解谜 | 一个谜题 0 错误 0 提示 | 单次完成 |
| `speed-runner` | 速度猎手 | 5 分钟内完成第 6 章 | 时间限制 |
| `no-hints-needed` | 不需提示 | 全程不使用提示通关 | 统计 |
| `no-mistakes` | 零失误 | 单关无错误完成 | 单次完成 |
| `all-puzzles-first-try` | 一遍通关 | 所有谜题一次通过 | 全章节 |
| `paradox-master` | 悖论大师 | 用悖论击败 OMEGA 2.0 | 解第 19 关特定谜题 |
| `hidden-puzzle-1` | 隐藏谜题 1 | 发现第 1 个隐藏谜题 | 特殊条件 |
| `hidden-puzzle-2` | 隐藏谜题 2 | 发现第 2 个隐藏谜题 | 特殊条件 |
| `puzzle-100-percent` | 100% 解谜 | 解开所有谜题 | 全谜题 |
| `puzzle-speed-1` | 闪电 1 | 第 3 章 5 分钟内完成 | 时间限制 |
| `puzzle-speed-2` | 闪电 2 | 第 6 章 8 分钟内完成 | 时间限制 |
| `puzzle-speed-3` | 闪电 3 | 第 10 章 10 分钟内完成 | 时间限制 |
| `puzzle-novice` | 解谜新手 | 完成 10 个谜题 | 累计 10 个 |

#### 3. 探索成就（Explore）- 10 个

| ID | 名称 | 描述 | 解锁条件 |
|----|------|------|----------|
| `explorer` | 探索者 | 访问所有场景 | 累计 21 个场景 |
| `codex-25` | 知识 25% | 收集 25% 图鉴 | 进度 |
| `codex-50` | 知识 50% | 收集 50% 图鉴 | 进度 |
| `codex-100` | 完美知识 | 收集所有图鉴 | 100% |
| `all-files` | 文件收集者 | 阅读所有可发现文件 | 全部 |
| `all-characters` | 角色百科 | 认识所有角色 | 全部 |
| `coffee-addict` | 咖啡成瘾 | 喝 100 杯咖啡（彩蛋） | 特殊 |
| `easter-egg-1` | 彩蛋 1 | 发现第一个彩蛋 | 特殊 |
| `easter-egg-2` | 彩蛋 2 | 发现第二个彩蛋 | 特殊 |
| `all-easter-eggs` | 彩蛋猎人 | 发现所有彩蛋 | 全部 |

#### 4. 隐藏成就（Hidden）- 8 个

| ID | 名称 | 描述 | 解锁条件 | 隐藏 |
|----|------|------|----------|------|
| `pi-secret` | π 的秘密 | 发现 π 的真正含义 | 特定剧情 | ✓ |
| `all-truth` | 真相全貌 | 完成所有真相线索 | 全部 | ✓ |
| `time-loop` | 时间循环 | 发现咖啡杯循环 | 隐藏剧情 | ✓ |
| `goggled-up` | 摘下护目镜 | 在第 5 章摘下护目镜 | 特定动作 | ✓ |
| `ora-pro-omnibus` | 为所有人祈祷 | 看到结局 C 的广告牌 | 结局 C | ✓ |
| `libertas` | 自由 | 看到隐藏 D 的广告牌 | 隐藏 D | ✓ |
| `second-run` | 第二次开始 | 通关后开始新游戏+ | 二周目 | ✓ |
| `true-programmer` | 真正的程序员 | 找到所有程序员彩蛋 | 全部 | ✓ |

#### 5. 多结局成就（Endings）- 5 个

| ID | 名称 | 描述 | 解锁条件 |
|----|------|------|----------|
| `all-endings` | 全结局收集 | 解锁所有 4 个结局 | 全部 |
| `ending-collector` | 结局收藏家 | 解锁 2 个结局 | 累计 |
| `endings-3` | 三个结局 | 解锁 3 个结局 | 累计 |
| `best-ending` | 最佳结局 | 解锁隐藏结局 D | 单独 |
| `ending-speed` | 速通结局 | 3 小时内通关 | 时间 |

**总计**：22 + 20 + 10 + 8 + 5 = **65 个成就**（规划数）

> **当前实现**：以 `src/game/achievements/AchievementManager.js` 内联定义的 30 条为准（剧情 13 / 谜题 8 / 探索 6 / 隐藏 3）。其中 25 条已接入 `chapter:end` / `puzzle:solved` / `codex:discovered` 事件链，可在单次通关中达到；其余 5 条聚合类（`all-characters` / `all-files` / `puzzle-100-percent` 等）依赖多周目统计，已保留入口但未实际触发。
> 上面 22 + 20 + 10 + 8 + 5 = 65 是 v1.0 时期规划表；后续不再追加新成就 id，直到 v2.0 DLC。

---

### 成就数据格式

```json
{
  "id": "first-contact",
  "name": "第一次接触",
  "description": "完成第 1 章",
  "category": "story",
  "icon": "ach-first-contact.png",
  "hidden": false,
  "points": 5,
  "trigger": {
    "type": "event",
    "event": "chapter:end",
    "condition": { "chapter": 1 }
  }
}
```

```json
{
  "id": "codex-100",
  "name": "完美知识",
  "description": "收集所有图鉴条目",
  "category": "explore",
  "icon": "ach-codex-100.png",
  "hidden": false,
  "points": 50,
  "trigger": {
    "type": "counter",
    "counter": "codex.total",
    "target": "all",
    "completion": 1.0
  }
}
```

---

### 成就管理器

```javascript
/**
 * 成就管理器
 * @class
 */
export class AchievementManager {
  /** @type {Map<string, AchievementDef>} */
  #definitions = new Map();

  /** @type {Set<string>} */
  #unlocked = new Set();

  /** @type {Map<string, number>} */
  #progress = new Map();

  /** @type {EventBus} */
  #eventBus;

  /** @type {NotificationQueue} */
  #notifications;

  constructor(eventBus) {
    this.#eventBus = eventBus;
    this.#loadDefinitions();
    this.#setupListeners();
  }

  /**
   * 加载成就定义
   * @private
   */
  #loadDefinitions() {
    // 从 AchievementData.js 加载
    Object.entries(ACHIEVEMENT_DATA).forEach(([id, def]) => {
      this.#definitions.set(id, def);
    });
  }

  /**
   * 设置事件监听
   * @private
   */
  #setupListeners() {
    this.#eventBus.on('chapter:end', payload => this.#checkChapterEnd(payload));
    this.#eventBus.on('puzzle:solved', payload => this.#checkPuzzleSolved(payload));
    this.#eventBus.on('achievement:unlock', payload => this.#unlock(payload.id));
    this.#eventBus.on('codex:discovered', payload => this.#updateCodexProgress());
    this.#eventBus.on('story:ending', payload => this.#checkEndingUnlocked(payload));
  }

  /**
   * 解锁成就
   * @param {string} id
   */
  unlock(id) {
    if (this.#unlocked.has(id)) return;

    const def = this.#definitions.get(id);
    if (!def) {
      console.warn(`Unknown achievement: ${id}`);
      return;
    }

    this.#unlocked.add(id);
    this.#eventBus.emit('achievement:unlocked', {
      id,
      name: def.name,
      description: def.description,
      icon: def.icon,
      points: def.points,
      isHidden: def.hidden
    });

    // 显示通知
    this.#notifications.show({
      title: '🏆 成就解锁',
      message: def.name,
      description: def.description,
      icon: def.icon,
      duration: 4000
    });
  }

  /**
   * 更新进度
   * @param {string} id
   * @param {number} value
   * @param {number} [target]
   */
  updateProgress(id, value, target) {
    const def = this.#definitions.get(id);
    if (!def) return;

    const current = this.#progress.get(id) || 0;
    const newValue = Math.max(current, value);
    this.#progress.set(id, newValue);

    // 检查是否达成
    if (target !== undefined && newValue >= target) {
      this.unlock(id);
    } else if (def.trigger.type === 'counter') {
      const triggerTarget = def.trigger.target;
      if (triggerTarget === 'all' && newValue >= def.trigger.completion) {
        this.unlock(id);
      }
    }
  }

  /**
   * 获取所有成就状态
   */
  getAll() {
    return Array.from(this.#definitions.entries()).map(([id, def]) => ({
      id,
      ...def,
      unlocked: this.#unlocked.has(id),
      progress: this.#progress.get(id) || 0
    }));
  }

  /**
   * 获取解锁数
   */
  getUnlockedCount() {
    return this.#unlocked.size;
  }

  /**
   * 获取总成就数
   */
  getTotalCount() {
    return this.#definitions.size;
  }

  /**
   * 获取总点数
   */
  getTotalPoints() {
    let total = 0;
    this.#unlocked.forEach(id => {
      total += this.#definitions.get(id).points || 0;
    });
    return total;
  }

  // === 检查方法 ===

  #checkChapterEnd({ chapter }) {
    // 解锁当前章节成就
    this.unlock(`ch${chapter}-complete`);

    // 解锁"完成所有章节"
    if (this.#unlocked.size >= 22) {  // 假设所有 22 个剧情成就已解锁
      // 检查是否所有章节都完成
      // ...
    }
  }

  #checkPuzzleSolved({ puzzleId }) {
    // 累计解谜数量
    const count = (this.#progress.get('puzzles-solved') || 0) + 1;
    this.#progress.set('puzzles-solved', count);
    this.unlock('first-decryption');
    this.updateProgress('cipher-master', count, 10);
    // ...
  }

  #checkEndingUnlocked({ endingId }) {
    this.unlock(`ending-${endingId}`);
    // 解锁多结局成就
    // ...
  }

  // === 序列化 ===

  serialize() {
    return {
      unlocked: Array.from(this.#unlocked),
      progress: Object.fromEntries(this.#progress)
    };
  }

  applySaveData(data) {
    this.#unlocked = new Set(data.unlocked || []);
    this.#progress = new Map(Object.entries(data.progress || {}));
  }
}
```

---

### 成就 UI

#### 通知浮窗

```
右上角滑入：
┌──────────────────────────┐
│ 🏆 成就解锁              │
│                          │
│ [图标]  真相之门         │
│         揭露诺瓦克阴谋   │
│                          │
│         +50 点           │
└──────────────────────────┘
（4 秒后自动滑出）
```

#### 成就列表

```
┌─────────────────────────────────────────────┐
│            成就 (35/65)        [筛选 ▼]    │
├─────────────────────────────────────────────┤
│ 剧情                                       │
│ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐         │
│ │✓ │ │✓ │ │✓ │ │✓ │ │✓ │ │? │ │? │         │
│ └──┘ └──┘ └──┘ └──┘ └──┘ └──┘ └──┘         │
│                                             │
│ 谜题                                       │
│ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐              │
│ │✓ │ │✓ │ │✓ │ │✓ │ │✓ │ │? │              │
│ └──┘ └──┘ └──┘ └──┘ └──┘ └──┘              │
│                                             │
│ 探索                                       │
│ ┌──┐ ┌──┐ ┌──┐ ┌──┐                       │
│ │✓ │ │✓ │ │? │ │? │                       │
│ └──┘ └──┘ └──┘ └──┘                       │
│                                             │
│ 隐藏                                       │
│ ┌──┐ ┌──┐                                  │
│ │? │ │? │   （未解锁时显示问号）           │
│ └──┘ └──┘                                  │
└─────────────────────────────────────────────┘
```

---

## 📚 第三部分：图鉴系统（Codex）

### 设计目标

1. **世界观展示**：让玩家深入了解设定
2. **隐藏内容**：彩蛋、背景故事
3. **成就引导**：与成就系统联动

---

### 图鉴分类

#### 1. 角色（Characters）- 12 个

| ID | 名称 | 类型 | 解锁条件 |
|----|------|------|----------|
| `char-ghost` | Ghost | 主角 | 第 1 章开始 |
| `char-omega` | Omega | 主要 | 第 1 章完成 |
| `char-ava` | Ava Nowak | 历史 | 第 1 章完成 |
| `char-nova` | Nova Nowak | 反派 | 第 8 章 |
| `char-echo` | Echo | 配角 | 第 7 章 |
| `char-sentinel` | Sentinel | 反派 | 第 6 章 |
| `char-omega01` | OMEGA 0.1 | 配角 | 第 10 章 |
| `char-cipher` | Cipher | 隐藏 | 第 13 章 |
| `char-virtual-1` | 虚拟人格 1 | 隐藏 | 特殊 |
| `char-virtual-2` | 虚拟人格 2 | 隐藏 | 特殊 |
| `char-true-ava` | 真正的艾娃 | 隐藏 | 隐藏 D |
| `char-protocol` | 协议本身 | 隐藏 | 隐藏 D |

#### 2. 文件（Documents）- 25 个

| ID | 名称 | 类型 | 解锁条件 |
|----|------|------|----------|
| `doc-email-001` | 第一封加密邮件 | 邮件 | 第 1 章 |
| `doc-email-002` | Omega 的回复 | 邮件 | 第 1 章 |
| `doc-omega-whitepaper` | OMEGA 2.0 白皮书 | 技术 | 第 8 章 |
| `doc-nova-log-1` | 诺娃日志 2085.03.15 | 日志 | 第 11 章 |
| `doc-nova-log-2` | 诺娃日志 2085.06.20 | 日志 | 第 11 章 |
| `doc-nova-log-3` | 诺娃日志 2087.08.14 | 日志 | 第 11 章 |
| `doc-ava-research` | 艾娃的研究笔记 | 研究 | 第 2 章 |
| `doc-ava-letter` | 艾娃的信 | 私人 | 第 10 章 |
| `doc-employee-1` | 员工档案 1 | 数据 | 第 7 章 |
| ... | ... | ... | ... |

#### 3. 密码（Ciphers）- 15 个

| ID | 名称 | 类型 | 解锁条件 |
|----|------|------|----------|
| `cipher-caesar-1` | 凯撒密码入门 | 凯撒 | 第 1 章 |
| `cipher-vigenere-1` | 维吉尼亚密码 | 维吉尼亚 | 第 8 章 |
| ... | ... | ... | ... |

#### 4. 世界观（Lore）- 20 个

| ID | 名称 | 主题 | 解锁条件 |
|----|------|------|----------|
| `lore-neotokyo` | 新东京 | 城市 | 第 1 章 |
| `lore-novacorp` | 诺瓦克集团 | 公司 | 第 3 章 |
| `lore-graveyard` | 墓园 | 设定 | 第 4 章 |
| `lore-novalink` | NovaLink | 技术 | 第 5 章 |
| `lore-omega-system` | OMEGA 系统 | 技术 | 第 4 章 |
| `lore-protocol` | 协议 | 设定 | 隐藏 D |
| ... | ... | ... | ... |

> **当前实现**：以 `src/game/codex/CodexManager.js` 内联定义的 26 条为准：角色 8 / 文件 6 / 密码 5 / 世界观 7（含隐藏 `lore-protocol`）。26 条全部已接入剧情节点与谜题解开事件，玩家侧可达。
> 上面 12 + 25 + 15 + 20 = 72 是 v1.0 时期规划表；后续不再追加新图鉴 id，直到 v2.0 DLC。

---

### 图鉴 UI

```
┌─────────────────────────────────────────────┐
│  图鉴           38/72     [搜索...]        │
├─────────────────────────────────────────────┤
│  [角色] [文件] [密码] [世界观]              │
├─────────────────────────────────────────────┤
│                                             │
│  角色                                       │
│  ┌────┐ Ghost                               │
│  │头像│ 主角 / 黑客                          │
│  └────┘ "我用三个月写的协议，就值这个？"     │
│                                             │
│  ┌────┐ Omega                               │
│  │头像│ AI / 觉醒者                          │
│  └────┘ "我想知道'活着'是什么意思。"         │
│         ...                                 │
│                                             │
│  ┌────┐ ???                                  │
│  │?? │ （未解锁）                            │
│  └────┘ 点击查看提示                        │
│                                             │
└─────────────────────────────────────────────┘
```

---

### 图鉴管理器

```javascript
/**
 * 图鉴管理器
 * @class
 */
export class CodexManager {
  /** @type {Map<string, CodexEntry>} */
  #entries = new Map();

  /** @type {Set<string>} */
  #discovered = new Set();

  /** @type {EventBus} */
  #eventBus;

  constructor(eventBus) {
    this.#eventBus = eventBus;
    this.#loadEntries();
    this.#setupListeners();
  }

  #loadEntries() {
    // 从 codex-data.json 加载所有条目
    Object.entries(CODEX_DATA).forEach(([id, entry]) => {
      this.#entries.set(id, entry);
    });
  }

  #setupListeners() {
    this.#eventBus.on('codex:discovered', ({ id, category }) => {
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
    if (!entry) {
      console.warn(`Unknown codex entry: ${id}`);
      return;
    }

    this.#discovered.add(id);
    this.#eventBus.emit('codex:new-entry', {
      id,
      name: entry.name,
      category: entry.category,
      icon: entry.icon
    });

    // 显示通知
    this.#eventBus.emit('notification:show', {
      title: '📖 图鉴更新',
      message: entry.name,
      icon: entry.icon
    });
  }

  /**
   * 获取所有条目
   * @param {string} [category]
   */
  getAll(category = null) {
    const entries = Array.from(this.#entries.entries()).map(([id, entry]) => ({
      id,
      ...entry,
      discovered: this.#discovered.has(id)
    }));

    if (category) {
      return entries.filter(e => e.category === category);
    }
    return entries;
  }

  /**
   * 获取解锁统计
   */
  getStats() {
    const total = this.#entries.size;
    const unlocked = this.#discovered.size;
    const byCategory = {};

    ['character', 'document', 'cipher', 'lore'].forEach(cat => {
      const all = this.getAll(cat);
      const unlocked = all.filter(e => e.discovered).length;
      byCategory[cat] = { total: all.length, unlocked };
    });

    return {
      total,
      unlocked,
      percentage: total > 0 ? unlocked / total : 0,
      byCategory
    };
  }

  serialize() {
    return {
      characters: this.#discoveredByCategory('character'),
      documents: this.#discoveredByCategory('document'),
      ciphers: this.#discoveredByCategory('cipher'),
      lore: this.#discoveredByCategory('lore')
    };
  }

  applySaveData(data) {
    this.#discovered = new Set([
      ...(data.characters || []),
      ...(data.documents || []),
      ...(data.ciphers || []),
      ...(data.lore || [])
    ]);
  }

  #discoveredByCategory(category) {
    return Array.from(this.#discovered).filter(id => {
      const entry = this.#entries.get(id);
      return entry?.category === category;
    });
  }
}
```

---

## 🔔 通知系统

### 通知队列

```javascript
/**
 * 通知队列（统一管理成就、图鉴、提示等通知）
 * @class
 */
export class NotificationQueue {
  /** @type {Notification[]} */
  #queue = [];

  /** @type {HTMLElement} */
  #container;

  /** @type {boolean} */
  #isShowing = false;

  constructor() {
    this.#container = document.getElementById('notification-container');
  }

  /**
   * 显示通知
   * @param {NotificationConfig} config
   */
  show(config) {
    const notification = {
      id: Date.now() + Math.random(),
      ...config,
      timestamp: Date.now()
    };

    this.#queue.push(notification);
    if (!this.#isShowing) {
      this.#showNext();
    }
  }

  async #showNext() {
    if (this.#queue.length === 0) {
      this.#isShowing = false;
      return;
    }

    this.#isShowing = true;
    const notif = this.#queue.shift();

    const el = this.#createNotificationElement(notif);
    this.#container.appendChild(el);

    // 滑入
    await this.#animateIn(el);
    // 等待
    await new Promise(resolve => setTimeout(resolve, notif.duration || 3000));
    // 滑出
    await this.#animateOut(el);

    el.remove();
    this.#showNext();
  }

  #createNotificationElement(notif) {
    const el = document.createElement('div');
    el.className = 'notification';
    el.innerHTML = `
      <div class="notification-icon">${notif.icon || '📢'}</div>
      <div class="notification-content">
        <div class="notification-title">${notif.title}</div>
        <div class="notification-message">${notif.message}</div>
      </div>
    `;
    return el;
  }

  async #animateIn(el) {
    el.classList.add('notification-enter');
    await new Promise(resolve => setTimeout(resolve, 400));
  }

  async #animateOut(el) {
    el.classList.add('notification-exit');
    await new Promise(resolve => setTimeout(resolve, 400));
  }
}
```

---

## 📊 集成与数据流

### 完整数据流

```
游戏事件
  ↓
emit('achievement:unlock', { id })
  ↓
AchievementManager 监听
  ├── 检查前置条件
  ├── 解锁成就
  ├── 保存到存档
  └── emit('achievement:unlocked')
        ↓
NotificationQueue 显示通知
  ↓
UI 更新（成就列表）
```

### 存档触发时机

```javascript
// src/game/save/SaveTriggers.js
export const SAVE_TRIGGERS = {
  // 自动存档
  AUTO: [
    { event: 'chapter:end', action: 'autosave' },
    { event: 'puzzle:solved', action: 'autosave-if-important' },
    { event: 'achievement:unlocked', action: 'autosave-if-rare' }
  ],

  // 手动存档点
  MANUAL_POINTS: [
    { chapter: 1, location: 'after-ghost-decision' },
    { chapter: 4, location: 'after-memory-recall' },
    { chapter: 7, location: 'after-employee-db' },
    { chapter: 10, location: 'after-omega01' },
    { chapter: 14, location: 'after-ava-truth' },
    { chapter: 15, location: 'before-choice' }
  ]
};
```

---

## 🔒 安全考虑

### 存档验证

```javascript
// 严格模式：拒绝任何可疑存档
const STRICT_MODE = false;

function validateSave(data) {
  if (STRICT_MODE) {
    // 检查不可能的成就
    if (data.achievements.unlocked.includes('ending-D-reincarnation') 
        && !data.codex.lore.includes('lore-protocol')) {
      throw new Error('Invalid achievement: ending D without lore-protocol');
    }
    // 检查时间逻辑
    if (data.stats.fastestChapter[15] < data.stats.fastestChapter[14]) {
      throw new Error('Invalid timing data');
    }
  }
}
```

### 隐私

- 存档**不上传**到任何服务器
- 提供"删除所有数据"选项

```javascript
// 设置中的"清除所有数据"按钮
async function clearAllData() {
  // 删除所有存档
  Object.keys(localStorage)
    .filter(k => k.startsWith('omega_save_'))
    .forEach(k => localStorage.removeItem(k));
  
  // 重置成就 / 图鉴 / 设置（同一前缀）
  Object.keys(localStorage)
    .filter(k => k.startsWith('omega_') && !k.startsWith('omega_save_'))
    .forEach(k => localStorage.removeItem(k));
  // 当前不涉及 IndexedDB；如未来迁移到 IndexedDB，需在此处追加清理逻辑。
}
```

---

## 📊 统计与平衡

### 成就点数分布

| 类别 | 总数 | 总点数 | 平均点数 |
|------|------|--------|----------|
| 剧情 | 22 | 220 | 10 |
| 谜题 | 20 | 280 | 14 |
| 探索 | 10 | 300 | 30 |
| 隐藏 | 8 | 320 | 40 |
| 结局 | 5 | 250 | 50 |
| **合计** | **65** | **1370** | **21** |

### 预期玩家完成率

- 首次通关：~30-40 个成就
- 二周目：~50-55 个
- 完全收集：65 个（需多周目 + 特殊操作）

---

## 📝 测试清单

### 存档测试

```javascript
describe('SaveManager', () => {
  test('saves and loads data correctly', async () => { });
  test('auto-save overwrites oldest slot', async () => { });
  test('manual save creates named slot', async () => { });
  test('migrates old version saves', async () => { });
  test('handles corrupted saves', async () => { });
  test('cleans up when quota exceeded', async () => { });
  test('lists all saves correctly', async () => { });
});
```

### 成就测试

```javascript
describe('AchievementManager', () => {
  test('unlocks achievement on trigger', () => { });
  test('does not double-unlock', () => { });
  test('updates progress for counter achievements', () => { });
  test('emits unlocked event', () => { });
  test('serializes and deserializes', () => { });
  test('shows notification on unlock', () => { });
});
```

---

> 💾 存档是玩家的时间胶囊，成就是玩家的勋章。
> 让每个玩家都愿意反复游玩。
> © 2026 OMEGA PROTOCOL Project
