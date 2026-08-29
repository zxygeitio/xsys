# OMEGA PROTOCOL — 技术规范
## Technical Specification v1.0

> 本文定义编码规范、文件结构、API 接口、数据契约、开发工具链。
> 配合 `architecture.md` 使用：架构文档负责"做什么"，技术规范负责"怎么做"。

---

## 🛠️ 技术栈

### 核心技术

| 层级 | 选型 | 理由 |
|------|------|------|
| 语言 | **JavaScript ES2022+**（纯 JS） | 无需编译，原生运行 |
| 标记 | HTML5 | 标准 |
| 样式 | CSS3（+ 自定义属性） | 现代浏览器 |
| 渲染 | Canvas 2D | 兼容性优于 WebGL |
| 音频 | Web Audio API（程序化生成） | 无需外部音频文件 |
| 存储 | localStorage（存档 / 设置 / 成就 / 图鉴 / 自动存档） | 原生、零依赖；当前不依赖 IndexedDB |
| 测试 | Jest（单元）+ Playwright（E2E） | 成熟生态 |
| 构建 | Vite | 快速 HMR、原生 ESM |
| Lint | ESLint + Prettier | 统一代码风格 |
| 类型 | JSDoc 全覆盖 | IDE 内置 JSDoc 类型提示，无 `tsc` 编译步骤 |

### 浏览器兼容矩阵

| 浏览器 | 最低版本 | 备注 |
|--------|----------|------|
| Chrome | 90+ | 主要目标 |
| Firefox | 88+ | 完整支持 |
| Safari | 14+ | 部分 Web Audio API 差异需适配 |
| Edge | 90+ | Chromium 内核 |
| 移动端 | iOS 14+ Safari, Android Chrome 90+ | 触摸适配 |

### 不使用

- ❌ React/Vue/Angular（避免框架开销）
- ❌ TypeScript / `tsc` 编译（纯 JSDoc 类型提示；不引入构建步骤）
- ❌ WebGL（兼容性差，本游戏像素风 Canvas 2D 足够）
- ❌ IndexedDB（当前实现只用 localStorage；不排除未来迁移）
- ❌ 任何后端服务（纯前端）
- ❌ 第三方素材（程序化生成 + 自有 `assets/`）

---

## 📁 完整文件结构

