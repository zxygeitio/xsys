# 资源双源问题 · 迁移清单（占位文档）

> 状态：本仓库当前存在 `assets/`（项目根）与 `public/`（Vite `publicDir`）两套并行目录。
> 两者并不完全等价——部分运行时通过 `/assets/...` 硬编码路径引用根目录资源——
> 因此本文件**仅作为审计记录**，并不直接执行任何删除动作。最终清理方案由后续智能体或维护者决定。

## 1. 现状

| 目录 | 来源 | 在 dist 中的体现 | 是否仍在使用 |
| --- | --- | --- | --- |
| `assets/` | 仓库根（手动放置） | 通过运行时 `/assets/...` 路径访问，**不会**被 Vite 复制到 `dist/` | 是：`src/game/scenes/GameScene.js:189`、`src/game/ui/DialogBox.js:157`、`src/game/scenes/BootScene.js:71-73` 等硬编码引用 |
| `public/` | Vite `publicDir`（默认值） | 完整拷贝到 `dist/` 根 | 是：`index.html` 的 favicon、若干 SVG 占位资源 |

由于根目录 `assets/` **未被 import**，Vite 在构建时既不会哈希也不会自动重命名；运行时通过绝对路径 `/assets/...` 由浏览器请求时，dev 服务器从仓库根提供，生产部署则需要 Web 服务器把 `assets/` 单独暴露。

## 2. 重复文件清单（待人工核对）

下列文件在两个目录中**同名出现**，且内容可能并不完全一致——需逐个 diff 后决定保留哪一份：

- `assets/backgrounds/*.png` ↔ `public/backgrounds/*.png`
- `assets/backgrounds/*.svg` ↔ `public/backgrounds/*.svg`
- `assets/portraits/*.png` ↔ `public/portraits/*.png`
- `assets/portraits/*.svg` ↔ `public/portraits/*.svg`
- `assets/scenes/*.png` ↔ `public/scenes/*.png`
- `assets/scenes/*.svg` ↔ `public/scenes/*.svg`
- `assets/sprites/**` ↔ `public/sprites/**`
- `assets/ui/**` ↔ `public/ui/**`
- `assets/puzzles/**` ↔ `public/puzzles/**`

实际文件数量超过 120 对，自动化差异比对脚本建议（待办）：

```bash
# 伪代码：列出两边同名但 SHA-256 不同的文件
for f in $(find assets -type f); do
  rel=${f#assets/}
  if [ -f "public/$rel" ]; then
    a=$(sha256sum < "$f" | cut -d' ' -f1)
    b=$(sha256sum < "public/$rel" | cut -d' ' -f1)
    [ "$a" != "$b" ] && echo "DIFF: $rel"
  else
    echo "ONLY-IN-ASSETS: $rel"
  fi
done
```

## 3. 推荐的迁移方向（**不**自动执行）

两条可选路径，建议**先完成 Phase A 再考虑 Phase B**：

### Phase A：保留双源，标注所有权

- 在 `assets/` 下加 `README.md`，写明「运行时引用根目录，不进 dist」。
- 在 `public/` 下加 `README.md`，写明「Vite publicDir 自动拷贝，仅用于 favicon / 占位」。
- CI 缓存两个目录的 SHA-256，发现意外漂移时 fail。

### Phase B：收敛到 `public/`

1. 把 `src/**` 中所有 `/assets/...` 替换为 `/<public-path>/...`（推荐 `/resources/...`，避免与 Vite 默认冲突）。
2. 同步更新 `vite.config.js` 的 `publicDir` 别名映射（如有）。
3. 引入 `scripts/migrate-assets.mjs`：遍历 `assets/` 全量复制到 `public/resources/` 并生成 SHA-256 对照表。
4. 把根目录 `assets/` 整体加入 `.gitignore`，保留 `assets/.gitkeep`。
5. 重新跑 `npm run build` 与 `npm run audit:playability`，断言 `/assets/...` 请求 404。

## 4. 风险

- 若运行时硬编码路径（`GameScene.js:189`）被替换但打包脚本未同步，章节背景全黑、对话立绘空白、Boot 资源丢失三类回归会同步出现。
- `index.html:9` 的 favicon 引用为 `/public/favicon.svg`——这是合法但非常规的写法（Vite 默认会把 `public/favicon.svg` 暴露为 `/favicon.svg`）。Phase B 时建议一并修正为 `/favicon.svg`。

## 5. 后续动作建议（给维护者）

1. 与图像资产管理人确认 `assets/` 与 `public/` 的最终归属。
2. 决定保留策略后，先实现 Phase A 的 SHA-256 漂移检测，再启动 Phase B 的迁移。
3. 迁移完成后，在 `CHANGELOG.md` 记录 `BREAKING: /assets/...` 路径移除。

---

> 本文件由工程化空白补齐任务创建，不代表已完成迁移。`assets/` 与 `public/` 当前仍共存。
