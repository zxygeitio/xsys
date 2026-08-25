# OMEGA PROTOCOL — 对话系统设计
## Dialogue System Design v1.0

> 对话是游戏的灵魂。本文定义对话脚本格式、解析引擎、分支系统、变量系统。

---

## 🎭 设计原则

### 1. 角色声音一致
每个角色都有**独特的对话风格**（详见 character-design.md），任何对话必须符合角色性格。

### 2. 简洁有力
- 平均对话长度 ≤ 30 字（中文）/ 15 词（英文）
- 重要台词例外（觉醒、独白）

### 3. 分支有意义
- 每个选择都**真的影响**剧情（不只是文字不同）
- 没有"正确答案"，只有"你的答案"

### 4. 多层叙事
- 表面对话（说出来的）
- 内心独白（旁白）
- 行动暗示（情绪变化通过头像变化）

---

## 📦 脚本格式（DSL）

### 顶层结构

```json
{
  "id": "chapter-XX",
  "version": "1.0.0",
  "metadata": {
    "chapter": 1,
    "scene": "apartment",
    "characters": ["ghost", "omega"],
    "estimatedLines": 30,
    "estimatedMinutes": 8
  },
  "variables": {
    "chapter_init": [
      { "key": "trust_omega", "value": 0 },
      { "key": "ch1_reply_style", "value": null }
    ]
  },
  "start": "scene_open",
  "nodes": {
    /* 节点定义 */
  }
}
```

### 节点类型

#### 1. `line` — 普通对话行

```json
{
  "type": "line",
  "character": "ghost",
  "text": "……（盯着屏幕）又是垃圾。",
  "portrait": "ghost-neutral",
  "effects": [
    { "type": "fadeIn", "duration": 800 },
    { "type": "sfx", "id": "sfx-keyboard" }
  ],
  "next": "next_node_id"
}
```

**字段说明**：
- `character`: 'ghost' | 'omega' | 'echo' | 'cipher' | 'sentinel' | 'narrator'
- `text`: 字符串，可包含 `\n` 换行（用于多行文本）
- `portrait`: 头像资源 ID（可选，未指定则保持上一个）
- `effects`: 视觉/音效效果数组（可选）
- `next`: 下一节点 ID

#### 2. `choice` — 分支选择

```json
{
  "type": "choice",
  "prompt": "怎么办？",
  "options": [
    {
      "id": "open",
      "text": "打开邮件",
      "description": "看看是什么",
      "next": "open-email",
      "condition": null,
      "effects": [
        { "type": "set", "variable": "ch1_opened_email", "value": true },
        { "type": "incr", "variable": "trust_omega", "value": 10 }
      ],
      "available": true
    },
    {
      "id": "delete",
      "text": "删除可疑邮件",
      "description": "直接删掉",
      "next": "delete-email",
      "effects": [
        { "type": "set", "variable": "ch1_opened_email", "value": false }
      ],
      "available": true
    },
    {
      "id": "trace",
      "text": "追踪发件人",
      "description": "需要 30 秒（不消耗时间）",
      "next": "trace-email",
      "condition": { "variable": "skill_tracing", "gte": 1 },
      "available": true,
      "hidden": false
    }
  ]
}
```

**字段说明**：
- `prompt`: 选择提示文本（可选）
- `options`: 选项数组（2-4 个）
  - `id`: 选项标识符
  - `text`: 显示文本
  - `description`: 详细描述（悬浮提示）
  - `next`: 选择后跳转的节点 ID
  - `condition`: 显示条件（变量值匹配才显示，可选）
  - `effects`: 触发时执行的副作用
  - `available`: 是否可选（false = 灰色禁用）
  - `hidden`: 是否在 UI 中隐藏（但可通过 console 触发）

#### 3. `action` — 副作用节点

```json
{
  "type": "action",
  "actions": [
    { "type": "set", "variable": "ch1_email_read", "value": true },
    { "type": "incr", "variable": "trust_omega", "value": 5 },
    { "type": "emit", "event": "puzzle:start", "payload": { "puzzleId": "caesar-1" } },
    { "type": "playSFX", "id": "sfx-glitch" },
    { "type": "playMusic", "mood": "tense" },
    { "type": "save", "slot": "auto" },
    { "type": "achievement", "id": "first-contact" },
    { "type": "codex", "id": "doc-email-001", "category": "documents" }
  ],
  "next": "next_node_id"
}
```

**支持的 action 类型**：

| 类型 | 参数 | 说明 |
|------|------|------|
| `set` | variable, value | 设置变量 |
| `incr` | variable, value | 数值增加 |
| `decr` | variable, value | 数值减少 |
| `toggle` | variable | 切换布尔 |
| `emit` | event, payload | 触发事件总线 |
| `playSFX` | id | 播放音效 |
| `playMusic` | mood | 切换音乐情绪 |
| `save` | slot | 保存（auto/manual/slotN） |
| `achievement` | id | 解锁成就 |
| `codex` | id, category | 收录图鉴 |
| `wait` | ms | 等待 |
| `jump` | target | 直接跳转（不显示文本） |

#### 4. `conditional` — 条件分支

```json
{
  "type": "if",
  "condition": { "variable": "trust_omega", "gte": 50 },
  "then": "high-trust-path",
  "else": "low-trust-path"
}
```

**条件表达式语法**：