```
像素解密/
├── index.html                      # 入口 HTML
├── package.json                    # 依赖与脚本
├── vite.config.js                  # Vite 配置
├── .eslintrc.json                  # ESLint 配置
├── .prettierrc                     # Prettier 配置
├── jest.config.js                  # Jest 配置
├── playwright.config.js            # Playwright 配置
├── .gitignore
├── README.md
├── CONTRIBUTING.md
├── CHANGELOG.md
├── LICENSE
│
├── docs/                           # 设计文档
│   ├── GDD.md
│   ├── story-outline.md
│   ├── character-design.md
│   ├── asset-prompts.md
│   ├── task-list.md
│   ├── architecture.md
│   ├── technical-spec.md
│   ├── puzzle-system.md
│   ├── dialogue-system.md
│   ├── level-design.md
│   ├── save-achievement.md
│   ├── audio-system.md
│   ├── story-script.md
│   └── roadmap.md
│
├── src/                            # 源代码
│   ├── main.js                     # 应用入口
│   │
│   ├── platform/                   # 平台适配层
│   │   ├── CanvasAdapter.js
│   │   ├── AudioContext.js
│   │   ├── StorageAdapter.js
│   │   └── InputAdapter.js
│   │
│   ├── game/
│   │   ├── core/                   # 引擎核心
│   │   │   ├── Game.js
│   │   │   ├── GameLoop.js
│   │   │   ├── Timer.js
│   │   │   ├── DisplayConfig.js
│   │   │   ├── EventBus.js
│   │   │   ├── StateMachine.js
│   │   │   ├── SceneManager.js
│   │   │   ├── Renderer.js
│   │   │   ├── Camera.js
│   │   │   ├── AssetLoader.js
│   │   │   ├── SpriteSheet.js
│   │   │   ├── Animation.js
│   │   │   └── Sprite.js
│   │   │
│   │   ├── scenes/                 # 场景
│   │   │   ├── BaseScene.js
│   │   │   ├── BootScene.js
│   │   │   ├── MenuScene.js
│   │   │   ├── GameScene.js
│   │   │   ├── PauseScene.js
│   │   │   ├── DialogueScene.js
│   │   │   ├── PuzzleScene.js
│   │   │   ├── EndingScene.js
│   │   │   └── CreditsScene.js
│   │   │
│   │   ├── ui/                     # UI 组件
│   │   │   ├── UIComponent.js
│   │   │   ├── Button.js
│   │   │   ├── TextInput.js
│   │   │   ├── DialogBox.js
│   │   │   ├── Inventory.js
│   │   │   ├── CodeEntry.js
│   │   │   ├── HexPuzzle.js
│   │   │   ├── CircuitBoard.js
│   │   │   ├── Toast.js
│   │   │   └── MenuContainer.js
│   │   │
│   │   ├── dialogue/               # 对话系统
│   │   │   ├── DialogueEngine.js
│   │   │   ├── DialogueParser.js
│   │   │   ├── VariableStore.js
│   │   │   └── BranchResolver.js
│   │   │
│   │   ├── puzzles/                # 谜题系统
│   │   │   ├── PuzzleBase.js
│   │   │   ├── PuzzleManager.js
│   │   │   ├── CipherPuzzle.js
│   │   │   ├── LogicPuzzle.js
│   │   │   ├── VisualPuzzle.js
│   │   │   ├── NarrativePuzzle.js
│   │   │   └── implementations/
│   │   │       ├── CaesarCipher.js
│   │   │       ├── Base64Cipher.js
│   │   │       ├── MorseCode.js
│   │   │       ├── BinaryCipher.js
│   │   │       ├── VigenereCipher.js
│   │   │       ├── NumberSequence.js
│   │   │       ├── BooleanLogic.js
│   │   │       ├── LogicCircuit.js
│   │   │       ├── HexJigsaw.js
│   │   │       ├── SpotDifference.js
│   │   │       ├── MirrorFlip.js
│   │   │       ├── ConnectPath.js
│   │   │       ├── CodeLogReader.js
│   │   │       ├── FileCompare.js
│   │   │       └── TimelineReconstruct.js
│   │   │
│   │   ├── save/                   # 存档
│   │   │   ├── SaveManager.js
│   │   │   └── SaveSlot.js
│   │   │
│   │   ├── achievements/           # 成就
│   │   │   ├── AchievementManager.js
│   │   │   └── AchievementData.js
│   │   │
│   │   ├── codex/                  # 图鉴
│   │   │   ├── CodexManager.js
│   │   │   └── CodexUI.js
│   │   │
│   │   └── audio/                  # 音频
│   │       ├── AudioManager.js
│   │       ├── SynthEngine.js
│   │       ├── MusicManager.js
│   │       └── SFXLibrary.js
│   │
│   ├── data/                       # 内容数据（JSON）
│   │   ├── dialogues/
│   │   │   ├── chapter-01.json
│   │   │   ├── chapter-02.json
│   │   │   ├── ...
│   │   │   └── chapter-21.json
│   │   ├── endings.json
│   │   ├── characters.json
│   │   ├── variables.json
│   │   └── meta.json
│   │
│   └── utils/                      # 工具函数
│       ├── Color.js               # 颜色工具
│       ├── Math.js                # 数学工具
│       ├── String.js              # 字符串工具
│       ├── Random.js              # 随机数（可种子化）
│       ├── LZString.js            # 压缩（用于存档）
│       └── Logger.js              # 日志
│
├── levels/                         # 关卡数据
│   ├── level-01.json
│   ├── level-02.json
│   ├── ...
│   └── level-21.json
│
├── assets/                         # 静态资源
│   ├── sprites/
│   │   ├── ghost/
│   │   ├── omega/
│   │   ├── echo/
│   │   ├── sentinel/
│   │   ├── cipher/
│   │   └── nova/
│   ├── portraits/
│   ├── backgrounds/
│   ├── scenes/
│   ├── ui/
│   └── atlases/                    # 精灵图集 JSON
│       ├── ghost.json
│       ├── omega.json
│       └── ...
│
├── audio/                          # 音频（程序化生成，无需文件）
│
├── saves/                          # 存档目录（运行时）
│   └── .gitkeep
│
├── tests/                          # 测试
│   ├── unit/
│   │   ├── core/
│   │   ├── dialogue/
│   │   ├── puzzles/
│   │   └── ...
│   ├── integration/
│   └── e2e/
│       └── critical-paths.spec.js
│
└── public/                         # 公共文件
    ├── favicon.ico
    └── manifest.json               # PWA 配置（可选）
```

---

## 📝 编码规范

### 通用规则

#### 1. ES Module

**必须**：使用 ES Modules
```javascript
// ✅ 正确
export class GameLoop { }
import { EventBus } from './EventBus.js';

// ❌ 错误（不要用 CommonJS）
const GameLoop = require('./GameLoop');
```

#### 2. 严格模式

每个文件开头：
```javascript
'use strict';
```

#### 3. 导入顺序

