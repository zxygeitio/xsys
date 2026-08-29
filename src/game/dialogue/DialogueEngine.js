import { GameError } from '../../utils/GameError.js';
import { Logger } from '../../utils/Logger.js';
import { DialogueParser } from './DialogueParser.js';

const logger = new Logger('DialogueEngine');

/**
 * DialogueEngine - 对话引擎
 * @class
 */
export class DialogueEngine {
  /** @type {Object|null} */ #script = null;
  /** @type {string|null} */ #currentNodeId = null;
  /** @type {string|null} */ #currentCharacter = null;
  /** @type {string|null} */ #currentPortrait = null;
  /** @type {boolean} */ #waitingForChoice = false;
  /** @type {boolean} */ #isEnded = false;
  /** @type {boolean} */ #skipMode = false;
  /** @type {boolean} */ #aborted = false;
  /** @type {Set<() => void>} */ #pendingPuzzleWaits = new Set();
  /** @type {VariableStore} */ #variables;
  /** @type {EventBus} */ #eventBus;
  /** @type {DialogueUI} */ ui;

  /**
   * @param {EventBus} eventBus
   * @param {VariableStore} variables
   * @param {DialogueUI} [ui]
   */
  constructor(eventBus, variables, ui = null) {
    this.#eventBus = eventBus;
    this.#variables = variables;
    this.ui = ui;
  }

  /**
   * 设置 UI（外部可调用，便于切换 UI 或测试）
   * @param {DialogueUI} ui
   */
  setUI(ui) {
    this.ui = ui;
  }

  /**
   * 加载脚本
   * @param {Object} script
   */
  load(script) {
    this.#script = DialogueParser.parse(script);
  }

  /**
   * 开始对话
   */
  async start() {
    if (!this.#script) {
      throw new GameError('No script loaded', 'DialogueEngine');
    }
    this.#currentNodeId = this.#script.start;
    this.#isEnded = false;
    this.#waitingForChoice = false;
    this.#aborted = false;

    this.#eventBus?.emit('dialogue:start', { chapterId: this.#script.id });
    await this.#executeCurrent();
  }

  /**
   * 中止对话引擎（场景退出时调用）。
   * - 退订所有等待中的全局 puzzle:resolved 监听，防止监听器随场景残留；
   * - 释放挂起的等待 promise 并停止后续节点推进（不打断已渲染内容，
   *   也不会 emit dialogue:end，避免触发多余的出栈逻辑）。
   * 引擎实例中止后不可复用；如需重放请重新 load + start。
   */
  abort() {
    this.#aborted = true;
    const waits = Array.from(this.#pendingPuzzleWaits);
    this.#pendingPuzzleWaits.clear();
    waits.forEach((cleanup) => cleanup());
  }

  /**
   * 是否已被中止
   * @returns {boolean}
   */
  isAborted() {
    return this.#aborted;
  }

  /**
   * 玩家点击继续
   */
  async continue() {
    if (this.#isEnded || this.#waitingForChoice || this.#aborted) return;

    // 正常继续与快速跳过都应先补全文本，避免玩家在阅读时误跨越剧情节点。
    if (this.ui?.isTyping?.()) {
      this.ui.completeCurrentLine();
      return;
    }

    await this.#advance();
  }

  /**
   * 快速跳过当前对话（一次性推进所有非选择节点直到结束或选择点）
   * 用于玩家已读过的对话
   */
  async skip() {
    if (this.#isEnded || this.#aborted) return;
    this.#skipMode = true;
    this.#eventBus?.emit('dialogue:skip:start');

    try {
      // 跳过直到遇到选择节点或结束节点
      let safetyCounter = 0;
      const MAX_SKIP_NODES = 1000; // 防止无限循环
      while (!this.#isEnded && !this.#waitingForChoice && !this.#aborted && safetyCounter < MAX_SKIP_NODES) {
        const node = this.#script?.nodes?.[this.#currentNodeId];
        if (!node) break;

        if (node.type === 'choice') {
          // 选择节点必须停下来等待玩家
          await this.#executeChoice(node);
          break;
        } else if (node.type === 'end') {
          break;
        } else {
          // 立即完成当前行的打字机效果（如果有）
          if (this.ui?.completeCurrentLine) {
            this.ui.completeCurrentLine();
          }
          // 应用 line 的 effects（跳过 wait 等延迟）
          if (node.type === 'line' && node.effects) {
            await this.#applyEffects(node.effects);
          }
          await this.#advance();
        }
        safetyCounter++;
      }
    } finally {
      this.#skipMode = false;
      this.#eventBus?.emit('dialogue:skip:end');
    }
  }

  /**
   * 是否处于快速跳过模式
   * @returns {boolean}
   */
  isSkipping() {
    return this.#skipMode;
  }

  /**
   * 选择选项
   * @param {number} index
   */
  async selectChoice(index) {
    if (!this.#waitingForChoice || this.#aborted) return;
    const node = this.#script.nodes[this.#currentNodeId];
    const visibleOptions = this.getVisibleOptions(node);
    const option = visibleOptions[index];
    if (!option) return;

    if (option.condition && !this.#variables.evaluate(option.condition)) return;
    if (option.available === false) return;

    // 执行 effects
    if (option.effects) {
      await this.#executeActions(option.effects);
    }

    this.#waitingForChoice = false;
    this.ui?.hideChoices();

    this.#eventBus?.emit('dialogue:choice-made', {
      optionId: option.id,
      optionIndex: index,
      text: option.text,
    });

    this.#currentNodeId = option.next;
    await this.#executeCurrent();
  }

  /**
   * 执行当前节点
   * @private
   */
  async #executeCurrent() {
    if (this.#aborted) return;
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
        await this.#executeCurrent();
        break;
      case 'end':
        this.#end();
        break;
    }
  }

  /**
   * 执行对话行
   * @param {Object} node
   * @private
   */
  async #executeLine(node) {
    this.#currentCharacter = node.character;
    if (node.portrait !== undefined) {
      this.#currentPortrait = node.portrait;
    }

    // 应用效果
    if (node.effects) {
      await this.#applyEffects(node.effects);
    }

    this.#eventBus?.emit('dialogue:line', {
      character: node.character,
      text: node.text,
      portrait: this.#currentPortrait,
    });

