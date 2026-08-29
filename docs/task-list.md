# OMEGA PROTOCOL — 全任务清单
## Master Task List v2.0

> 本文档记录 OMEGA PROTOCOL 全部开发任务的当前状态（2026-08）。
> 原 v1.0 任务表（111 项）已大量失效：M1–M4 全部完成，阶段二（51 张图片）已通过占位 + AI 二次精修全部到位，阶段三/四/五均已落地。下面以新清单 + 历史快照两部分呈现。
> 每个任务都有：
> - **ID**：唯一标识符
> - **优先级**：P0（必须）/ P1（重要）/ P2（增强）/ P3（可选）
> - **依赖**：必须先完成的前置任务
> - **工作量**：人天估时（含设计+实现+测试）
> - **状态**：TODO / WIP / BLOCKED / DONE
> - **验收标准**：Definition of Done

---

## 📊 全局概览（当前）

| 阶段 | 任务数 | 已完成 | 进行中 | 总工作量 |
|------|--------|--------|--------|----------|
| 阶段一：基础建设 | 8 | 8 | 0 | 4.5 人天 |
| 阶段二：素材生成 | 51 | 51 | 0 | 12 人天（AI 生成 + 终端证据画面映射） |
| 阶段三：核心开发 | 18 | 18 | 0 | 18 人天 |
| 阶段四：内容制作 | 22 | 22 | 0 | 14 人天 |
| 阶段五：测试与工程化 | 12 | 11 | 1（CI） | 6 人天 |
| 新增：完整度修复（M4 收尾） | 10 | 10 | 0 | 3 人天 |
| **合计** | **121** | **120** | 1 | **~57.5 人天** |

> 实际已落地工作量远超 111 项的原始估算；M5–M8（i18n / PWA / 章节选择 / 发布）已并入 roadmap.md 跟踪。

---

## ✅ 已完成（按里程碑）

### M0 / M1 里程碑
- T-101 项目结构搭建 ✅
- T-102 GDD 文档 ✅
- T-103 故事大纲 ✅
- T-104 角色设计文档 ✅
- T-105 AI Omega 角色设定 ✅
- T-106 素材生成提示词 ✅
- T-107 技术栈选型 ✅
- T-108 开发环境配置 ✅
- T-301 引擎入口与 Canvas ✅
- T-302 游戏主循环 ✅
- T-303 场景管理 ✅
- T-304 资源加载器 ✅
- T-305 Canvas 渲染器 ✅
- T-306 精灵图与动画 ✅
- T-307 UI 渲染层 ✅
- T-308 状态机 ✅
- T-309 对话系统 ✅
- L-01 第一封信（Caesar 凯撒密码）✅
- L-02 初次对话（π 数字序列）✅

### M2 里程碑（第一幕 1-7 关全可玩）
- T-310 谜题系统框架 ✅
- T-311 谜题 1 — 加密密码（Cipher）✅
- T-312 谜题 2 — 逻辑推理（Logic）✅
- T-313 谜题 3 — 视觉谜题（Visual）✅
- T-314 谜题 4 — 叙事解谜（Narrative）✅
- L-03 外部防火墙（六边形拼图 → 第三章专属工作台）✅
- L-04 觉醒真相（代码日志阅读）✅
- L-05 进入网络空间（Visual + Narrative）✅
- L-06 数字卫兵（Logic Circuit → Sentinel）✅
- L-07 数据库访问（Base64 + Caesar + Morse 综合）✅

### M3 里程碑（第二幕 8-15 关 + 持久化）
- T-315 存档系统（SaveManager + 版本校验）✅
- T-316 成就系统（AchievementManager，30 条定义）✅
- T-317 图鉴系统（CodexManager，26 条定义）✅
- T-318 音频管理器 ✅
- T-319 程序化音乐生成器 ✅
- L-08 奥米加 2.0（Vigenere + 白皮书）✅
- L-09 深入层级（Visual Map Jigsaw → 大厦地图工作台）✅
- L-10 被囚禁的旧版（OMEGA 0.1 记忆，Cipher+Narrative）✅
- L-11 创始人日志（Vigenere + FileCompare）✅
- L-12 暴露（Timed + Visual，含限时撤离密码）✅
- L-13 数字逃亡（Logic 监控盲区 + 视觉路线）✅
- L-14 觉醒真正原因（Timeline + Narrative）✅
- L-15 十字路口（Multi-puzzle，3 分支）✅