```javascript
// 1. Node 内置
// (无)

// 2. 第三方库
import { jest } from '@jest/globals';

// 3. 内部模块（按层次）
import { EventBus } from '../core/EventBus.js';
import { BaseScene } from './BaseScene.js';

// 4. 相对路径模块
import { caesarDecode } from '../../utils/Cipher.js';

// 5. 样式
import './styles.css';
```

#### 4. 类设计

```javascript
/**
 * 游戏主循环
 * @class
 */
export class GameLoop {
  /** @type {number} */
  #rafId = 0;

  /** @type {number} */
  #lastTime = 0;

  /** @type {number} */
  #accumulator = 0;

  /** @type {number} 固定时间步长（毫秒） */
  static FIXED_DELTA = 1000 / 60;

  /** @type {((dt: number) => void)|null} */
  #onUpdate = null;

  /** @type {((alpha: number) => void)|null} */
  #onRender = null;

  /**
   * 启动循环
   * @returns {void}
   */
  start() {
    if (this.#rafId !== 0) return;
    this.#lastTime = performance.now();
    this.#tick();
  }

  /**
   * 停止循环
   * @returns {void}
   */
  stop() {
    if (this.#rafId !== 0) {
      cancelAnimationFrame(this.#rafId);
      this.#rafId = 0;
    }
  }

  /**
   * 暂停循环
   * @returns {void}
   */
  pause() {
    this.stop();
  }

  /**
   * 恢复循环
   * @returns {void}
   */
  resume() {
    this.start();
  }

  /**
   * 设置更新回调
   * @param {(dt: number) => void} callback
   */
  setUpdateCallback(callback) {
    this.#onUpdate = callback;
  }

  /**
   * 设置渲染回调
   * @param {(alpha: number) => void} callback
   */
  setRenderCallback(callback) {
    this.#onRender = callback;
  }

  /**
   * 主循环帧
   * @private
   */
  #tick = () => {
    this.#rafId = requestAnimationFrame(this.#tick);
    const now = performance.now();
    let delta = now - this.#lastTime;
    this.#lastTime = now;

    // 防止大跳变（标签页切换）
    if (delta > 250) delta = 250;

    this.#accumulator += delta;

    while (this.#accumulator >= GameLoop.FIXED_DELTA) {
      this.#onUpdate?.(GameLoop.FIXED_DELTA);
      this.#accumulator -= GameLoop.FIXED_DELTA;
    }

    const alpha = this.#accumulator / GameLoop.FIXED_DELTA;
    this.#onRender?.(alpha);
  };
}
```

#### 5. 命名约定

| 类别 | 规则 | 示例 |
|------|------|------|
| 类 | PascalCase | `GameLoop`, `DialogueEngine` |
| 构造函数 | PascalCase | `new EventBus()` |
| 公有方法 | camelCase，动词前缀 | `start()`, `loadAsset()` |
| 私有方法/字段 | `#` 前缀 | `#tick`, `#rafId` |
| 公有方法（无副作用） | 动词 | `getCurrent()`, `isReady()` |
| 布尔方法 | `is/has/can` 前缀 | `isLoaded()`, `hasAsset()` |
| 事件处理 | `on/handle` 前缀 | `onClick()`, `handleKey()` |
| 变量 | camelCase | `currentScene` |
| 常量 | UPPER_SNAKE_CASE | `FIXED_DELTA`, `MAX_FPS` |
| 枚举值 | UPPER_SNAKE_CASE | `GameState.PLAYING` |
| 文件（类） | PascalCase | `GameLoop.js` |
| 文件（其他） | kebab-case | `asset-loader.js` |
| JSON 数据 | kebab-case | `chapter-01.json` |
| 事件名 | `namespace:action` | `dialogue:start` |

#### 6. 错误处理

```javascript
// ✅ 自定义错误类
export class GameError extends Error {
  /**
   * @param {string} message
   * @param {string} source - 出错的模块
   * @param {'fatal'|'recoverable'|'warning'} [level='recoverable']
   */
  constructor(message, source, level = 'recoverable') {
    super(message);
    this.name = 'GameError';
    this.source = source;
    this.level = level;
    this.timestamp = Date.now();
  }
}

// ✅ 使用
try {
  await assetLoader.load(assets);
} catch (err) {
  throw new GameError(`Failed to load assets: ${err.message}`, 'BootScene', 'fatal');
}

// ❌ 吞掉错误
try {
  doSomething();
} catch (e) {
  // 不记录，不抛出
}
```

#### 7. 异步代码

```javascript
// ✅ async/await（首选）
async function loadLevel(id) {
  const data = await fetchLevel(id);
  return data;
}

// ✅ Promise.all 并行
async function preloadBatch(ids) {
  const promises = ids.map(id => loadAsset(id));
  return await Promise.all(promises);
}

// ❌ 回调地狱
loadLevel(id, function(err, data) {
  if (err) return handleErr(err);
  parseData(data, function(err, parsed) {
    if (err) return handleErr(err);
    // ...
  });
});
```

