import { BaseScene } from '../core/BaseScene.js';
import { Logger } from '../../utils/Logger.js';
import { DialogBox } from '../ui/DialogBox.js';
import { DialogueEngine } from '../dialogue/DialogueEngine.js';

const logger = new Logger('DialogueScene');

/**
 * DialogueScene - 对话场景（覆盖在 GameScene 上）
 * @class
 * @extends BaseScene
 */
export class DialogueScene extends BaseScene {
  /** @type {DialogBox|null} */ #dialogBox;
  /** @type {DialogueEngine|null} */ #engine;
  /** @type {string|null} */ #scriptId;
  /** @type {Function|null} */ #inputHandler = null;
  /** @type {Function|null} */ #endUnsubscribe = null;
  /** @type {Function|null} */ #settingsUnsubscribe = null;

  constructor(game) {
    super(game, 'dialogue');
  }

  async onEnter(params) {
    logger.info('Dialogue scene entered', params);
    this.#scriptId = params?.scriptId;

    // 防止重复添加监听器：先清理可能残留的 handler
    this.#cleanupInput();

    this.#dialogBox = new DialogBox(this.#loadDialogSettings());
    this.#dialogBox.show();
    document.body.appendChild(this.#dialogBox.element);

    this.#engine = new DialogueEngine(
      this.game.eventBus,
      this.game.variables,
      this.#dialogBox,
    );

    this.#setupInput();
    this.#endUnsubscribe?.();
    this.#endUnsubscribe = this.game.eventBus?.on('dialogue:end', ({ chapterId }) => {
      if (chapterId === this.#scriptId) {
        this.game.sceneManager.pop();
      }
    }) || null;

    // 监听设置变化；场景反复进入时先释放旧订阅，避免重复更新与监听泄漏。
    this.#settingsUnsubscribe?.();
    this.#settingsUnsubscribe = this.game.eventBus?.on('settings:changed', (settings) => {
      if (settings.textSpeed !== undefined) {
        this.#dialogBox?.setTextSpeed(settings.textSpeed);
      }
    }) || null;

    try {
      await this.#loadAndRun();
    } catch (err) {
      logger.error('Dialogue error:', err);
    }
  }

  /**
   * 加载对话框设置
   * @returns {Object}
   * @private
   */
  #loadDialogSettings() {
    return this.game.storage?.get('settings') || {};
  }

  /**
   * 加载并运行脚本
   * @private
   */
  async #loadAndRun() {
    if (!this.#scriptId) {
      logger.warn('No script ID provided');
      this.game.sceneManager.pop();
      return;
    }

    try {
      const response = await fetch(`/src/data/dialogues/${this.#scriptId}.json`);
      if (!response.ok) {
        throw new Error(`Script not found: ${this.#scriptId}`);
      }
      const script = await response.json();
      this.#engine.load(script);
      await this.#engine.start();
    } catch (err) {
      logger.warn('Script load failed, using stub', err);
      // 占位：使用内嵌脚本
      await this.#runStub();
    }

  }

  /**
   * 占位脚本（脚本文件未生成时使用）
   * @private
   */
  async #runStub() {
    const stub = {
      id: 'stub',
      start: 'start',
      nodes: {
        start: {
          type: 'line',
          character: 'narrator',
          text: `[占位对话]\n第 ${this.#scriptId} 章\n\n对话脚本正在编写中。\n\n完整剧本请参考 docs/story-script.md`,
          next: 'end',
        },
        end: { type: 'end' },
      },
    };
    this.#engine.load(stub);
    await this.#engine.start();
  }

  /**
   * 设置输入处理
   * @private
   */
  #setupInput() {
    // 场景可能从谜题覆盖层恢复；先清理旧监听，保证每次仅有一个输入处理器。
    this.#cleanupInput();
    const handler = async (e) => {
      const detail = e.detail;
      if (detail.type === 'click' || (detail.type === 'keydown' && (detail.key === ' ' || detail.key === 'Enter'))) {
        await this.#engine.continue();
      } else if (detail.type === 'keydown' && /^[1-9]$/.test(detail.key)) {
        const index = parseInt(detail.key, 10) - 1;
        await this.#engine.selectChoice(index);
      } else if (detail.type === 'keydown' && detail.key === 'Escape') {
        this.#deferredEscapePop();
      } else if (detail.type === 'keydown' && (detail.key === 's' || detail.key === 'S')) {
        // 快速跳过：按 S 键触发
        await this.#engine.skip();
      }
    };
    window.addEventListener('omega:input', handler);

    // 存储引用以便清理（私有字段，避免命名冲突）
    this.#inputHandler = handler;
  }

  /**
   * Esc 关闭当前对话节点。
   * 必须延迟到下一个宏任务再 pop：omega:input 是在原始 keydown 监听中同步派发的，
   * HUD 的 keydown 监听（暂停热键）会在同一次按键中随后执行。若立即 pop，
   * HUD 会看到“对话已消失”而在同一按键上再打开暂停层，造成一次按键两个副作用；
   * 延迟后 HUD 检查时对话框仍在 DOM 中，会把 Esc 留给对话层。
   * @private
   */
  #deferredEscapePop() {
    window.setTimeout(() => {
      // 场景可能已通过 dialogue:end 或切场景退出，此时不再触发 pop
      if (this.#engine) {
        this.game.sceneManager.pop();
      }
    }, 0);
  }

  /**
   * 清理输入监听器
   * @private
   */
  #cleanupInput() {
    if (this.#inputHandler) {
      window.removeEventListener('omega:input', this.#inputHandler);
      this.#inputHandler = null;
    }
  }

  onPause() {
    // 谜题或暂停菜单打开时，不能让其键盘输入同时推进底层剧情。
    this.#cleanupInput();
  }

  onResume() {
    this.#setupInput();
  }

  onExit() {
    this.#endUnsubscribe?.();
    this.#endUnsubscribe = null;
    this.#settingsUnsubscribe?.();
    this.#settingsUnsubscribe = null;
    this.#cleanupInput();
    // 中止引擎：退订等待中的全局 puzzle:resolved 监听并中断挂起的推进，
    // 防止场景退出后引擎仍持有全局监听器（泄漏）或继续推进节点。
    this.#engine?.abort();
    this.#dialogBox?.destroy();
    this.#dialogBox = null;
    this.#engine = null;
  }

  onUpdate(_dt) {}

  onRender(_ctx, _alpha) {}
}
