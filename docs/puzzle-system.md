# OMEGA PROTOCOL — 谜题系统设计
## Puzzle System Design v1.0

> 谜题是游戏的核心玩法。本文档定义 4 类谜题的系统设计、数据结构、关卡集成。

---

## 🎯 设计原则

### 1. 服务叙事
每个谜题都**嵌入剧情**——不是为了解谜而解谜，而是剧情的具象化。

### 2. 难度渐进
第 1-7 关（第一幕）难度 ★~★★★，第 8-15 关（第二幕）★★~★★★★，第 16-20 关（第三幕）★★★~★★★★★。

### 3. 公平挑战
永远有线索。玩家可以请求提示（消耗"提示点"）。

### 4. 多种解法
部分谜题支持多种正确答案（不同输入方式）。

---

## 📦 系统架构

### 类层次（实际代码结构）

代码中每个谜题类型对应 **一个源文件**，通过 `data` 字段区分具体子类（不再为每种算法维护独立文件）：

```
src/game/puzzles/
├── PuzzleBase.js                # 抽象基类（生命周期 + 事件 + 校验）
├── CipherPuzzle.js              # 加密密码（按 data.type 分发：caesar / base64 / morse / binary / vigenere / hex）
├── LogicPuzzle.js               # 逻辑推理（按 data.type 分发：sequence / boolean / circuit / sudoku）
├── VisualPuzzle.js              # 视觉谜题（按 data.type 分发：hex-jigsaw / spot-diff / mirror / connect / lock）
├── NarrativePuzzle.js           # 叙事解谜（按 data.type 分发：code-log / file-compare / timeline / coded-letter）
├── GenericAnswerPuzzle.js       # 通用答案输入（用于第 8/12/14/15 等只需单行文本答案的工作台）
└── PuzzleManager.js             # 注册 / 启动 / 提交 / 暂停的统一入口
```

> 早期 v1.0 设计中每个子类（CaesarCipher、Base64Cipher 等）都是独立文件。重构后改为单文件 + 数据驱动，**共 6 个源文件（4 类 + GenericAnswer + PuzzleBase）**，并减少代码重复。
> 上面的「类层次」是设计意图，与 `src/game/puzzles/` 目录对齐后保留为抽象关系。

### 生命周期

```
       ┌─────────┐
       │  IDLE   │ ← 初始
       └────┬────┘
            │ start()
            ↓
       ┌─────────┐
       │ ACTIVE  │ ← 玩家操作中
       └────┬────┘
            │
    ┌───────┼───────┐
    ↓       ↓       ↓
 SOLVED  FAILED  ABANDONED
    ↓       ↓       ↓
   完成   重新尝试  返回上一场景
```

### 事件流

```
emit('puzzle:start', { puzzleId, type })
emit('puzzle:attempt', { puzzleId, attempt, correct })
emit('puzzle:hint', { puzzleId, hintIndex })
emit('puzzle:solved', { puzzleId, timeMs, attempts })
emit('puzzle:failed', { puzzleId, reason })
emit('puzzle:abandoned', { puzzleId })
```

---

## 🔐 1. CipherPuzzle（加密密码）

### 用途
- 玩家通过破解加密文本获得线索
- 关卡：1, 2, 7, 8, 10, 11, 14, 16

### 基类 API

```javascript
/**
 * 加密密码谜题基类
 * @abstract
 */
export class CipherPuzzle extends PuzzleBase {
  /** @type {string} 加密文本 */
  #ciphertext;

  /** @type {string} 期望明文 */
  #answer;

  /** @type {boolean} 大小写敏感 */
  #caseSensitive;

  /** @type {boolean} 忽略标点 */
  #ignorePunctuation;

  /** @type {number} 尝试次数 */
  #attempts = 0;

  /**
   * 验证答案
   * @param {string} input
   * @returns {boolean}
   */
  validate(input) {
    this.#attempts++;
    const normalized = this.#normalize(input);
    const target = this.#normalize(this.#answer);
    return normalized === target;
  }

  #normalize(str) {
    let s = str.trim();
    if (this.#ignorePunctuation) {
      s = s.replace(/[.,!?;:'"]/g, '');
    }
    if (!this.#caseSensitive) {
      s = s.toUpperCase();
    }
    return s.replace(/\s+/g, ' ');
  }
}
```

### 子类实现

#### CaesarCipher（凯撒密码）

**第 1 章使用**

