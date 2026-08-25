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
  await page.evaluate(async (params) => {
    await window.__GAME__.sceneManager.push('puzzle', params);
  }, { puzzleId: puzzle.id, type: puzzle.type, title: puzzle.title, data: puzzle.data, hints: puzzle.hints });
  await page.locator('.puzzle-ui').waitFor({ state: 'visible', timeout: 5000 });
}

async function clickLogical(page, selector, logicalX, logicalY, logicalWidth, logicalHeight) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`未找到画布：${selector}`);
  await page.mouse.click(
    box.x + (logicalX / logicalWidth) * box.width,
    box.y + (logicalY / logicalHeight) * box.height,
  );
}

try {
  for (const id of ['escape-route-1', 'echo-recognition-1']) {
    const puzzle = byId.get(id);
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await openPuzzle(page, puzzle);
      for (const difference of puzzle.data.differences) {
        await clickLogical(page, '.spot-canvas', difference.x, difference.y, 1280, 720);
      }
      await page.locator('.puzzle-btn-submit').click();
      await page.locator('.puzzle-ui').waitFor({ state: 'hidden', timeout: 5000 });
      results.push({ id, passed: true, errors });
    } catch (error) {
      results.push({ id, passed: false, fatal: error.message, errors });
    } finally {
      await page.close();
    }
  }

  for (const id of ['hex-jigsaw-1', 'fusion-design']) {
    const puzzle = byId.get(id);
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await openPuzzle(page, puzzle);
      const count = puzzle.data.pieceCount;
      const compact = count <= 6;
      const logicalWidth = 900;
      const logicalHeight = compact ? 230 : 460;
      const gridCols = count > 6 ? 4 : 3;
      const cellSize = 78;
      const startX = count > 6 ? 545 : 548;
      const startY = count > 6 ? 100 : 62;
      const paletteStartX = compact ? 95 : 80;
      const paletteStartY = compact ? 58 : 70;
      const paletteGapX = compact ? 132 : 110;
      const paletteGapY = compact ? 90 : 105;
      for (let index = 0; index < count; index++) {
        const paletteX = paletteStartX + (index % 3) * paletteGapX;
        const paletteY = paletteStartY + Math.floor(index / 3) * paletteGapY;
        const row = Math.floor(index / gridCols);
        const col = index % gridCols;
        const gridX = startX + col * cellSize + (row % 2) * (cellSize / 2);
        const gridY = startY + row * cellSize * 0.866;
        await clickLogical(page, '.hex-canvas', paletteX, paletteY, logicalWidth, logicalHeight);
        await clickLogical(page, '.hex-canvas', gridX, gridY, logicalWidth, logicalHeight);
      }
      await page.locator('.puzzle-btn-submit').click();
      await page.locator('.puzzle-ui').waitFor({ state: 'hidden', timeout: 5000 });
      results.push({ id, passed: true, errors });
    } catch (error) {
      results.push({ id, passed: false, fatal: error.message, errors });
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

await writeFile('player-visual-audit.json', `${JSON.stringify(results, null, 2)}\n`);
const failures = results.filter((result) => !result.passed || result.errors.length);
console.log(`已完成 ${results.length} 个视觉谜题；失败 ${failures.length} 个。`);
for (const failure of failures) console.log(JSON.stringify(failure));
if (failures.length) process.exitCode = 1;