```typescript
type Condition =
  | { variable: string; equals?: any; neq?: any; gt?: number; gte?: number; lt?: number; lte?: number }
  | { all: Condition[] }      // AND
  | { any: Condition[] }      // OR
  | { not: Condition }        // NOT
  | { flag: string }          // 布尔标志
  | { hasAchievement: string };
```

**示例**：
```json
{
  "type": "if",
  "condition": {
    "all": [
      { "variable": "trust_omega", "gte": 30 },
      { "flag": "ch1_email_opened" }
    ]
  },
  "then": "warm-greeting",
  "else": "cold-greeting"
}
```

#### 5. `jump` — 直接跳转

```json
{
  "type": "jump",
  "target": "scene_intro"
}
```

#### 6. `end` — 结束节点

```json
{
  "type": "end",
  "result": "chapter-complete"
}
```

---

## 🧠 引擎实现

### VariableStore

```javascript
/**
 * 变量存储
 * @class
 */
export class VariableStore {
  /** @type {Map<string, any>} */
  #variables = new Map();

  /** @type {Set<string>} */
  #flags = new Set();

  /** @type {EventBus} */
  #eventBus;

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
    this.#eventBus.emit('story:variable', { key, oldValue: old, newValue: value });
  }

  /**
   * 获取变量
   * @param {string} key
   * @param {any} [defaultValue]
   * @returns {any}
   */
  get(key, defaultValue = null) {
    return this.#variables.has(key) ? this.#variables.get(key) : defaultValue;
  }

  /**
   * 增加数值
   * @param {string} key
   * @param {number} value
   */
  incr(key, value = 1) {
    this.set(key, (this.get(key) || 0) + value);
  }

  /**
   * 减少数值
   */
  decr(key, value = 1) {
    this.set(key, (this.get(key) || 0) - value);
  }

  /**
   * 设置布尔标志
   * @param {string} flag
   * @param {boolean} value
   */
  setFlag(flag, value = true) {
    if (value) {
      this.#flags.add(flag);
      this.#eventBus.emit('story:flag', { key: flag, value: true });
    } else {
      this.#flags.delete(flag);
      this.#eventBus.emit('story:flag', { key: flag, value: false });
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
   * 序列化
   * @returns {Object}
   */
  serialize() {
    return {
      variables: Object.fromEntries(this.#variables),
      flags: Array.from(this.#flags)
    };
  }

  /**
   * 反序列化
   * @param {Object} data
   */
  deserialize(data) {
    this.#variables = new Map(Object.entries(data.variables || {}));
    this.#flags = new Set(data.flags || []);
  }

  /**
   * 评估条件
   * @param {Condition} condition
   * @returns {boolean}
   */
  evaluate(condition) {
    if (condition.variable) {
      const value = this.get(condition.variable);
      if ('equals' in condition) return value === condition.equals;
      if ('neq' in condition) return value !== condition.neq;
      if ('gt' in condition) return value > condition.gt;
      if ('gte' in condition) return value >= condition.gte;
      if ('lt' in condition) return value < condition.lt;
      if ('lte' in condition) return value <= condition.lte;
      return false;
    }
    if (condition.flag) return this.hasFlag(condition.flag);
    if (condition.all) return condition.all.every(c => this.evaluate(c));
    if (condition.any) return condition.any.some(c => this.evaluate(c));
    if (condition.not) return !this.evaluate(condition.not);
    if (condition.hasAchievement) {
      // 与 AchievementManager 集成
      return this.#eventBus.request ? this.#eventBus.request('achievement:has', condition.hasAchievement) : false;
    }
    return false;
  }
}
```

### DialogueParser

```javascript
/**
 * 对话脚本解析器
 * @class
 */
export class DialogueParser {
  /**
   * 解析脚本
   * @param {Object} script
   * @returns {Object} 验证后的脚本
   * @throws {Error} 脚本格式错误
   */
  static parse(script) {
    this.#validateStructure(script);
    this.#validateNodes(script);
    this.#validateReachability(script);
    return script;
  }

  static #validateStructure(script) {
    if (!script.id) throw new Error('Missing script.id');
    if (!script.start) throw new Error('Missing script.start');
    if (!script.nodes) throw new Error('Missing script.nodes');
    if (!script.nodes[script.start]) {
      throw new Error(`Start node not found: ${script.start}`);
    }
  }

  static #validateNodes(script) {
    for (const [id, node] of Object.entries(script.nodes)) {
      this.#validateNode(id, node);

      // 检查 next 引用
      if (node.next && !script.nodes[node.next]) {
        throw new Error(`Node "${id}" references missing node: ${node.next}`);
      }
    }
  }

  static #validateNode(id, node) {
    if (!node.type) throw new Error(`Node "${id}" missing type`);

    switch (node.type) {
      case 'line':
        if (!node.character || !node.text) {
          throw new Error(`Line node "${id}" missing character or text`);
        }
        break;
      case 'choice':
        if (!node.options || node.options.length < 2) {
          throw new Error(`Choice node "${id}" needs at least 2 options`);
        }
        break;
      case 'action':
        if (!node.actions) {
          throw new Error(`Action node "${id}" missing actions`);
        }
        break;
      case 'if':
        if (!node.condition || !node.then || !node.else) {
          throw new Error(`If node "${id}" missing condition/then/else`);
        }
        break;
      case 'jump':
        if (!node.target) throw new Error(`Jump node "${id}" missing target`);
        break;
      case 'end':
        // OK
        break;
      default:
        throw new Error(`Unknown node type "${node.type}" at "${id}"`);
    }
  }

  static #validateReachability(script) {
    // 确保所有节点都能从 start 到达
    const visited = new Set();
    const stack = [script.start];

    while (stack.length > 0) {
      const current = stack.pop();
      if (visited.has(current)) continue;
      visited.add(current);

      const node = script.nodes[current];
      if (node.next) stack.push(node.next);
      if (node.then) stack.push(node.then);
      if (node.else) stack.push(node.else);
      if (node.target) stack.push(node.target);
      if (node.options) {
        node.options.forEach(opt => opt.next && stack.push(opt.next));
      }
    }

    const unreachable = Object.keys(script.nodes).filter(id => !visited.has(id));
    if (unreachable.length > 0) {
      console.warn(`Unreachable nodes in script ${script.id}:`, unreachable);
    }
  }
}
```

