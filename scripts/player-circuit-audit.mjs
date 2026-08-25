import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const catalog = JSON.parse(await readFile('puzzle-catalog.json', 'utf8'));
const puzzles = catalog.filter((puzzle) => puzzle.type === 'logic-circuit');
const browser = await chromium.launch({ headless: true });
const results = [];

try {
  for (const puzzle of puzzles) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await page.addInitScript(() => window.localStorage.clear());
      await page.goto('http://localhost:5173/?debug');
      await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForFunction(() => Boolean(window.__GAME__), null, { timeout: 10000 });
      await page.evaluate(async (params) => window.__GAME__.sceneManager.push('puzzle', params), {
        puzzleId: puzzle.id, type: puzzle.type, title: puzzle.title, data: puzzle.data, hints: puzzle.hints,
      });
      await page.locator('.puzzle-ui').waitFor({ state: 'visible', timeout: 5000 });
      const toggles = page.locator('.circuit-input-toggle input');
      const count = await toggles.count();
      for (let index = 0; index < count; index++) await toggles.nth(index).check();
      await page.getByRole('button', { name: '⚡ 测试电路' }).click();
      await page.locator('.puzzle-btn-submit').click();
      await page.locator('.puzzle-ui').waitFor({ state: 'hidden', timeout: 5000 });
      results.push({ id: puzzle.id, passed: true, errors });
    } catch (error) {
      results.push({ id: puzzle.id, passed: false, fatal: error.message, errors });
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

await writeFile('player-circuit-audit.json', `${JSON.stringify(results, null, 2)}\n`);
const failures = results.filter((result) => !result.passed || result.errors.length);
console.log(`已完成 ${results.length} 个电路谜题；失败 ${failures.length} 个。`);
for (const failure of failures) console.log(JSON.stringify(failure));
if (failures.length) process.exitCode = 1;
