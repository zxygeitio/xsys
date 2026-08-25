# OMEGA PROTOCOL — 引擎架构设计
## Engine Architecture v1.0

> 本文定义整个游戏引擎的架构骨架、模块边界、数据流、事件系统。
> 所有代码必须按此架构实现，禁止随意跨层调用。

---

## 🏛️ 整体架构

### 分层模型（自底向上）

```
┌──────────────────────────────────────────────────────┐
│  Layer 5: Game Content (关卡、剧情、谜题实例)         │  src/data/
├──────────────────────────────────────────────────────┤
│  Layer 4: Game Systems (对话、谜题、存档、成就)       │  src/game/{dialogue,puzzles,save,achievements,codex}/
├──────────────────────────────────────────────────────┤
│  Layer 3: Scene Management (场景、UI、过渡)           │  src/game/scenes/, src/game/ui/
├──────────────────────────────────────────────────────┤
│  Layer 2: Engine Core (循环、渲染、状态、事件)        │  src/game/core/
├──────────────────────────────────────────────────────┤
│  Layer 1: Platform (Canvas、Web Audio、Storage)       │  src/game/platform/
├──────────────────────────────────────────────────────┤
│  Layer 0: Browser (HTML5 标准 API)                   │  window, document, localStorage
└──────────────────────────────────────────────────────┘
```

**调用规则**：
- 上层可以调用下层
- 下层**禁止**直接调用上层（通过事件回调）
- 同层之间通过**事件总线**通信，不直接引用

---

## 📁 模块总览

```
src/
├── platform/                    # Layer 1：平台适配
│   ├── CanvasAdapter.js        # Canvas + DPR
│   ├── AudioContext.js         # Web Audio API 封装
│   ├── StorageAdapter.js       # localStorage 封装
│   └── InputAdapter.js         # 鼠标 + 键盘 + 触摸
│
├── game/
│   ├── core/                    # Layer 2：引擎核心
│   │   ├── Game.js             # 主类，组合所有模块
│   │   ├── GameLoop.js         # 主循环（rAF + 固定步长）
│   │   ├── Timer.js            # 时间管理
│   │   ├── SceneManager.js     # 场景管理
│   │   ├── StateMachine.js     # 全局状态机
│   │   ├── EventBus.js         # 事件总线（核心通信）
│   │   ├── AssetLoader.js      # 资源加载
│   │   ├── Renderer.js         # 渲染器
│   │   ├── SpriteSheet.js      # 精灵图集
│   │   ├── Animation.js        # 动画系统
│   │   ├── Sprite.js           # 精灵实体
│   │   ├── Camera.js           # 摄像机（2D）
│   │   └── DisplayConfig.js    # 显示配置
│   │
│   ├── scenes/                  # Layer 3：场景
│   │   ├── BaseScene.js        # 场景基类
│   │   ├── BootScene.js        # 启动场景
│   │   ├── MenuScene.js        # 主菜单
│   │   ├── GameScene.js        # 游戏主场景（关卡）
│   │   ├── PauseScene.js       # 暂停叠加层
│   │   ├── DialogueScene.js    # 对话场景
│   │   ├── PuzzleScene.js      # 谜题场景
│   │   └── EndingScene.js      # 结局场景
│   │
│   ├── ui/                      # Layer 3：UI
│   │   ├── UIComponent.js      # UI 基类
│   │   ├── Button.js
│   │   ├── TextInput.js
│   │   ├── DialogBox.js
│   │   ├── Inventory.js
│   │   ├── CodeEntry.js        # 密码输入框
│   │   ├── HexPuzzle.js        # 六边形拼图 UI
│   │   ├── CircuitBoard.js     # 电路板 UI
│   │   └── Toast.js            # 消息提示
│   │
│   ├── dialogue/                # Layer 4：对话系统
│   │   ├── DialogueEngine.js
│   │   ├── DialogueParser.js
│   │   ├── VariableStore.js
│   │   └── BranchResolver.js
│   │
│   ├── puzzles/                 # Layer 4：谜题系统
│   │   ├── PuzzleBase.js       # 基类
│   │   ├── PuzzleManager.js
│   │   ├── CipherPuzzle.js
│   │   ├── LogicPuzzle.js
│   │   ├── VisualPuzzle.js
│   │   ├── NarrativePuzzle.js
│   │   └── implementations/    # 具体谜题实现
│   │       ├── CaesarCipher.js
│   │       ├── Base64Cipher.js
│   │       ├── MorseCode.js
│   │       ├── BinaryCipher.js
│   │       ├── VigenereCipher.js
│   │       ├── NumberSequence.js
│   │       ├── BooleanLogic.js
│   │       ├── CircuitBoard.js
│   │       ├── HexJigsaw.js
│   │       ├── SpotDifference.js
│   │       ├── MirrorFlip.js
│   │       ├── ConnectPath.js
│   │       ├── CodeLogReader.js
│   │       ├── FileCompare.js
│   │       └── TimelineReconstruct.js
│   │
│   ├── save/                    # Layer 4：存档
│   │   ├── SaveManager.js
│   │   └── SaveSlot.js
│   │
│   ├── achievements/            # Layer 4：成就
│   │   ├── AchievementManager.js
│   │   └── AchievementData.js
│   │
│   ├── codex/                   # Layer 4：图鉴
│   │   ├── CodexManager.js
│   │   └── CodexUI.js
│   │
│   └── audio/                   # Layer 4：音频
│       ├── AudioManager.js
│       ├── SynthEngine.js
│       ├── MusicManager.js
│       └── SFXLibrary.js
│
└── data/                        # Layer 5：内容数据
    ├── dialogues/              # 对话脚本
    │   ├── chapter-01.json
    │   ├── chapter-02.json
    │   └── ...
    ├── endings.json            # 结局数据
    ├── characters.json         # 角色元数据
    └── variables.json          # 变量定义
```

