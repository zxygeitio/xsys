import { chromium } from '@playwright/test';

const BASE_URL = 'http://localhost:5173/?debug';
const chapters = Array.from({ length: 21 }, (_, index) => index + 1);
const findings = [];

const browser = await chromium.launch({ headless: true });
try {
  for (const chapter of chapters) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`console: ${message.text()}`);
    });

    try {
      await page.addInitScript(() => window.localStorage.clear());
      await page.goto(BASE_URL);
      await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForFunction(() => Boolean(window.__GAME__), null, { timeout: 10000 });

      if (chapter === 1) {
        await page.getByRole('button', { name: '开始游戏' }).click();
      } else {
        await page.evaluate(async (targetChapter) => {
          await window.__GAME__.sceneManager.switchTo('game', { chapter: targetChapter });
        }, chapter);
      }

      await page.locator('.game-hud').waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForTimeout(350);
      await page.keyboard.press('S');
      await page.waitForTimeout(1200);

      const choice = page.locator('.choice-button').first();
      if (await choice.isVisible().catch(() => false)) {
        await choice.click();
        await page.waitForTimeout(200);
        await page.keyboard.press('S');
        await page.waitForTimeout(1200);
      }

      const state = await page.evaluate(() => ({
        hud: document.querySelectorAll('.game-hud').length,
        dialogue: Boolean(document.querySelector('#dialog-box-instance')),
        puzzle: document.querySelector('.puzzle-ui h2')?.textContent || null,
        fallback: document.querySelector('.chapter-fallback')?.textContent || null,
      }));
      findings.push({ chapter, ...state, errors });
    } catch (error) {
      findings.push({ chapter, fatal: error.message, errors });
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify(findings, null, 2));
const failures = findings.filter((item) => item.fatal || item.errors.length || item.fallback || item.hud !== 1);
console.log(`\n问题章节：${failures.length}`);
for (const item of failures) console.log(`第 ${item.chapter} 章：${JSON.stringify(item)}`);
if (failures.length > 0) process.exitCode = 1;