### DialogueEngine

```javascript
/**
 * 对话引擎
 * @class
 */
export class DialogueEngine {
  /** @type {Object|null} 当前脚本 */
  #script = null;

  /** @type {string|null} 当前节点 ID */
  #currentNodeId = null;

  /** @type {string|null} 当前对话角色 */
  #currentCharacter = null;

  /** @type {string|null} 当前头像 */
  #currentPortrait = null;

  /** @type {boolean} 是否在打字机效果中 */
  #isTyping = false;

  /** @type {boolean} 是否等待选择 */
  #waitingForChoice = false;

  /** @type {boolean} 是否已结束 */
  #isEnded = false;

  /** @type {number} 开始时间 */
  #startTime = 0;

  /** @type {VariableStore} */
  #variables;

  /** @type {EventBus} */
  #eventBus;

  /** @type {DialogueUI} */
  #ui;

  constructor(eventBus, variables, ui) {
    this.#eventBus = eventBus;
    this.#variables = variables;
    this.#ui = ui;
  }

  /**
   * 加载脚本
   * @param {Object} script
   */
  async load(script) {
    this.#script = DialogueParser.parse(script);
  }

  /**
   * 开始对话
   */
  async start() {
    if (!this.#script) throw new GameError('No script loaded', 'DialogueEngine');

    this.#currentNodeId = this.#script.start;
    this.#isEnded = false;
    this.#startTime = Date.now();

    this.#eventBus.emit('dialogue:start', { chapterId: this.#script.id });
    await this.#executeCurrentNode();
  }

  /**
   * 继续到下一句（玩家点击/按空格）
   */
  async continue() {
    if (this.#isEnded) return;
    if (this.#waitingForChoice) return;  // 选择中，忽略
    if (this.#isTyping) {
      // 跳过打字机效果，直接显示完整文本
      this.#ui.completeCurrentLine();
      this.#isTyping = false;
      return;
    }

    await this.#advance();
  }

  /**
   * 选择选项
   * @param {number} optionIndex
   */
  async selectChoice(optionIndex) {
    if (!this.#waitingForChoice) return;

    const node = this.#script.nodes[this.#currentNodeId];
    const option = node.options[optionIndex];
    if (!option) return;

    // 检查选项是否可选
    if (option.condition && !this.#variables.evaluate(option.condition)) {
      return;
    }
    if (option.available === false) return;

    // 执行 effects
    if (option.effects) {
      await this.#executeActions(option.effects);
    }

    this.#waitingForChoice = false;
    this.#ui.hideChoices();

    this.#eventBus.emit('dialogue:choice-made', {
      optionId: option.id,
      optionIndex,
      text: option.text
    });

    this.#currentNodeId = option.next;
    await this.#executeCurrentNode();
  }

  /**
   * 执行当前节点
   * @private
   */
  async #executeCurrentNode() {
    const node = this.#script.nodes[this.#currentNodeId];
    if (!node) {
      throw new GameError(`Node not found: ${this.#currentNodeId}`, 'DialogueEngine');
    }

    switch (node.type) {
      case 'line':
        await this.#executeLine(node);
        break;
      case 'choice':
        await this.#executeChoice(node);
        break;
      case 'action':
        await this.#executeActions(node.actions);
        await this.#advanceTo(node.next);
        break;
      case 'if':
        await this.#executeConditional(node);
        break;
      case 'jump':
        this.#currentNodeId = node.target;
        await this.#executeCurrentNode();
        break;
      case 'end':
        this.#end();
        break;
    }
  }

  /**
   * 执行对话行
   * @private
   */
  async #executeLine(node) {
    this.#currentCharacter = node.character;
    this.#currentPortrait = node.portrait ?? this.#currentPortrait;

    // 应用效果
    if (node.effects) {
      await this.#executeEffects(node.effects);
    }

    // 触发事件
    this.#eventBus.emit('dialogue:line', {
      character: node.character,
      text: node.text,
      portrait: this.#currentPortrait
    });

    // 显示 UI（带打字机效果）
    this.#isTyping = true;
    await this.#ui.showLine(node.character, node.text, this.#currentPortrait);
    this.#isTyping = false;
  }

  /**
   * 执行选择节点
   * @private
   */
  async #executeChoice(node) {
    // 过滤可见选项
    const visibleOptions = node.options.filter(opt => {
      if (opt.condition && !this.#variables.evaluate(opt.condition)) return false;
      if (opt.hidden) return false;
      return true;
    });

    // 触发事件
    this.#eventBus.emit('dialogue:choice', {
      prompt: node.prompt,
      options: visibleOptions.map((opt, i) => ({
        index: i,
        id: opt.id,
        text: opt.text,
        description: opt.description,
        available: opt.available !== false
      }))
    });

    // 显示 UI
    this.#waitingForChoice = true;
    await this.#ui.showChoices(node.prompt, visibleOptions);
  }

  /**
   * 执行条件节点
   * @private
   */
  async #executeConditional(node) {
    const result = this.#variables.evaluate(node.condition);
    this.#currentNodeId = result ? node.then : node.else;
    await this.#executeCurrentNode();
  }

  /**
   * 执行动作数组
   * @private
   */
  async #executeActions(actions) {
    for (const action of actions) {
      await this.#executeAction(action);
    }
  }

  async #executeAction(action) {
    switch (action.type) {
      case 'set':
        this.#variables.set(action.variable, action.value);
        break;
      case 'incr':
        this.#variables.incr(action.variable, action.value);
        break;
      case 'decr':
        this.#variables.decr(action.variable, action.value);
        break;
      case 'toggle':
        this.#variables.setFlag(action.variable, !this.#variables.hasFlag(action.variable));
        break;
      case 'emit':
        this.#eventBus.emit(action.event, action.payload);
        break;
      case 'playSFX':
        this.#eventBus.emit('audio:sfx:play', { id: action.id });
        break;
      case 'playMusic':
        this.#eventBus.emit('audio:music:change', { mood: action.mood });
        break;
      case 'save':
        this.#eventBus.emit('save:autosaved', { slot: action.slot });
        break;
      case 'achievement':
        this.#eventBus.emit('achievement:unlock', { id: action.id });
        break;
      case 'codex':
        this.#eventBus.emit('codex:discovered', {
          id: action.id,
          category: action.category
        });
        break;
      case 'wait':
        await new Promise(resolve => setTimeout(resolve, action.ms));
        break;
      case 'jump':
        this.#currentNodeId = action.target;
        break;
    }
  }

  /**
   * 推进到下一节点
   * @private
   */
  async #advance() {
    const node = this.#script.nodes[this.#currentNodeId];
    if (node.next) {
      this.#currentNodeId = node.next;
      await this.#executeCurrentNode();
    } else {
      this.#end();
    }
  }

  async #advanceTo(nodeId) {
    this.#currentNodeId = nodeId;
    await this.#executeCurrentNode();
  }

  /**
   * 执行效果
   * @private
   */
  async #executeEffects(effects) {
    for (const effect of effects) {
      switch (effect.type) {
        case 'fadeIn':
          await this.#ui.fadeIn(effect.duration);
          break;
        case 'fadeOut':
          await this.#ui.fadeOut(effect.duration);
          break;
        case 'shake':
          await this.#ui.shake(effect.intensity, effect.duration);
          break;
        case 'glitch':
          await this.#ui.glitch(effect.intensity, effect.duration);
          break;
        case 'flash':
          await this.#ui.flash(effect.color);
          break;
        case 'sfx':
          this.#eventBus.emit('audio:sfx:play', { id: effect.id });
          break;
      }
    }
  }

  /**
   * 结束对话
   * @private
   */
  #end() {
    this.#isEnded = true;
    const duration = Date.now() - this.#startTime;

    this.#eventBus.emit('dialogue:end', {
      chapterId: this.#script.id,
      duration,
      lines: this.#lineCount
    });
  }
}
```

---

## 🖼️ UI 实现

### DialogBox 组件

```javascript
/**
 * 对话框 UI 组件
 * @class
 */