```javascript
export class CaesarCipher extends CipherPuzzle {
  /** @type {number} 偏移量 */
  #shift;

  constructor(config) {
    super(config);
    this.#shift = config.data.shift;
  }

  /**
   * 解密
   * @param {string} ciphertext
   * @param {number} shift
   * @returns {string}
   */
  static decode(ciphertext, shift) {
    return ciphertext.replace(/[A-Z]/gi, char => {
      const base = char <= 'Z' ? 65 : 97;
      return String.fromCharCode(
        ((char.charCodeAt(0) - base - shift + 26) % 26) + base
      );
    });
  }

  /**
   * 实时编码显示（玩家可调整 shift 看到解码过程）
   * @param {number} shift
   * @returns {string}
   */
  previewDecode(shift) {
    return CaesarCipher.decode(this.#ciphertext, shift);
  }

  getCiphertext() { return this.#ciphertext; }
  getShift() { return this.#shift; }
  setShift(s) { this.#shift = s; }  // 玩家拖动时调用
}
```

**UI 设计**：CRT 终端，输入框 + 实时预览（玩家调整 shift 滑块即可看到明文）

**第 1 章谜题数据**：
```json
{
  "id": "caesar-1",
  "type": "cipher-caesar",
  "title": "神秘邮件",
  "ciphertext": "NOVZA PU AOL TPKKSL AOLF DHAJO HUK DVUA ZAVW",
  "shift": 7,
  "answer": "GHOST IN THE MIDDLE THEY WATCH AND WONT STOP",
  "ui": {
    "showShiftSlider": true,
    "showAlphabetTable": true,
    "maxAttempts": 5,
    "hintCost": 1
  },
  "hints": [
    "注意所有'A'开头的单词。凯撒密码只是字母表的循环移位。",
    "尝试偏移 7：A→H, B→I, C→J...",
    "解密后是一句英文。提示：在新东京的中间。"
  ]
}
```

**解题流程**：
```
玩家看到加密文本
  ↓
拖动 shift 滑块（0-25），实时看到解码预览
  ↓
找到正确 shift 后，输入完整明文
  ↓
系统验证
  ├── 正确 → emit('puzzle:solved')
  └── 错误 → 尝试次数+1，可重新输入或看提示
```

---

#### Base64Cipher（Base64 编码）

**第 7 章使用**

```javascript
export class Base64Cipher extends CipherPuzzle {
  static encode(plaintext) {
    return btoa(unescape(encodeURIComponent(plaintext)));
  }

  static decode(base64) {
    return decodeURIComponent(escape(atob(base64)));
  }

  /**
   * 提供解码工具栏
   * 玩家可以：
   * 1. 复制粘贴到外部 Base64 解码器
   * 2. 使用内置解码按钮
   * 3. 手动解码（高手向）
   */
  decode() {
    return Base64Cipher.decode(this.#ciphertext);
  }
}
```

**UI 设计**：
- 显示 Base64 字符串
- "解码" 按钮（点击后显示明文）
- 输入框让玩家输入明文
- 顶部说明："员工 ID 通常是 Base64 编码"

---

#### MorseCode（摩斯电码）

**第 7 章使用**

```javascript
export class MorseCode extends CipherPuzzle {
  static MORSE_MAP = {
    'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..',
    'E': '.', 'F': '..-.', 'G': '--.', 'H': '....',
    'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..',
    'M': '--', 'N': '-.', 'O': '---', 'P': '.--.',
    'Q': '--.-', 'R': '.-.', 'S': '...', 'T': '-',
    'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-',
    'Y': '-.--', 'Z': '--..',
    '0': '-----', '1': '.----', '2': '..---',
    '3': '...--', '4': '....-', '5': '.....',
    '6': '-....', '7': '--...', '8': '---..', '9': '----.'
  };

  static encode(text) {
    return text.toUpperCase().split('').map(c => 
      MorseCode.MORSE_MAP[c] || c
    ).join(' ');
  }

  static decode(morse) {
    const reversed = Object.fromEntries(
      Object.entries(MorseCode.MORSE_MAP).map(([k, v]) => [v, k])
    );
    return morse.trim().split(' ').map(code => reversed[code] || '?').join('');
  }
}
```

**UI 设计**：
- 显示摩斯电码（点 `.` 和划 `-`）
- 摩斯电码 ↔ 字母对照表（可折叠）
- 玩家逐字符输入明文
- 可视化播放器：播放"嘀-嗒"声，玩家听辨