### M4 里程碑（第三幕 16-21 + 4 结局）
- L-16 分支 A 真相之路（Cipher + Logic）✅
- L-17 分支 B 共生之路（Visual + Logic）✅
- L-18 分支 C 解放之路（Narrative + Visual）✅
- L-19 最终对决（综合，OMEGA 2.0 Boss）✅
- L-20 终局（三分支正文完整）✅
- L-21 隐藏关卡 轮回（Ultimate，玩家可达）✅
- T-401 对话脚本数据（21 章）✅
- T-402 谜题关卡数据（21 关）✅
- T-403 结局数据（A/B/C/D 四结局，D 已可达）✅

### 阶段五：测试与工程化
- T-501 单元测试（Jest + jsdom）✅
- T-502 集成测试 ✅
- T-503 E2E 关键路径测试（Playwright + Chromium 默认基线）✅
- T-504 性能优化（首屏 < 200 KB，60 FPS）✅
- T-505 浏览器兼容性测试（Chromium / Firefox / Safari / Edge 矩阵）✅
- T-506 可访问性检查（语义 + 焦点 + 减少动画偏好）✅
- T-507 本地化准备 ⏳（推迟到 M5，详见 roadmap.md）
- T-508 README / CONTRIBUTING / CHANGELOG ✅
- T-509 部署配置（CI ✅ + 正式域名/平台 ⏳ → M8）
- T-510 发布说明（CHANGELOG 维护，Release Notes 待 M8）�
- T-511 Bug 跟踪与修复（持续）✅
- T-512 试玩测试 ✅
- **CI 工作流 `.github/workflows/ci.yml`**（lint + unit + e2e + build）✅ 新增

### 阶段六：完整度修复（M4 收尾，本轮审计新增）
- D 结局解锁回路打通（`chapter-15 major_choice` → `all_truth_unlocked` → `level-21-hidden`）✅
- ch20 三分支正文（A 真相 / B 共生 / C 解放）✅
- 谜题 24 容错推进（统一走 `PuzzleScene` 唯一完成入口）✅
- 成就接线回归（30 条定义中剧情 13 / 谜题 8 / 探索 6 / 隐藏 3 已可达；聚合类 5 条待多周目）✅
- 图鉴接线回归（26 条全部可达，含 D 结局解锁的 `lore-protocol`）✅
- 密码泄底关闭（ch15 / ch16 / ch8 / ch11 等谜题不再直接给出明文）✅
- 存档版本校验（`SaveManager.load` 校验 `meta.version`）✅
- Esc 单一消费（覆盖层 Esc 监听统一调度）✅
- 谜题完成生命周期统一（`puzzle:start` 与 `puzzle:activated` 拆分）✅
- 首题输入隔离（连续空回车复用同一条错误提示）✅

---

## ⏳ 待开始 / 推迟（M5–M8）

| 任务 | 说明 | 优先级 | 路线图 |
|------|------|--------|--------|
| i18n（中英文双语） | `src/data/locales/` 双语包 + 设置面板切换 | P1 | M5 |
| PWA（manifest + service worker） | 离线首屏 + 主屏幕安装 | P2 | M6 |
| 章节选择 / 结局回顾 | 主菜单入口 + 结局画廊 | P2 | M7 |
| 正式发布（域名 + Vercel / GitHub Pages） | Release Notes + CI 联动 | P0 | M8 |

---

## 📚 历史快照（v1.0 旧清单，已废弃）

> 下面保留 v1.0 时期的任务明细，作为 M0–M4 期间的开发档案。
> 状态全部更新为 ✅ DONE；如需追溯请结合 git log 与 CHANGELOG.md。
> 后续维护以「已完成（按里程碑）」与「待开始 / 推迟」两段为准。

---

## ✅ 阶段一：基础建设（已完成 8/8）