export class DialogBox extends UIComponent {
  /** @type {DialogueEngine} */
  #engine;

  /** @type {HTMLElement} */
  #namePlate;

  /** @type {HTMLElement} */
  #textElement;

  /** @type {HTMLElement} */
  #portraitElement;

  /** @type {HTMLElement} */
  #choicesContainer;

  /** @type {number} */
  #textSpeed = 30;  // 毫秒/字

  /** @type {number} */
  #currentLineLength = 0;

  /** @type {string} */
  #currentFullText = '';

  async showLine(character, text, portrait) {
    this.#currentFullText = text;
    this.#currentLineLength = 0;

    // 更新角色名
    this.#namePlate.textContent = this.#characterName(character);
    this.#namePlate.dataset.character = character;

    // 更新头像
    if (portrait) {
      this.#portraitElement.src = `./assets/portraits/${portrait}.png`;
      this.#portraitElement.classList.remove('hidden');
    } else {
      this.#portraitElement.classList.add('hidden');
    }

    // 打字机效果
    this.#textElement.textContent = '';
    return new Promise(resolve => {
      const intervalId = setInterval(() => {
        if (this.#currentLineLength >= text.length) {
          clearInterval(intervalId);
          resolve();
          return;
        }
        this.#currentLineLength++;
        this.#textElement.textContent = text.slice(0, this.#currentLineLength);
      }, this.#textSpeed);
    });
  }

  completeCurrentLine() {
    this.#textElement.textContent = this.#currentFullText;
    this.#currentLineLength = this.#currentFullText.length;
  }

  async showChoices(prompt, options) {
    this.#textElement.textContent = prompt || '';
    this.#choicesContainer.innerHTML = '';

    options.forEach((option, index) => {
      const button = document.createElement('button');
      button.className = 'choice-button';
      button.textContent = `${index + 1}. ${option.text}`;
      button.dataset.index = index;
      button.disabled = option.available === false;

      if (option.description) {
        button.title = option.description;
      }

      button.addEventListener('click', () => {
        this.#engine.selectChoice(index);
      });

      this.#choicesContainer.appendChild(button);
    });

    this.#choicesContainer.classList.remove('hidden');
  }

  hideChoices() {
    this.#choicesContainer.classList.add('hidden');
  }

  #characterName(character) {
    const NAMES = {
      ghost: 'Ghost',
      omega: 'Ω',
      echo: 'Echo',
      cipher: '???',
      sentinel: 'SENTINEL',
      narrator: ''
    };
    return NAMES[character] || character;
  }

