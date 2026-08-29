import { UIComponent } from './UIComponent.js';
import { Logger } from '../../utils/Logger.js';

const logger = new Logger('Toast');

/**
 * Toast - 通知系统（带队列、去重、限速）
 * @class
 * @extends UIComponent
 */
export class Toast extends UIComponent {
  /** @type {HTMLElement|null} */ #container;
  /** @type {Array} */ #queue = [];
  /** @type {Set} */ #recentMessages = new Set();
  /** @type {Map} */ #messageTimers = new Map();
  /** @type {boolean} */ #isShowing = false;
  /** @type {number} */ #maxVisible = 3;
  /** @type {number} */ #defaultDuration = 3000;
  /** @type {number} */ #dedupWindow = 1000; // ms
  /** @type {number} */ #lastShowTime = 0;
  /** @type {number|null} */ #cleanupInterval = null;

  constructor() {
    super();
    this.#cleanupInterval = setInterval(() => this.#cleanupRecentMessages(), 5000);
  }

  getContainer() {
    if (!this.#container) {
      this.#container = document.getElementById('notification-container');
      if (!this.#container) {
        this.#container = document.createElement('div');
        this.#container.id = 'notification-container';
        this.#container.className = 'notification-container';
        document.body.appendChild(this.#container);
      }
    }
    return this.#container;
  }

  createElement() {
    return null; // Toast 用容器，不创建单一元素
  }

  /**
   * 显示通知（带去重和队列）
   * @param {Object} config
   * @param {string} config.title
   * @param {string} config.message
   * @param {string} [config.icon]
   * @param {number} [config.duration]
   * @param {string} [config.priority='normal'] - 'low'|'normal'|'high'
   * @param {string} [config.type='info'] - 'info'|'success'|'warning'|'error'
   */
  show(config) {
    const priority = config.priority || 'normal';
    const dedupKey = `${config.title}::${config.message}`;

    // 去重检查
    if (this.#recentMessages.has(dedupKey)) {
      logger.debug('Duplicate toast suppressed:', dedupKey);
      return;
    }

    // 限速（每秒最多 1 个普通通知）
    const now = Date.now();
    if (priority !== 'high' && now - this.#lastShowTime < this.#dedupWindow) {
      logger.debug('Toast rate-limited:', dedupKey);
      return;
    }

    // 加入去重集合
    this.#recentMessages.add(dedupKey);
    setTimeout(() => this.#recentMessages.delete(dedupKey), this.#dedupWindow);

    // 加入队列
    this.#queue.push({
      config,
      priority,
      addedAt: now,
    });

    // 按优先级排序（高优先级优先）
    this.#queue.sort((a, b) => {
      const priorityOrder = { high: 0, normal: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    this.#processQueue();
  }

  /**
   * 处理队列
   * @private
   */
  #processQueue() {
    if (this.#isShowing) return;
    if (this.#queue.length === 0) return;

    // 检查当前可见数
    const current = this.getContainer().children.length;
    if (current >= this.#maxVisible) {
      // 队列中等待
      return;
    }

    const item = this.#queue.shift();
    this.#lastShowTime = Date.now();
    this.#displayToast(item.config);
  }

  /**
   * 显示单个 toast
   * @param {Object} config
   * @private
   */
  #displayToast(config) {
    this.#isShowing = true;

    const el = document.createElement('div');
    el.className = `notification notification-${config.type || 'info'}`;
    el.innerHTML = `
      <div class="notification-icon">${config.icon || '📢'}</div>
      <div class="notification-content">
        <div class="notification-title">${this.#escapeHtml(config.title || '')}</div>
        <div class="notification-message">${this.#escapeHtml(config.message || '')}</div>
      </div>
    `;

    this.getContainer().appendChild(el);

    // 滑入动画
    requestAnimationFrame(() => {
      el.classList.add('notification-enter');
    });

    // 自动关闭
    const duration = config.duration || this.#defaultDuration;
    const timer = setTimeout(() => {
      el.classList.add('notification-exit');
      setTimeout(() => {
        if (el.parentNode) el.remove();
        this.#isShowing = false;
        this.#processQueue(); // 处理下一个
      }, 400);
    }, duration);

    this.#messageTimers.set(el, timer);
  }

  /**
   * 转义 HTML 防止 XSS
   * @private
   */
  #escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /**
   * 清理过期的去重记录
   * @private
   */
  #cleanupRecentMessages() {
    // setTimeout 已经处理，这里只需要清理过期 timers
    for (const [el, timer] of this.#messageTimers.entries()) {
      if (!el.parentNode) {
        clearTimeout(timer);
        this.#messageTimers.delete(el);
      }
    }
  }

  /**
   * 清除所有 toast
   */
  clear() {
    this.#queue.length = 0;
    const container = this.getContainer();
    Array.from(container.children).forEach((el) => {
      const timer = this.#messageTimers.get(el);
      if (timer) clearTimeout(timer);
      el.remove();
    });
    this.#messageTimers.clear();
    this.#isShowing = false;
  }

  /**
   * 是否有 toast 正在显示或排队等待。
   * 用于 AchievementNotification 决定全屏 popup 是否降级为右下角卡片，
   * 避免两个通知频道同时遮挡。
   * @returns {boolean}
   */
  isShowing() {
    if (this.#queue.length > 0) return true;
    const container = this.#container;
    if (!container) return false;
    return container.children.length > 0;
  }

  /**
   * 销毁
   */
  destroy() {
    if (this.#cleanupInterval) clearInterval(this.#cleanupInterval);
    this.clear();
    // 移除挂载容器，避免销毁后在 body 上留下空的 #notification-container
    this.#container?.remove();
    this.#container = null;
    super.destroy();
  }
}

/**
 * 全局单例
 */
let instance = null;

export function getToast() {
  if (!instance) instance = new Toast();
  return instance;
}
