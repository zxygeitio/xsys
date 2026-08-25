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

  constructor() {
    super();
    this.#setupListeners();
  }

  #setupListeners() {
    window.addEventListener('achievement:show', (e) => {
      this.showAchievement(e.detail);
    });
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

    // 播放音效
    const toast = getToast();
    toast.show({
      title: '🏆 成就解锁',
      message: achievement.name,
      icon: '🏆',
      type: 'success',
      duration: 4000,
      priority: 'high',
    });

    // 3.5 秒后关闭
    setTimeout(() => {
      overlay.classList.remove('visible');
      overlay.classList.add('exiting');
      setTimeout(() => {
        if (overlay.parentNode) overlay.remove();
        this.element = null;
        this.#isShowing = false;
        this.#process();
      }, 600);
    }, 3500);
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