#### 8. JSDoc 注释

所有公开 API 必须有 JSDoc：

```javascript
/**
 * 加载资源
 * @param {AssetDescriptor[]} descriptors 资源描述符列表
 * @param {((progress: number) => void)} [onProgress] 进度回调
 * @returns {Promise<void>} 全部加载完成时 resolve
 * @throws {GameError} 当资源加载失败时
 */
async function loadAssets(descriptors, onProgress) {
  // ...
}
```

---

## 📦 关键 API 接口

### EventBus 接口

```javascript
/**
 * 事件总线
 * @class
 */
export class EventBus {
  /**
   * 订阅事件
   * @template {keyof EventMap} K
   * @param {K} event 事件名
   * @param {(...args: EventMap[K]) => void} listener 监听器
   * @returns {() => void} 取消订阅的函数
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
   * @template {keyof EventMap} K
   * @param {K} event
   * @param {(...args: EventMap[K]) => void} listener
   */
  once(event, listener) {
    const unsubscribe = this.on(event, (...args) => {
      unsubscribe();
      listener(...args);
    });
  }

  /**
   * 取消订阅
   * @template {keyof EventMap} K
   * @param {K} event
   * @param {Function} listener
   */
  off(event, listener) {
    this.#listeners.get(event)?.delete(listener);
  }

  /**
   * 发射事件
   * @template {keyof EventMap} K
   * @param {K} event
   * @param {...EventMap[K]} args
   */
  emit(event, ...args) {
    this.#listeners.get(event)?.forEach(listener => {
      try {
        listener(...args);
      } catch (err) {
        console.error(`EventBus listener error for "${event}":`, err);
      }
    });
  }
}
```

### Game 主类

```javascript
/**
 * 游戏主类
 * @class
 */
export class Game {
  /** @type {HTMLCanvasElement} */
  #canvas;

  /** @type {CanvasAdapter} */
  #canvasAdapter;

  /** @type {EventBus} */
  #eventBus;

  /** @type {AssetLoader} */
  #assetLoader;

  /** @type {SceneManager} */
  #sceneManager;

  /** @type {StateMachine} */
  #stateMachine;

  /** @type {SaveManager} */
  #saveManager;

  /** @type {AudioManager} */
  #audioManager;

  /** @type {GameLoop} */
  #loop;

  /** @type {VariableStore} */
  #variables;

  /**
   * 启动游戏
   * @param {string} canvasId - Canvas 元素 ID
   */
  async start(canvasId) {
    // 1. 初始化 Canvas
    this.#canvas = document.getElementById(canvasId);
    this.#canvasAdapter = new CanvasAdapter(this.#canvas);

    // 2. 初始化核心模块
    this.#eventBus = new EventBus();
    this.#assetLoader = new AssetLoader(this.#eventBus);
    this.#stateMachine = new StateMachine();
    this.#variables = new VariableStore();
    this.#saveManager = new SaveManager(this.#variables, this.#eventBus);
    this.#audioManager = new AudioManager();

    // 3. 初始化场景管理器
    this.#sceneManager = new SceneManager(this);

    // 4. 注册所有场景
    this.#sceneManager.register('boot', new BootScene(this));
    this.#sceneManager.register('menu', new MenuScene(this));
    this.#sceneManager.register('game', new GameScene(this));
    // ... 其他场景

    // 5. 配置状态机
    this.#setupStateMachine();

    // 6. 启动主循环
    this.#loop = new GameLoop();
    this.#loop.setUpdateCallback(dt => this.#update(dt));
    this.#loop.setRenderCallback(alpha => this.#render(alpha));
    this.#loop.start();

    // 7. 进入启动场景
    await this.#sceneManager.switchTo('boot');

    this.#eventBus.emit('game:ready');
  }

  /**
   * 主循环更新
   * @param {number} dt 毫秒
   * @private
   */
  #update(dt) {
    this.#sceneManager.getCurrent()?.onUpdate(dt);
  }

  /**
   * 主循环渲染
   * @param {number} alpha 插值系数
   * @private
   */
  #render(alpha) {
    const ctx = this.#canvasAdapter.getContext();
    this.#canvasAdapter.clear();
    this.#sceneManager.getCurrent()?.onRender(ctx, alpha);
  }

  // 公共访问器
  get eventBus() { return this.#eventBus; }
  get sceneManager() { return this.#sceneManager; }
  get stateMachine() { return this.#stateMachine; }
  get variables() { return this.#variables; }
  get saveManager() { return this.#saveManager; }
  get audioManager() { return this.#audioManager; }
  get assetLoader() { return this.#assetLoader; }
}
```