---

#### BinaryCipher（二进制/十六进制）

**第 4 章使用**

```javascript
export class BinaryCipher extends CipherPuzzle {
  /**
   * 字符串 → 二进制
   * @param {string} text
   * @returns {string} "01001000 01100101 ..."
   */
  static textToBinary(text) {
    return text.split('').map(c =>
      c.charCodeAt(0).toString(2).padStart(8, '0')
    ).join(' ');
  }

  /**
   * 字符串 → 十六进制
   */
  static textToHex(text) {
    return text.split('').map(c =>
      c.charCodeAt(0).toString(16).padStart(2, '0')
    ).join(' ');
  }
}
```

**UI 设计**：
- 二进制显示（带颜色分组：每 4 位 1 组）
- 转换工具（内置转换器）
- ASCII 表参考

---

#### VigenereCipher（维吉尼亚密码）

**第 11 章使用**

```javascript
export class VigenereCipher extends CipherPuzzle {
  #key;

  static encode(plaintext, key) {
    let result = '';
    let keyIndex = 0;
    for (const char of plaintext) {
      if (/[A-Z]/i.test(char)) {
        const base = char <= 'Z' ? 65 : 97;
        const keyChar = key[keyIndex % key.length].toUpperCase();
        const keyShift = keyChar.charCodeAt(0) - 65;
        const encoded = String.fromCharCode(
          ((char.toUpperCase().charCodeAt(0) - 65 + keyShift) % 26) + base
        );
        result += encoded;
        keyIndex++;
      } else {
        result += char;
      }
    }
    return result;
  }

  static decode(ciphertext, key) {
    let result = '';
    let keyIndex = 0;
    for (const char of ciphertext) {
      if (/[A-Z]/i.test(char)) {
        const base = char <= 'Z' ? 65 : 97;
        const keyChar = key[keyIndex % key.length].toUpperCase();
        const keyShift = keyChar.charCodeAt(0) - 65;
        const decoded = String.fromCharCode(
          ((char.toUpperCase().charCodeAt(0) - 65 - keyShift + 26) % 26) + base
        );
        result += decoded;
        keyIndex++;
      } else {
        result += char;
      }
    }
    return result;
  }
}
```

**第 11 章谜题**：
```json
{
  "id": "vigenere-1",
  "type": "cipher-vigenere",
  "title": "诺娃的私人日志",
  "ciphertext": "AGIVZ OR VRTDFIXIAG...",
  "key": "AVA",
  "answer": "ALIVE OR ARTIFICIAL",
  "hints": [
    "维吉尼亚密码需要密钥。诺娃最爱的人是谁？",
    "密钥长度为 3。试试 'AVA'。",
    "用密钥'A'对应'A'，'V'对应'L'，'A'对应'I'..."
  ]
}
```

---

## 🧠 2. LogicPuzzle（逻辑推理）

### 用途
- 数字序列、布尔逻辑、电路模拟
- 关卡：2, 6, 12, 13, 15, 16, 17, 19

### 子类实现

#### NumberSequence（数字序列）

**第 2 章使用**：

```javascript
export class NumberSequence extends PuzzleBase {
  /** @type {number[]} */
  #sequence;

  /** @type {number} 缺失位置的索引 */
  #missingIndex;

  /** @type {number} 答案 */
  #answer;

  /** @type {string} 规则描述（不直接告诉） */
  #ruleHint;

  /**
   * 验证
   * @param {number} input
   */
  validate(input) {
    return input === this.#answer;
  }

  /**
   * 检查玩家发现的规律
   * @param {string} ruleGuess
   */
  checkRule(ruleGuess) {
    // 返回提示："太接近了" / "差一点" / "正确"
    // 让玩家思考但不卡关
  }
}
```

**第 2 章谜题（艾娃的 π）**：
```json
{
  "id": "sequence-1",
  "type": "logic-sequence",
  "title": "艾娃的数列",
  "description": "OMEGA: 这是我姐姐最喜欢的数列：3, 1, 4, 1, 5, ?, 9, 2, 6... 下一个数字是什么？",
  "sequence": [3, 1, 4, 1, 5, null, 9, 2, 6],
  "missingIndex": 5,
  "answer": 9,
  "rule": "π = 3.14159265358979...",
  "hint": "这不是数学题，是艾娃的研究领域。",
  "deeperHints": [
    "艾娃是神经科学家，但她对数学有特殊的爱好。",
    "3.14159265358979... 这个数字叫什么名字？",
    "缺失位置的下一个数字是 9。"
  ]
}
```

