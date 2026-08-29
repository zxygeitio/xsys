import { BaseScene } from '../core/BaseScene.js';
import { Logger } from '../../utils/Logger.js';

const logger = new Logger('PauseScene');

/**
 * PauseScene - 暂停叠加场景
 * @class
 * @extends BaseScene
 */
export class PauseScene extends BaseScene {
  /** @type {HTMLElement|null} */ #overlay;
  /** @type {Function|null} */ #escHandler;
  /** @type {import('../ui/SaveLoadMenu.js').SaveLoadMenu|null} */ #saveLoadMenu = null;
  /** @type {HTMLElement|null} */ #loadOverlayHost = null;
  /** @type {import('../ui/SettingsMenu.js').SettingsMenu|null} */ #settingsMenu = null;
  /** @type {HTMLElement|null} */ #settingsOverlayHost = null;
  /** @type {number|null} */ #toastTimer = null;

  constructor(game) {
    super(game, 'pause');
  }

  async onEnter() {
    logger.info('Pause scene entered');

    // 暂停主循环
    this.game.loop?.pause();

    // 显示暂停覆盖层
    this.#overlay = document.createElement('div');
    this.#overlay.className = 'pause-overlay';
    // MUTE MUSIC / MUTE SFX 的图标根据当前 AudioManager 状态切换
    // （muted 时图标变为禁音符号，避免与系统设置不同步）。
    const audioManager = this.game.audioManager;
    const settings = audioManager?.getSettings?.() || {};
    const musicIcon = settings.musicMuted ? '🔇' : '🎵';
    const sfxIcon = settings.sfxMuted ? '🔇' : '🔊';
    this.#overlay.innerHTML = `
      <div class="pause-backdrop"></div>
      <div class="pause-container">
        <h1 class="pause-title">SESSION HALTED</h1>
        <div class="pause-menu">
          <button class="pause-btn pause-btn-resume" data-action="resume">
            <span class="pause-btn-icon">[01]</span>
            <span class="pause-btn-text">RESUME</span>
            <span class="pause-btn-hint">ESC</span>
          </button>
          <button class="pause-btn" data-action="save">
            <span class="pause-btn-icon">[02]</span>
            <span class="pause-btn-text">WRITE ARCHIVE</span>
          </button>
          <button class="pause-btn" data-action="load">
            <span class="pause-btn-icon">[03]</span>
            <span class="pause-btn-text">LOAD ARCHIVE</span>
          </button>
          <button class="pause-btn" data-action="settings">
            <span class="pause-btn-icon">[04]</span>
            <span class="pause-btn-text">SYSTEM SETTINGS</span>
          </button>
          <button class="pause-btn" data-action="keymap">
            <span class="pause-btn-icon">[05]</span>
            <span class="pause-btn-text">VIEW KEYMAP</span>
          </button>
          <button class="pause-btn pause-btn-mute" data-action="toggle-music">
            <span class="pause-btn-icon">${musicIcon}</span>
            <span class="pause-btn-text">MUTE MUSIC</span>
          </button>
          <button class="pause-btn pause-btn-mute" data-action="toggle-sfx">
            <span class="pause-btn-icon">${sfxIcon}</span>
            <span class="pause-btn-text">MUTE SFX</span>
          </button>
          <button class="pause-btn pause-btn-danger" data-action="quit">
            <span class="pause-btn-icon">[06]</span>
            <span class="pause-btn-text">TERMINATE SESSION</span>
          </button>
        </div>
        <div class="pause-footer">
          <span>OMEGA PROTOCOL v1.0.0</span>
        </div>
      </div>
    `;

    document.body.appendChild(this.#overlay);

    // 绑定按钮
    this.#overlay.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => this.#handleAction(btn.dataset.action));
    });

    // ESC 退出
    this.#escHandler = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (this.#settingsMenu) this.#closeSettingsDialog();
        else if (this.#saveLoadMenu) this.#closeLoadDialog();
        else this.#handleAction('resume');
      }
    };
    window.addEventListener('keydown', this.#escHandler);

    // 暂停音频
    this.game.eventBus?.emit('audio:pause', {});
  }

  onPause() {}

  onResume() {}

  async onExit() {
    // 恢复主循环
    this.game.loop?.resume();

    // 移除 ESC 监听
    if (this.#escHandler) {
      window.removeEventListener('keydown', this.#escHandler);
      this.#escHandler = null;
    }

    // 清理 toast 定时器，防止销毁后仍操作游离节点
    if (this.#toastTimer) {
      clearTimeout(this.#toastTimer);
      this.#toastTimer = null;
    }

    this.#closeLoadDialog();
    this.#closeSettingsDialog();

    // 移除覆盖层
    this.#overlay?.remove();
    this.#overlay = null;

    // 恢复音频
    this.game.eventBus?.emit('audio:resume', {});
  }

  /**
   * 处理按钮动作
   * @param {string} action
   * @private
   */
  async #handleAction(action) {
    logger.info(`Pause action: ${action}`);

    switch (action) {
      case 'resume':
        await this.game.sceneManager.pop();
        break;

      case 'save':
        await this.game.saveManager.save(0, `手动存档 - ${new Date().toLocaleString('zh-CN')}`);
        this.#showToast('ARCHIVE WRITTEN // SLOT 00');
        break;

      case 'load':
        await this.#showLoadDialog();
        break;

      case 'settings':
        await this.#showSettingsDialog();
        break;

      case 'keymap': {
        // 通过事件总线通知 HUD 重新唤起键位提示。
        // HUD 内部仅在自身可见时响应，避免主菜单场景下误触发。
        this.game.eventBus?.emit('hud:show-keymap');
        this.#showToast('KEYMAP · 5s');
        break;
      }

      case 'toggle-music':
        this.#toggleMusic();
        break;

      case 'toggle-sfx':
        this.#toggleSfx();
        break;

      case 'quit':
        if (confirm('确定要退出到主菜单吗？\n（未保存进度会丢失）')) {
          await this.game.sceneManager.switchTo('menu');
        }
        break;
    }
  }

  /**
   * 切换音乐静音。AudioManager 仅暴露了统一的 toggleMute()；
   * 这里把音乐静音独立化为 (muted == musicMuted)，同时保留 sfx 不变。
   * 通过直接修改 settings 存储并应用，保持与 SettingsMenu 的设置同步。
   * @private
   */
  #toggleMusic() {
    const am = this.game.audioManager;
    if (!am) return;
    const settings = am.getSettings();
    const newMuted = !settings.musicMuted;
    // 临时将 musicVolume 设为 0（muted=true） 或 恢复上次的 musicVolume
    // 这里使用一个稳定的保存字段 musicMuted（如果不存在则降级到 sfxMuted 同样处理）。
    am.applySettings({
      ...settings,
      musicMuted: newMuted,
      musicVolume: newMuted ? 0 : (settings.musicVolume || 0.5),
    });
    this.#updateMuteIcons();
    this.#showToast(newMuted ? 'MUSIC MUTED' : 'MUSIC ON');
  }

  /**
   * 切换音效静音。
   * @private
   */
  #toggleSfx() {
    const am = this.game.audioManager;
    if (!am) return;
    const settings = am.getSettings();
    const newMuted = !settings.sfxMuted;
    am.applySettings({
      ...settings,
      sfxMuted: newMuted,
      sfxVolume: newMuted ? 0 : (settings.sfxVolume || 0.7),
    });
    this.#updateMuteIcons();
    this.#showToast(newMuted ? 'SFX MUTED' : 'SFX ON');
  }

  /**
   * 同步更新两个 MUTE 按钮上的图标，避免状态与系统不同步。
   * @private
   */
  #updateMuteIcons() {
    if (!this.#overlay) return;
    const settings = this.game.audioManager?.getSettings?.() || {};
    const musicBtn = this.#overlay.querySelector('[data-action="toggle-music"] .pause-btn-icon');
    const sfxBtn = this.#overlay.querySelector('[data-action="toggle-sfx"] .pause-btn-icon');
    if (musicBtn) musicBtn.textContent = settings.musicMuted ? '🔇' : '🎵';
    if (sfxBtn) sfxBtn.textContent = settings.sfxMuted ? '🔇' : '🔊';
  }

  /**
   * 在暂停状态中打开真实读档界面。
   * @private
   */
  async #showLoadDialog() {
    const { SaveLoadMenu } = await import('../ui/SaveLoadMenu.js');
    // await import 期间玩家可能已按 Esc 关闭暂停层（onExit 已执行），
    // 此时不能再挂载新的覆盖层，否则会留下无法通过 Esc 关闭的游离层。
    if (!this.#overlay) return;
    this.#closeLoadDialog();
    this.#saveLoadMenu = new SaveLoadMenu(this.game, 'load', () => this.#closeLoadDialog());
    this.#saveLoadMenu.show();
    this.#loadOverlayHost = document.createElement('div');
    this.#loadOverlayHost.className = 'overlay-host';
    document.body.appendChild(this.#loadOverlayHost);
    requestAnimationFrame(() => this.#loadOverlayHost?.appendChild(this.#saveLoadMenu?.element));
  }

  /**
   * 打开设置覆盖层，并在关闭时保留暂停场景。
   * @private
   */
  async #showSettingsDialog() {
    const { SettingsMenu } = await import('../ui/SettingsMenu.js');
    // 同 #showLoadDialog：import 完成时暂停层可能已退出。
    if (!this.#overlay) return;
    this.#closeSettingsDialog();
    this.#settingsMenu = new SettingsMenu(this.game, () => this.#closeSettingsDialog());
    this.#settingsMenu.show();
    this.#settingsOverlayHost = document.createElement('div');
    this.#settingsOverlayHost.className = 'overlay-host';
    document.body.appendChild(this.#settingsOverlayHost);
    requestAnimationFrame(() => this.#settingsOverlayHost?.appendChild(this.#settingsMenu?.element));
  }

  /**
   * 关闭设置覆盖层。
   * @private
   */
  #closeSettingsDialog() {
    this.#settingsMenu?.destroy();
    this.#settingsMenu = null;
    this.#settingsOverlayHost?.remove();
    this.#settingsOverlayHost = null;
  }

  /**
   * 关闭读档覆盖层。
   * @private
   */
  #closeLoadDialog() {
    this.#saveLoadMenu?.destroy();
    this.#saveLoadMenu = null;
    this.#loadOverlayHost?.remove();
    this.#loadOverlayHost = null;
  }

  /**
   * 显示提示
   * @param {string} msg
   * @private
   */
  #showToast(msg) {
    if (!this.#overlay) return;
    let toast = this.#overlay.querySelector('.pause-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'pause-toast';
      this.#overlay.querySelector('.pause-container').appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('visible');
    // 句柄存字段，onExit 统一清理；重复保存时重置上一次的隐藏计时。
    if (this.#toastTimer) clearTimeout(this.#toastTimer);
    this.#toastTimer = setTimeout(() => {
      this.#toastTimer = null;
      toast.classList.remove('visible');
    }, 2000);
  }

  onUpdate(_dt) {}

  onRender(ctx, _alpha) {
    // 半透明黑色遮罩
    ctx.fillStyle = 'rgba(10, 10, 20, 0.85)';
    ctx.fillRect(0, 0, 1280, 720);
  }
}