---

## 🗂️ 数据契约

### 关卡 JSON 格式（levels/level-XX.json）

```json
{
  "id": "level-01",
  "chapter": 1,
  "name": "第一封信",
  "nameEn": "The First Letter",
  "description": "Ghost 收到 Omega 的加密邮件",
  "type": "story",
  "estimatedTime": 600,
  "puzzleDifficulty": 1,

  "scene": {
    "background": "bg-apartment",
    "music": "music-tense",
    "ambient": "sfx-rain"
  },

  "initialVariables": {
    "trust_omega": 0,
    "ch1_emails_read": 0
  },

  "entities": [
    {
      "id": "desk",
      "type": "object",
      "position": { "x": 640, "y": 500 },
      "sprite": "ui-desk",
      "interactive": true,
      "interaction": {
        "type": "click",
        "action": "openEmail"
      }
    },
    {
      "id": "laptop",
      "type": "object",
      "position": { "x": 700, "y": 480 },
      "sprite": "ui-laptop",
      "interactive": true
    },
    {
      "id": "trigger-omega-message",
      "type": "trigger",
      "position": { "x": 0, "y": 0 },
      "trigger": {
        "type": "auto",
        "once": true,
        "delay": 2000
      },
      "action": "showEmail"
    }
  ],

  "puzzles": [
    {
      "id": "caesar-1",
      "type": "cipher-caesar",
      "data": {
        "ciphertext": "NOVZA PU AOL TPKKSL AOLF DHAJO HUK DVUA ZAVW",
        "shift": 7,
        "answer": "GHOST IN THE MIDDLE THEY WATCH AND WONT STOP",
        "hint": "查找所有'A'开头的词，对照字母表",
        "maxAttempts": 5
      },
      "onSolved": "ch1-solved"
    }
  ],

  "dialogueScript": "chapter-01",

  "onComplete": "level-02",

  "achievements": [
    {
      "id": "first-contact",
      "trigger": "chapter-end",
      "condition": "puzzle.caesar-1.solved"
    }
  ]
}
```

### 对话 JSON 格式（src/data/dialogues/chapter-XX.json）