    if (this.ui) {
      await this.ui.showLine(node.character, node.text, this.#currentPortrait);
    } else {
      // 没有 UI，直接等待一个最小时间
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  /**
   * 执行选择节点
   * @param {Object} node
   * @private
   */
  async #executeChoice(node) {
    const visibleOptions = this.getVisibleOptions(node);

    this.#eventBus?.emit('dialogue:choice', {
      prompt: node.prompt,
      options: visibleOptions.map((opt, i) => ({
        index: i,
        id: opt.id,
        text: opt.text,
        available: opt.available !== false,
      })),
    });

    this.#waitingForChoice = true;
    if (this.ui) {
      const index = await this.ui.showChoices(node.prompt, visibleOptions);
      await this.selectChoice(index);
    }
  }

  /**
   * 获取可见选项
   *
   * 过滤语义：
   * - `condition` 是显式条件表达式，评估为假 → 隐藏（这是"在某种条件下出现"的写法）；
   * - `hidden` 是作者标记的"默认隐藏"选项：只有当同时存在 `condition` 时，
   *   `condition` 评估为真才让它显示；纯 `hidden:true` 且无 `condition`
   *   的选项视为设计意图上不应被玩家看到，仍保持隐藏（保持向后兼容）。
   * 这样 chapter-15 的 D 选项（hidden+condition=all_truth_unlocked）
   * 由 condition 控制显隐，避免解锁条件永远不可达。
   * @param {Object} node
   * @returns {Object[]}
   */
  getVisibleOptions(node) {
    return (node.options || []).filter((opt) => {
      // condition 永远生效：评估为假则隐藏（用于显式条件显隐）
      if (opt.condition && !this.#variables.evaluate(opt.condition)) return false;
      // hidden 仅在"没有 condition 时"无条件隐藏；有 condition 时交给上面的判断
      if (opt.hidden && !opt.condition) return false;
      return true;
    });
  }

  /**
   * 执行条件节点
   * @param {Object} node
   * @private
   */
  async #executeConditional(node) {
    const result = this.#variables.evaluate(node.condition);
    this.#currentNodeId = result ? node.then : node.else;
    await this.#executeCurrent();
  }

  /**
   * 执行动作数组
   * @param {Object[]} actions
   * @private
   */
  async #executeActions(actions) {
    for (const action of actions) {
      if (this.#aborted) return;
      await this.#executeAction(action);
    }
  }

  /**
   * 执行单个动作
   * @param {Object} action
   * @private
   */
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
        this.#variables.toggleFlag(action.variable);
        break;
      case 'setFlag':
        this.#variables.setFlag(action.variable, action.value);
        break;
      case 'emit': {
        // 谜题是阻塞式剧情节点：必须等待玩家处理完当前谜题，才能评估后续分支。
        const puzzleWait = action.event === 'puzzle:start' && action.payload?.puzzleId
          ? this.#waitForPuzzleResolution(action.payload.puzzleId)
          : null;
        this.#eventBus?.emit(action.event, action.payload);
        if (puzzleWait) await puzzleWait;
        break;
      }
      case 'playSFX':
        this.#eventBus?.emit('audio:sfx:play', { id: action.id });
        break;
      case 'playMusic':
        this.#eventBus?.emit('audio:music:change', { mood: action.mood });
        break;
      case 'save':
        this.#eventBus?.emit('save:autosave:request', { slot: action.slot });
        break;
      case 'achievement':
        this.#eventBus?.emit('achievement:unlock', { id: action.id });
        break;
      case 'codex':
        this.#eventBus?.emit('codex:discovered', {
          id: action.id,
          category: action.category,
        });
        break;
      case 'wait':
        await new Promise((r) => setTimeout(r, action.ms || 500));
        break;
      case 'jump':
        this.#currentNodeId = action.target;
        break;
      default:
        logger.warn(`未知对话动作类型：${action.type}`);
    }
  }

  /**
   * 等待指定谜题覆盖层关闭。
   * 题目被解出与覆盖层关闭之间有成功提示动画；若在前者继续剧情，
   * 下一道谜题会叠加在当前谜题之上，玩家无法操作。
   * 订阅句柄登记在 #pendingPuzzleWaits，abort() 时统一退订并释放等待。
   * @param {string} puzzleId
   * @returns {Promise<void>}
   * @private
   */
  #waitForPuzzleResolution(puzzleId) {
    if (!this.#eventBus) return Promise.resolve();

    return new Promise((resolve) => {
      const cleanup = () => {
        unsubscribe();
        this.#pendingPuzzleWaits.delete(cleanup);
        resolve();
      };
      const unsubscribe = this.#eventBus.on('puzzle:resolved', (payload) => {
        if (payload?.puzzleId !== puzzleId) return;
        cleanup();
      });
      this.#pendingPuzzleWaits.add(cleanup);
    });
  }

  /**
   * 应用视觉效果
   * @param {Object[]} effects
   * @private
   */
  async #applyEffects(effects) {
    for (const effect of effects) {
      switch (effect.type) {
        case 'fadeIn':
          this.ui?.fadeIn?.(effect.duration);
          break;
        case 'fadeOut':
          this.ui?.fadeOut?.(effect.duration);
          break;
        case 'shake':
          this.ui?.shake?.(effect.intensity, effect.duration);
          break;
        case 'glitch':
          this.ui?.glitch?.(effect.intensity, effect.duration);
          break;
        case 'sfx':
          this.#eventBus?.emit('audio:sfx:play', { id: effect.id });
          break;
        default:
          break;
      }
    }
  }

  /**
   * 推进到下一节点
   * @private
   */
  async #advance() {
    if (this.#aborted) return;
    const node = this.#script.nodes[this.#currentNodeId];
    if (node?.next) {
      this.#currentNodeId = node.next;
      await this.#executeCurrent();
    } else {
      this.#end();
    }
  }

  /**
   * 推进到指定节点
   * @param {string} nodeId
   * @private
   */
  async #advanceTo(nodeId) {
    if (this.#aborted) return;
    if (!nodeId) {
      this.#end();
      return;
    }
    this.#currentNodeId = nodeId;
    await this.#executeCurrent();
  }

  /**
   * 结束对话
   * @private
   */
  #end() {
    this.#isEnded = true;
    this.#eventBus?.emit('dialogue:end', { chapterId: this.#script.id });
  }

  /**
   * 检查是否已结束
   * @returns {boolean}
   */
  isEnded() {
    return this.#isEnded;
  }

  /**
   * 获取当前角色
   * @returns {string|null}
   */
  getCurrentCharacter() {
    return this.#currentCharacter;
  }
}