---

## 🎯 核心模块设计

### 1. EventBus（事件总线）

**作用**：所有跨层、跨模块通信的唯一通道。

**位置**：`src/game/core/EventBus.js`

```typescript
// 类型定义
interface EventMap {
  // 游戏生命周期
  'game:boot':            [];
  'game:ready':           [];
  'game:pause':           [];
  'game:resume':          [];
  'game:shutdown':        [];

  // 场景
  'scene:change':         [{ from: string; to: string }];
  'scene:loaded':         [string];
  'scene:unloaded':       [string];

  // 对话
  'dialogue:start':       [{ chapterId: string }];
  'dialogue:line':        [{ character: string; text: string; portrait?: string }];
  'dialogue:choice':      [{ options: Choice[] }];
  'dialogue:branch':      [{ branchId: string }];
  'dialogue:end':         [];

  // 谜题
  'puzzle:start':         [{ puzzleId: string; type: PuzzleType }];
  'puzzle:hint':          [{ text: string }];
  'puzzle:solved':        [{ puzzleId: string; timeMs: number }];
  'puzzle:failed':        [{ puzzleId: string; reason: string }];
  'puzzle:abandoned':     [{ puzzleId: string }];

  // 存档
  'save:created':         [{ slot: number }];
  'save:loaded':          [{ slot: number }];
  'save:autosaved':       [];

  // 成就
  'achievement:unlocked': [{ id: string; name: string }];

  // 图鉴
  'codex:discovered':     [{ id: string; category: string }];

  // 音频
  'audio:music:change':   [{ scene: string; mood: string }];
  'audio:sfx:play':       [{ id: string }];

  // 输入
  'input:click':          [{ x: number; y: number }];
  'input:key':            [{ key: string; code: string }];

  // 剧情
  'story:variable':       [{ key: string; value: any }];
  'story:flag':           [{ key: string; value: boolean }];
  'story:chapter:start':  [{ chapter: number }];
  'story:chapter:end':    [{ chapter: number }];
  'story:ending':         [{ endingId: string }];

  // 渲染
  'render:resolution':    [{ width: number; height: number }];
  'render:fps':           [{ fps: number }];

  // 错误
  'error:fatal':          [{ error: Error; source: string }];
}

class EventBus {
  on<K extends keyof EventMap>(event: K, listener: (...args: EventMap[K]) => void): Unsubscribe;
  off<K extends keyof EventMap>(event: K, listener: Function): void;
  emit<K extends keyof EventMap>(event: K, ...args: EventMap[K]): void;
  once<K extends keyof EventMap>(event: K, listener: Function): void;
}
```