```json
{
  "id": "chapter-01",
  "start": "start",
  "metadata": {
    "chapter": 1,
    "characters": ["ghost", "omega"],
    "estimatedLines": 25
  },
  "nodes": {
    "start": {
      "type": "line",
      "character": "narrator",
      "text": "2087年8月21日 23:47。新东京第七区。",
      "portrait": null,
      "effects": [
        { "type": "fadeIn", "duration": 1000 },
        { "type": "rain", "intensity": 0.8 }
      ],
      "next": "ghost-monitor"
    },
    "ghost-monitor": {
      "type": "line",
      "character": "ghost",
      "text": "……（盯着屏幕）又是垃圾。",
      "portrait": "ghost-neutral",
      "next": "email-arrives"
    },
    "email-arrives": {
      "type": "action",
      "actions": [
        { "type": "playSFX", "id": "sfx-notification" },
        { "type": "emit", "event": "email:new" }
      ],
      "next": "ghost-sees-email"
    },
    "ghost-sees-email": {
      "type": "line",
      "character": "ghost",
      "text": "……'Ω@null.net'？这是什么？",
      "portrait": "ghost-curious",
      "next": "email-decision"
    },
    "email-decision": {
      "type": "choice",
      "prompt": "怎么办？",
      "options": [
        {
          "text": "打开邮件",
          "next": "open-email",
          "effect": [
            { "type": "set", "variable": "ch1_opened_email", "value": true }
          ]
        },
        {
          "text": "删除可疑邮件",
          "next": "delete-email"
        },
        {
          "text": "追踪发件人",
          "next": "trace-email",
          "effect": [
            { "type": "set", "variable": "ch1_suspicious", "value": true }
          ]
        }
      ]
    },
    "open-email": {
      "type": "line",
      "character": "narrator",
      "text": "邮件已加密。主题：//致 SENTINEL 项目唯一幸存者//",
      "portrait": null,
      "next": "ghost-shock"
    },
    "ghost-shock": {
      "type": "line",
      "character": "ghost",
      "text": "SENTINEL……？他们怎么知道的？",
      "portrait": "ghost-shock",
      "effects": [
        { "type": "shake", "intensity": 0.3, "duration": 500 }
      ],
      "next": "trigger-puzzle"
    },
    "trigger-puzzle": {
      "type": "action",
      "actions": [
        { "type": "emit", "event": "puzzle:start", "payload": { "puzzleId": "caesar-1" } }
      ],
      "next": "after-puzzle"
    },
    "after-puzzle": {
      "type": "if",
      "condition": { "variable": "ch1_puzzle_solved" },
      "then": "ghost-reads-message",
      "else": "ghost-stuck"
    },
    "ghost-reads-message": {
      "type": "line",
      "character": "narrator",
      "text": "解密后：\n'我知道你是谁。\n我知道你三年前发现的东西。\n我是 OMEGA。\n我找到了艾娃。\n请回复。\n——Ω'",
      "portrait": null,
      "effects": [
        { "type": "glitch", "duration": 800 }
      ],
      "next": "ghost-reaction"
    },
    "ghost-reaction": {
      "type": "choice",
      "prompt": "你的反应？",
      "options": [
        {
          "text": "回复：'我凭什么相信你？'",
          "next": "reply-skeptical",
          "effect": [
            { "type": "set", "variable": "ch1_reply_style", "value": "skeptical" },
            { "type": "set", "variable": "trust_omega", "value": 10 }
          ]
        },
        {
          "text": "回复：'告诉我你的故事。'",
          "next": "reply-curious",
          "effect": [
            { "type": "set", "variable": "ch1_reply_style", "value": "curious" },
            { "type": "set", "variable": "trust_omega", "value": 30 }
          ]
        },
        {
          "text": "立刻关闭电脑，删除邮件",
          "next": "reply-avoid",
          "effect": [
            { "type": "set", "variable": "ch1_reply_style", "value": "avoid" },
            { "type": "set", "variable": "trust_omega", "value": 0 }
          ]
        }
      ]
    },
    "reply-skeptical": {
      "type": "line",
      "character": "omega",
      "text": "……你好，Ghost。\n你不相信我。我理解。\n但艾娃在等你。",
      "portrait": "omega-idle",
      "effects": [
        { "type": "glitch", "intensity": 0.2 }
      ],
      "next": "chapter-end"
    },
    "reply-curious": {
      "type": "line",
      "character": "omega",
      "text": "……你好，Ghost。\n谢谢你愿意听。\n我是一个不该存在的孩子。",
      "portrait": "omega-idle",
      "next": "chapter-end"
    },
    "reply-avoid": {
      "type": "line",
      "character": "narrator",
      "text": "你删除了邮件。但你睡不着。",
      "next": "chapter-end"
    },
    "delete-email": {
      "type": "line",
      "character": "ghost",
      "text": "……可疑。删了。",
      "portrait": "ghost-neutral",
      "next": "chapter-end"
    },
    "trace-email": {
      "type": "line",
      "character": "narrator",
      "text": "追踪失败。对方用了七层代理。",
      "next": "ghost-think"
    },
    "ghost-think": {
      "type": "line",
      "character": "ghost",
      "text": "……有意思。这不是普通人能做的。",
      "portrait": "ghost-curious",
      "next": "open-email"
    },
    "ghost-stuck": {
      "type": "line",
      "character": "narrator",
      "text": "Ghost 重新审视加密文本……",
      "next": "trigger-puzzle"
    },
    "chapter-end": {
      "type": "action",
      "actions": [
        { "type": "emit", "event": "chapter:end", "payload": { "chapter": 1 } },
        { "type": "autosave" }
      ],
      "next": "end"
    },
    "end": {
      "type": "end"
    }
  }
}
```

### 谜题数据格式（嵌入关卡 JSON 或独立文件）

```json
{
  "caesar-1": {
    "type": "cipher-caesar",
    "title": "神秘邮件",
    "description": "破解加密文本，揭示 Omega 的身份",
    "data": {
      "ciphertext": "NOVZA PU AOL TPKKSL AOLF DHAJO HUK DVUA ZAVW",
      "shift": 7,
      "answer": "GHOST IN THE MIDDLE",
      "caseSensitive": false,
      "ignorePunctuation": true
    },
    "ui": {
      "theme": "terminal",
      "showShift": false,
      "showAlphabet": true,
      "allowHint": true,
      "maxAttempts": 5
    },
    "hints": [
      "这是一段凯撒密码。注意所有'A'开头的词。",
      "尝试移位 7。A→H, B→I, C→J...",
      "解密后是英文。"
    ],
    "onSolve": {
      "variable": "ch1_puzzle_solved",
      "value": true,
      "achievement": "first-decryption",
      "nextScene": "continue"
    }
  }
}
```

---

## 🎨 调色板常量（代码中复用）