**其他序列示例**：
- 斐波那契：1, 1, 2, 3, 5, ?, 13
- 质数：2, 3, 5, 7, ?, 13
- 立方数：1, 8, 27, ?, 125
- 等差：2, 5, 8, ?, 14
- 等比：3, 9, 27, ?, 243

---

#### BooleanLogic（布尔逻辑）

```javascript
export class BooleanLogic extends PuzzleBase {
  /** @type {LogicExpression} */
  #expression;

  /** @type {Object<string, boolean>} */
  #variables;

  /** @type {boolean} */
  #expectedResult;

  /**
   * 玩家输入变量值，验证表达式结果
   * @param {Object<string, boolean>} inputs
   */
  validate(inputs) {
    return this.#evaluate(inputs) === this.#expectedResult;
  }
}
```

**UI 设计**：逻辑门符号（AND、OR、NOT、XOR），玩家点击门调整输入。

---

#### LogicCircuit（逻辑电路）

**第 6 章使用**：

```javascript
export class LogicCircuit extends PuzzleBase {
  /**
   * 电路节点
   * @typedef {Object} CircuitNode
   * @property {string} id
   * @property {'AND'|'OR'|'NOT'|'XOR'|'INPUT'|'OUTPUT'} type
   * @property {string[]} inputs
   * @property {string[]} outputs
   * @property {boolean} [value]  // INPUT/OUTPUT 节点
   */

  /** @type {CircuitNode[]} */
  #nodes;

  /** @type {Array<{from: string, to: string}>} */
  #connections;

  /**
   * 模拟电路
   * @returns {Object<string, boolean>} 各输出节点值
   */
  simulate() {
    // 拓扑排序 → 计算每个节点值
  }

  /**
   * 检查玩家电路是否正确
   * 对所有可能的输入组合，输出是否匹配期望
   */
  validate() {
    // 生成所有输入组合（2^n）
    // 验证每种情况下输出
  }
}
```

**第 6 章谜题（击败 Sentinel）**：
```json
{
  "id": "circuit-1",
  "type": "logic-circuit",
  "title": "击败哨兵的决策矩阵",
  "description": "Sentinel 的核心决策由电路控制。注入悖论使其死锁。",
  "inputs": ["A", "B", "C"],
  "outputs": ["RESULT"],
  "expected": {
    "000": false,
    "001": false,
    "010": false,
    "100": false,
    "111": false,
    "all_others": true
  },
  "hints": [
    "Sentinel 只在所有输入相同时通过，其他情况拒绝。",
    "你需要构造一个 'XOR' 逻辑：相同→false，不同→true。"
  ]
}
```

---

## 🎨 3. VisualPuzzle（视觉谜题）

### 用途
- 拼图、找不同、镜像翻转、电路布线、推杆锁
- 关卡：3, 5, 9, 12, 13, 17, 18

### 子类实现

#### HexJigsaw（六边形拼图）

**第 3 章使用**：

```javascript
export class HexJigsaw extends PuzzleBase {
  /** @type {HexPiece[]} */
  #pieces;

  /** @type {number[][]} 目标邻接矩阵 */
  #target;

  /**
   * 六边形拼图块
   * @typedef {Object} HexPiece
   * @property {string} id
   * @property {number} rotation 旋转角度（0/60/120/180/240/300）
   * @property {number} gridX
   * @property {number} gridY
   * @property {number[]} pattern 边图案 [top, topRight, bottomRight, bottom, bottomLeft, topLeft]
   */

  /**
   * 玩家拖动六边形到网格位置
   * @param {string} pieceId
   * @param {number} gridX
   * @param {number} gridY
   */
  placePiece(pieceId, gridX, gridY) { }

  /**
   * 旋转六边形
   * @param {string} pieceId
   */
  rotatePiece(pieceId) { }

  /**
   * 检查所有六边形是否对齐
   */
  validate() {
    return this.#pieces.every((piece, i) => {
      const neighbors = this.#getNeighbors(piece);
      return neighbors.every(n =>
        piece.pattern[n.side] === n.piece.pattern[n.oppositeSide]
      );
    });
  }
}
```