**使用规则**：
1. **核心模块**通过 EventBus 通信
2. **UI 组件**可以监听 EventBus，但发出的事件应当明确命名空间
3. **数据层**（src/data/）只暴露 JSON，不参与事件

---

### 2. Game Loop（主循环）

**作用**：驱动整个游戏的心跳。

**位置**：`src/game/core/GameLoop.js`

```typescript
class GameLoop {
  private rafId: number = 0;
  private lastTime: number = 0;
  private accumulator: number = 0;
  private readonly fixedDelta: number = 1000 / 60;  // 60 FPS

  start(): void;
  stop(): void;
  pause(): void;
  resume(): void;

  // 钩子
  onUpdate(dt: number): void;     // 固定步长更新（游戏逻辑）
  onRender(alpha: number): void;  // 可变帧率渲染（插值系数）
  onTick(): void;                 // 每帧调用
}
```

**关键设计**：
- **固定步长更新** + **可变帧率渲染**（Glenn Fiedler 模式）
- 累积器（accumulator）防止帧率波动影响逻辑
- 渲染时使用插值系数 `alpha`（accumulator / fixedDelta）让画面更平滑

**循环流程**：

```
rAF callback:
  ├── 计算真实 deltaTime
  ├── accumulator += deltaTime
  ├── while (accumulator >= fixedDelta) {
  │     update(fixedDelta)
  │     accumulator -= fixedDelta
  │   }
  ├── alpha = accumulator / fixedDelta
  ├── render(alpha)
  └── 输出 FPS
```

---

### 3. Scene Manager（场景管理）

**作用**：管理场景的生命周期、切换、转场。

**位置**：`src/game/core/SceneManager.js`

```typescript
abstract class BaseScene {
  readonly name: string;
  protected game: Game;

  // 生命周期
  abstract onEnter(): void;             // 场景进入时
  abstract onExit(): void;              // 场景退出时
  abstract onPause(): void;             // 被暂停时（如弹窗）
  abstract onResume(): void;            // 恢复时
  abstract onUpdate(dt: number): void;  // 固定更新
  abstract onRender(ctx: CanvasRenderingContext2D, alpha: number): void;

  // 资源管理
  preload(): AssetDescriptor[];         // 预加载资源
  cleanup(): void;                      // 清理资源

  // 输入
  onInput(event: InputEvent): void;
}

class SceneManager {
  private scenes: Map<string, BaseScene>;
  private current: BaseScene | null;
  private stack: BaseScene[];           // 场景栈（用于暂停）

  register(scene: BaseScene): void;
  switchTo(name: string, params?: object): Promise<void>;
  push(name: string, params?: object): Promise<void>;  // 压栈
  pop(): Promise<void>;                                 // 出栈
  getCurrent(): BaseScene | null;

  // 转场效果
  private transition(from: BaseScene, to: BaseScene, effect: TransitionEffect): Promise<void>;
}
```

**场景栈示例**：

```
[MenuScene]
    ↓ 进入游戏
[GameScene]
    ↓ 按 ESC
[PauseScene]  (在 GameScene 上叠加)
    ↓ 恢复
[GameScene]
    ↓ 触发对话
[DialogueScene]  (在 GameScene 上叠加)
    ↓ 对话结束
[GameScene]
    ↓ 触发谜题
[PuzzleScene]  (在 GameScene 上叠加)
```

