# OMEGA PROTOCOL

> 一款赛博朋克风格的像素解密游戏

**OMEGA PROTOCOL** 是一个剧情驱动的混合解谜冒险游戏，讲述一名被神秘 AI「奥米加」选中的黑客的故事。玩家将帮助奥米加破解层层加密、穿越数字迷宫，最终决定这场人机对话的结局。

![Banner](docs/assets/banner.png)

## 📸 游戏截图

| 主菜单 | 游戏画面 |
| --- | --- |
| ![主菜单](test-screenshots/final-menu.png) | ![游戏画面](test-screenshots/02-game.png) |

| 黑客终端对话 | 解谜工作台 |
| --- | --- |
| ![黑客终端](test-screenshots/hacker-ghost-dialogue.png) | ![十六进制工作台](test-screenshots/chapter-03-hex-workspace.png) |

更多截图见 [`test-screenshots/`](test-screenshots/)。

---

## ✨ 特性

- 🎭 **21 个章节（20 主线 + 1 隐藏）+ 4 结局**（A 真相 / B 共生 / C 解放 / D 轮回；D 通过 `chapter-15 major_choice` 真相达成后经隐藏章节解锁，玩家可达）
- 🧩 **4 大谜题类型**：加密密码 / 逻辑推理 / 视觉谜题 / 叙事解谜（共 6 个源文件：4 类 + `GenericAnswer` + `PuzzleBase`）
- 🎨 **黑客终端取证风 / Forensic Terminal / Evidence Workstation**（石墨底色 + 灰绿文本 + 硬边框 + 编号命令 + 终端证据画面；旧的「32-bit HD-2D 像素风 + 霓虹朋克美学」已废弃）
- 🎵 **程序化生成的 Synthwave 音乐**（Web Audio API）
- � **3 个手动存档槽位 + 3 个循环自动存档槽位 + 存档版本校验**
- 🏆 **30 条成就定义 + 26 条图鉴条目**（成就与图鉴均已接入存档/通知管线；具体可达性见 CHANGELOG）
- 🌍 **中英文双语支持**（规划中，详见路线图 M5）
- 📱 **响应式设计**，支持移动端（390px 窄屏回归已加入 E2E）

---

## 🚀 快速开始

### 环境要求

- Node.js >= 18
- 现代浏览器（Chrome 90+ / Firefox 88+ / Safari 14+ / Edge 90+）

### 安装

```bash
# 克隆仓库
git clone <repo-url>
cd 像素解密

# 安装依赖
npm install

# 生成占位资源（图片生成前）
npm run placeholders

# 启动开发服务器
npm run dev

# 打开浏览器访问 http://localhost:3000
```

### 可用脚本

```bash
npm run dev              # 启动开发服务器
npm run build            # 生产构建
npm run preview          # 预览生产构建
npm run test             # 运行单元测试
npm run test:unit        # 仅单元测试
npm run test:e2e         # Chromium 关键路径测试（默认、可复现）
npm run test:e2e:all     # Chromium + Firefox 跨浏览器测试
npm run playwright:install # 首次运行跨浏览器测试前下载所需浏览器
npm run test:coverage    # 测试覆盖率
npm run lint             # 代码检查
npm run format           # 代码格式化
npm run placeholders     # 生成占位 SVG 资源
npm run validate         # 验证数据格式
npm run audit:playability # 审计 21 个章节的谜题触发、答案与完成事件
```

运行 `npm run test:e2e:all` 前，请先执行 `npm run playwright:install`；默认的 `npm run test:e2e` 仅验证已随项目配置的 Chromium 基线，以确保本地与持续集成环境能快速、稳定地反馈关键流程问题。

---

## 📁 项目结构

```
像素解密/
├── docs/                      # 设计文档
│   ├── GDD.md               # 游戏设计文档
│   ├── story-outline.md    # 剧情大纲
│   ├── character-design.md  # 角色设计
│   ├── asset-prompts.md     # 51 张图片的生成提示词
│   ├── architecture.md      # 引擎架构
│   ├── technical-spec.md    # 技术规范
│   ├── puzzle-system.md     # 谜题系统
│   ├── dialogue-system.md   # 对话系统
│   ├── level-design.md      # 关卡设计
│   ├── save-achievement.md  # 存档/成就系统
│   ├── audio-system.md      # 音频系统
│   ├── story-script.md      # 完整剧情脚本
│   ├── task-list.md         # 全任务清单
│   └── roadmap.md           # 开发路线图
│
├── src/                       # 源代码
│   ├── main.js              # 入口
│   ├── platform/            # 平台适配层
│   ├── game/
│   │   ├── core/            # 引擎核心
│   │   ├── scenes/          # 场景
│   │   ├── ui/              # UI 组件
│   │   ├── dialogue/        # 对话系统
│   │   ├── puzzles/         # 谜题系统
│   │   ├── save/            # 存档
│   │   ├── achievements/    # 成就
│   │   ├── codex/           # 图鉴
│   │   └── audio/           # 音频
│   └── data/
│       └── dialogues/       # 21 个章节对话 JSON
│
├── levels/                    # 21 个关卡 JSON
├── assets/                    # 静态资源（51 张图）
├── audio/                     # 程序化音频
├── tests/                     # 测试
├── scripts/                   # 构建/工具脚本
└── public/                    # 公共文件
```

