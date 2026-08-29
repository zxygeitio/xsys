/**
 * OMEGA PROTOCOL - 应用入口
 * @fileoverview 启动游戏，初始化所有系统
 */

import { Game } from './game/core/Game.js';
import { Logger } from './utils/Logger.js';

const logger = new Logger('Main');

/**
 * 启动游戏
 */
async function bootstrap() {
  try {
    const game = new Game();
    await game.start('game-canvas');

    // 暴露到全局（调试模式）
    if (new URLSearchParams(window.location.search).has('debug')) {
      window.__GAME__ = game;
      logger.info('Debug mode enabled: window.__GAME__');
    }

    logger.info('OMEGA PROTOCOL started');
  } catch (err) {
    logger.error('Failed to start game', err);
    showErrorScreen(err);
  }
}

/**
 * 显示错误界面
 * @param {Error} err
 */
function showErrorScreen(err) {
  const loading = document.getElementById('loading-screen');
  const errorScreen = document.getElementById('error-screen');
  const errorMessage = document.getElementById('error-message');
  const retryButton = document.getElementById('error-retry');

  if (loading) loading.classList.add('hidden');
  if (errorScreen) errorScreen.classList.remove('hidden');
  if (errorMessage) {
    errorMessage.textContent = err.message || String(err);
  }
  if (retryButton) {
    retryButton.addEventListener('click', () => window.location.reload());
  }
}

// 移动端竖屏提示：仅在窗口宽度 ≤ 900 且方向为 portrait 时显示 #rotate-hint。
// 大屏（桌面 / iPad 横屏 / 折叠）保持隐藏，避免误触发。
function setupRotateHint() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  const hint = document.getElementById('rotate-hint');
  if (!hint) return;
  const mql = window.matchMedia('(orientation: portrait) and (max-width: 900px)');
  const update = () => {
    if (mql.matches) {
      hint.classList.remove('hidden');
      document.body.classList.add('enable-rotate-hint');
    } else {
      hint.classList.add('hidden');
      document.body.classList.remove('enable-rotate-hint');
    }
  };
  update();
  // 兼容老浏览器 addListener / 新标准 addEventListener
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', update);
  } else if (typeof mql.addListener === 'function') {
    mql.addListener(update);
  }
}

// 等待 DOM 就绪后启动
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setupRotateHint();
    bootstrap();
  });
} else {
  setupRotateHint();
  bootstrap();
}
