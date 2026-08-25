import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const catalog = JSON.parse(await readFile('puzzle-catalog.json', 'utf8'));
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const consoleErrors = [];
page.on('pageerror', (error) => consoleErrors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});

const results = [];
try {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('http://localhost:5173/?debug');
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(() => Boolean(window.__GAME__), null, { timeout: 10000 });

  for (const puzzle of catalog) {
    const before = consoleErrors.length;
    try {
      await page.evaluate(async (params) => {
        await window.__GAME__.sceneManager.push('puzzle', params);
      }, {
        puzzleId: puzzle.id,
        type: puzzle.type,
        title: puzzle.title,
        data: puzzle.data,
        hints: puzzle.hints,
      });
      await page.locator('.puzzle-ui').waitFor({ state: 'visible', timeout: 5000 });
      const details = await page.evaluate(() => ({
        title: document.querySelector('.puzzle-title')?.textContent?.trim() || '',
        hasContent: Boolean(document.querySelector('.puzzle-content')?.children.length),
        hasGenericFallback: Boolean(document.querySelector('.generic-answer-input')),
      }));
      if (!details.hasContent || details.hasGenericFallback) {
        throw new Error(`专属工作台缺失：${JSON.stringify(details)}`);
      }
      results.push({ id: puzzle.id, chapter: puzzle.chapter, passed: true, ...details, errors: consoleErrors.slice(before) });
    } catch (error) {
      results.push({ id: puzzle.id, chapter: puzzle.chapter, passed: false, fatal: error.message, errors: consoleErrors.slice(before) });
    } finally {
      await page.evaluate(async () => {
        if (window.__GAME__.sceneManager.getCurrent()?.name === 'puzzle') {
          await window.__GAME__.sceneManager.pop();
        }
      });
    }
  }
} finally {
  await browser.close();
}

await writeFile('all-puzzle-workbench-smoke.json', `${JSON.stringify(results, null, 2)}\n`);
const failures = results.filter((result) => !result.passed || result.errors.length);
console.log(`工作台烟雾审计：${results.length} 个谜题，失败 ${failures.length} 个。`);
for (const failure of failures) console.log(JSON.stringify(failure));
if (failures.length) process.exitCode = 1;