---

### 4. State Machine（状态机）

**作用**：管理全局游戏状态，避免散乱的 boolean。

**位置**：`src/game/core/StateMachine.js`

```typescript
type GameState =
  | 'BOOT'
  | 'MENU'
  | 'LOADING'
  | 'PLAYING'
  | 'PAUSED'
  | 'CUTSCENE'
  | 'DIALOGUE'
  | 'PUZZLE'
  | 'INVENTORY'
  | 'ENDING'
  | 'CREDITS';

interface StateConfig {
  onEnter?: (prevState: GameState) => void;
  onExit?: (nextState: GameState) => void;
  onUpdate?: (dt: number) => void;
  allowedTransitions?: GameState[];
}

class StateMachine {
  private current: GameState;
  private states: Map<GameState, StateConfig>;

  register(state: GameState, config: StateConfig): void;
  transition(to: GameState, payload?: any): boolean;  // 返回是否成功
  getCurrent(): GameState;
  canTransition(to: GameState): boolean;
}
```

**状态转换图**：

```
BOOT
  ↓ resources loaded
MENU
  ↓ start game
LOADING → PLAYING
            ↓
       ┌────┼────┐
       ↓    ↓    ↓
   DIALOGUE PUZZLE CUTSCENE
       ↓    ↓    ↓
       └────┴────┘
            ↓
         PAUSED (toggle)
            ↓
         PLAYING
            ↓ chapter end
         ENDING
            ↓
         CREDITS
            ↓
          MENU
```

**规则**：
- 同一时刻只能有一个状态
- 转换必须经过合法性检查
- 转换时触发对应 onEnter/onExit

---

### 5. Renderer（渲染器）

**作用**：所有绘制操作的中枢。

**位置**：`src/game/core/Renderer.js`

```typescript
interface RenderCommand {
  type: 'sprite' | 'rect' | 'text' | 'line' | 'pixel' | 'transform';
  layer: number;             // 0-9，分层
  data: any;
}

class Renderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;
  private width: number;      // 逻辑宽度（1280）
  private height: number;     // 逻辑高度（720）
  private scale: number;      // 缩放系数
  private commandQueue: RenderCommand[];

  // 命令队列
  beginFrame(): void;
  endFrame(): void;
  drawSprite(sprite: Sprite, x: number, y: number): void;
  drawRect(x: number, y: number, w: number, h: number, color: string): void;
  drawText(text: string, x: number, y: number, style: TextStyle): void;
  drawLine(x1: number, y1: number, x2: number, y2: number, color: string): void;
  drawPixel(x: number, y: number, color: string): void;
  applyTransform(t: Transform): void;
  resetTransform(): void;

  // 离屏渲染（用于缓存复杂场景）
  createOffscreen(width: number, height: number): OffscreenRenderer;
  drawOffscreen(off: OffscreenRenderer, x: number, y: number): void;

  // 滤镜
  setFilter(filter: CanvasFilter): void;
  applyCRT(): void;            // CRT 扫描线效果
  applyGlitch(intensity: number): void;  // Glitch 故障
  applyVignette(): void;       // 暗角
}
```

**渲染分层**（z-order）：

```
Layer 9: UI 顶层（对话、提示）
Layer 8: UI 中层（菜单、按钮）
Layer 7: UI 底层（HUD、血量等）
Layer 6: 粒子特效（顶层）
Layer 5: 粒子特效（中层）
Layer 4: 前景装饰
Layer 3: 角色/NPC
Layer 2: 玩家
Layer 1: 背景装饰
Layer 0: 背景图
```

---

### 6. Sprite & Animation（精灵与动画）

**精灵图集**：

