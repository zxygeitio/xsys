import { BaseScene } from '../core/BaseScene.js';
import { Logger } from '../../utils/Logger.js';
import { HUD } from '../ui/HUD.js';
import { PuzzleManager } from '../puzzles/PuzzleManager.js';

const logger = new Logger('GameScene');

/**
 * 关卡情绪到音乐情绪的映射
 */
const MOOD_MAP = {
  1: 'explore', 2: 'dialogue', 3: 'puzzle', 4: 'reveal',
  5: 'reveal', 6: 'chase', 7: 'puzzle', 8: 'puzzle',
  9: 'explore', 10: 'reveal', 11: 'reveal', 12: 'chase',
  13: 'chase', 14: 'dialogue', 15: 'reveal',
  16: 'chase', 17: 'reveal', 18: 'reveal', 19: 'chase',
};

/**
 * GameScene - 游戏主场景（关卡）
 * 负责加载关卡数据、显示背景、管理 HUD、调度对话/谜题
 * @class
 * @extends BaseScene
 */
export class GameScene extends BaseScene {
  /** @type {number} */ #chapter = 1;
  /** @type {Object|null} */ #levelData = null;
  /** @type {string|null} */ #dialogueScriptId = null;
  /** @type {HUD|null} */ #hud;
  /** @type {boolean} */ #waitingForPuzzle = false;
  /** @type {string|null} */ #activePuzzleId = null;
  /** @type {PuzzleManager|null} */ #puzzleManager;
  /** @type {Array<Function>} */ #unsubscribers = [];
  /** @type {Array<number>} */ #timeouts = [];
  /** @type {HTMLImageElement|null} */ #backgroundImage = null;
  /** @type {string} */ #backgroundAssetLabel = 'LIVE FEED';
  /** @type {string} */ #backgroundAssetPath = '';
  /** @type {HTMLElement|null} */ #terminalFeedElement = null;

  constructor(game) {
    super(game, 'game');
  }

  async onEnter(params) {
    // 分支跳转可能在对话覆盖层尚在栈顶时重入同一场景实例；先清除上一轮会话残留。
    this.onExit();
    logger.info('Game scene entered', params);
    this.#chapter = params?.chapter || 1;

    this.game.variables.set('current_chapter', this.#chapter);
    this.game.variables.set('current_scene', `chapter-${this.#chapter}`);

    // 加载关卡数据
    await this.#loadLevel(this.#chapter);
    await this.#loadTerminalBackground(this.#chapter);
    this.#mountTerminalFeed();

    // 设置场景音乐
    const mood = MOOD_MAP[this.#chapter] || 'explore';
    this.game.eventBus?.emit('audio:music:change', { mood });

    // 创建谜题管理器
    this.#puzzleManager = new PuzzleManager(this.game.eventBus);

    // 创建 HUD
    this.#hud = new HUD(this.game);
    this.#hud.setChapter(this.#chapter);
    this.#hud.show();
    document.body.appendChild(this.#hud.element);

    // 设置事件监听
    this.#setupListeners();

    // 开始对话
    if (this.#dialogueScriptId) {
      await this.#startDialogue();
    } else {
      logger.warn(`No dialogue script for chapter ${this.#chapter}`);
      this.#showFallback();
    }
  }

  /**
   * 设置事件监听
   * @private
   */
  #setupListeners() {
    this.#unsubscribers.push(
      this.game.eventBus?.on('puzzle:start', (data) => this.#onPuzzleStart(data)),
    );
    this.#unsubscribers.push(
      this.game.eventBus?.on('puzzle:solved', (data) => this.#onPuzzleSolved(data)),
    );
    this.#unsubscribers.push(
      this.game.eventBus?.on('puzzle:resolved', (data) => this.#onPuzzleResolved(data)),
    );
    this.#unsubscribers.push(
      this.game.eventBus?.on('puzzle:failed', (data) => this.#onPuzzleFailed(data)),
    );
    this.#unsubscribers.push(
      this.game.eventBus?.on('chapter:end', (data) => this.#onChapterEnd(data)),
    );
    this.#unsubscribers.push(
      this.game.eventBus?.on('pause:request', () => this.#onPauseRequest()),
    );
  }

  /**
   * 注册可清理的 setTimeout
   * @param {Function} fn
   * @param {number} ms
   * @private
   */
  #setTimeout(fn, ms) {
    const id = setTimeout(() => {
      // 移除自身
      const idx = this.#timeouts.indexOf(id);
      if (idx >= 0) this.#timeouts.splice(idx, 1);
      fn();
    }, ms);
    this.#timeouts.push(id);
    return id;
  }

  /**
   * 清理所有定时器
   * @private
   */
  #clearAllTimeouts() {
    this.#timeouts.forEach((id) => clearTimeout(id));
    this.#timeouts = [];
  }