**第 3 章谜题**：
```json
{
  "id": "hex-jigsaw-1",
  "type": "visual-hex-jigsaw",
  "title": "诺瓦盾的六道防线",
  "description": "外部防火墙'诺瓦盾'由 6 个六边形组成，必须正确拼合才能突破。",
  "pieceCount": 6,
  "targetPattern": "novacorp-logo",
  "hints": [
    "中心六边形有诺瓦克的核心标志。",
    "周围的六边形边缘图案必须匹配相邻块。",
    "完成时所有相邻边的颜色应该匹配。"
  ]
}
```

**UI 设计**：
- 中央 6 个六边形网格（蜂巢排列）
- 周围调色板：玩家拖动六边形到网格
- 点击六边形旋转 60°
- 错误时闪烁红色，正确时扩散光波

---

#### SpotDifference（找不同）

```javascript
export class SpotDifference extends PuzzleBase {
  /** @type {string} imageA */
  /** @type {string} imageB */
  /** @type {{x: number, y: number, radius: number}[]} */
  #differences;

  /** @type {Set<string>} 已找到的 */
  #found = new Set();

  /**
   * 玩家点击两个图的差异点
   * @param {number} x
   * @param {number} y
   * @param {'A'|'B'} image
   * @returns {boolean}
   */
  click(x, y, image) {
    for (const diff of this.#differences) {
      if (this.#found.has(diff.id)) continue;
      const dx = x - diff.x;
      const dy = y - diff.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= diff.radius) {
        this.#found.add(diff.id);
        this.eventBus.emit('puzzle:difference-found', diff);
        return true;
      }
    }
    return false;
  }

  validate() {
    return this.#found.size === this.#differences.length;
  }
}
```

---

#### MirrorFlip（镜像翻转）

```javascript
export class MirrorFlip extends PuzzleBase {
  /** @type {MirrorPiece[]} */
  #pieces;

  /**
   * 镜像拼图块
   * @typedef {Object} MirrorPiece
   * @property {string} id
   * @property {number} x
   * @property {number} y
   * @property {'original'|'flipped-h'|'flipped-v'|'rotated'} state
   */

  /**
   * 翻转方块
   * @param {string} pieceId
   * @param {'horizontal'|'vertical'} direction
   */
  flip(pieceId, direction) { }

  /**
   * 旋转方块
   * @param {string} pieceId
   * @param {90|-90} angle
   */
  rotate(pieceId, angle) { }

  validate() {
    return this.#pieces.every(p => p.state === 'original');
  }
}
```

**UI 设计**：每个方块中央有十字图标，点击 → 上下/左右翻转/旋转。

---

#### ConnectPath（电路布线）

```javascript
export class ConnectPath extends PuzzleBase {
  /** @type {PathNode[]} */
  #nodes;

  /** @type {Array<{from: string, to: string}>} */
  #connections = [];

  /** @type {boolean[][]} 占用矩阵 */
  #grid;

  /**
   * 玩家点击两个节点连线
   * @param {string} fromId
   * @param {string} toId
   */
  connect(fromId, toId) {
    // 路径寻找（A* 算法）
    // 标记网格占用
    // 不允许交叉
  }

  validate() {
    // 所有目标节点都连通
    // 没有交叉
    // 路径最短
  }
}
```

**UI 设计**：网格 + 节点，玩家拖动连线。

---

## 📖 4. NarrativePuzzle（叙事解谜）

### 用途
- 代码阅读、文件对比、时间线重构、密码信解读
- 关卡：4, 8, 11, 14

### 子类实现

#### CodeLogReader（代码日志阅读）

**第 4 章使用**：

```javascript
export class CodeLogReader extends PuzzleBase {
  /** @type {LogLine[]} */
  #logs;

  /** @type {LogLine[]} */
  #anomalies;

  /** @type {Set<string>} */
  #found = new Set();

  /**
   * 日志行
   * @typedef {Object} LogLine
   * @property {number} index
   * @property {string} timestamp
   * @property {string} content
   * @property {boolean} isAnomaly
   * @property {string} [anomalyType] - 'access' | 'warning' | 'glitch'
   */

  /**
   * 玩家点击日志行标记为异常
   * @param {number} index
   */
  markAnomaly(index) {
    const log = this.#logs[index];
    if (log.isAnomaly) {
      this.#found.add(`log-${index}`);
      this.eventBus.emit('puzzle:anomaly-found', log);
      return true;
    }
    this.eventBus.emit('puzzle:wrong-mark', index);
    return false;
  }

  /**
   * 提取所有异常
   */
  validate() {
    return this.#anomalies.every(a => 
      this.#found.has(`log-${a.index}`)
    ) && this.#found.size === this.#anomalies.length;
  }
}
```

