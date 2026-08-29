import { BaseScene } from '../core/BaseScene.js';
import { Logger } from '../../utils/Logger.js';
import { CipherPuzzleUI } from '../ui/CipherPuzzleUI.js';
import { SequencePuzzleUI, BooleanLogicPuzzleUI, LogicCircuitPuzzleUI } from '../ui/LogicPuzzleUI.js';
import { HexJigsawPuzzleUI, SpotDifferencePuzzleUI, ConnectPathPuzzleUI } from '../ui/VisualPuzzleUI.js';
import { CodeLogReaderPuzzleUI, FileComparePuzzleUI, TimelinePuzzleUI } from '../ui/NarrativePuzzleUI.js';
import { GenericAnswerPuzzleUI } from '../ui/GenericAnswerPuzzleUI.js';
import {
  CameraRoutePuzzleUI,
  ConstructionPuzzleUI,
  ForensicInputPuzzleUI,
  MapAssemblyPuzzleUI,
  NegotiationPuzzleUI,
} from '../ui/SpecialPuzzleUI.js';
import { PuzzleManager } from '../puzzles/PuzzleManager.js';

const logger = new Logger('PuzzleScene');

/**
 * PuzzleScene - 谜题场景
 * 根据 puzzle 类型创建对应的 UI 组件
 * @class
 * @extends BaseScene
 */
export class PuzzleScene extends BaseScene {
  /** @type {Object|null} */ #puzzleData;
  /** @type {import('../puzzles/PuzzleBase.js').PuzzleBase} */ #puzzle;
  /** @type {import('../ui/PuzzleUI.js').PuzzleUI|null} */ #ui;
  /** @type {PuzzleManager|null} */ #manager;
  /** @type {Array<Function>} */ #unsubscribers = [];
  /** @type {boolean} */ #completionHandled = false;
  /** @type {number|null} */ #popTimer = null;
  /** @type {{puzzleId: string, outcome: string}|null} */ #pendingPop = null;

  constructor(game) {
    super(game, 'puzzle');
  }

