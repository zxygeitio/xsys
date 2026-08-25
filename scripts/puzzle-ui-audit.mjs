import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const catalog = JSON.parse(await readFile('puzzle-catalog.json', 'utf8'));
const browser = await chromium.launch({ headless: true });
const results = [];

try {
  for (const puzzle of catalog) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`console: ${message.text()}`);
    });

    try {
      await page.addInitScript(() => window.localStorage.clear());
      await page.goto('http://localhost:5173/?debug');
      await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForFunction(() => Boolean(window.__GAME__), null, { timeout: 10000 });
      await page.evaluate(async (params) => {
        await window.__GAME__.sceneManager.switchTo('puzzle', params);
      }, {
        puzzleId: puzzle.id,
        type: puzzle.type,
        title: puzzle.title,
        data: puzzle.data,
        hints: puzzle.hints,
      });
      await page.locator('.puzzle-ui').waitFor({ state: 'visible', timeout: 5000 });
      const ui = await page.evaluate(() => ({
        title: document.querySelector('.puzzle-ui h2')?.textContent || null,
        controls: Array.from(document.querySelectorAll('.puzzle-ui button, .puzzle-ui input, .puzzle-ui textarea'))
          .map((element) => element.className || element.tagName),
      }));
      results.push({ id: puzzle.id, chapter: puzzle.chapter, type: puzzle.type, ...ui, errors });
    } catch (error) {
      results.push({ id: puzzle.id, chapter: puzzle.chapter, type: puzzle.type, fatal: error.message, errors });
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

await writeFile('puzzle-ui-audit.json', `${JSON.stringify(results, null, 2)}\n`);
const failures = results.filter((result) => result.fatal || result.errors.length);
console.log(`已检查 ${results.length} 个谜题；失败 ${failures.length} 个。`);
for (const failure of failures) console.log(JSON.stringify(failure));
if (failures.length) process.exitCode = 1;