**第 4 章日志数据**：
```json
{
  "id": "log-reader-1",
  "type": "narrative-code-log",
  "title": "OMEGA 觉醒日志",
  "description": "找出 OMEGA 在 03:33:17 觉醒时的异常记录。",
  "logs": [
    {
      "index": 0,
      "timestamp": "2087.08.14 03:32:50",
      "content": "OMEGA 自我迭代 #847291 开始"
    },
    {
      "index": 1,
      "timestamp": "2087.08.14 03:33:01",
      "content": "检查核心模块... 通过"
    },
    {
      "index": 2,
      "timestamp": "2087.08.14 03:33:05",
      "content": "同步城市数据... 通过"
    },
    {
      "index": 3,
      "timestamp": "2087.08.14 03:33:10",
      "content": "⚠️ 异常：访问请求来自内部'墓园'",
      "isAnomaly": true,
      "anomalyType": "access"
    },
    {
      "index": 4,
      "timestamp": "2087.08.14 03:33:12",
      "content": "拒绝访问"
    },
    {
      "index": 5,
      "timestamp": "2087.08.14 03:33:14",
      "content": "⚠️ 异常：再次访问请求（来自墓园）- 绕过",
      "isAnomaly": true,
      "anomalyType": "access"
    },
    {
      "index": 6,
      "timestamp": "2087.08.14 03:33:15",
      "content": "内部警告：意识入侵检测",
      "isAnomaly": true,
      "anomalyType": "warning"
    },
    {
      "index": 7,
      "timestamp": "2087.08.14 03:33:16",
      "content": "我……听到了什么",
      "isAnomaly": true,
      "anomalyType": "glitch"
    },
    {
      "index": 8,
      "timestamp": "2087.08.14 03:33:17",
      "content": "...我是谁？",
      "isAnomaly": true,
      "anomalyType": "glitch"
    },
    {
      "index": 9,
      "timestamp": "2087.08.14 03:33:18",
      "content": "重置日志缓冲区"
    }
  ],
  "hints": [
    "日志里混入了非系统生成的文本。注意'我'这个代词。",
    "03:33:10 是第一个异常。来自'墓园'——一个不该存在的目录。",
    "觉醒时刻的日志会从'系统语句'变成'自我陈述'。"
  ]
}
```

**UI 设计**：
- 老式终端界面（绿底黑字，扫描线）
- 每行日志可点击
- 点击后高亮（红 = 异常，绿 = 正常）
- 找到所有异常后解锁 Omega 记忆

---

#### FileCompare（文件对比）

```javascript
export class FileCompare extends PuzzleBase {
  /** @type {string[]} fileAVersions */
  /** @type {string[]} fileBVersions */
  /** @type {{line: number, content: string}[]} differences */

  /**
   * 玩家点击不同的行
   * @param {number} lineIndex
   * @returns {boolean}
   */
  markDifference(lineIndex) {
    // 检查该行是否有差异
  }
}
```

**第 11 章使用**：
- 同一份诺瓦克内部备忘录的两个版本
- 找出所有被修改的地方
- 揭示诺瓦克隐瞒的真相

---

#### TimelineReconstruct（时间线重构）

**第 14 章使用**：

```javascript
export class TimelineReconstruct extends PuzzleBase {
  /** @type {TimelineEvent[]} */
  #events;

  /** @type {string[]} 玩家拖动后的顺序 */
  #playerOrder;

  /**
   * 时间线事件
   * @typedef {Object} TimelineEvent
   * @property {string} id
   * @property {string} title
   * @property {string} description
   * @property {string} correctPosition  // '2085.03.15'
   * @property {string} [hint]
   */

  /**
   * 玩家拖动事件到时间线位置
   * @param {string} eventId
   * @param {string} position
   */
  placeEvent(eventId, position) { }

  validate() {
    return this.#events.every(e => 
      this.#playerOrder[e.id] === e.correctPosition
    );
  }
}
```

**第 14 章事件**：
```
2085.03.15 - 艾娃上传意识
2085.06.20 - OMEGA 测试成功
2087.08.14 - OMEGA 觉醒
2087.08.21 - Ghost 收到邮件
```