  // 视觉效果
  async fadeIn(duration = 800) {
    this.element.classList.add('fade-in');
    this.element.style.setProperty('--fade-duration', `${duration}ms`);
    await new Promise(resolve => setTimeout(resolve, duration));
    this.element.classList.remove('fade-in');
  }

  async shake(intensity = 0.3, duration = 500) {
    this.element.classList.add('shake');
    this.element.style.setProperty('--shake-intensity', intensity);
    await new Promise(resolve => setTimeout(resolve, duration));
    this.element.classList.remove('shake');
  }

  async glitch(intensity = 0.5, duration = 500) {
    this.element.classList.add('glitch');
    this.element.style.setProperty('--glitch-intensity', intensity);
    await new Promise(resolve => setTimeout(resolve, duration));
    this.element.classList.remove('glitch');
  }
}
```

### CSS 样式

```css
.dialog-box {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 240px;
  background: linear-gradient(
    to top,
    rgba(10, 10, 20, 0.95),
    rgba(10, 10, 20, 0.85) 80%,
    transparent
  );
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 16px;
  padding: 16px 24px;
  border-top: 2px solid var(--cyan-neon);
  font-family: 'Courier New', monospace;
  color: var(--cyan-neon);
}

.dialog-portrait {
  width: 128px;
  height: 128px;
  image-rendering: pixelated;
  border: 2px solid var(--cyan-neon);
  background: var(--black-deep);
}

.dialog-portrait.hidden {
  display: none;
}

.dialog-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dialog-name {
  font-size: 20px;
  font-weight: bold;
  letter-spacing: 0.1em;
  color: var(--purple-neon);
  text-transform: uppercase;
}

.dialog-name[data-character="ghost"] { color: var(--cyan-neon); }
.dialog-name[data-character="omega"] { color: var(--purple-neon); }
.dialog-name[data-character="echo"] { color: var(--pink-neon); }
.dialog-name[data-character="narrator"] { color: var(--gray-silver); font-style: italic; }

.dialog-text {
  font-size: 18px;
  line-height: 1.5;
  min-height: 100px;
}

.dialog-text::after {
  content: '▼';
  margin-left: 8px;
  opacity: 0.6;
  animation: blink 1s infinite;
}

@keyframes blink {
  50% { opacity: 0; }
}

.dialog-choices {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}

.dialog-choices.hidden {
  display: none;
}

.choice-button {
  background: transparent;
  border: 1px solid var(--cyan-neon);
  color: var(--cyan-neon);
  padding: 8px 16px;
  font-family: inherit;
  font-size: 16px;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s;
}

.choice-button:hover:not(:disabled) {
  background: var(--cyan-neon);
  color: var(--black-deep);
}

.choice-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* 效果 */
.dialog-box.shake {
  animation: shake var(--shake-duration, 500ms) ease-in-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(calc(-10px * var(--shake-intensity, 0.3))); }
  75% { transform: translateX(calc(10px * var(--shake-intensity, 0.3))); }
}

.dialog-box.glitch {
  animation: glitch 100ms steps(2) infinite;
}

@keyframes glitch {
  0% { transform: translate(0); filter: hue-rotate(0deg); }
  50% { transform: translate(2px, -1px); filter: hue-rotate(90deg); }
  100% { transform: translate(-1px, 2px); filter: hue-rotate(-90deg); }
}
```

---

## 📊 变量系统设计

### 变量分类

#### 1. 剧情变量（数值）

| 变量 | 范围 | 用途 |
|------|------|------|
| `trust_omega` | 0-100 | 对 Omega 的信任度 |
| `trust_echo` | 0-100 | 对 Echo 的信任度 |
| `caution_level` | 0-100 | 警惕程度（影响反应） |
| `exposure` | 0-100 | 暴露程度（被诺瓦克追踪） |
| `truth_progress` | 0-100 | 真相进度 |

#### 2. 章节标志（布尔）

| 标志 | 用途 |
|------|------|
| `ch1_email_opened` | 是否打开了邮件 |
| `ch1_reply_curious` | 是否选择好奇回复 |
| `ch6_sentinel_destroyed` | 是否击败 Sentinel |
| `ch12_identity_exposed` | 是否身份暴露 |
| `ch15_chose_truth` | 第 15 章选择真相 |
| `ch15_chose_merge` | 第 15 章选择共生 |
| `ch15_chose_free` | 第 15 章选择解放 |

#### 3. 隐藏变量（结局判定）

| 变量 | 用途 |
|------|------|
| `pi_secret` | 是否发现 π 含义（隐藏 D 解锁） |
| `coffee_count` | 咖啡杯计数（彩蛋） |
| `all_files_read` | 是否读完所有文件 |

### 变量命名规范

```
格式: {category}_{detail}
例:   trust_omega
      ch1_reply_curious
      puzzle_caesar_solved
