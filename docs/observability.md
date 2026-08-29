# Telemetry & Observability 接入指南

> 占位文档。`Logger` 的 5 级日志已经稳定运行，但**尚未接入任何外部 telemetry 上报**。
> 本文件描述下一阶段 telemetry 适配器的设计草案，供后续智能体或维护者实现时参考。

## 1. 当前 Logger.js 形态

文件：`src/utils/Logger.js`

| 方法 | 等级 | 输出目标 | 触发条件 |
| --- | --- | --- | --- |
| `log(message, ...args)` | 普通 | `console.log` | 始终 |
| `info(message, ...args)` | 信息 | `console.info` | 始终 |
| `debug(message, ...args)` | 调试 | `console.debug` | URL 包含 `?debug` |
| `warn(message, ...args)` | 警告 | `console.warn`（带 ⚠） | 始终 |
| `error(message, error?)` | 错误 | `console.error`（带 ✖），`debug` 模式下额外 `console.trace()` | 始终 |

构造函数：`new Logger(context = 'App')`，`context` 即模块名，会被注入到所有日志前缀。

## 2. 当前缺失项

1. **没有按模块 / 严重度过滤**：每次实例化一个 Logger 就直接绑死 `context`，但 `warn`/`error` 无法做白名单过滤（例如希望仅把 `Game` / `Puzzle` 模块的错误上报）。
2. **没有远端上报通道**：所有日志仅落 `console.*`，构建期被 `esbuild` minify 后**不会**触发任何网络请求。
3. **没有采样与批处理**：高频 warn（例如谜题失败重试）会逐条触发，若直接接 Sentry 会触发 rate limit。
4. **没有 PII 过滤**：玩家存档、错误堆栈中的谜题答案可能被原样上报。
5. **没有 Sentry / TrackJS / 自研 adapter**：未引入 `@sentry/browser`、`trackjs` 等运行时 SDK，也未预留 DSN / API key 注入位。
6. **没有用户会话维度**：`sessionId`、`buildVersion`（来自 `import.meta.env`）、`chapterId`、`puzzleId` 等上下文未统一注入。

## 3. 推荐的 Telemetry Adapter 接口

```ts
// src/telemetry/Telemetry.js （示意）
export interface TelemetryEvent {
  /** 事件类型，例如 'error' | 'warning' | 'metric' | 'interaction' */
  kind: 'error' | 'warning' | 'metric' | 'interaction';
  /** 业务侧 payload（结构化） */
  payload: Record<string, unknown>;
  /** 严重度；与 Logger 5 级对齐 */
  severity: 'log' | 'info' | 'debug' | 'warn' | 'error';
  /** 注入的上下文，由 Logger 在调用时填充 */
  context: {
    module: string;          // Logger.context
    sessionId: string;       // 自增 session id
    buildVersion: string;    // import.meta.env
    chapterId?: string;
    puzzleId?: string;
    userAgent: string;
    url: string;
  };
}

export interface TelemetryAdapter {
  /** 初始化，只调用一次 */
  init(options: { dsn?: string; release?: string }): Promise<void>;
  /** 同步 / 异步上报单条事件；适配器负责批处理、采样、脱敏 */
  report(event: TelemetryEvent): void;
  /** 关闭 / flush，例如页面 unload */
  flush(): Promise<void>;
}
```

### 3.1 Dev vs Prod 注入位

- 默认导出：`NoopAdapter`，与当前 Logger 行为一致（仅 `console.*`）。
- Prod 启用：在 `src/main.js` 顶部读取 `import.meta.env.VITE_TELEMETRY_DSN`：
  - 若存在 → `SentryAdapter.init({ dsn, release })`。
  - 否则 → 保持 `NoopAdapter`，**不要**静默回落到 console.error，避免混淆预期。

### 3.2 与 Logger 的连接点

最小改动方案：在 `Logger.error()` / `Logger.warn()` 内调用 `Telemetry.report({ kind: 'error', payload: { message, stack }, severity: 'error', context })`。其他等级可以保持纯 console 输出，避免噪音上报。

### 3.3 配置位（待后续智能体补）

- `.env.example`：新增 `VITE_TELEMETRY_DSN=`、`VITE_TELEMETRY_SAMPLE_RATE=0.1`。
- `vite.config.js`：通过 `define` 把 `__TELEMETRY_ENABLED__` 注入，dead-code eliminate 未启用的 adapter。

## 4. 接入里程碑（建议）

| 里程碑 | 目标 | 状态 |
| --- | --- | --- |
| M0 | 当前 Logger 5 级稳定（已实现） | ✅ |
| M1 | 抽出 `Telemetry.js` 接口 + NoopAdapter 默认实现 | ⏳ |
| M2 | Logger 内部接入 `Telemetry.report`，仅 error/warn 上报 | ⏳ |
| M3 | Sentry adapter 实现（含 PII 过滤、采样、batch flush） | ⏳ |
| M4 | CI 上接入 Sentry source map 上传（依赖 hidden sourcemap） | ⏳ |
| M5 | 在 1 个真实章节灰度，监控误报率后全量 | ⏳ |

## 5. 与 hidden sourcemap 的关系

`vite.config.js` 当前 `build.sourcemap = 'hidden'`：`.map` 文件**仍然会**生成在 `dist/` 但不在产物中插入 `sourceMappingURL`。这正好满足 M4 的需求——Sentry 上传 `.map`、生产构建保持不外泄源码。如果未来希望彻底关闭（牺牲内部符号化能力），可改为 `false`，本指南的 M4 状态同步回退。

---

> 本文件不要求立即实施；它定义了 telemetry 接入的契约与里程碑，
> 以便后续智能体在不破坏现有 Logger 行为的前提下增量接入。