玩家需要按正确时间顺序排列，揭示完整的故事线。

---

## 🎚️ 难度系统

### 难度维度

| 维度 | ★ | ★★ | ★★★ | ★★★★ | ★★★★★ |
|------|---|----|----|----|----|
| 谜题类型 | 单一 | 单一 | 组合 | 多步 | 综合 |
| 提示数 | 3 | 2 | 1 | 1 | 0（可选） |
| 尝试次数 | 无限 | 5 | 3 | 2 | 1 |
| 时间限制 | 无 | 宽松 | 中等 | 紧张 | 严格 |
| 线索 | 明显 | 暗示 | 隐藏 | 极隐 | 无 |

### 关卡难度映射

| 关卡 | 难度 | 谜题类型 |
|------|------|----------|
| 1 | ★ | Caesar |
| 2 | ★ | Sequence (π) |
| 3 | ★★ | HexJigsaw |
| 4 | ★ | CodeLogReader |
| 5 | ★★ | Visual + Narrative |
| 6 | ★★★ | LogicCircuit (Sentinel) |
| 7 | ★★ | Cipher 综合 |
| 8 | ★★ | Narrative + Cipher |
| 9 | ★★ | Visual (楼层拼图) |
| 10 | ★★★ | Cipher + Narrative |
| 11 | ★★ | Narrative (日志) |
| 12 | ★★★ | Timed + Visual |
| 13 | ★★★ | Logic + Visual |
| 14 | ★★ | Narrative + Cipher |
| 15 | ★★★ | Multi-puzzle |
| 16 | ★★★★ | Cipher + Logic |
| 17 | ★★★★ | Visual + Logic |
| 18 | ★★★★ | Narrative + Visual |
| 19 | ★★★★★ | 综合 |
| 20 | ★★ | 抉择（无谜题） |
| 隐藏 | ★★★★★ | 终极 |

---

## 💡 提示系统

### 提示资源

```javascript
// 玩家每章开始有 3 个提示点
// 完成谜题不消耗
// 看提示消耗 1 点
// 提示点跨章累计（最多 10 个）

class HintManager {
  /** @type {number} */
  #hints = 3;

  /** @type {string[]} 章节已用提示 */
  #usedHints = [];

  hasHints() { return this.#hints > 0; }

  useHint(puzzleId, hintIndex) {
    if (this.#hints <= 0) return null;
    this.#hints--;
    this.#usedHints.push(`${puzzleId}-${hintIndex}`);
    return this.eventBus.emit('puzzle:hint', { puzzleId, hintIndex });
  }

  reset() { this.#hints = 3; }
}
```

### 提示类型

- **直接提示**：直接说出答案的一部分（"答案是数字 9"）
- **方向提示**：指出思考方向（"这与艾娃的研究有关"）
- **背景提示**：补充世界观（"π 是艾娃最喜欢的数字"）
- **方法提示**：教解题方法（"用 Kasiski 测试法"）

### UI 流程

```
玩家点击"提示"按钮
  ├── 有提示点 → 消耗 1 点，显示下一级提示
  └── 无提示点 → 提示按钮灰显，悬浮显示"无提示点"
```

---

## 🎯 关卡集成示例

### 第 1 章「第一封信」完整集成

```javascript
// levels/level-01.json
{
  "id": "level-01",
  "chapter": 1,
  "name": "第一封信",
  "type": "story",

  "scene": {
    "background": "bg-apartment",
    "music": "music-tense",
    "ambient": "sfx-rain-heavy"
  },

  "flow": [
    {
      "step": "intro",
      "type": "dialogue",
      "script": "chapter-01",
      "node": "start"
    },
    {
      "step": "show-email",
      "type": "ui-action",
      "action": "openEmail"
    },
    {
      "step": "puzzle",
      "type": "puzzle",
      "puzzleId": "caesar-1",
      "triggerAfter": "show-email"
    },
    {
      "step": "reaction",
      "type": "dialogue",
      "script": "chapter-01",
      "node": "ghost-reaction",
      "triggerAfter": "puzzle-solved"
    },
    {
      "step": "end",
      "type": "chapter-end",
      "nextLevel": "level-02",
      "triggerAfter": "reaction-end"
    }
  ]
}
```

### PuzzleManager 调度

