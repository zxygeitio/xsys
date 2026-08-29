import { UIComponent } from './UIComponent.js';
import { getToast } from './Toast.js';

/**
 * AchievementNotification - 成就解锁通知
 * 全屏弹窗 + 自动消失
 * @class
 * @extends UIComponent
 */
export class AchievementNotification extends UIComponent {
  /** @type {Array} */ #queue = [];
  /** @type {boolean} */ #isShowing = false;
  /** @type {Function|null} */ #showHandler = null;
  /** @type {number|null} */ #hideTimer = null;
  /** @type {number|null} */ #removeTimer = null;

  constructor() {
    super();
    // 保存监听句柄，destroy 时解绑，避免残留全局监听器
    this.#showHandler = (e) => this.showAchievement(e.detail);
    window.addEventListener('achievement:show', this.#showHandler);
  }

  /**
   * 销毁：解绑监听、清理定时器与队列、移除当前弹窗。
   */
  destroy() {
    if (this.#showHandler) {
      window.removeEventListener('achievement:show', this.#showHandler);
      this.#showHandler = null;
    }
    if (this.#hideTimer) {
      clearTimeout(this.#hideTimer);
      this.#hideTimer = null;
    }
    if (this.#removeTimer) {
      clearTimeout(this.#removeTimer);
      this.#removeTimer = null;
    }
    this.#queue.length = 0;
    this.#isShowing = false;
    // super.destroy() 负责移除当前弹窗元素（this.element）并置空
    super.destroy();
  }

  /**
   * 显示成就解锁
   * @param {Object} achievement
   */
  showAchievement(achievement) {
    this.#queue.push(achievement);
    this.#process();
  }

  /**
   * 处理队列
   * @private
   */
  #process() {
    if (this.#isShowing || this.#queue.length === 0) return;

    const achievement = this.#queue.shift();
    this.#display(achievement);
  }

  /**
   * 显示单个成就解锁
   * @param {Object} achievement
   * @private
   */
  #display(achievement) {
    this.#isShowing = true;

    // 合并策略：Toast 当前正在展示通知时，把全屏 popup 降级为右下角卡片。
    // 两者同时显示会让成就 / 普通通知互相遮挡，对可读性是灾难。
    const toast = getToast();
    const toastBusy = toast?.isShowing?.() || (toast?.getContainer?.()?.children?.length ?? 0) > 0;

    if (toastBusy) {
      // 降级路径：右下角小卡片，不再创建全屏覆盖层。
      this.#displayCompactCard(achievement);
      return;
    }

    // 创建全屏弹窗
    const overlay = document.createElement('div');
    overlay.className = 'achievement-overlay';
    overlay.innerHTML = `
      <div class="achievement-popup">
        <div class="achievement-header">
          <span class="achievement-icon">🏆</span>
          <span class="achievement-label">成就解锁</span>
        </div>
        <div class="achievement-content">
          <div class="achievement-name">${this.#escapeHtml(achievement.name || 'Unknown')}</div>
          <div class="achievement-desc">${this.#escapeHtml(achievement.description || '')}</div>
        </div>
        ${achievement.points ? `<div class="achievement-points">+${achievement.points} 经验</div>` : ''}
      </div>
    `;

    document.body.appendChild(overlay);
    this.element = overlay;

    requestAnimationFrame(() => {
      overlay.classList.add('visible');
    });

    // 播放音效（Toast 系统自带 SFX 触发）
    toast.show({
      title: '🏆 成就解锁',
      message: achievement.name,
      icon: '🏆',
      type: 'success',
      duration: 4000,
      priority: 'high',
    });

    // 3.5 秒后关闭（句柄存字段，destroy 时统一清理）
    this.#hideTimer = setTimeout(() => {
      this.#hideTimer = null;
      overlay.classList.remove('visible');
      overlay.classList.add('exiting');
      this.#removeTimer = setTimeout(() => {
        this.#removeTimer = null;
        if (overlay.parentNode) overlay.remove();
        this.element = null;
        this.#isShowing = false;
        this.#process();
      }, 600);
    }, 3500);
  }

  /**
   * 降级显示：右下角小卡片。和 Toast 不重叠（不同频道、不同时出现），
   * 既保留成就通知，又避免与已有 toast 互相遮挡。
   * @param {Object} achievement
   * @private
   */
  #displayCompactCard(achievement) {
    const card = document.createElement('div');
    card.className = 'achievement-overlay achievement-overlay--compact';
    card.innerHTML = `
      <div class="achievement-popup achievement-popup--compact">
        <div class="achievement-header">
          <span class="achievement-icon">🏆</span>
          <span class="achievement-label">成就</span>
        </div>
        <div class="achievement-content">
          <div class="achievement-name">${this.#escapeHtml(achievement.name || 'Unknown')}</div>
        </div>
      </div>
    `;

    document.body.appendChild(card);
    this.element = card;

    requestAnimationFrame(() => {
      card.classList.add('visible');
    });

    // 2 秒后淡出（比全屏 popup 短，避免持续占用屏幕）
    this.#hideTimer = setTimeout(() => {
      this.#hideTimer = null;
      card.classList.remove('visible');
      card.classList.add('exiting');
      this.#removeTimer = setTimeout(() => {
        this.#removeTimer = null;
        if (card.parentNode) card.remove();
        this.element = null;
        this.#isShowing = false;
        this.#process();
      }, 400);
    }, 2000);
  }

  #escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
  }

  createElement() {
    return null;
  }
}
