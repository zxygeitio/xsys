import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const catalog = JSON.parse(await readFile('puzzle-catalog.json', 'utf8'));
const puzzle = catalog.find((item) => item.id === 'bridge-connect-1');
const browser = await chromium.launch({ headless: true });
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
  await page.getByRole('button', { name: `连接 ${puzzle.data.targets[0]}` }).click();
  await page.locator('.puzzle-btn-submit').click();
  await page.locator('.puzzle-ui').waitFor({ state: 'hidden', timeout: 5000 });
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('数据桥谜题通过。');
} finally {
  await browser.close();
}