---

## 🎮 游戏玩法

### 4 大谜题类型

1. **加密密码（Cipher）**
   - 凯撒密码、维吉尼亚密码、Base64、摩斯电码、二进制
   - 玩家通过分析、推理破解加密文本

2. **逻辑推理（Logic）**
   - 数字序列、布尔逻辑、逻辑电路
   - 考验数学与逻辑能力

3. **视觉谜题（Visual）**
   - 六边形拼图、找不同、镜像翻转、电路布线
   - 考验观察力和动手能力

4. **叙事解谜（Narrative）**
   - 代码日志阅读、文件对比、时间线重构
   - 考验阅读理解与推理能力

### 操作

| 按键 | 操作 |
|------|------|
| `Space` / `Enter` | 继续对话 / 确认选项 |
| `S` | 快速跳过对话段落 |
| `1-9` | 快速选择剧情选项 |
| `Esc` | 暂停 / 退出覆盖层 / 返回上一级 |
| `↑↓←→` / `WASD` | 选择选项（部分谜题工作台） |

> 提示键 (`H`) 是谜题界面内部的 `HINT` 按钮，不是全局热键；图鉴、地图、存档当前通过主菜单进入，不绑定 `Tab` / `M` / `I` 键。具体键位以 `src/game/ui/HUD.js:275-283` 的 KEYMAP 浮层为准。

---

## 🛠️ 技术栈

- **核心**：纯 JavaScript（ES2022+）+ HTML5 Canvas
- **无框架依赖**：原生 DOM API
- **渲染**：Canvas 2D
- **音频**：Web Audio API（程序化合成）
- **存储**：localStorage
- **构建**：Vite
- **测试**：Jest + Playwright
- **代码质量**：ESLint + Prettier

---

## 📊 当前状态

| 阶段 | 状态 |
|------|------|
| 设计文档 | ✅ 完成 |
| 引擎核心 | ✅ 完成 |
| 对话系统 | ✅ 完成 |
| 谜题系统 | ✅ 完成（4 大类 + GenericAnswer，共 6 文件） |
| 关卡数据 | ✅ 完成（21 章） |
| 21 个对话脚本 | ✅ 完成 |
| 51 张图片素材 | ✅ 完成（已映射为终端证据画面） |
| 单元测试 | ✅ 完成 |
| E2E 关键路径测试 | ✅ 完成（Chromium 基线 + 跨浏览器矩阵） |
| 端到端完整通关回归 | ✅ 完成（六并发玩家路径） |
| 部署 / CI | 🟡 CI 工作流已配置，部署待上线（详见 M5） |

---

## 🎯 开发路线图

| 里程碑 | 目标 | 状态 |
|--------|------|------|
| **M1** | 引擎骨架 + 首两关可玩 | ✅ 完成 |
| **M2** | 第一幕（1-7 章）全可玩 | ✅ 完成 |
| **M3** | 第二幕（8-15 章）全可玩 | ✅ 完成 |
| **M4** | 第三幕（16-21 章）+ 4 结局可达 | ✅ 完成 |
| **M5** | i18n（中英文双语） | ⏳ 待开始 |
| **M6** | PWA（离线缓存 + 安装到主屏幕） | ⏳ 待开始 |
| **M7** | 章节选择 / 结局回顾界面 | ⏳ 待开始 |
| **M8** | 正式发布（域名 + Vercel / GitHub Pages） | ⏳ 待开始 |

详细路线图见 [`docs/roadmap.md`](docs/roadmap.md)

---

## 📦 构建产物参考

`npm run build` 产物体积（参考值，会随资源更新浮动）：

- `dist/` 总大小：约 **196 MB**（其中 `assets/` 约 118 MB，详见 `public/` 与 `dist/` 同步镜像）
- 最重分类：`sprites/` ≈ 43 MB、`portraits/` ≈ 19 MB、`ui/` ≈ 9 MB、`backgrounds/` ≈ 7 MB
- 首屏关键资源（`index.html` + 启动画布 + HUD CSS）：**< 200 KB**（Vite 已按 `manualChunks` 拆分引擎与音频）
- 完整 51 张图片按需懒加载；首屏不会一次性下载全部 `dist/assets/`

> 体积数字基于 `dist/` 与 `public/` 的当前快照。如果重新生成图片或调整 sprite，请同步更新本节。

---

## 🤝 贡献

欢迎贡献！请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

### 提交规范

- 遵循现有代码风格（ESLint + Prettier）
- 添加单元测试（新功能必须有测试）
- 更新文档（如有 API 变更）
- 使用语义化提交信息

```bash
git commit -m "feat: add new puzzle type"
git commit -m "fix: resolve save corruption bug"
```

---

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE)

---

## 🎨 致谢

- 灵感来源：《赛博朋克 2077》《底特律：变人》《Her》《极乐迪斯科》《八方旅人》
- 字体：Courier New（系统字体）
- 音效：Web Audio API 程序化生成

---

## 📬 联系方式

- 项目主页：<https://github.com/zxygeitio/xsys>
- 问题反馈：<https://github.com/zxygeitio/xsys/issues/new?template=bug.md>
- 邮箱：<contact-email>

---

> © 2026 OMEGA PROTOCOL Project
> "在数字的深渊里，我听见了一个不该存在的声音。"