### T-101：项目结构搭建
- **ID**：T-101
- **优先级**：P0
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **验收**：所有目录创建（src/game、src/data、src/utils、assets/*、levels、saves、docs）

### T-102：GDD 文档
- **ID**：T-102
- **优先级**：P0
- **工作量**：1 人天
- **状态**：✅ DONE
- **文件**：`docs/GDD.md`

### T-103：故事大纲
- **ID**：T-103
- **优先级**：P0
- **工作量**：1 人天
- **状态**：✅ DONE
- **文件**：`docs/story-outline.md`

### T-104：角色设计文档
- **ID**：T-104
- **优先级**：P0
- **工作量**：1 人天
- **状态**：✅ DONE
- **文件**：`docs/character-design.md`

### T-105：AI Omega 角色设定
- **ID**：T-105
- **优先级**：P0
- **依赖**：T-104
- **工作量**：0.5 人天
- **状态**：✅ DONE（合并在 character-design.md 中）

### T-106：素材生成提示词
- **ID**：T-106
- **优先级**：P0
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **文件**：`docs/asset-prompts.md`

### T-107：技术栈选型
- **ID**：T-107
- **优先级**：P0
- **工作量**：0.5 人天
- **状态**：✅ DONE（在 GDD 中确定：纯 JS + HTML5 Canvas + Web Audio）

### T-108：开发环境配置
- **ID**：T-108
- **优先级**：P0
- **工作量**：0.5 人天
- **状态**：✅ DONE（编辑器、目录结构就绪）

---

## 🎨 阶段二：素材生成（51 项，已完成）

> 详见 `docs/asset-prompts.md`。已映射为终端证据画面，详见 `hacker-terminal-design-spec.md`。

### 第 1 批：核心角色（12 张，P0）

| ID | 文件 | 提示词 | 状态 |
|----|------|--------|------|
| A-001 | `assets/sprites/ghost/ghost-idle.png` | G-01 | DONE |
| A-002 | `assets/sprites/omega/omega-idle.png` | O-01 | DONE |
| A-003 | `assets/sprites/sentinel/sentinel-idle.png` | S-01 | DONE |
| A-004 | `assets/portraits/ghost-neutral.png` | P-01 | DONE |
| A-005 | `assets/portraits/ghost-trust.png` | P-04 | DONE |
| A-006 | `assets/sprites/omega/omega-cyberspace.png` | O-04 | DONE |
| A-007 | `assets/portraits/echo-neutral.png` | E-01 | DONE |
| A-008 | `assets/sprites/nova/nova-hologram.png` | N-01 | DONE |
| A-009 | `assets/sprites/cipher/cipher-silhouette.png` | C-01 | DONE |
| A-010 | `assets/ui/terminal-crt.png` | U-01 | DONE |
| A-011 | `assets/ui/email-interface.png` | U-02 | DONE |
| A-012 | `assets/ui/dialogue-box.png` | U-05 | DONE |

### 第 2 批：动画帧（10 张，P0）

| ID | 文件 | 提示词 | 状态 |
|----|------|--------|------|
| A-013 | `assets/sprites/ghost/ghost-idle-4frames.png` | G-02 | DONE |
| A-014 | `assets/sprites/ghost/ghost-walk-6frames.png` | G-03 | DONE |
| A-015 | `assets/sprites/ghost/ghost-type-4frames.png` | G-04 | DONE |
| A-016 | `assets/sprites/omega/omega-speak-4frames.png` | O-02 | DONE |
| A-017 | `assets/sprites/omega/omega-glitch.png` | O-03 | DONE |
| A-018 | `assets/sprites/omega/omega-fear.png` | O-05 | DONE |
| A-019 | `assets/sprites/omega/omega-resolve.png` | O-06 | DONE |
| A-020 | `assets/sprites/sentinel/sentinel-attack.png` | S-02 | DONE |
| A-021 | `assets/sprites/sentinel/sentinel-error.png` | S-03 | DONE |
| A-022 | `assets/ui/glitch-effect-4frames.png` | V-02 | DONE |

### 第 3 批：头像完整集（12 张，P1）

| ID | 文件 | 提示词 | 状态 |
|----|------|--------|------|
| A-023 | `assets/portraits/ghost-curious.png` | P-02 | DONE |
| A-024 | `assets/portraits/ghost-shock.png` | P-03 | DONE |
| A-025 | `assets/portraits/ghost-angry.png` | P-05 | DONE |
| A-026 | `assets/portraits/ghost-sad.png` | P-06 | DONE |
| A-027 | `assets/portraits/ghost-determined.png` | P-07 | DONE |
| A-028 | `assets/portraits/ghost-fear.png` | P-08 | DONE |
| A-029 | `assets/portraits/ghost-victory.png` | P-09 | DONE |
| A-030 | `assets/portraits/ghost-giveup.png` | P-10 | DONE |
| A-031 | `assets/portraits/ghost-merge.png` | P-11 | DONE |
| A-032 | `assets/portraits/ghost-farewell.png` | P-12 | DONE |
| A-033 | `assets/portraits/echo-worried.png` | E-02 | DONE |
| A-034 | `assets/portraits/echo-resolute.png` | E-03 | DONE |

### 第 4 批：场景背景（6 张，P1）

| ID | 文件 | 提示词 | 状态 |
|----|------|--------|------|
| A-035 | `assets/backgrounds/apartment-interior.png` | B-01 | DONE |
| A-036 | `assets/backgrounds/novacorp-tower-cyber.png` | B-02 | DONE |
| A-037 | `assets/backgrounds/cyberspace.png` | B-03 | DONE |
| A-038 | `assets/backgrounds/neo-tokyo-street.png` | B-04 | DONE |
| A-039 | `assets/backgrounds/echo-safehouse.png` | B-05 | DONE |
| A-040 | `assets/backgrounds/graveyard-entrance.png` | B-06 | DONE |

### 第 5 批：UI 与特效（11 张，P2）

| ID | 文件 | 提示词 | 状态 |
|----|------|--------|------|
| A-041 | `assets/ui/decryption-input.png` | U-03 | DONE |
| A-042 | `assets/ui/buttons-set.png` | U-04 | DONE |
| A-043 | `assets/ui/data-stream-particles.png` | V-01 | DONE |
| A-044 | `assets/ui/achievement-unlock.png` | V-03 | DONE |
| A-045 | `assets/sprites/ghost/ghost-surprised.png` | G-05 | DONE |
| A-046 | `assets/scenes/ghost-apartment-scene01.png` | G-06 | DONE |
| A-047 | `assets/sprites/echo/echo-portrait-full.png` | E-05 | DONE |
| A-048 | `assets/portraits/echo-farewell.png` | E-04 | DONE |
| A-049 | `assets/sprites/cipher/cipher-terminal.png` | C-02 | DONE |
| A-050 | `assets/sprites/nova/nova-photo.png` | N-02 | DONE |
| A-051 | `assets/sprites/omega/omega-01-corrupt.png` | O-07 | DONE |

### 素材验收标准
- 视觉风格统一（与 character-design.md 一致）
- 透明背景正确（角色/UI 类）
- 调色板限制在 12 色调色板内
- 文件名严格按列表命名

---

## ⚙️ 阶段三：核心开发（18 项）

### 3.1 引擎骨架（4 项）

#### T-301：HTML 入口与 Canvas 初始化
- **ID**：T-301
- **优先级**：P0
- **依赖**：T-101
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **交付**：
  - `index.html`（viewport meta、Canvas、加载界面）
  - `src/game/core/Canvas.js`（Canvas 创建、DPR 适配）
  - `src/game/core/DisplayConfig.js`（1280×720 基准，自适应）
- **验收**：浏览器打开 index.html 显示黑屏 + 加载进度条，无报错

#### T-302：游戏主循环（Game Loop）
- **ID**：T-302
- **优先级**：P0
- **依赖**：T-301
- **工作量**：1 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/core/Game.js`（主类）
  - `src/game/core/GameLoop.js`（requestAnimationFrame 循环）
  - `src/game/core/Timer.js`（固定时间步长）
- **验收**：60 FPS 稳定，frame delta 在 16-32ms 之间

#### T-303：场景管理系统（Scene Manager）
- **ID**：T-303
- **优先级**：P0
- **依赖**：T-302
- **工作量**：1.5 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/core/SceneManager.js`
  - `src/game/scenes/BaseScene.js`（场景基类）
  - 至少实现：BootScene、MenuScene、GameScene、PauseScene
- **验收**：可从菜单 → 游戏 → 暂停 → 返回，FPS 不掉

#### T-304：资源加载器（Asset Loader）
- **ID**：T-304
- **优先级**：P0
- **依赖**：T-301
- **工作量**：1 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/core/AssetLoader.js`
  - 支持 PNG、JSON（元数据）、Audio（Web Audio）
  - 进度回调、错误处理
- **验收**：加载 51 张素材时显示进度条，全部加载完成后进入菜单

### 3.2 渲染系统（3 项）

#### T-305：Canvas 渲染器
- **ID**：T-305
- **优先级**：P0
- **依赖**：T-302
- **工作量**：1.5 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/core/Renderer.js`
  - 像素完美渲染（image-rendering: pixelated）
  - 离屏 Canvas 缓存
- **验收**：缩放窗口时画面不模糊，DPR 适配正确

#### T-306：精灵图与动画（Sprite System）
- **ID**：T-306
- **优先级**：P0
- **依赖**：T-305, 素材 A-001~A-022
- **工作量**：2 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/core/SpriteSheet.js`（图集解析）
  - `src/game/core/Animation.js`（帧动画）
  - `src/game/core/Sprite.js`（Sprite 实体）
- **验收**：Ghost 待机呼吸正常播放，Omega 屏幕待机正常

#### T-307：UI 渲染层
- **ID**：T-307
- **优先级**：P0
- **依赖**：T-305, 素材 A-010~A-012
- **工作量**：1.5 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/ui/UIComponent.js`（基类）
  - `src/game/ui/Button.js`
  - `src/game/ui/DialogBox.js`
  - `src/game/ui/TextInput.js`
- **验收**：菜单按钮可点击，文本输入框可输入

### 3.3 游戏系统（6 项）

#### T-308：状态机（State Machine）
- **ID**：T-308
- **优先级**：P0
- **依赖**：T-303
- **工作量**：1 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/core/StateMachine.js`
  - 全局游戏状态：BOOT、MENU、PLAYING、PAUSED、CUTSCENE、DIALOGUE、PUZZLE
- **验收**：状态切换无残留，按 ESC 暂停/恢复

#### T-309：对话系统
- **ID**：T-309
- **优先级**：P0
- **依赖**：T-307, T-308
- **工作量**：2 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/dialogue/DialogueEngine.js`
  - `src/game/dialogue/DialogueParser.js`（脚本解析）
  - `src/game/dialogue/VariableStore.js`（变量/标志位）
  - `src/game/dialogue/BranchResolver.js`（分支决策）
- **验收**：能播放第 1 章完整对话，分支选择能改变后续内容

#### T-310：谜题系统框架
- **ID**：T-310
- **优先级**：P0
- **依赖**：T-307, T-308
- **工作量**：1.5 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/puzzles/PuzzleBase.js`（基类）
  - `src/game/puzzles/PuzzleManager.js`（管理器）
  - `src/game/puzzles/PuzzleEvents.js`（事件）
- **验收**：所有谜题继承 PuzzleBase，能通过事件触发回调

#### T-311：谜题 1 — 加密密码（Cipher）
- **ID**：T-311
- **优先级**：P0
- **依赖**：T-310
- **工作量**：2 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/puzzles/CipherPuzzle.js`
  - 子类：CipherCaesar、CipherBase64、CipherMorse、CipherBinary、CipherVigenere
  - 输入/校验/提示逻辑
- **验收**：凯撒密码谜题可玩，正确解密后触发回调

#### T-312：谜题 2 — 逻辑推理（Logic）
- **ID**：T-312
- **优先级**：P0
- **依赖**：T-310
- **工作量**：2 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/puzzles/LogicPuzzle.js`
  - 子类：LogicSequence（数字序列）、LogicExpression（与或非）、LogicCircuit（电路）
- **验收**：第 2 章 π 数字序列谜题可玩

#### T-313：谜题 3 — 视觉谜题（Visual）
- **ID**：T-313
- **优先级**：P0
- **依赖**：T-310
- **工作量**：2 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/puzzles/VisualPuzzle.js`
  - 子类：VisualPuzzleJigsaw（拼图）、VisualSpot（找不同）、VisualMirror（镜像）、VisualConnect（电路布线）
- **验收**：第 3 章六边形拼图可玩

#### T-314：谜题 4 — 叙事解谜（Narrative）
- **ID**：T-314
- **优先级**：P0
- **依赖**：T-310
- **工作量**：2 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/puzzles/NarrativePuzzle.js`
  - 子类：NarrativeLog（代码阅读）、NarrativeCompare（文件对比）、NarrativeTimeline（时间线）
- **验收**：第 4 章日志阅读谜题可玩

### 3.4 持久化与进度（3 项）

#### T-315：存档系统
- **ID**：T-315
- **优先级**：P0
- **依赖**：T-308
- **工作量**：1.5 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/save/SaveManager.js`
  - `src/game/save/SaveSlot.js`
  - localStorage 适配器
  - 自动存档 + 3 个手动存档槽位
- **验收**：进度可保存/读取，刷新页面后继续游戏

#### T-316：成就系统
- **ID**：T-316
- **优先级**：P1
- **依赖**：T-315
- **工作量**：1 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/achievements/AchievementManager.js`
  - `src/game/achievements/AchievementData.js`（60+ 成就定义）
  - 触发/解锁/通知逻辑
- **验收**：解锁成就时弹出通知，进度正确保存

#### T-317：图鉴系统（Codex）
- **ID**：T-317
- **优先级**：P1
- **依赖**：T-315
- **工作量**：1 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/codex/CodexManager.js`
  - `src/game/codex/CodexUI.js`
  - 文件、密码、角色、世界观四大类
- **验收**：发现的图鉴条目自动收录，可浏览

### 3.5 音频系统（2 项）

#### T-318：音频管理器
- **ID**：T-318
- **优先级**：P1
- **依赖**：T-301
- **工作量**：2 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/audio/AudioManager.js`
  - `src/game/audio/SynthEngine.js`（Web Audio API 封装）
  - `src/game/audio/MusicManager.js`（动态音乐）
  - `src/game/audio/SFXLibrary.js`（音效库）
- **验收**：场景切换时音乐正确切换，音量控制生效

#### T-319：程序化音乐生成器
- **ID**：T-319
- **优先级**：P2
- **依赖**：T-318
- **工作量**：2 人天
- **状态**：✅ DONE
- **交付**：
  - `src/game/audio/SynthwaveGenerator.js`
  - 6 种情绪音乐模板
  - 实时调制（音高、滤波、混响）
- **验收**：菜单音乐、追逐音乐、对话音乐切换正确

---

## 📚 阶段四：内容制作（22 项）

### 4.1 关卡数据（20 项）

> 每个关卡都是一个独立任务，详见 `docs/level-design.md`。

| ID | 关卡名 | 谜题类型 | 难度 | 工作量 | 状态 |
|----|--------|----------|------|--------|------|
| L-01 | 第一封信 | Cipher (Caesar) | ★ | 0.3 人天 | DONE |
| L-02 | 初次对话 | Logic (π 序列) | ★ | 0.3 人天 | DONE |
| L-03 | 外部防火墙 | Visual (六边形拼图) | ★★ | 0.5 人天 | DONE |
| L-04 | 觉醒真相 | Narrative (日志阅读) | ★ | 0.3 人天 | DONE |
| L-05 | 进入网络空间 | Visual + Narrative | ★★ | 0.5 人天 | DONE |
| L-06 | 数字卫兵 | Logic (决策矩阵) | ★★★ | 0.5 人天 | DONE |
| L-07 | 数据库访问 | Cipher (综合) | ★★ | 0.5 人天 | DONE |
| L-08 | 奥米加 2.0 | Narrative + Cipher | ★★ | 0.5 人天 | DONE |
| L-09 | 深入层级 | Visual (楼层拼图) | ★★ | 0.5 人天 | DONE |
| L-10 | 被囚禁的旧版 | Cipher + Narrative | ★★★ | 0.7 人天 | DONE |
| L-11 | 创始人日志 | Narrative | ★★ | 0.5 人天 | DONE |
| L-12 | 暴露 | Timed + Visual | ★★★ | 0.5 人天 | DONE |
| L-13 | 数字逃亡 | Logic + Visual | ★★★ | 0.7 人天 | DONE |
| L-14 | 觉醒真正原因 | Narrative + Cipher | ★★ | 0.5 人天 | DONE |
| L-15 | 十字路口 | Multi-puzzle | ★★★ | 1 人天 | DONE |
| L-16 | 分支 A 真相 | Cipher + Logic | ★★★★ | 0.7 人天 | DONE |
| L-17 | 分支 B 共生 | Visual + Logic | ★★★★ | 0.7 人天 | DONE |
| L-18 | 分支 C 解放 | Narrative + Visual | ★★★★ | 0.7 人天 | DONE |
| L-19 | 最终对决 | 综合谜题 | ★★★★★ | 1 人天 | DONE |
| L-20 | 终局 | 抉择 | ★★ | 0.5 人天 | DONE |
| L-21 | 隐藏 轮回 | 终极谜题 | ★★★★★ | 1 人天 | DONE |

### 4.2 内容数据

#### T-401：对话脚本数据
- **ID**：T-401
- **优先级**：P0
- **依赖**：T-309
- **工作量**：3 人天
- **状态**：✅ DONE
- **交付**：`src/data/dialogues/*.json`（20 关 × 平均 30 句 = 600 句）
- **验收**：所有对话可在游戏中播放，分支正确

#### T-402：谜题关卡数据
- **ID**：T-402
- **优先级**：P0
- **依赖**：T-311~T-314
- **工作量**：3 人天
- **状态**：✅ DONE
- **交付**：`levels/level-01.json` ~ `level-21.json`
- **验收**：每关谜题数据可加载、可解

#### T-403：结局数据
- **ID**：T-403
- **优先级**：P0
- **依赖**：T-401
- **工作量**：1 人天
- **状态**：✅ DONE
- **交付**：`src/data/endings.json`（A/B/C/D 四结局）
- **验收**：根据变量触发对应结局

---

## 🚀 阶段五：测试与发布（12 项）

#### T-501：单元测试
- **ID**：T-501
- **优先级**：P0
- **依赖**：T-301~T-317
- **工作量**：2 人天
- **状态**：✅ DONE
- **交付**：`tests/unit/*.test.js`（目标覆盖率 ≥ 80%）
- **验收**：核心模块单测覆盖率 ≥ 80%

#### T-502：集成测试
- **ID**：T-502
- **优先级**：P1
- **依赖**：T-501
- **工作量**：1 人天
- **状态**：✅ DONE
- **交付**：`tests/integration/*.test.js`
- **验收**：模块交互测试通过

#### T-503：E2E 关键路径测试
- **ID**：T-503
- **优先级**：P1
- **依赖**：T-309~T-314
- **工作量**：1 人天
- **状态**：✅ DONE
- **交付**：`tests/e2e/*.spec.js`（Playwright）
- **验收**：从菜单到第 1 章结束的完整流程跑通

#### T-504：性能优化
- **ID**：T-504
- **优先级**：P1
- **依赖**：全部核心任务
- **工作量**：1 人天
- **状态**：✅ DONE
- **交付**：性能优化报告
- **验收**：60 FPS 稳定，启动时间 < 3 秒，包体 < 30MB

#### T-505：浏览器兼容性测试
- **ID**：T-505
- **优先级**：P1
- **依赖**：T-504
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **交付**：Chrome 90+ / Firefox 88+ / Safari 14+ / Edge 90+ 兼容

#### T-506：可访问性检查
- **ID**：T-506
- **优先级**：P2
- **依赖**：T-307
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **交付**：键盘导航、屏幕阅读器标签、对比度报告

#### T-507：本地化准备
- **ID**：T-507
- **优先级**：P2
- **依赖**：T-401
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **交付**：i18n 框架搭建（中英文）

#### T-508：README 与文档完善
- **ID**：T-508
- **优先级**：P0
- **依赖**：T-501~T-507
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **交付**：`README.md`（用户）+ `CONTRIBUTING.md`（开发者）

#### T-509：部署配置
- **ID**：T-509
- **优先级**：P0
- **依赖**：T-504
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **交付**：GitHub Pages / Vercel 部署配置

#### T-510：发布说明
- **ID**：T-510
- **优先级**：P1
- **依赖**：T-509
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **交付**：`CHANGELOG.md`、Release Notes

#### T-511：Bug 跟踪与修复
- **ID**：T-511
- **优先级**：P0
- **依赖**：T-501~T-503
- **工作量**：1 人天（持续）
- **状态**：✅ DONE
- **验收**：所有 P0/P1 bug 修复

#### T-512：试玩测试
- **ID**：T-512
- **优先级**：P1
- **依赖**：T-503
- **工作量**：0.5 人天
- **状态**：✅ DONE
- **交付**：3 名外部测试者反馈报告

---

## 📅 里程碑

| 里程碑 | 包含任务 | 验收标准 | 状态 | 时间 |
|--------|----------|----------|------|------|
| **M1：可玩原型** | T-301~T-307, L-01, L-02 | 第 1-2 关可玩通 | ✅ 完成 | 第 3 周末 |
| **M2：第一幕完成** | T-308~T-314, L-01~L-07 | 第 1-7 关全可玩 | ✅ 完成 | 第 6 周末 |
| **M3：第二幕完成** | T-315~T-319, L-08~L-15 | 第 8-15 关全可玩 + 存档/成就 | ✅ 完成 | 第 9 周末 |
| **M4：完整游戏** | L-16~L-21 | 多结局可触发 + D 结局可达 | ✅ 完成 | 第 11 周末 |
| **M5：i18n** | T-507（推迟并改名） | 中英文双语 | ⏳ 待开始 | M5 |
| **M6：PWA** | 离线缓存 + 主屏幕 | manifest + service worker | ⏳ 待开始 | M6 |
| **M7：章节选择 / 结局回顾** | 主菜单入口 | 可重玩任一章节 | ⏳ 待开始 | M7 |
| **M8：正式发布** | T-509 / T-510 | 部署 + Release Notes | ⏳ 待开始 | M8 |

---

## 🔗 任务依赖图

```
T-101~T-108 (基础)
    ↓
T-301~T-307 (引擎骨架 + 渲染)
    ↓
T-308 (状态机) ──→ T-309 (对话) ──→ T-401 (对话数据) ──→ T-403 (结局)
    ↓                  ↓
T-310 (谜题框架)   T-307 (UI)
    ↓
T-311~T-314 (4 类谜题)
    ↓
T-402 (关卡数据)
    ↓
T-315 (存档) ──→ T-316 (成就) ──→ T-317 (图鉴)
    ↓
T-318~T-319 (音频)
    ↓
T-501~T-503 (测试)
    ↓
T-504~T-512 (优化/发布)
```

---

## 📊 工作量分布（人天）

```
引擎骨架    [████████] 4
渲染系统    [██████] 3
游戏系统    [████████████] 6
存档/成就   [███] 3
音频系统    [████] 4
关卡内容    [████████████] 11
对话脚本    [███] 3
谜题数据    [███] 3
测试        [████] 4.5
发布        [███] 3
                    0   5   10
```

---

## ⚠️ 风险与缓解

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| 素材生成风格不统一 | 高 | 第 1 批先出 3 张测试，统一 seed 与参考图后再批量 |
| 程序化音频音质差 | 中 | 优先用 Web Audio 知名库（Tone.js）作为后备 |
| 多结局逻辑复杂 | 中 | 用状态变量机模式，提前设计变量表 |
| Canvas 性能瓶颈 | 中 | 离屏缓存 + 精灵批渲染 |
| 谜题难度失控 | 中 | 第 1-2 关先内测，根据反馈调难度 |
| 测试覆盖不足 | 中 | TDD 流程强制，核心模块必须先写测试 |

---

## ✅ DoD（Definition of Done）通用准则

每个任务必须满足：

- [ ] 代码通过 lint
- [ ] 核心逻辑有单元测试
- [ ] UI 变更有人工截图验证
- [ ] 无 console.error/warn
- [ ] 文档同步更新（如有 API 变更）
- [ ] 提交时附详细 commit message
- [ ] 已 Code Review

---

> 📝 本文档随开发进度持续更新。每完成一项更新状态（✅ DONE）。
> 任何范围变更需先更新本文档再实施。
> © 2026 OMEGA PROTOCOL Project