```typescript
interface SpriteAtlas {
  image: HTMLImageElement;
  frames: {
    [name: string]: {
      x: number;
      y: number;
      w: number;
      h: number;
      anchorX?: number;
      anchorY?: number;
    };
  };
  animations: {
    [name: string]: {
      frames: string[];        // 引用的 frame 名
      fps: number;
      loop: boolean;
    };
  };
}

class Sprite {
  private atlas: SpriteAtlas;
  private currentAnim: string;
  private frameIndex: number;
  private frameTime: number;

  setAnimation(name: string): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, alpha?: number): void;
  getCurrentFrame(): Frame;
}
```

**动画状态机**（每个 Sprite 内部）：

```
IDLE
  ↓ play('walk')
WALK
  ↓ play('attack')
ATTACK
  ↓ anim complete
IDLE
  ↓ interrupt
HURT (priority high)
  ↓ anim complete
IDLE
```

---

### 7. Asset Loader（资源加载）

```typescript
type AssetType = 'image' | 'json' | 'audio' | 'font';

interface AssetDescriptor {
  id: string;
  type: AssetType;
  src: string;
  size?: number;
  atlas?: string;          // 如果是图集，引用图集 json
}

class AssetLoader {
  private loaded: Map<string, any>;
  private progress: number;

  load(descriptors: AssetDescriptor[]): Promise<void>;
  loadBatch(batch: AssetDescriptor[]): Promise<{ progress: number }>;
  get<T>(id: string): T;
  has(id: string): boolean;
  unload(id: string): void;
  unloadAll(): void;
  onProgress(callback: (progress: number) => void): void;
}
```

**加载策略**：

```
启动 (BOOT)
  ↓
预加载核心 (~5MB)
  - 所有 UI 元素
  - Ghost 主角全套精灵
  - Omega 屏幕形态
  - 主菜单音乐
  ↓ 进入主菜单
MENU
  ↓ 玩家点击"开始"
预加载第 1 关
  - 第 1 关背景
  - 第 1 关对话头像
  - 第 1 关音乐
  ↓
进入 PLAYING
  ↓
边玩边预加载下一关
  ↓
章节结束时清理未使用资源
```

---

## 🔄 数据流

### 启动流程

```
DOMContentLoaded
  ↓
new Game()
  ↓
Game.init()
  ├── 创建 Canvas
  ├── 初始化 EventBus
  ├── 初始化 Storage
  ├── 初始化 Audio
  ├── 注册场景（所有场景的 class）
  ├── 启动 GameLoop
  └── 切换到 BootScene
        ↓
      BootScene.onEnter()
        ├── AssetLoader.loadBatch(criticalAssets)
        ├── 监听 progress 显示加载条
        ├── 完成 → 切换到 MenuScene
        └── 失败 → 错误界面
```

### 单帧执行流（PLAYING 状态）

```
GameLoop.update(dt)
  ├── StateMachine.onUpdate(dt)
  ├── SceneManager.getCurrent().onUpdate(dt)
  │     ├── 处理输入（玩家移动、点击）
  │     ├── 更新角色位置
  │     ├── 更新动画帧
  │     ├── 检查触发器（碰撞、区域）
  │     │     ├── 进入区域 → 触发 DialogueScene
  │     │     ├── 点击物体 → 触发 PuzzleScene
  │     │     └── 事件 → emit EventBus
  │     └── 处理事件订阅
  └── GameLoop.render(alpha)
        └── SceneManager.getCurrent().onRender(ctx, alpha)
              ├── Renderer.drawSprite(bg)
              ├── Renderer.drawSprite(player)
              ├── Renderer.drawSprite(npcs)
              ├── Renderer.drawSprite(fx)
              └── Renderer.drawSprite(ui)
```

### 对话流程