  async onEnter(params) {
    logger.info('Puzzle scene entered', params);
    this.#puzzleData = params;
    this.#completionHandled = false;

    // 创建谜题实例
    this.#manager = new PuzzleManager(this.game.eventBus);
    this.#puzzle = this.#manager.create({
      id: params.puzzleId || 'puzzle-1',
      type: this.#resolveType(params.type, params.puzzleId),
      title: params.title || '谜题',
      data: params.data || {},
      hints: params.hints || [],
      ui: params.ui || {},
      maxAttempts: params.maxAttempts,
      maxHints: params.maxHints,
      timeLimit: params.timeLimit,
    });

    // 创建对应 UI
    this.#ui = this.#createUI(this.#puzzle);

    if (!this.#ui) {
      logger.error('Failed to create puzzle UI');
      this.game.sceneManager.pop();
      return;
    }

    // 挂载 UI
    this.#ui.show();
    document.body.appendChild(this.#ui.element);

    // 启动谜题
    this.#puzzle.start();

    // 监听谜题完成
    this.#puzzle.eventBus = this.game.eventBus;
    this.#setupListeners();
  }

  /**
   * 设置事件监听
   * @private
   */
  #setupListeners() {
    const puzzleSolvedHandler = (payload) => {
      if (payload?.puzzleId === this.#puzzle?.id) this.#handleComplete();
    };
    const unsubscribe = this.game.eventBus?.on('puzzle:solved', puzzleSolvedHandler);
    if (unsubscribe) this.#unsubscribers.push(unsubscribe);
  }

  /**
   * 解析谜题类型
   * @private
   */
  #resolveType(declaredType, puzzleId) {
    const supported = new Set([
      'cipher-caesar', 'cipher-vigenere', 'cipher-base64', 'cipher-morse', 'cipher-binary',
      'logic-sequence', 'logic-boolean', 'logic-circuit',
      'visual-hex-jigsaw', 'visual-spot-difference', 'visual-mirror-flip', 'visual-connect-path',
      'narrative-code-log', 'narrative-file-compare', 'narrative-timeline',
      'visual-jigsaw-map', 'cipher-mixed', 'logic-grid', 'visual-construction',
      'narrative-multiple-choice', 'cipher-paradox', 'puzzle-ultimate',
    ]);
    if (supported.has(declaredType)) return declaredType;

    // 兼容旧存档或未声明类型的关卡；无法映射时提供通用可作答谜题，绝不阻断主线。
    const id = String(puzzleId || '');
    if (id.includes('caesar') || id.includes('vigenere') || id.includes('base64') ||
        id.includes('morse') || id.includes('binary')) return 'cipher-caesar';
    if (id.includes('sequence')) return 'logic-sequence';
    if (id.includes('boolean')) return 'logic-boolean';
    if (id.includes('circuit')) return 'logic-circuit';
    if (id.includes('hex')) return 'visual-hex-jigsaw';
    if (id.includes('spot') || id.includes('difference')) return 'visual-spot-difference';
    if (id.includes('log')) return 'narrative-code-log';
    if (id.includes('file') || id.includes('compare')) return 'narrative-file-compare';
    if (id.includes('timeline')) return 'narrative-timeline';
    return 'generic-answer';
  }

  /**
   * 创建对应的 UI 组件
   * @private
   */
  #createUI(puzzle) {
    const type = puzzle.type;
    const onComplete = () => {
      logger.info('Puzzle completed');
      this.#handleComplete();
    };
    const onAbandon = () => {
      logger.info('Puzzle abandoned');
      this.#handleAbandon();
    };

    try {
      switch (type) {
        case 'cipher-caesar':
        case 'cipher-vigenere':
        case 'cipher-base64':
        case 'cipher-morse':
        case 'cipher-binary':
          // 将 type 注入 puzzle.config 以便 CipherPuzzleUI 知道用哪个解码方式
          puzzle.config.type = type;
          return new CipherPuzzleUI(puzzle, onComplete, onAbandon);

        case 'logic-sequence':
          return new SequencePuzzleUI(puzzle, onComplete, onAbandon);

        case 'logic-boolean':
          return new BooleanLogicPuzzleUI(puzzle, onComplete, onAbandon);

        case 'logic-circuit':
          return new LogicCircuitPuzzleUI(puzzle, onComplete, onAbandon);

        case 'visual-hex-jigsaw':
          return new HexJigsawPuzzleUI(puzzle, onComplete, onAbandon);

        case 'visual-spot-difference':
          return new SpotDifferencePuzzleUI(puzzle, onComplete, onAbandon);

        case 'visual-connect-path':
          return new ConnectPathPuzzleUI(puzzle, onComplete, onAbandon);

        case 'narrative-code-log':
          return new CodeLogReaderPuzzleUI(puzzle, onComplete, onAbandon);

        case 'narrative-file-compare':
          return new FileComparePuzzleUI(puzzle, onComplete, onAbandon);

        case 'narrative-timeline':
          return new TimelinePuzzleUI(puzzle, onComplete, onAbandon);

        case 'visual-jigsaw-map':
          return new MapAssemblyPuzzleUI(puzzle, onComplete, onAbandon);

        case 'cipher-mixed':
        case 'cipher-paradox':
        case 'puzzle-ultimate':
          return new ForensicInputPuzzleUI(puzzle, onComplete, onAbandon);

        case 'logic-grid':
          return new CameraRoutePuzzleUI(puzzle, onComplete, onAbandon);

        case 'visual-construction':
          return new ConstructionPuzzleUI(puzzle, onComplete, onAbandon);

        case 'narrative-multiple-choice':
          return new NegotiationPuzzleUI(puzzle, onComplete, onAbandon);

        case 'generic-answer':
          return new GenericAnswerPuzzleUI(puzzle, onComplete, onAbandon);

        default:
          logger.warn(`Unknown puzzle type: ${type}, using generic answer UI`);
          return new GenericAnswerPuzzleUI(puzzle, onComplete, onAbandon);
      }
    } catch (err) {
      logger.error('Failed to create UI:', err);
      return null;
    }
  }

  /**
   * 处理完成
   * @private
   */
  #handleComplete() {
    if (this.#completionHandled) return;
    this.#completionHandled = true;

    // 部分视觉/叙事 UI 直接调用 validate() 后回调完成，不会经过 PuzzleBase.submit()。
    // 在唯一完成入口补发 solved 生命周期，确保章节变量先于剧情恢复写入。
    if (this.#puzzle && !this.#puzzle.isSolved) {
      this.#puzzle.solve();
    }

    // 显示成功消息
    this.game.eventBus?.emit('toast:show', {
      title: '🎉 谜题解开',
      message: this.#puzzle.config.title || '谜题',
      icon: '🔓',
    });

    // 自动存档
    this.game.eventBus?.emit('save:autosave:request', {});

    const puzzleId = this.#puzzle.id;
    this.#schedulePop({ puzzleId, outcome: 'solved' }, 1000);
  }

  /**
   * 处理放弃
   * @private
   */
  #handleAbandon() {
    if (this.#completionHandled) return;
    this.#completionHandled = true;
    this.game.eventBus?.emit('toast:show', {
      title: '谜题已放弃',
      message: '可以稍后再试',
      icon: '⚠',
    });
    const puzzleId = this.#puzzle.id;
    this.#schedulePop({ puzzleId, outcome: 'abandoned' }, 500);
  }

  /**
   * 延迟关闭谜题覆盖层（给成功/放弃提示留出展示时间）。
   * 句柄保存在实例字段中，onExit 统一清理，防止场景销毁后定时器仍然触发。
   * @param {{puzzleId: string, outcome: string}} payload
   * @param {number} delay
   * @private
   */
  #schedulePop(payload, delay) {
    this.#clearPopTimer();
    this.#popTimer = setTimeout(() => {
      this.#popTimer = null;
      this.#closeWithOutcome(payload);
    }, delay);
  }

  /**
   * 关闭前校验栈顶仍是本场景：窗口期内玩家可能按 Esc 打开了暂停层，
   * 此时绝不能把暂停层 pop 掉（那会让谜题永久卡死），改为挂起，
   * 待本场景重新回到栈顶（onResume）时再关闭。
   * @param {{puzzleId: string, outcome: string}} payload
   * @private
   */
  #closeWithOutcome(payload) {
    const manager = this.game.sceneManager;
    if (!manager || manager.getCurrent?.() !== this) {
      this.#pendingPop = payload;
      return;
    }
    this.#pendingPop = null;
    this.#popAndResolve(payload);
  }

  /**
   * 出栈并广播谜题结局（GameScene 依赖该事件释放请求锁）。
   * @param {{puzzleId: string, outcome: string}} payload
   * @private
   */
  async #popAndResolve(payload) {
    await this.game.sceneManager.pop();
    this.game.eventBus?.emit('puzzle:resolved', payload);
  }

  /**
   * 清理延迟关闭定时器
   * @private
   */
  #clearPopTimer() {
    if (this.#popTimer) {
      clearTimeout(this.#popTimer);
      this.#popTimer = null;
    }
  }

  onResume() {
    // 暂停层等覆盖层关闭、本场景回到栈顶：补发被挂起的关闭动作。
    if (this.#pendingPop) {
      const payload = this.#pendingPop;
      this.#pendingPop = null;
      this.#popAndResolve(payload);
    }
  }

  onExit() {
    // 清理延迟 pop 定时器与挂起状态，防止销毁后触发
    this.#clearPopTimer();
    this.#pendingPop = null;

    this.#unsubscribers.forEach((unsubscribe) => unsubscribe());
    this.#unsubscribers = [];

    // 清理 UI（包括其 canvas 监听器）
    this.#ui?.destroy();
    this.#ui = null;

    // 清理谜题引用
    if (this.#puzzle) {
      try {
        if (!this.#completionHandled && this.#puzzle.isActive) {
          this.#puzzle.abandon?.();
        }
      } catch (err) {
        // 忽略 abandon 错误
      }
      this.#puzzle = null;
    }

    // 清理谜题管理器
    this.#manager = null;

    // 清理数据
    this.#puzzleData = null;
  }

  onUpdate(_dt) {}

  onRender(ctx, _alpha) {
    // 半透明背景遮罩
    ctx.fillStyle = 'rgba(10, 10, 20, 0.92)';
    ctx.fillRect(0, 0, 1280, 720);

    // CRT 扫描线
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    for (let y = 0; y < 720; y += 3) {
      ctx.fillRect(0, y, 1280, 1);
    }

    // 装饰性霓虹边框
    ctx.strokeStyle = '#05d9e8';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 1240, 680);
  }
}