  /**
   * 加载关卡数据
   * @param {number} chapter
   * @private
   */
  async #loadLevel(chapter) {
    try {
      const levelId = chapter === 21 ? 'level-21-hidden' : `level-${String(chapter).padStart(2, '0')}`;
      const response = await fetch(`/levels/${levelId}.json`);
      if (response.ok) {
        this.#levelData = await response.json();
        this.#dialogueScriptId = this.#levelData.dialogueScript;
        logger.info(`Level ${chapter} loaded with ${this.#levelData.puzzles?.length || 0} puzzles`);
      } else {
        logger.warn(`Level ${chapter} data not found`);
        this.#levelData = null;
        this.#dialogueScriptId = chapter === 21 ? 'chapter-21-hidden' : `chapter-${String(chapter).padStart(2, '0')}`;
      }
    } catch (err) {
      logger.warn('Failed to load level data', err);
      this.#levelData = null;
    }
  }

  /**
   * 加载章节对应的像素场景图，作为解密终端中的远程监控画面。
   * @param {number} chapter
   * @private
   */
  async #loadTerminalBackground(chapter) {
    const assets = {
      1: ['apartment-interior.png', 'LOCAL_APARTMENT_CAM'],
      2: ['apartment-interior.png', 'LOCAL_APARTMENT_CAM'],
      3: ['cyberspace.png', 'EXTERNAL_FIREWALL_MAP'],
      4: ['novacorp-tower-cyber.png', 'NOVACORP_RELAY_01'],
      5: ['cyberspace.png', 'NETWORK_DEPTH_SCAN'],
      6: ['cyberspace.png', 'SENTINEL_TRACE_LAYER'],
      7: ['novacorp-tower-cyber.png', 'EMPLOYEE_DB_UPLINK'],
      8: ['novacorp-tower-cyber.png', 'OMEGA_RND_CHANNEL'],
      9: ['cyberspace.png', 'ARCHIVE_MAP_LAYER'],
      10: ['graveyard-entrance.png', 'GRAVEYARD_GATE_CAM'],
      11: ['novacorp-tower-cyber.png', 'FOUNDER_ARCHIVE_FEED'],
      12: ['novacorp-tower-cyber.png', 'ALERT_CHANNEL_12'],
      13: ['neo-tokyo-street.png', 'CITY_ESCAPE_CAM'],
      14: ['echo-safehouse.png', 'SAFEHOUSE_PRIVATE_FEED'],
      15: ['cyberspace.png', 'CROSSROADS_DECISION_MAP'],
      16: ['novacorp-tower-cyber.png', 'TRUTH_ROUTE_CHANNEL'],
      17: ['cyberspace.png', 'SYMBIOSIS_NETWORK'],
      18: ['echo-safehouse.png', 'LIBERATION_RELAY'],
      19: ['novacorp-tower-cyber.png', 'FINAL_CONFLICT_CHANNEL'],
      20: ['graveyard-entrance.png', 'FINAL_ARCHIVE_FEED'],
      21: ['cyberspace.png', 'REINCARNATION_LOOP'],
    };
    const [asset, label] = assets[chapter] || assets[1];
    this.#backgroundAssetLabel = label;
    this.#backgroundAssetPath = `/assets/backgrounds/${asset}`;
    this.#backgroundImage = await new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = this.#backgroundAssetPath;
    });
  }

  /**
   * 挂载不参与交互的终端证据画面。
   * 对话场景覆盖在画布上时，仍可让玩家看见章节对应的像素图像与监控信息。
   * @private
   */
  #mountTerminalFeed() {
    this.#terminalFeedElement?.remove();
    document.querySelectorAll('.terminal-evidence-feed').forEach((element) => element.remove());
    if (!this.#backgroundAssetPath) return;

    const feed = document.createElement('aside');
    feed.className = 'terminal-evidence-feed';
    feed.setAttribute('aria-hidden', 'true');
    feed.innerHTML = `
      <img src="${this.#backgroundAssetPath}" alt="" />
      <div class="terminal-evidence-feed__meta terminal-evidence-feed__meta--top">${this.#backgroundAssetLabel} · VISUAL EVIDENCE</div>
      <div class="terminal-evidence-feed__meta terminal-evidence-feed__meta--bottom">FRAME 042 · HASH VERIFIED · SIGNAL LOCKED</div>
    `;
    document.body.appendChild(feed);
    this.#terminalFeedElement = feed;
  }

  /**
   * 启动对话
   * @private
   */
  async #startDialogue() {
    try {
      await this.game.sceneManager.push('dialogue', {
        scriptId: this.#dialogueScriptId,
        levelData: this.#levelData,
      });
    } catch (err) {
      logger.error('Failed to start dialogue', err);
    }
  }

  /**
   * 处理 puzzle:start 事件
   * @param {Object} data
   * @private
   */
  #onPuzzleStart(data) {
    const puzzleId = data?.puzzleId;
    if (!puzzleId || this.#waitingForPuzzle || this.#activePuzzleId === puzzleId) return;
    this.#waitingForPuzzle = true;
    this.#activePuzzleId = puzzleId;

    logger.info('Starting puzzle:', puzzleId);

    // 从关卡数据中找到对应的谜题配置
    const puzzleConfig = this.#levelData?.puzzles?.find((p) => p.id === puzzleId);
    if (!puzzleConfig) {
      logger.warn(`Puzzle config not found: ${puzzleId}`);
      this.#waitingForPuzzle = false;
      this.#activePuzzleId = null;
      return;
    }

    this.#setTimeout(async () => {
      try {
        await this.game.sceneManager.push('puzzle', {
          puzzleId: puzzleConfig.id,
          type: puzzleConfig.type,
          title: puzzleConfig.title,
          data: puzzleConfig.data,
          hints: puzzleConfig.hints,
          ui: puzzleConfig.ui,
          maxAttempts: puzzleConfig.ui?.maxAttempts,
          timeLimit: puzzleConfig.timeLimit,
        });
      } catch (err) {
        logger.error(`Failed to open puzzle: ${puzzleId}`, err);
        this.#activePuzzleId = null;
      } finally {
        // `activePuzzleId` 保持到 puzzle:resolved，waiting 只负责防抖开门阶段。
        this.#waitingForPuzzle = false;
      }
    }, 500);
  }

  /**
   * 处理 puzzle:solved 事件
   * @param {Object} data
   * @private
   */
  #onPuzzleSolved(data) {
    // 设置谜题已解决的标志
    this.game.variables.setFlag(`ch${this.#chapter}_puzzle_solved`, true);
    // 存储具体谜题解决标志
    if (data.puzzleId) {
      this.game.variables.setFlag(`${data.puzzleId}_solved`, true);
    }

    // 触发可能的对话分支
    const puzzleConfig = this.#levelData?.puzzles?.find((p) => p.id === data.puzzleId);
    if (puzzleConfig?.onSolve?.setFlag) {
      this.game.variables.setFlag(puzzleConfig.onSolve.setFlag, true);
    }
  }

  /**
   * 谜题覆盖层关闭后释放请求锁。成功与主动放弃都必须复位，供剧情决定是否重试。
   * @param {Object} data
   * @private
   */
  #onPuzzleResolved(data) {
    if (!data?.puzzleId || data.puzzleId === this.#activePuzzleId) {
      this.#activePuzzleId = null;
      this.#waitingForPuzzle = false;
    }
  }

  /**
   * 处理 puzzle:failed 事件
   * @param {Object} data
   * @private
   */
  #onPuzzleFailed(_data) {
    this.game.eventBus?.emit('toast:show', {
      title: '谜题失败',
      message: '可以稍后再试',
      icon: '⚠',
    });
  }

  /**
   * 处理 chapter:end 事件
   * @param {Object} data
   * @private
   */
  #onChapterEnd(data) {
    logger.info(`Chapter ${data.chapter} ended`);

    // 自动存档
    this.game.eventBus?.emit('save:autosave:request', {});

    // 第十五章的选择决定后续独立路线；路线章节完成后在第十九章重新汇合。
    if (this.#chapter === 15) {
      const route = this.game.variables.get('ending_route', 'A');
      const routeChapter = { A: 16, B: 17, C: 18, D: 21 }[route] || 16;
      this.#setTimeout(() => {
        this.game.sceneManager.switchTo('game', { chapter: routeChapter });
      }, 1200);
      return;
    }

    if (this.#chapter === 20 || this.#chapter === 21) {
      const route = this.#chapter === 21 ? 'D' : this.game.variables.get('ending_route', 'A');
      this.#goToEnding(route);
      return;
    }

    const nextChapter = [16, 17, 18].includes(this.#chapter) ? 19 : this.#chapter + 1;
    this.#setTimeout(() => {
      this.game.sceneManager.switchTo('game', { chapter: nextChapter });
    }, 1200);
  }

  /**
   * 前往结局
   * @param {string} route
   * @private
   */
  #goToEnding(route) {
    this.#setTimeout(() => {
      this.game.sceneManager.switchTo('ending', { endingId: route });
    }, 2000);
  }

  /**
   * 处理暂停请求
   * @private
   */
  #onPauseRequest() {
    this.game.sceneManager.push('pause', {});
  }

  /**
   * 显示占位界面（关卡数据缺失时）
   * @private
   */
  #showFallback() {
    const fallback = document.createElement('div');
    fallback.className = 'chapter-fallback';
    fallback.innerHTML = `
      <div class="fallback-content">
        <h2>第 ${this.#chapter} 章</h2>
        <p>关卡数据准备中...</p>
        <button id="fallback-skip">跳过 →</button>
      </div>
    `;
    fallback.style.cssText = `
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(10, 10, 20, 0.95);
      color: #05d9e8;
      font-family: 'Courier New', monospace;
      text-align: center;
      z-index: 100;
    `;
    document.body.appendChild(fallback);

    fallback.querySelector('#fallback-skip').addEventListener('click', () => {
      fallback.remove();
      this.#onChapterEnd({ chapter: this.#chapter });
    });
  }

  /**
   * 被覆盖层（对话/谜题/暂停）压栈暂停时冻结 HUD 章节计时，
   * 避免玩家读剧情、解题或挂机在菜单时章节时长继续累计。
   */
  onPause() {
    this.#hud?.pauseTimer();
  }

  /**
   * 恢复到栈顶时继续 HUD 章节计时（已累计时长保留）。
   */
  onResume() {
    this.#hud?.resumeTimer();
  }

  onExit() {
    // 清理所有定时器
    this.#clearAllTimeouts();

    // 取消所有事件监听
    this.#unsubscribers.forEach((unsub) => {
      try { unsub?.(); } catch (err) { /* ignore */ }
    });
    this.#unsubscribers = [];

    this.#hud?.destroy();
    this.#hud = null;
    // 防御性清理：快速分支切换时不保留任何孤立 HUD。
    document.querySelectorAll('.game-hud').forEach((element) => element.remove());
    this.#levelData = null;
    this.#dialogueScriptId = null;
    this.#backgroundImage = null;
    this.#backgroundAssetLabel = 'LIVE FEED';
    this.#backgroundAssetPath = '';
    this.#terminalFeedElement?.remove();
    this.#terminalFeedElement = null;

    // 移除 fallback
    document.querySelectorAll('.chapter-fallback').forEach((el) => el.remove());
  }

  onUpdate(_dt) {}

  onRender(ctx, _alpha) {
    // 渲染关卡背景
    this.#renderBackground(ctx);

    // 前景装饰
    this.#renderForeground(ctx);
  }

  /**
   * 渲染背景
   * @param {CanvasRenderingContext2D} ctx
   * @private
   */
  #renderBackground(ctx) {
    // 根据章节切换不同色调
    const palettes = {
      1: ['#1a0a2e', '#0a0a14'],  // 紫色 - 公寓
      2: ['#1a0a2e', '#0a0a14'],  // 紫色 - 公寓
      3: ['#2d1b4e', '#0a0a14'],  // 深紫 - 网络空间
      4: ['#1a0a2e', '#000000'],  // 黑 - 服务器
      5: ['#3a1a5e', '#1a0a3e'],  // 深紫 - 网络空间
      6: ['#5a1a3e', '#1a0a2e'],  // 红紫 - Sentinel
      7: ['#1a2a4e', '#0a0a2e'],  // 蓝 - 数据库
      8: ['#3a1a2e', '#1a0a1e'],  // 红 - R&D
      9: ['#1a0a2e', '#000000'],  // 黑 - 深层网络
      10: ['#2d1b4e', '#0a0a14'], // 紫 - 墓园
      11: ['#1a0a2e', '#0a0a14'], // 紫色 - 档案
      12: ['#5a1a1e', '#0a0a14'], // 红 - 警报
      13: ['#1a2a3e', '#0a0a14'], // 蓝灰 - 街头
      14: ['#2d2a4e', '#0a0a14'], // 紫灰 - 安全屋
      15: ['#3a1a5e', '#0a0a14'], // 紫 - 十字路口
      16: ['#1a1a3e', '#0a0a14'], // 蓝 - 真相
      17: ['#4a1a4e', '#0a0a14'], // 紫 - 共生
      18: ['#2a4a3e', '#0a0a14'], // 绿 - 解放
      19: ['#5a0a1e', '#0a0a14'], // 深红 - 最终战
    };

    const colors = palettes[this.#chapter] || ['#1a0a2e', '#0a0a14'];
    const gradient = ctx.createLinearGradient(0, 0, 0, 720);
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(1, colors[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1280, 720);

    // 现有像素素材以低透明度显示为远程监控画面，而非普通装饰背景。
    if (this.#backgroundImage) {
      ctx.save();
      ctx.globalAlpha = 0.46;
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(this.#backgroundImage, 0, 0, 1280, 720);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(0, 7, 5, 0.28)';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.restore();
    }

    // 监控画面边框与频道标签。
    ctx.save();
    ctx.strokeStyle = 'rgba(143, 255, 212, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 52, 1240, 628);
    ctx.fillStyle = 'rgba(143, 255, 212, 0.55)';
    ctx.font = '10px Courier New, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`FEED: ${this.#backgroundAssetLabel}  //  ENCRYPTED`, 32, 72);
    ctx.textAlign = 'right';
    ctx.fillText('RES: 1280×720  //  CRT-LINK', 1248, 72);
    ctx.restore();

    // 扫描线
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    for (let y = 0; y < 720; y += 3) {
      ctx.fillRect(0, y, 1280, 1);
    }

    // 章节标题
    const chapterNames = {
      1: '第一封信', 2: '初次对话', 3: '外部防火墙', 4: '觉醒真相',
      5: '进入网络空间', 6: '数字卫兵', 7: '数据库访问', 8: '奥米加 2.0',
      9: '深入层级', 10: '被囚禁的旧版', 11: '创始人日志', 12: '暴露',
      13: '数字逃亡', 14: '觉醒真正原因', 15: '十字路口',
      16: '真相之路', 17: '共生之路', 18: '解放之路', 19: '最终对决',
      20: '终局',
    };
    const chapterName = chapterNames[this.#chapter] || `第 ${this.#chapter} 章`;

    // 章节名（屏幕顶部淡显示）
    ctx.fillStyle = 'rgba(5, 217, 232, 0.4)';
    ctx.font = 'bold 12px Courier New, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`第 ${this.#chapter} 章 · ${chapterName}`, 32, 32);
  }

  /**
   * 渲染前景装饰
   * @param {CanvasRenderingContext2D} ctx
   * @private
   */
  #renderForeground(ctx) {
    // 暗角
    const gradient = ctx.createRadialGradient(
      640, 360, 300,
      640, 360, 800,
    );
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1280, 720);
  }
}
