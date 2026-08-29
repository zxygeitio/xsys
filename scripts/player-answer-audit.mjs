import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const catalog = JSON.parse(await readFile('puzzle-catalog.json', 'utf8'));
const textAnswers = new Map([
  ['caesar-1', 'GHOST IN THE MIDDLE THEY WATCH AND WONT STOP'],
  ['sequence-1', '9'],
  ['base64-1', 'ASA-LECH'],
  ['caesar-2', 'EMPLOYEE ACCESS'],
  ['morse-1', 'HELP ME FUND'],
  ['vigenere-1', 'GHOST OF MIND'],
  ['map-jigsaw-1', 'complete-floor-plan'],
  ['omega01-memories', 'REMEMBER'],
  ['vigenere-2', 'ALIVE OR ARTIFICIAL'],
  ['escape-password-1', 'STAIRS'],
  ['camera-blind-1', 'path-to-exit'],
  ['cipher-master-a', 'THE TRUTH IS REVEALED'],
  ['cipher-master-final', 'THE TRUTH IS REVEALED'],
  ['omega2-paradox', 'PARADOX'],
  ['ultimate-reincarnation', 'REINCARNATION'],
]);
const confirmPuzzles = new Set(['migration-ship', 'ship-build']);
const results = [];
const browser = await chromium.launch({ headless: true });

try {
  for (const puzzle of catalog.filter((item) => textAnswers.has(item.id) || confirmPuzzles.has(item.id) || item.id === 'nova-compromise')) {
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
        await window.__GAME__.sceneManager.push('puzzle', params);
      }, { puzzleId: puzzle.id, type: puzzle.type, title: puzzle.title, data: puzzle.data, hints: puzzle.hints });
      await page.locator('.puzzle-ui').waitFor({ state: 'visible', timeout: 5000 });

      if (puzzle.id === 'nova-compromise') {
        await page.getByRole('button', { name: 'OMEGA 自由 + 诺瓦保留其他项目' }).click();
      } else if (confirmPuzzles.has(puzzle.id)) {
        await page.getByRole('button', { name: '确认完成建造' }).click();
      } else {
        const input = page.locator('.cipher-input, .logic-input, .generic-answer-input').first();
        await input.fill(textAnswers.get(puzzle.id));
        await page.locator('.puzzle-btn-submit').click();
      }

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

await writeFile('player-answer-audit.json', `${JSON.stringify(results, null, 2)}\n`);
const failures = results.filter((result) => !result.passed || result.errors.length);
console.log(`已完成 ${results.length} 个玩家输入谜题；失败 ${failures.length} 个。`);
for (const failure of failures) console.log(JSON.stringify(failure));
if (failures.length) process.exitCode = 1;