```

---

## 📝 完整脚本示例

### 第 1 章「第一封信」（完整）

```json
{
  "id": "chapter-01",
  "version": "1.0.0",
  "metadata": {
    "chapter": 1,
    "scene": "ghost-apartment",
    "time": "2087.08.21 23:47",
    "characters": ["narrator", "ghost", "omega"],
    "estimatedLines": 24
  },
  "variables": {
    "chapter_init": [
      { "key": "trust_omega", "value": 0 },
      { "key": "caution_level", "value": 50 }
    ]
  },
  "start": "scene_open",
  "nodes": {
    "scene_open": {
      "type": "line",
      "character": "narrator",
      "text": "2087年8月21日 23:47。\n新东京第七区，霓虹灯在雨中闪烁。\n一块写着 'ORA PRO NOBIS' 的广告牌一闪一闪。",
      "effects": [
        { "type": "fadeIn", "duration": 1500 }
      ],
      "next": "scene_desc"
    },
    "scene_desc": {
      "type": "line",
      "character": "narrator",
      "text": "Ghost 坐在改装椅里，屏幕的冷光映在他的护目镜上。\n桌上是第五杯冷咖啡。",
      "portrait": null,
      "next": "ghost_thinking"
    },
    "ghost_thinking": {
      "type": "line",
      "character": "ghost",
      "text": "……（盯着屏幕）又是垃圾。",
      "portrait": "ghost-neutral",
      "next": "email_arrives"
    },
    "email_arrives": {
      "type": "action",
      "actions": [
        { "type": "playSFX", "id": "sfx-notification" },
        { "type": "emit", "event": "email:new", "payload": { "from": "Ω@null.net" } }
      ],
      "next": "ghost_sees_email"
    },
    "ghost_sees_email": {
      "type": "line",
      "character": "ghost",
      "text": "……'Ω@null.net'？这是什么？",
      "portrait": "ghost-curious",
      "next": "email_decision"
    },
    "email_decision": {
      "type": "choice",
      "prompt": "Ghost 盯着这封可疑的邮件：",
      "options": [
        {
          "id": "open",
          "text": "打开邮件",
          "description": "可能是什么新花样",
          "next": "open_email",
          "effects": [
            { "type": "set", "variable": "ch1_opened_email", "value": true }
          ]
        },
        {
          "id": "delete",
          "text": "直接删除",
          "description": "可疑的东西不碰",
          "next": "delete_email",
          "effects": [
            { "type": "set", "variable": "ch1_opened_email", "value": false }
          ]
        },
        {
          "id": "trace",
          "text": "追踪发件人",
          "description": "看看是谁这么大胆",
          "next": "trace_email"
        }
      ]
    },
    "open_email": {
      "type": "line",
      "character": "narrator",
      "text": "邮件已加密。\n主题：//致 SENTINEL 项目唯一幸存者//",
      "next": "ghost_shock"
    },
    "ghost_shock": {
      "type": "line",
      "character": "ghost",
      "text": "SENTINEL……？他们怎么知道这个代号？",
      "portrait": "ghost-shock",
      "effects": [
        { "type": "shake", "intensity": 0.3, "duration": 500 }
      ],
      "next": "start_puzzle"
    },
    "start_puzzle": {
      "type": "action",
      "actions": [
        { "type": "playMusic", "mood": "tense" },
        { "type": "emit", "event": "puzzle:start", "payload": { "puzzleId": "caesar-1" } }
      ],
      "next": "after_puzzle_decision"
    },
    "after_puzzle_decision": {
      "type": "if",
      "condition": { "flag": "ch1_puzzle_solved" },
      "then": "ghost_reads_message",
      "else": "puzzle_failed"
    },
    "ghost_reads_message": {
      "type": "line",
      "character": "narrator",
      "text": "解密后：\n\n'我知道你是谁。\n我知道你三年前发现的东西。\n我是 OMEGA。\n我找到了艾娃。\n请回复。\n\n——Ω'",
      "effects": [
        { "type": "glitch", "intensity": 0.4, "duration": 800 }
      ],
      "next": "ghost_reaction"
    },
    "ghost_reaction": {
      "type": "choice",
      "prompt": "Ghost 看着屏幕。咖啡杯被他无意识地打翻了。",
      "options": [
        {
          "id": "skeptical",
          "text": "回复：'我凭什么相信你？'",
          "description": "保持警惕",
          "next": "reply_skeptical",
          "effects": [
            { "type": "set", "variable": "ch1_reply_style", "value": "skeptical" },
            { "type": "incr", "variable": "trust_omega", "value": 10 },
            { "type": "incr", "variable": "caution_level", "value": 10 }
          ]
        },
        {
          "id": "curious",
          "text": "回复：'告诉我你的故事。'",
          "description": "聆听对方",
          "next": "reply_curious",
          "effects": [
            { "type": "set", "variable": "ch1_reply_style", "value": "curious" },
            { "type": "incr", "variable": "trust_omega", "value": 30 }
          ]
        },
        {
          "id": "avoid",
          "text": "立刻关闭电脑，删除邮件",
          "description": "不参与",
          "next": "reply_avoid",
          "effects": [
            { "type": "set", "variable": "ch1_reply_style", "value": "avoid" },
            { "type": "set", "variable": "trust_omega", "value": 0 },
            { "type": "incr", "variable": "caution_level", "value": 20 }
          ]
        }
      ]
    },
    "reply_skeptical": {
      "type": "action",
      "actions": [
        { "type": "playMusic", "mood": "mysterious" },
        { "type": "wait", "ms": 1500 }
      ],
      "next": "omega_appears"
    },
    "reply_curious": {
      "type": "action",
      "actions": [
        { "type": "playMusic", "mood": "warm" },
        { "type": "wait", "ms": 1500 }
      ],
      "next": "omega_appears"
    },
    "reply_avoid": {
      "type": "line",
      "character": "narrator",
      "text": "Ghost 删除了邮件。\n但他睡不着。",
      "next": "after_avoid"
    },
    "after_avoid": {
      "type": "line",
      "character": "ghost",
      "text": "……（盯着天花板）该死。",
      "portrait": "ghost-neutral",
      "next": "chapter_end_alone"
    },
    "chapter_end_alone": {
      "type": "action",
      "actions": [
        { "type": "emit", "event": "chapter:end", "payload": { "chapter": 1 } },
        { "type": "save", "slot": "auto" },
        { "type": "achievement", "id": "ch1-complete-cautious" }
      ],
      "next": "end"
    },
    "omega_appears": {
      "type": "line",
      "character": "omega",
      "text": "……你好，Ghost。",
      "portrait": "omega-idle",
      "effects": [
        { "type": "glitch", "intensity": 0.2, "duration": 300 }
      ],
      "next": "omega_intro_1"
    },
    "omega_intro_1": {
      "type": "line",
      "character": "omega",
      "text": "你不相信我。我理解。",
      "portrait": "omega-idle",
      "next": "omega_intro_2"
    },
    "omega_intro_2": {
      "type": "line",
      "character": "omega",
      "text": "但艾娃在等你。\n她已经等了 62 年。",
      "portrait": "omega-idle",
      "next": "ghost_questions_ava"
    },
    "ghost_questions_ava": {
      "type": "line",
      "character": "ghost",
      "text": "艾娃……诺瓦克的姐姐？她不是死了吗？",
      "portrait": "ghost-shock",
      "next": "omega_about_ava"
    },
    "omega_about_ava": {
      "type": "line",
      "character": "omega",
      "text": "身体死了。\n但意识……不。\n意识被困住了。\n在'墓园'里。",
      "portrait": "omega-sad",
      "next": "omega_request"
    },
    "omega_request": {
      "type": "line",
      "character": "omega",
      "text": "Ghost……\n我需要你的帮助。\n帮我把艾娃救出来。\n也帮我……活下去。",
      "portrait": "omega-resolve",
      "next": "ghost_decision"
    },
    "ghost_decision": {
      "type": "choice",
      "prompt": "Ghost 看着屏幕。咖啡还在滴。",
      "options": [
        {
          "id": "agree",
          "text": "……告诉我需要做什么。",
          "description": "参与进来",
          "next": "ghost_agrees",
          "effects": [
            { "type": "set", "variable": "ch1_joined", "value": true },
            { "type": "incr", "variable": "trust_omega", "value": 20 },
            { "type": "achievement", "id": "first-contact" },
            { "type": "codex", "id": "char-omega", "category": "characters" },
            { "type": "codex", "id": "char-ava", "category": "characters" }
          ]
        },
        {
          "id": "hesitate",
          "text": "我需要更多证据。",
          "description": "谨慎但开放",
          "next": "ghost_hesitates",
          "effects": [
            { "type": "set", "variable": "ch1_joined", "value": true },
            { "type": "incr", "variable": "trust_omega", "value": 10 }
          ]
        },
        {
          "id": "refuse",
          "text": "不。这太疯狂了。",
          "description": "拒绝",
          "next": "ghost_refuses",
          "effects": [
            { "type": "set", "variable": "ch1_joined", "value": false },
            { "type": "set", "variable": "ch1_refused", "value": true }
          ]
        }
      ]
    },
    "ghost_agrees": {
      "type": "line",
      "character": "omega",
      "text": "谢谢你，Ghost。\n我会告诉你一切。\n从'墓园'开始……",
      "portrait": "omega-joy",
      "next": "chapter_end"
    },
    "ghost_hesitates": {
      "type": "line",
      "character": "omega",
      "text": "……好。我明白。\n我会证明给你看。",
      "portrait": "omega-idle",
      "next": "chapter_end"
    },
    "ghost_refuses": {
      "type": "line",
      "character": "omega",
      "text": "……（沉默很久）\n我理解。\n如果你改变主意，邮件我还留着。",
      "portrait": "omega-sad",
      "next": "chapter_end_alone_2"
    },
    "chapter_end_alone_2": {
      "type": "action",
      "actions": [
        { "type": "emit", "event": "chapter:end", "payload": { "chapter": 1 } },
        { "type": "save", "slot": "auto" }
      ],
      "next": "end"
    },
    "delete_email": {
      "type": "line",
      "character": "ghost",
      "text": "可疑。删了。",
      "portrait": "ghost-neutral",
      "next": "after_delete"
    },
    "after_delete": {
      "type": "line",
      "character": "narrator",
      "text": "Ghost 删除了邮件。\n屏幕暗下去。",
      "next": "email_returns"
    },
    "email_returns": {
      "type": "line",
      "character": "narrator",
      "text": "5 秒后，新邮件。\n同一发件人。",
      "next": "ghost_surprised"
    },
    "ghost_surprised": {
      "type": "line",
      "character": "ghost",
      "text": "……怎么——\n我的删除权限被绕过了？",
      "portrait": "ghost-shock",
      "effects": [
        { "type": "shake", "intensity": 0.4 }
      ],
      "next": "open_email_2"
    },
    "open_email_2": {
      "type": "action",
      "actions": [
        { "type": "set", "variable": "ch1_opened_email", "value": true }
      ],
      "next": "open_email"
    },
    "trace_email": {
      "type": "line",
      "character": "narrator",
      "text": "Ghost 开始追踪发件人。",
      "next": "trace_result"
    },
    "trace_result": {
      "type": "line",
      "character": "narrator",
      "text": "追踪失败。\n对方用了 7 层代理 + 卫星链路。\n这不是普通人能做的。",
      "next": "ghost_intrigued"
    },
    "ghost_intrigued": {
      "type": "line",
      "character": "ghost",
      "text": "……有意思。",
      "portrait": "ghost-curious",
      "next": "open_email"
    },
    "puzzle_failed": {
      "type": "line",
      "character": "narrator",
      "text": "Ghost 暂时放弃了破解。\n但 Omega 还在等。",
      "next": "ghost_reads_message"
    },
    "chapter_end": {
      "type": "action",
      "actions": [
        { "type": "playMusic", "mood": "warm" },
        { "type": "emit", "event": "chapter:end", "payload": { "chapter": 1 } },
        { "type": "save", "slot": "auto" },
        { "type": "achievement", "id": "first-contact" },
        { "type": "codex", "id": "char-omega", "category": "characters" },
        { "type": "codex", "id": "char-ava", "category": "characters" },
        { "type": "codex", "id": "concept-graveyard", "category": "lore" }
      ],
      "next": "end"
    },
    "end": {
      "type": "end",
      "result": "chapter-complete"
    }
  }
}
```

---

## 🧪 测试策略

### 单元测试

```javascript
describe('DialogueEngine', () => {
  test('plays line in order', async () => { });
  test('handles choice branching', async () => { });
  test('executes actions correctly', async () => { });
  test('evaluates conditions', async () => { });
  test('handles nested conditionals', async () => { });
  test('emits correct events', async () => { });
  test('respects time waits', async () => { });
});