```
触发对话（玩家走近 NPC / 点击物品 / 剧情节点）
  ↓
emit('dialogue:start', { chapterId })
  ↓
GameScene 检测事件 → push DialogueScene
  ↓
DialogueScene.onEnter()
  ├── DialogueEngine.loadScript('chapter-01.json')
  ├── 显示 DialogBox + Character Portrait
  └── 开始打字机效果
  ↓
玩家点击 / 按空格
  ├── 加速：完成当前句
  └── 继续：下一句
  ↓
遇到 ChoiceNode（分支选择）
  ├── 显示选项列表
  ├── 玩家选择
  ├── emit('dialogue:branch', { branchId })
  └── VariableStore.set('chose_trust', true)
  ↓
继续播放
  ↓
DialogueScript.end()
  ↓
emit('dialogue:end')
  ↓
DialogueScene.onExit() → pop 返回 GameScene
```

### 谜题流程

```
触发谜题（剧情节点 / 物品交互）
  ↓
emit('puzzle:start', { puzzleId, type })
  ↓
GameScene.push PuzzleScene
  ↓
PuzzleScene.onEnter()
  ├── 实例化具体谜题（CipherCaesar / HexJigsaw / etc）
  ├── 加载谜题数据（从 levels/level-XX.json）
  ├── 显示 UI
  └── 启动计时器（限时关卡）
  ↓
玩家操作
  ├── 输入答案 → 验证
  ├── 请求提示 → emit('puzzle:hint')
  └── 放弃 → emit('puzzle:abandoned')
  ↓
正确答案
  ├── emit('puzzle:solved', { timeMs })
  ├── 触发成就检查
  ├── 标记存档点
  └── pop 返回 GameScene
  ↓
错误答案
  ├── 显示错误反馈（屏幕闪红）
  ├── 尝试次数 -1
  ├── 0 次后 → emit('puzzle:failed')
  └── 可选：触发剧情分支（被发现、被嘲笑）
```

---

## 🎭 数据模型

### 游戏存档（Save Data）

```typescript
interface SaveData {
  version: string;                  // "1.0.0"
  timestamp: number;
  playTime: number;                 // 总游玩毫秒数
  currentChapter: number;           // 1-21
  currentScene: string;             // 场景标识
  playerPosition: { x: number; y: number };

  // 剧情变量
  variables: Record<string, any>;   // 例如 { trust_omega: 50, exposed: false }

  // 成就
  achievements: string[];           // 解锁的成就 ID

  // 图鉴
  codex: {
    characters: string[];
    documents: string[];
    puzzles: string[];
    lore: string[];
  };

  // 谜题进度
  puzzlesSolved: string[];
  hintsUsed: Record<string, number>;

  // 结局追踪
  endingsUnlocked: string[];

  // 偏好
  settings: {
    musicVolume: number;            // 0-1
    sfxVolume: number;
    textSpeed: number;              // 0-1
    fullscreen: boolean;
  };
}
```

### 关卡数据（Level Data）

```typescript
interface LevelData {
  id: string;                       // "level-01"
  chapter: number;
  name: string;
  type: 'story' | 'puzzle' | 'cutscene';

  // 场景配置
  scene: {
    background: string;             // asset id
    music: string;                  // asset id
    ambient?: string;               // 环境音
  };

  // 实体
  entities: Array<{
    id: string;
    type: 'npc' | 'object' | 'trigger';
    position: { x: number; y: number };
    sprite?: string;
    dialogue?: string;
    puzzle?: string;
    trigger?: {
      type: 'collision' | 'click' | 'auto';
      once?: boolean;
    };
  }>;

  // 谜题（可多个）
  puzzles: Array<{
    id: string;
    type: PuzzleType;
    data: PuzzleData;
    onSolved?: string;              // 解锁的剧情分支 ID
  }>;

  // 对话
  dialogueScript?: string;          // dialogues/chapter-01.json
  onComplete?: string;              // 下一关卡 ID
}
```

### 对话脚本（Dialogue Script）

