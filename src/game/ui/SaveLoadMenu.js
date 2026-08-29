import { UIComponent } from './UIComponent.js';
import { Timer } from '../../game/core/Timer.js';
import { Logger } from '../../utils/Logger.js';

const logger = new Logger('SaveLoadMenu');

/**
 * SaveLoadMenu - 存档/读档界面
 * 3 个手动存档槽位 + 自动存档列表
 * @class
 * @extends UIComponent
 */
export class SaveLoadMenu extends UIComponent {
  /** @type {Game} */ game;
  /** @type {string} */ #mode = 'load'; // 'load' | 'save'
  /** @type {Array} */ #saves = [];
  /** @type {(() => void)|null} */ #onClose;

  /**
   * @param {Game} game
   * @param {string} [mode='load']
   */
  constructor(game, mode = 'load', onClose = null) {
    super();
    this.game = game;
    this.#mode = mode;
    this.#onClose = typeof onClose === 'function' ? onClose : null;
  }

  createElement() {
    this.#saves = this.game.saveManager?.listSaves() || [];

    const root = document.createElement('div');
    root.className = 'save-load-overlay';

    root.innerHTML = `
      <div class="save-load-backdrop"></div>
      <div class="save-load-container">
        <div class="save-load-header">
          <h1 class="save-load-title">${this.#mode === 'load' ? 'ARCHIVE // LOAD SESSION' : 'ARCHIVE // WRITE SESSION'}</h1>
          <button class="save-load-close" data-action="close">✕</button>
        </div>
        <div class="save-load-content">
          ${this.#renderSlots()}
          ${this.#renderAutoSaves()}
        </div>
      </div>
    `;

    this.#bindEvents(root);

    return root;
  }

  /**
   * 渲染 3 个手动存档槽位
   * @private
   */
  #renderSlots() {
    const slots = [0, 1, 2].map((idx) => {
      const save = this.#saves.find((s) => s.slot === idx && s.type === 'manual');
      if (save) {
        return `
          <div class="save-slot save-slot-filled" data-slot="${idx}" data-type="manual">
            <div class="save-slot-header">
              <span class="save-slot-number">SLOT ${String(idx + 1).padStart(2, '0')}</span>
              <span class="save-slot-type">MANUAL</span>
            </div>
            <div class="save-slot-info">
              <div class="save-slot-name">${save.name}</div>
              <div class="save-slot-meta">
                <span>Ch.${save.chapter}</span>
                <span>·</span>
                <span>${Timer.format(save.playTime)}</span>
                <span>·</span>
                <span>${new Date(save.timestamp).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
            <div class="save-slot-actions">
              ${this.#mode === 'load'
                ? `<button class="save-slot-btn save-slot-btn-load" data-action="load" data-slot="${idx}">LOAD</button>`
                : `<button class="save-slot-btn save-slot-btn-save" data-action="save" data-slot="${idx}">OVERWRITE</button>
                   <button class="save-slot-btn save-slot-btn-delete" data-action="delete" data-slot="${idx}">DELETE</button>`}
            </div>
          </div>
        `;
      } else {
        return `
          <div class="save-slot save-slot-empty" data-slot="${idx}">
            <div class="save-slot-header">
              <span class="save-slot-number">SLOT ${String(idx + 1).padStart(2, '0')}</span>
              <span class="save-slot-type">EMPTY</span>
            </div>
            <div class="save-slot-info">
              <div class="save-slot-empty-text">[ EMPTY SLOT ]</div>
            </div>
            ${this.#mode === 'save'
              ? `<div class="save-slot-actions">
                   <button class="save-slot-btn save-slot-btn-save" data-action="save" data-slot="${idx}">WRITE</button>
                 </div>`
              : ''}
          </div>
        `;
      }
    });