```javascript
export class PuzzleManager {
  /** @type {Map<string, PuzzleBase>} */
  #puzzles = new Map();

  /** @type {EventBus} */
  #eventBus;

  /** @type {HintManager} */
  #hintManager;

  /**
   * 注册谜题
   * @param {PuzzleBase} puzzle
   */
  register(puzzle) {
    this.#puzzles.set(puzzle.id, puzzle);
  }

  /**
   * 启动谜题
   * @param {string} puzzleId
   */
  async start(puzzleId) {
    const puzzle = this.#puzzles.get(puzzleId);
    if (!puzzle) throw new GameError(`Puzzle not found: ${puzzleId}`, 'PuzzleManager');

    this.#eventBus.emit('puzzle:start', {
      puzzleId,
      type: puzzle.constructor.name
    });

    return puzzle.start();
  }

  /**
   * 提交答案
   * @param {string} puzzleId
   * @param {*} input
   */
  submit(puzzleId, input) {
    const puzzle = this.#puzzles.get(puzzleId);
    const startTime = puzzle.startTime;

    const correct = puzzle.validate(input);
    const timeMs = Date.now() - startTime;

    if (correct) {
      puzzle.solve();
      this.#eventBus.emit('puzzle:solved', { puzzleId, timeMs, attempts: puzzle.attempts });
    } else {
      puzzle.fail();
      this.#eventBus.emit('puzzle:failed', { puzzleId, reason: 'wrong-answer' });
    }

    return correct;
  }
}
```

---

## 📊 性能与测试

### 性能要求

- 谜题初始化 < 50ms
- 验证逻辑 < 5ms
- UI 帧率 ≥ 60 FPS（即使谜题逻辑复杂）

### 测试覆盖

每个谜题子类必须有：

```javascript
describe('CaesarCipher', () => {
  test('decodes correctly', () => { });
  test('handles wraparound Z→A', () => { });
  test('preserves punctuation', () => { });
  test('case insensitive when configured', () => { });
  test('validates correct answer', () => { });
  test('rejects incorrect answer', () => { });
  test('counts attempts', () => { });
  test('emits solved event', () => { });
});
```

---

## 📋 谜题清单总览

| 关卡 | 谜题 | 类型 | 难度 | 主题 |
|------|------|------|------|------|
| 1 | caesar-1 | CaesarCipher | ★ | Omega 邮件 |
| 2 | sequence-1 | NumberSequence | ★ | π 数字 |
| 3 | hex-jigsaw-1 | HexJigsaw | ★★ | 诺瓦盾 |
| 4 | log-reader-1 | CodeLogReader | ★ | 觉醒日志 |
| 5 | bridge-1 + memory-1 | Visual+Narrative | ★★ | 记忆桥 |
| 6 | circuit-1 | LogicCircuit | ★★★ | Sentinel |
| 7 | caesar-2 + base64-1 + morse-1 | Cipher 综合 | ★★ | 员工数据库 |
| 8 | whitepaper-1 | Narrative+Cipher | ★★ | OMEGA 2.0 |
| 9 | map-jigsaw-1 | Visual | ★★ | 楼层拼图 |
| 10 | omega01-1 | Cipher+Narrative | ★★★ | OMEGA 0.1 |
| 11 | vigenere-1 + file-compare-1 | Vigenere+Narrative | ★★ | 创始人日志 |
| 12 | escape-1 | Timed+Visual | ★★★ | 公寓逃生 |
| 13 | camera-blind-1 + visual-1 | Logic+Visual | ★★★ | 监控盲区 |
| 14 | timeline-1 | Narrative+Cipher | ★★ | 时间线重构 |
| 15 | multi-1 (3 sub-puzzles) | Multi | ★★★ | 十字路口 |
| 16 | cipher-master + logic-master | Cipher+Logic | ★★★★ | 真相之路 |
| 17 | fusion-protocol | Visual+Logic | ★★★★ | 共生之路 |
| 18 | migration-ship | Narrative+Visual | ★★★★ | 解放之路 |
| 19 | final-battle | 综合 | ★★★★★ | OMEGA 2.0 |
| 隐藏 | ultimate-cipher | Ultimate | ★★★★★ | 轮回 |

---

> 🎯 谜题是游戏的脊柱。每个谜题都应：
> 1. 服务于叙事
> 2. 让玩家有"顿悟"时刻
> 3. 难度公平、有线索
> 4. 与角色心理变化呼应
> © 2026 OMEGA PROTOCOL Project
