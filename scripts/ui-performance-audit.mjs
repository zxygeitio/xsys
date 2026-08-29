import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

const baseURL = process.env.UI_AUDIT_URL || `http://127.0.0.1:${process.env.PORT || 3000}`;
const reportPath = new URL('../ui-performance-audit.json', import.meta.url);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleErrors = [];
const issues = [];

page.on('pageerror', (error) => consoleErrors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});

async function waitForMenu() {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto(`${baseURL}/?debug`, { waitUntil: 'networkidle' });
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.menu-container')).pointerEvents === 'auto');
}

async function snapshot(label) {
  return page.evaluate((name) => ({
    label: name,
    timestamp: Math.round(performance.now()),
    nodes: document.querySelectorAll('*').length,
    overlayHosts: document.querySelectorAll('.overlay-host').length,
    settings: document.querySelectorAll('.settings-overlay').length,
    archives: document.querySelectorAll('.save-load-overlay').length,
    pauses: document.querySelectorAll('.pause-overlay').length,
    puzzles: document.querySelectorAll('.puzzle-ui').length,
    scene: window.__GAME__?.sceneManager?.getCurrent?.()?.name ?? null,
  }), label);
}

async function frameMetrics(samples = 90) {
  return page.evaluate(async (count) => {
    const times = [];
    let previous = performance.now();
    for (let index = 0; index < count; index += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const now = performance.now();
      times.push(now - previous);
      previous = now;
    }
    const sorted = [...times].sort((a, b) => a - b);
    const percentile = (value) => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * value))];
    return {
      medianFrameMs: Number(percentile(0.5).toFixed(2)),
      p95FrameMs: Number(percentile(0.95).toFixed(2)),
      maxFrameMs: Number(Math.max(...times).toFixed(2)),
      longFramesOver50ms: times.filter((value) => value > 50).length,
    };
  }, samples);
}

try {
  await waitForMenu();
  const navigation = await page.evaluate(() => {
    const entry = performance.getEntriesByType('navigation')[0];
    return entry
      ? {
          domContentLoadedMs: Number(entry.domContentLoadedEventEnd.toFixed(2)),
          loadEventMs: Number(entry.loadEventEnd.toFixed(2)),
          transferBytes: entry.transferSize,
        }
      : null;
  });
  const menuBefore = await snapshot('menu-before');

  for (let index = 0; index < 6; index += 1) {
    await page.getByRole('button', { name: '设置' }).click();
    await page.locator('.settings-overlay').waitFor({ state: 'visible' });
    await page.locator('.settings-close').click();
    await page.waitForFunction(() => document.querySelectorAll('.overlay-host, .settings-overlay').length === 0);
  }
  const menuAfterSettingsCycles = await snapshot('menu-after-settings-cycles');

  await page.getByRole('button', { name: '开始游戏' }).click();
  await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('.hud-btn-pause').click();
  const pause = page.locator('.pause-container');
  await pause.waitFor({ state: 'visible' });

  for (let index = 0; index < 4; index += 1) {
    await pause.getByRole('button', { name: /SYSTEM SETTINGS/ }).click();
    await page.locator('.settings-overlay').waitFor({ state: 'visible' });
    await page.locator('.settings-close').click();
    await page.waitForFunction(() => document.querySelectorAll('.overlay-host, .settings-overlay').length === 0);
  }

  await pause.getByRole('button', { name: /LOAD ARCHIVE/ }).click();
  await page.locator('.save-load-overlay').waitFor({ state: 'visible' });
  await page.locator('.save-load-close').click();
  await page.waitForFunction(() => document.querySelectorAll('.overlay-host, .save-load-overlay').length === 0);
  const gameAfterOverlayCycles = await snapshot('game-after-overlay-cycles');
  const frames = await frameMetrics();
  const frameSampling = {
    ...frames,
    comparableToInteractiveDisplay: frames.medianFrameMs <= 50,
    note: frames.medianFrameMs > 50
      ? '当前无头浏览器采用低频 requestAnimationFrame 节奏；该帧间隔仅作环境诊断，不作为玩家设备帧率结论。'
      : '帧间隔可用于本次交互显示基线比较。',
  };

  if (menuAfterSettingsCycles.nodes > menuBefore.nodes + 4) {
    issues.push(`设置重复开关后 DOM 节点异常增长：${menuBefore.nodes} -> ${menuAfterSettingsCycles.nodes}`);
  }
  if (menuAfterSettingsCycles.overlayHosts || gameAfterOverlayCycles.overlayHosts) {
    issues.push('覆盖层循环关闭后仍存在 overlay-host');
  }
  if (consoleErrors.length) issues.push(`控制台异常：${consoleErrors.join(' | ')}`);

  const report = {
    passed: issues.length === 0,
    baseURL,
    navigation,
    frames: frameSampling,
    snapshots: [menuBefore, menuAfterSettingsCycles, gameAfterOverlayCycles],
    issues,
    consoleErrors,
  };
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(report, null, 2));
  if (issues.length) process.exitCode = 1;
} finally {
  await browser.close();
}
