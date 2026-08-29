import { Logger } from '../../utils/Logger.js';
import { GameError } from '../../utils/GameError.js';
import { CanvasAdapter } from '../../platform/CanvasAdapter.js';
import { StorageAdapter } from '../../platform/StorageAdapter.js';
import { InputAdapter } from '../../platform/InputAdapter.js';
import { EventBus } from './EventBus.js';
import { GameLoop } from './GameLoop.js';
import { StateMachine } from './StateMachine.js';
import { SceneManager } from './SceneManager.js';
import { Renderer } from './Renderer.js';
import { AssetLoader } from './AssetLoader.js';
import { Camera } from './Camera.js';
import { Timer } from './Timer.js';
import { DisplayConfig } from './DisplayConfig.js';
import { VariableStore } from '../dialogue/VariableStore.js';
import { SaveManager } from '../save/SaveManager.js';
import { AchievementManager } from '../achievements/AchievementManager.js';
import { CodexManager } from '../codex/CodexManager.js';
import { AudioManager } from '../audio/AudioManager.js';
import { AchievementNotification } from '../ui/AchievementNotification.js';
import { getToast } from '../ui/Toast.js';

const logger = new Logger('Game');

/**
 * Game - 游戏主类
 * @class
 */
export class Game {
  // 平台层
  /** @type {HTMLCanvasElement} */ #canvas;
  /** @type {CanvasAdapter} */ canvasAdapter;
  /** @type {StorageAdapter} */ storage;
  /** @type {InputAdapter} */ input;

  // 核心层
  /** @type {EventBus} */ eventBus;
  /** @type {GameLoop} */ loop;
  /** @type {StateMachine} */ stateMachine;
  /** @type {SceneManager} */ sceneManager;
  /** @type {Renderer} */ renderer;
  /** @type {AssetLoader} */ assetLoader;
  /** @type {Camera} */ camera;
  /** @type {Timer} */ timer;

  // 系统层
  /** @type {VariableStore} */ variables;
  /** @type {SaveManager} */ saveManager;
  /** @type {AchievementManager} */ achievements;
  /** @type {CodexManager} */ codex;
  /** @type {AudioManager} */ audioManager;

  /** @type {boolean} */ #started = false;

  /**
   * 启动游戏
   * @param {string} canvasId Canvas 元素 ID
   */
  async start(canvasId) {
    if (this.#started) return;
    this.#started = true;

    try {
      this.#setupPlatform(canvasId);
      this.#setupCore();
      this.#setupSystems();
      await this.#setupScenes();
      this.#setupStateMachine();
      this.#setupLoop();

      // 启动主循环
      this.loop.start();

      // 设置 boot 完成事件监听（在切换之前注册，避免竞态）
      const bootComplete = new Promise((resolve) => {
        const handler = () => {
          this.eventBus.off('boot:complete', handler);
          resolve();
        };
        this.eventBus.on('boot:complete', handler);
        // 兜底超时
        setTimeout(() => {
          this.eventBus.off('boot:complete', handler);
          resolve();
        }, 35000);
      });

      // 进入启动场景（无转场，避免 #transitioning 守卫问题）
      await this.sceneManager.switchTo('boot', undefined, 'none');

      // 等待 boot 完成（资源加载、初始化）
      await bootComplete;

      // 切换到主菜单
      await this.sceneManager.switchTo('menu');
    } catch (err) {
      logger.error('Failed to start game', err);
      throw err;
    }
  }

  /**
   * 设置平台层
   * @param {string} canvasId
   * @private
   */
  #setupPlatform(canvasId) {
    this.#canvas = document.getElementById(canvasId);
    if (!this.#canvas) {
      throw new GameError(`Canvas not found: ${canvasId}`, 'Game', 'fatal');
    }

    this.canvasAdapter = new CanvasAdapter(
      this.#canvas,
      DisplayConfig.LOGICAL_WIDTH,
      DisplayConfig.LOGICAL_HEIGHT,
    );

    this.storage = new StorageAdapter();
    this.input = new InputAdapter(this.#canvas, this.canvasAdapter);
  }

  /**
   * 设置核心层
   * @private
   */
  #setupCore() {
    this.eventBus = new EventBus();
    this.loop = new GameLoop();
    this.stateMachine = new StateMachine(this.eventBus);
    this.sceneManager = new SceneManager(this);
    this.renderer = new Renderer(
      this.canvasAdapter.getContext(),
      DisplayConfig.LOGICAL_WIDTH,
      DisplayConfig.LOGICAL_HEIGHT,
    );
    this.assetLoader = new AssetLoader(this.eventBus);
    this.camera = new Camera();
    this.timer = new Timer();
  }

