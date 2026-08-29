# 贡献指南

> 感谢你考虑为 OMEGA PROTOCOL 做出贡献！

## 📋 行为准则

- 尊重所有贡献者
- 接受建设性的批评
- 关注项目最佳利益
- 对新手友好

## 🐛 报告 Bug

提交 Issue 时请包含：

1. **标题**：简明描述
2. **复现步骤**：1, 2, 3...
3. **期望行为**：应该发生什么
4. **实际行为**：实际发生了什么
5. **截图**：（如适用）
6. **环境**：浏览器、操作系统、Node 版本

直接提交入口：<https://github.com/zxygeitio/xsys/issues/new?template=bug.md>

## 💡 提出新功能

在提交 PR 前，请先创建 Issue 讨论。说明：

- 这个功能解决什么问题？
- 目标用户是谁？
- 是否有替代方案？

## 🔧 提交代码

### 准备工作

```bash
# Fork 仓库
git clone <your-fork>
cd 像素解密

# 创建分支
git checkout -b feature/your-feature-name

# 安装依赖
npm install
```

### 开发流程

1. **编写测试**（TDD）
   ```bash
   # 先写失败测试
   npm run test:watch
   ```

2. **实现功能**
   - 遵循代码风格
   - 保持函数小（< 50 行）
   - 避免副作用

3. **验证**
   ```bash
   npm run lint
   npm run test            # 单元测试
   npm run test:e2e        # chromium 关键路径
   npm run build           # 生产构建
   ```
   > 上述四步等价于 `.github/workflows/ci.yml` 中的 CI 流水线：lint + unit + e2e (chromium) + build。PR 必须全绿才允许合并。

4. **提交**
   ```bash
   git add .
   git commit -m "feat: add Caesar cipher puzzle"
   git push origin feature/your-feature-name
   ```

5. **创建 Pull Request**

### 提交信息规范

遵循 [Conventional Commits](https://www.conventionalcommits.org/)：

```
<type>(<scope>): <subject>

<body>

<footer>
```

**类型**：
- `feat` - 新功能
- `fix` - 错误修复
- `docs` - 文档
- `style` - 格式（不影响功能）
- `refactor` - 重构
- `test` - 测试
- `chore` - 构建/工具变动
- `perf` - 性能优化

**示例**：
```bash
feat(puzzle): add Vigenère cipher implementation
fix(save): resolve save corruption on quota exceeded
docs(readme): update installation instructions
test(dialogue): add branch coverage tests
```

## 📁 代码组织

### 文件命名

- **类文件**：`PascalCase.js`（如 `GameLoop.js`）
- **其他文件**：`kebab-case.js`（如 `asset-loader.js`）
- **测试文件**：`*.test.js`
- **JSON 数据**：`kebab-case.json`

### 目录结构

请遵循现有目录结构。新模块应放在合适的现有目录中。

### 模块依赖

- 上层可调用下层
- 下层**禁止**调用上层
- 同层之间通过事件通信

## 🎨 代码风格

由 ESLint + Prettier 自动格式化。

```javascript
// ✅ 好
export class CaesarCipher extends CipherPuzzle {
  #shift;

  constructor(config) {
    super(config);
    this.#shift = config.data.shift;
  }

  validate(input) {
    return fuzzyEquals(this.normalize(input), this.normalize(this.data.answer));
  }
}

// ❌ 避免
export class caesar_cipher {
  constructor(config) {
    this.shift = config.shift; // 应该用私有字段
    this.type = 'caesar'; // 不应该用 type 字段
  }
}
```

## 🧪 测试要求

- 核心模块：覆盖率 ≥ 80%（由 CI 通过 `npm run test:coverage` 强制）
- 新功能必须有测试
- Bug 修复必须有回归测试
- CI 工作流：`.github/workflows/ci.yml`（lint + unit + e2e(chromium) + build）

## 📚 文档

如有 API 变更，必须更新：
- `docs/architecture.md`
- `docs/technical-spec.md`
- 相关 README

## 🎯 审核流程

1. 至少 1 位维护者审核
2. CI 必须通过：`.github/workflows/ci.yml` 全绿（lint + unit + e2e(chromium) + build）
3. 没有合并冲突
4. 至少 1 个 approval

## 📄 许可证

提交代码即表示同意以 MIT 许可证发布。

---

## 🙏 谢谢

每一个贡献都很重要，无论是：
- 🐛 报告 bug
- 💡 提出想法
- 📝 改进文档
- 💻 编写代码
- 🎨 创建资源

谢谢你的支持！