```typescript
interface DialogueScript {
  id: string;
  start: string;                    // 起始节点 ID
  nodes: Record<string, DialogueNode>;
}

type DialogueNode =
  | DialogueLine
  | DialogueChoice
  | DialogueAction
  | DialogueConditional
  | DialogueJump;

interface DialogueLine {
  type: 'line';
  character: string;                // 'ghost' | 'omega' | 'echo'
  text: string;
  portrait?: string;                // portrait asset id
  voice?: string;                   // 语音
  effects?: Array<{ type: 'glitch' | 'shake' | 'flash'; intensity?: number }>;
  next: string;                     // 下一节点 ID
}

interface DialogueChoice {
  type: 'choice';
  prompt?: string;
  options: Array<{
    text: string;
    next: string;
    condition?: { variable: string; equals?: any; gt?: number; lt?: number };
    effect?: { type: 'set'; variable: string; value: any }[];
  }>;
}

interface DialogueAction {
  type: 'action';
  actions: Array<
    | { type: 'set'; variable: string; value: any }
    | { type: 'emit'; event: string; payload?: any }
    | { type: 'playSFX'; id: string }
    | { type: 'changeMusic'; mood: string }
  >;
  next: string;
}

interface DialogueConditional {
  type: 'if';
  condition: { variable: string; equals?: any };
  then: string;
  else: string;
}

interface DialogueJump {
  type: 'jump';
  target: string;
}
```

---

## 🧩 模块依赖图

```
                          ┌─────────────┐
                          │   Game.js   │
                          │  (主类)     │
                          └──────┬──────┘
                                 │
        ┌────────────────────────┼────────────────────────┐
        ↓                        ↓                        ↓
   ┌─────────┐           ┌─────────────┐          ┌─────────────┐
   │EventBus │←─────────→│SceneManager │←────────→│StateMachine │
   └─────────┘           └──────┬──────┘          └──────┬──────┘
        ↑                       ↓                         ↓
        │                  ┌─────────┐               ┌──────────┐
        │                  │ Scenes  │               │  Game    │
        │                  └────┬────┘               │  States  │
        │                       ↓                    └──────────┘
        │         ┌─────────────┬──────────────┐
        │         ↓             ↓              ↓
        │    ┌─────────┐  ┌─────────┐    ┌─────────┐
        │    │Dialogue │  │ Puzzles │    │   UI    │
        │    └────┬────┘  └────┬────┘    └────┬────┘
        │         ↓             ↓              ↓
        │    ┌─────────────────────────────────────┐
        │    │     VariableStore + SaveManager     │
        │    └─────────────────────────────────────┘
        │                       ↓
        │              ┌─────────────────┐
        │              │ AchievementMgr  │
        │              │   + CodexMgr    │
        │              └─────────────────┘
        │
        └───────── 监听所有事件
```

---

## 🔌 输入系统

### 输入抽象

```typescript
interface InputEvent {
  type: 'click' | 'keydown' | 'keyup' | 'mousemove' | 'touch';
  // 鼠标/触摸
  x?: number; y?: number;          // 逻辑坐标（已缩放）
  button?: number;
  // 键盘
  key?: string;                    // 'a', 'Enter', 'Escape'
  code?: string;                   // 'KeyA', 'Enter'
  ctrl?: boolean; shift?: boolean; alt?: boolean;
}

class InputManager {
  private canvas: HTMLCanvasElement;
  private scale: number;

  attach(canvas: HTMLCanvasElement): void;
  detach(): void;
  onEvent(callback: (e: InputEvent) => void): void;

  // 坐标转换
  screenToLogical(x: number, y: number): { x: number; y: number };
}
```

### 快捷键映射

| 键位 | 功能 |
|------|------|
| `Space` / `Enter` | 继续对话 / 确认 |
| `Escape` | 暂停 / 退出 |
| `↑↓←→` / `WASD` | 玩家移动 |
| `Tab` | 打开图鉴 |
| `M` | 打开地图 |
| `I` | 打开存档 |
| `H` | 请求提示（谜题中） |
| `1-9` | 选项快捷键（对话） |

---

## 🎬 转场系统

### 转场效果列表