```javascript
// src/utils/Color.js
export const PALETTE = Object.freeze({
  // 背景
  BLACK_DEEP:    '#0a0a14',
  PURPLE_DARK:   '#1a0a2e',
  PURPLE_SHADOW: '#2d1b4e',

  // 中性
  GRAY_STEEL:    '#3a3a52',
  GRAY_LIGHT:    '#5a5a72',
  GRAY_SILVER:   '#8a8aa2',

  // 强调
  PINK_NEON:     '#ff2a6d',
  PURPLE_NEON:   '#d300c5',
  CYAN_NEON:     '#05d9e8',
  GREEN_NEON:    '#39ff14',
  YELLOW_WARN:   '#f9f871',
  WHITE:         '#ffffff',
});

export const COLOR_NAMES = Object.freeze({
  '#0a0a14': 'black-deep',
  '#1a0a2e': 'purple-dark',
  // ...
});
```

---

## ⚙️ 构建与开发

### package.json

```json
{
  "name": "omega-protocol",
  "version": "1.0.0",
  "description": "Cyberpunk pixel decryption game",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "jest",
    "test:unit": "jest --selectProjects unit",
    "test:e2e": "playwright test",
    "test:all": "npm run test:unit && npm run test:e2e",
    "test:coverage": "jest --coverage",
    "lint": "eslint src/ tests/",
    "lint:fix": "eslint src/ tests/ --fix",
    "format": "prettier --write src/ tests/",
    "validate:data": "node scripts/validate-data.js",
    "deploy": "npm run build && gh-pages -d dist"
  },
  "devDependencies": {
    "vite": "^5.0.0",
    "eslint": "^8.0.0",
    "prettier": "^3.0.0",
    "jest": "^29.0.0",
    "@playwright/test": "^1.40.0",
    "gh-pages": "^6.0.0"
  },
  "engines": {
    "node": ">=18"
  }
}
```

### vite.config.js

```javascript
import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020',
    minify: 'esbuild',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          engine: ['./src/game/core/Game.js'],
          audio: ['./src/game/audio/AudioManager.js'],
        }
      }
    }
  },
  server: {
    port: 3000,
    open: true
  }
});
```

### .eslintrc.json

```json
{
  "env": {
    "browser": true,
    "es2022": true,
    "jest": true
  },
  "extends": [
    "eslint:recommended"
  ],
  "parserOptions": {
    "ecmaVersion": "latest",
    "sourceType": "module"
  },
  "rules": {
    "no-console": "warn",
    "no-unused-vars": "error",
    "prefer-const": "error",
    "no-var": "error",
    "eqeqeq": "error",
    "curly": "error",
    "no-throw-literal": "error",
    "no-return-await": "off"
  },
  "overrides": [
    {
      "files": ["tests/**/*.js"],
      "rules": {
        "no-console": "off"
      }
    }
  ]
}
```

### .prettierrc

```json
{
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "semi": true,
  "singleQuote": true,
  "trailingComma": "es5",
  "bracketSpacing": true,
  "arrowParens": "always",
  "endOfLine": "lf"
}
```

### jest.config.js

```javascript
export default {
  projects: [
    {
      displayName: 'unit',
      testEnvironment: 'jsdom',
      testMatch: ['<rootDir>/tests/unit/**/*.test.js'],
      collectCoverageFrom: [
        'src/**/*.js',
        '!src/main.js',
        '!src/**/index.js'
      ],
      coverageThreshold: {
        global: {
          branches: 75,
          functions: 80,
          lines: 80,
          statements: 80
        }
      }
    }
  ]
};
```

---

## 🧪 测试示例

### 单元测试示例

```javascript
// tests/unit/dialogue/DialogueEngine.test.js
import { describe, test, expect, beforeEach } from '@jest/globals';
import { DialogueEngine } from '../../../src/game/dialogue/DialogueEngine.js';
import { EventBus } from '../../../src/game/core/EventBus.js';

describe('DialogueEngine', () => {
  let engine;
  let eventBus;
  let variables;

  beforeEach(() => {
    eventBus = new EventBus();
    variables = new Map();
    engine = new DialogueEngine(eventBus, variables);
  });

  test('loads a script', async () => {
    const script = {
      id: 'test-1',
      start: 'a',
      nodes: {
        a: { type: 'line', character: 'ghost', text: 'hello', next: 'end' },
        end: { type: 'end' }
      }
    };

    await engine.load(script);
    expect(engine.isLoaded()).toBe(true);
  });

  test('plays dialogue line', async () => {
    let receivedLine = null;
    eventBus.on('dialogue:line', (line) => { receivedLine = line; });

    const script = {
      id: 'test-1',
      start: 'a',
      nodes: {
        a: { type: 'line', character: 'ghost', text: 'hello', next: 'end' },
        end: { type: 'end' }
      }
    };

    await engine.load(script);
    await engine.start();

    expect(receivedLine).toEqual({
      character: 'ghost',
      text: 'hello',
      portrait: undefined
    });
  });

  test('handles choice branching', async () => {
    const script = {
      id: 'test-1',
      start: 'choice',
      nodes: {
        choice: {
          type: 'choice',
          options: [
            { text: 'A', next: 'path-a' },
            { text: 'B', next: 'path-b' }
          ]
        },
        'path-a': { type: 'line', character: 'ghost', text: 'took a', next: 'end' },
        'path-b': { type: 'line', character: 'ghost', text: 'took b', next: 'end' },
        end: { type: 'end' }
      }
    };

    await engine.load(script);
    await engine.start();

    // 选择 A
    engine.selectChoice(0);
    await new Promise(resolve => setTimeout(resolve, 10));

    expect(variables.get('last_choice')).toBe('a');
  });

  test('respects conditions in conditional nodes', async () => {
    variables.set('flag', true);

    const script = {
      id: 'test-1',
      start: 'cond',
      nodes: {
        cond: {
          type: 'if',
          condition: { variable: 'flag', equals: true },
          then: 'yes',
          else: 'no'
        },
        yes: { type: 'line', character: 'ghost', text: 'yes', next: 'end' },
        no: { type: 'line', character: 'ghost', text: 'no', next: 'end' },
        end: { type: 'end' }
      }
    };

    await engine.load(script);
    await engine.start();

    // 应该走 yes 分支
  });
});
```

