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

    this.#eventBus?.emit('dialogue:start', { chapterId: this.#script.id });
    await this.#executeCurrent();
  }

  /**
   * 玩家点击继续
   */
  async continue() {
    if (this.#isEnded || this.#waitingForChoice) return;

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
    if (this.#isEnded) return;
    this.#skipMode = true;
    this.#eventBus?.emit('dialogue:skip:start');

    try {
      // 跳过直到遇到选择节点或结束节点
      let safetyCounter = 0;
      const MAX_SKIP_NODES = 1000; // 防止无限循环
      while (!this.#isEnded && !this.#waitingForChoice && safetyCounter < MAX_SKIP_NODES) {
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
    if (!this.#waitingForChoice) return;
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
   * @param {Object} node
   * @returns {Object[]}
   */
  getVisibleOptions(node) {
    return (node.options || []).filter((opt) => {
      if (opt.condition && !this.#variables.evaluate(opt.condition)) return false;
      if (opt.hidden) return false;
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
   * @param {string} puzzleId
   * @returns {Promise<void>}
   * @private
   */
  #waitForPuzzleResolution(puzzleId) {
    if (!this.#eventBus) return Promise.resolve();

    return new Promise((resolve) => {
      const unsubscribe = this.#eventBus.on('puzzle:resolved', (payload) => {
        if (payload?.puzzleId !== puzzleId) return;
        unsubscribe();
        resolve();
      });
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