```typescript
type TransitionEffect =
  | 'fade'           // 淡入淡出
  | 'wipe-left'      // 左擦除
  | 'wipe-right'
  | 'wipe-up'
  | 'wipe-down'
  | 'glitch'         // 故障切换
  | 'pixelate'       // 像素化
  | 'scanline'       // 扫描线
  | 'data-stream'    // 数据流
  | 'iris'           // 圈出圈入
  | 'none';          // 无（默认）
```

### 默认时长

- 场景切换：800ms
- 暂停叠层：300ms
- 对话开始/结束：200ms

---

## 🛡️ 错误处理

### 错误分类

```typescript
type ErrorLevel = 'fatal' | 'recoverable' | 'warning';

interface GameError {
  level: ErrorLevel;
  source: string;                   // 模块名
  message: string;
  stack?: string;
  recoverable: boolean;
  userMessage?: string;             // 面向用户的消息
}
```

### 错误处理策略

| 场景 | 级别 | 处理 |
|------|------|------|
| 资源加载失败 | fatal | 显示错误页，提供重试 |
| 存档损坏 | recoverable | 备份损坏存档，重置 |
| 谜题逻辑错误 | warning | 记录，重置谜题 |
| 音频加载失败 | warning | 静音继续 |
| 网络超时 | warning | 重试 3 次，失败后跳过 |

---

## 📊 性能优化策略

### 渲染优化

1. **离屏 Canvas 缓存**：复杂背景预渲染一次
2. **精灵批渲染**：相同图集的精灵合并绘制
3. **脏矩形**：只重绘变化区域（菜单场景）
4. **像素精度**：避免浮点数，使用整数坐标
5. **DPR 适配**：高分屏渲染两倍再缩放

### 内存管理

1. **资源懒加载**：未访问的关卡资源按需加载
2. **场景卸载**：退出场景时调用 cleanup()
3. **存档压缩**：JSON → LZString 压缩后存储
4. **音频复用**：相同音效共享 AudioBuffer

### 帧率保证

- 60 FPS 目标
- 最低 30 FPS
- 帧时间超 32ms 时触发降级（减少粒子数）

---

## 🧪 测试策略

### 测试金字塔

```
        ┌───────────────┐
        │   E2E Tests   │  ← Playwright 关键流程
        └───────┬───────┘
       ┌────────┴────────┐
       │ Integration    │  ← 模块交互
       └────────┬────────┘
    ┌───────────┴───────────┐
    │     Unit Tests        │  ← Jest，单一模块
    └───────────────────────┘
```

### 关键测试场景

- 状态机转换合法性
- 对话脚本解析与分支
- 谜题验证逻辑
- 存档序列化/反序列化
- 成就触发条件
- 事件总线通信

---

## 📝 命名约定

| 类型 | 规则 | 示例 |
|------|------|------|
| 类名 | PascalCase | `GameLoop`, `DialogueEngine` |
| 方法名 | camelCase，动词前缀 | `start()`, `loadAsset()` |
| 私有方法 | `_` 前缀 | `_render()` |
| 变量 | camelCase | `currentScene` |
| 常量 | UPPER_SNAKE_CASE | `FIXED_DELTA`, `MAX_FPS` |
| 文件名 | kebab-case | `game-loop.js` |
| 类文件 | PascalCase | `GameLoop.js` |
| 数据文件 | kebab-case | `chapter-01.json` |
| 事件名 | `namespace:action` | `dialogue:start` |

---

## 📚 进一步阅读

- `docs/technical-spec.md` — 详细 API 与数据契约
- `docs/puzzle-system.md` — 谜题系统细节
- `docs/dialogue-system.md` — 对话系统细节
- `docs/save-achievement.md` — 存档与成就细节
- `docs/audio-system.md` — 音频系统细节

---

> 🏛️ 本架构为高层蓝图，实现时所有模块必须严格遵循。
> 任何架构偏离需先更新本文档。
> © 2026 OMEGA PROTOCOL Project
