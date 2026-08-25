import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const catalog = JSON.parse(await readFile('puzzle-catalog.json', 'utf8'));
const byId = new Map(catalog.map((puzzle) => [puzzle.id, puzzle]));
const browser = await chromium.launch({ headless: true });
const results = [];

async function openPuzzle(page, puzzle) {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('http://localhost:5173/?debug');
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(() => Boolean(window.__GAME__), null, { timeout: 10000 });
  await page.evaluate(async (params) => window.__GAME__.sceneManager.push('puzzle', params), {
    puzzleId: puzzle.id, type: puzzle.type, title: puzzle.title, data: puzzle.data, hints: puzzle.hints,
  });
  await page.locator('.puzzle-ui').waitFor({ state: 'visible', timeout: 5000 });
}

async function runPuzzle(id, interact) {
  const puzzle = byId.get(id);
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await openPuzzle(page, puzzle);
    await interact(page, puzzle);
    await page.locator('.puzzle-btn-submit').click();
    await page.locator('.puzzle-ui').waitFor({ state: 'hidden', timeout: 5000 });
    results.push({ id, passed: true, errors });
  } catch (error) {
    results.push({ id, passed: false, fatal: error.message, errors });
  } finally {
    await page.close();
  }
}

try {
  await runPuzzle('log-reader-1', async (page, puzzle) => {
    for (const [index, log] of puzzle.data.logs.entries()) {
      if (log.isAnomaly) await page.locator(`.code-log-line[data-index="${index}"]`).click();
    }
  });

  await runPuzzle('file-compare-1', async (page, puzzle) => {
    for (const difference of puzzle.data.differences) {
      await page.locator(`.file-compare-body`).first().locator(`.file-compare-line[data-line="${difference.line}"]`).click();
    }
  });

  await runPuzzle('timeline-1', async (page, puzzle) => {
    for (const event of puzzle.data.events) {
      await page.evaluate(({ eventId, position }) => {
        const card = document.querySelector(`.timeline-card[data-event-id="${eventId}"]`);
        const slot = document.querySelector(`.timeline-slot[data-year="${position}"]`);
        const dataTransfer = new DataTransfer();
        dataTransfer.setData('event-id', eventId);
        slot?.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
        if (!card || !slot) throw new Error(`缺少时间线卡片或槽位：${eventId}`);
      }, { eventId: event.id, position: event.correctPosition });
    }
  });
} finally {
  await browser.close();
}

await writeFile('player-narrative-audit.json', `${JSON.stringify(results, null, 2)}\n`);
const failures = results.filter((result) => !result.passed || result.errors.length);
console.log(`已完成 ${results.length} 个叙事谜题；失败 ${failures.length} 个。`);
for (const failure of failures) console.log(JSON.stringify(failure));
if (failures.length) process.exitCode = 1;