    return `
      <section class="save-section">
        <h2 class="save-section-title">MANUAL ARCHIVES</h2>
        <div class="save-slots">
          ${slots.join('')}
        </div>
      </section>
    `;
  }

  /**
   * 渲染自动存档列表
   * @private
   */
  #renderAutoSaves() {
    const autosaves = this.#saves
      .filter((s) => s.type === 'auto')
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 10);

    if (autosaves.length === 0) {
      return `
        <section class="save-section">
          <h2 class="save-section-title">AUTO SNAPSHOTS</h2>
          <div class="save-empty">NO AUTO SNAPSHOTS</div>
        </section>
      `;
    }

    return `
      <section class="save-section">
        <h2 class="save-section-title">AUTO SNAPSHOTS</h2>
        <div class="save-list">
          ${autosaves
            .map(
              (save) => `
            <div class="save-list-item" data-slot="${save.slot}" data-type="auto">
              <div class="save-list-info">
                <div class="save-list-name">${save.name}</div>
                <div class="save-list-meta">
                  <span>Ch.${save.chapter}</span>
                  <span>·</span>
                  <span>${Timer.format(save.playTime)}</span>
                </div>
              </div>
              <div class="save-list-actions">
                <button class="save-slot-btn save-slot-btn-load" data-action="load" data-slot="${save.slot}">LOAD</button>
              </div>
            </div>
          `,
            )
            .join('')}
        </div>
      </section>
    `;
  }

  /**
   * 绑定事件
   * @private
   */
  #bindEvents(root) {
    root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => this.#handleAction(btn));
    });
  }

  /**
   * 处理动作
   * @param {HTMLElement} btn
   * @private
   */
  #handleAction(btn) {
    const action = btn.dataset.action;
    const rawSlot = btn.dataset.slot;
    const type = btn.closest('[data-type]')?.dataset.type;
    const slot = type === 'auto' ? rawSlot : parseInt(rawSlot, 10);

    logger.info(`SaveLoadMenu action: ${action}, slot: ${slot}, type: ${type}`);

    switch (action) {
      case 'load':
        this.#load(slot, type);
        break;
      case 'save':
        // 二次确认：避免玩家误点 OVERWRITE 直接覆盖既有存档。
        // 当前槽位有数据时弹原生 confirm；空槽位直接落盘（无需确认）。
        if (this.#hasExistingSave(slot)) {
          const slotLabel = String(slot + 1).padStart(2, '0');
          const confirmed = confirm(
            `OVERWRITE SLOT ${slotLabel}?\nCurrent archive will be lost. OK?`,
          );
          if (!confirmed) return;
        }
        this.#save(slot);
        break;
      case 'delete':
        if (confirm('确定要删除这个存档吗？')) {
          this.game.saveManager?.deleteSave(slot);
          this.#refresh();
        }
        break;
      case 'close':
        this.#close();
        this.game.eventBus?.emit('save-load:close');
        break;
    }
  }

  /**
   * 判断指定手动槽位是否已有存档，用于决定 OVERWRITE 是否弹确认框。
   * @param {number} slot
   * @returns {boolean}
   * @private
   */
  #hasExistingSave(slot) {
    if (!Array.isArray(this.#saves)) return false;
    return this.#saves.some((s) => s.slot === slot && s.type === 'manual');
  }

  /**
   * 读取存档
   * @private
   */
  #load(slot, type) {
    const key = type === 'auto' ? String(slot) : Number(slot);
    const success = this.game.saveManager?.load(key);

    if (success) {
      this.game.eventBus?.emit('toast:show', {
        title: '✓ 存档已加载',
        message: '正在恢复进度...',
      });
      this.#close();
      // 跳到游戏主场景
      const chapter = this.game.variables.get('current_chapter', 1);
      this.game.sceneManager.switchTo('game', { chapter });
    } else {
      this.game.eventBus?.emit('toast:show', {
        title: '✗ 加载失败',
        message: '存档可能已损坏',
      });
    }
  }

  /**
   * 关闭面板并通知宿主清理全屏遮罩。
   * @private
   */
  #close() {
    if (this.#onClose) {
      this.#onClose();
      return;
    }
    this.destroy();
  }

  /**
   * 保存到指定槽位
   * @private
   */
  #save(slot) {
    const success = this.game.saveManager?.save(slot, this.#generateSaveName());
    if (success) {
      this.game.eventBus?.emit('toast:show', {
        title: '✓ 已保存',
        message: `槽位 ${slot + 1}`,
      });
      this.#refresh();
    }
  }

  /**
   * 生成默认存档名
   * @private
   */
  #generateSaveName() {
    const chapter = this.game.variables.get('current_chapter', 1);
    const date = new Date();
    return `Ch.${chapter} - ${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  /**
   * 刷新界面
   * @private
   */
  #refresh() {
    if (!this.element) return;
    const newRoot = this.createElement();
    this.element.replaceWith(newRoot);
    this.element = newRoot;
  }
}