  /**
   * 设置系统层
   * @private
   */
  #setupSystems() {
    this.variables = new VariableStore();
    this.achievements = new AchievementManager(this.eventBus);
    this.codex = new CodexManager(this.eventBus);
    this.audioManager = new AudioManager(this.eventBus);
    this.saveManager = new SaveManager(
      this.storage,
      this.variables,
      this.achievements,
      this.codex,
      this.eventBus,
    );
  }

  /**
   * 注册所有场景
   * @private
   */
  async #setupScenes() {
    const [
      { BootScene },
      { MenuScene },
      { GameScene },
      { DialogueScene },
      { PuzzleScene },
      { EndingScene },
      { PauseScene },
    ] = await Promise.all([
      import('../scenes/BootScene.js'),
      import('../scenes/MenuScene.js'),
      import('../scenes/GameScene.js'),
      import('../scenes/DialogueScene.js'),
      import('../scenes/PuzzleScene.js'),
      import('../scenes/EndingScene.js'),
      import('../scenes/PauseScene.js'),
    ]);

    this.sceneManager.register('boot', new BootScene(this));
    this.sceneManager.register('menu', new MenuScene(this));
    this.sceneManager.register('game', new GameScene(this));
    this.sceneManager.register('dialogue', new DialogueScene(this));
    this.sceneManager.register('puzzle', new PuzzleScene(this));
    this.sceneManager.register('ending', new EndingScene(this));
    this.sceneManager.register('pause', new PauseScene(this));
  }

  /**
   * 设置状态机
   * @private
   */
  #setupStateMachine() {
    this.stateMachine.register('BOOT', {
      allowedTransitions: ['MENU', 'LOADING'],
      onEnter: () => this.eventBus.emit('state:boot'),
    });
    this.stateMachine.register('MENU', {
      allowedTransitions: ['LOADING', 'PLAYING'],
      onEnter: () => this.eventBus.emit('state:menu'),
    });
    this.stateMachine.register('LOADING', {
      allowedTransitions: ['PLAYING', 'MENU'],
      onEnter: () => this.eventBus.emit('state:loading'),
    });
    this.stateMachine.register('PLAYING', {
      allowedTransitions: ['PAUSED', 'MENU', 'ENDING'],
      onEnter: () => this.eventBus.emit('state:playing'),
    });
    this.stateMachine.register('PAUSED', {
      allowedTransitions: ['PLAYING', 'MENU'],
    });
    this.stateMachine.register('ENDING', {
      allowedTransitions: ['MENU', 'CREDITS'],
    });
    this.stateMachine.register('CREDITS', {
      allowedTransitions: ['MENU'],
    });
    this.stateMachine.register('DIALOGUE', {
      allowedTransitions: ['PLAYING', 'PUZZLE'],
    });
    this.stateMachine.register('PUZZLE', {
      allowedTransitions: ['PLAYING'],
    });

    this.stateMachine.transition('BOOT');
  }

  /**
   * 设置主循环回调
   * @private
   */
  #setupLoop() {
    this.loop.setUpdateCallback((dt) => this.#update(dt));
    this.loop.setRenderCallback((alpha) => this.#render(alpha));
    this.loop.setBlurCallback((paused) => {
      // 失焦/聚焦的 UI 反馈：显示/隐藏 #blurred-overlay，
      // 避免玩家在切走标签页时误以为游戏崩溃。
      const blurred = document.getElementById('blurred-overlay');
      if (blurred) {
        blurred.classList.toggle('hidden', !paused);
      }
      if (paused) {
        // 失焦：暂停音频并广播暂停
        this.audioManager?.pause?.();
        this.eventBus?.emit('game:pause');
      } else {
        // 重新聚焦（失焦自动暂停被恢复）：对称恢复音频
        this.audioManager?.resume?.();
      }
    });
    // 初始化成就通知 UI（监听事件）
    this.achievementNotification = new AchievementNotification();

    // 桥接 toast:show 事件到 Toast 单例（start() 在 DOM 就绪后被调用，
    // 场景/UI 层只发事件，不直接依赖 Toast）
    this.eventBus.on('toast:show', (config) => {
      try {
        getToast().show(config);
      } catch (err) {
        logger.warn('显示 Toast 通知失败', err);
      }
    });
  }

  /**
   * 主循环更新
   * @param {number} dt
   * @private
   */
  #update(dt) {
    this.timer.update(dt);
    this.stateMachine.update(dt);
    this.sceneManager.update(dt);
    this.camera.update(dt);
  }

  /**
   * 主循环渲染
   * @param {number} alpha
   * @private
   */
  #render(alpha) {
    this.renderer.clear();
    this.renderer.beginFrame();
    this.sceneManager.render(this.canvasAdapter.getContext(), alpha);
    this.renderer.endFrame();
  }

  /**
   * 暂停游戏
   */
  pause() {
    this.loop.pause();
    this.stateMachine.transition('PAUSED');
    this.eventBus.emit('game:pause');
  }

  /**
   * 恢复游戏
   */
  resume() {
    this.loop.resume();
    this.stateMachine.transition('PLAYING');
    this.eventBus.emit('game:resume');
  }
}