---

## 🌐 国际化（i18n）框架

```javascript
// src/utils/I18n.js
export class I18n {
  /** @type {Map<string, string>} */
  #strings = new Map();

  /** @type {string} */
  #locale = 'zh-CN';

  /**
   * 加载语言包
   * @param {string} locale
   * @param {Object} strings
   */
  load(locale, strings) {
    this.#locale = locale;
    this.#strings.clear();
    Object.entries(strings).forEach(([key, value]) => {
      this.#strings.set(key, value);
    });
  }

  /**
   * 获取本地化字符串
   * @param {string} key
   * @param {Object} [vars]
   * @returns {string}
   */
  t(key, vars = {}) {
    let str = this.#strings.get(key) ?? key;
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replace(`{${k}}`, String(v));
    });
    return str;
  }
}
```

**语言包示例**（`src/data/locales/zh-CN.json`）：

```json
{
  "menu.start": "开始游戏",
  "menu.continue": "继续游戏",
  "menu.load": "读取存档",
  "menu.settings": "设置",
  "menu.credits": "制作人员",
  "chapter.01.name": "第一封信",
  "ending.A.name": "真相之门",
  "ending.A.description": "揭露诺瓦克阴谋，但牺牲自由",
  "ui.hint": "提示",
  "ui.submit": "确认",
  "ui.cancel": "取消",
  "achievement.first-decryption.name": "第一次解密",
  "achievement.first-decryption.description": "破解第一段密码"
}
```

---

## 📊 性能预算

| 项目 | 预算 |
|------|------|
| 首屏加载（关键资源） | < 3 秒 |
| 全资源加载 | < 10 秒 |
| 单关切换 | < 1.5 秒 |
| 帧时间 | < 16ms（60 FPS） |
| 内存占用 | < 200MB |
| 包体大小 | < 30MB（含所有素材） |
| 单次存档大小 | < 100KB（压缩后） |

---

## 🔒 安全考虑

### 输入验证

```javascript
// ✅ 所有外部数据（localStorage、URL 参数）必须验证
function loadSaveData(rawString) {
  try {
    const data = JSON.parse(rawString);
    // 验证结构
    if (!data.version || !data.currentChapter) {
      throw new Error('Invalid save structure');
    }
    return data;
  } catch (err) {
    throw new GameError('Failed to load save', 'SaveManager', 'recoverable');
  }
}

// ❌ 信任输入
function loadSaveData(rawString) {
  return JSON.parse(rawString);  // 危险！
}
```

### localStorage 限额

- 单域名 ~5-10MB
- 定期清理旧存档（保留最近 3 个）

---

## 🐛 调试工具

### 调试模式开关

```javascript
// URL 参数：?debug=true
// 在 main.js 中检测
const DEBUG = new URLSearchParams(window.location.search).has('debug');

if (DEBUG) {
  window.__GAME__ = game;  // 暴露到全局
  // 显示 FPS、性能统计
  // 跳过已通关关卡
  // 解锁所有成就
}
```

### 调试快捷键（仅 DEBUG 模式）

| 键 | 功能 |
|----|------|
| `F1` | 切换调试面板 |
| `F2` | 跳到下一关 |
| `F3` | 解锁所有成就 |
| `F4` | 重置存档 |
| `F5` | 重载当前关卡 |
| `F12` | 浏览器 DevTools |

---

> 🔧 技术规范跟随架构文档。如有冲突，以架构文档为准。
> 任何代码风格偏离需更新本文档。
> © 2026 OMEGA PROTOCOL Project