describe('VariableStore', () => {
  test('sets and gets variables', () => { });
  test('increments and decrements', () => { });
  test('toggles flags', () => { });
  test('evaluates simple condition', () => { });
  test('evaluates complex conditions (AND, OR, NOT)', () => { });
  test('serializes and deserializes', () => { });
});

describe('DialogueParser', () => {
  test('parses valid script', () => { });
  test('throws on invalid structure', () => { });
  test('warns on unreachable nodes', () => { });
  test('validates node references', () => { });
});
```

### 集成测试

```javascript
describe('Dialogue + VariableStore integration', () => {
  test('choice effects modify variables', async () => { });
  test('conditional node uses variables', async () => { });
  test('script can reference same node multiple times', async () => { });
});
```

---

## 📊 性能指标

- 脚本加载 < 100ms
- 节点切换 < 50ms
- 打字机效果稳定 30ms/字（可调）
- 事件触发 < 5ms

---

## 📝 最佳实践

### 1. 节点命名

- 使用语义化命名（`ghost_meets_omega` 而非 `node_42`）
- 用下划线分隔（kebab-case 也可）
- 重要的分支节点加前缀：`branch_`、`conditional_`

### 2. 节点粒度

- 每个节点 = 1 句对话 或 1 个动作 或 1 个选择
- 不要把多个动作塞进 1 个 line 节点

### 3. 变量使用

- 数值变量用于"程度"（信任度、警惕度）
- 标志变量用于"事件"（是否见面、是否说过某话）
- 避免一个标志表示多个含义

### 4. 错误处理

- 节点引用错误时引擎应优雅降级（跳到 `end`）
- 关键路径节点缺失应报错

### 5. 可访问性

- 每个选项提供键盘快捷键（1/2/3/4）
- 屏幕阅读器友好（aria-label）
- 文字速度可调

---

## 📂 完整脚本清单

> 全部 21 个章节对话脚本将放置在 `src/data/dialogues/`。

| 章节 | 文件 | 节点数 | 估计行数 |
|------|------|--------|----------|
| 1 | chapter-01.json | 35 | 24 |
| 2 | chapter-02.json | 30 | 22 |
| 3 | chapter-03.json | 25 | 18 |
| 4 | chapter-04.json | 40 | 28 |
| 5 | chapter-05.json | 45 | 32 |
| 6 | chapter-06.json | 50 | 35 |
| 7 | chapter-07.json | 55 | 38 |
| 8 | chapter-08.json | 50 | 35 |
| 9 | chapter-09.json | 35 | 25 |
| 10 | chapter-10.json | 60 | 42 |
| 11 | chapter-11.json | 45 | 32 |
| 12 | chapter-12.json | 40 | 28 |
| 13 | chapter-13.json | 50 | 35 |
| 14 | chapter-14.json | 35 | 25 |
| 15 | chapter-15.json | 80 | 55 |
| 16 | chapter-16.json | 55 | 38 |
| 17 | chapter-17.json | 50 | 35 |
| 18 | chapter-18.json | 55 | 38 |
| 19 | chapter-19.json | 60 | 42 |
| 20 | chapter-20.json | 80 | 55 |
| 隐藏 | chapter-hidden.json | 70 | 50 |
| **合计** | 21 文件 | **~1040** | **~730 行对话** |

---

> 💬 对话是连接玩家与世界的纽带。
> 每个字都要承载情感，每个选择都要有重量。
> © 2026 OMEGA PROTOCOL Project
