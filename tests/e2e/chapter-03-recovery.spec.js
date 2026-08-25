import { expect, test } from '@playwright/test';

async function clickCanvasPoint(page, canvas, x, y, width = 900, height = 230) {
  const box = await canvas.boundingBox();
  if (!box) throw new Error('六边形拼图画布不可见');
  await page.mouse.click(box.x + (x / width) * box.width, box.y + (y / height) * box.height);
}

async function dragCanvasPoint(page, canvas, from, to, width = 900, height = 230) {
  const box = await canvas.boundingBox();
  if (!box) throw new Error('六边形拼图画布不可见');
  const toViewport = ([x, y]) => ({
    x: box.x + (x / width) * box.width,
    y: box.y + (y / height) * box.height,
  });
  const start = toViewport(from);
  const end = toViewport(to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
  await page.mouse.up();
}

async function solveChapterThreeHexPuzzle(page) {
  const canvas = page.locator('.hex-canvas');
  await expect(canvas).toBeVisible({ timeout: 10000 });

  const palette = [
    [95, 58], [227, 58], [359, 58],
    [95, 148], [227, 148], [359, 148],
  ];
  const grid = [
    [548, 62], [626, 62], [704, 62],
    [587, 130], [665, 130], [743, 130],
  ];

  await dragCanvasPoint(page, canvas, palette[0], grid[0]);
  for (let index = 1; index < palette.length; index++) {
    await clickCanvasPoint(page, canvas, ...palette[index]);
    await clickCanvasPoint(page, canvas, ...grid[index]);
  }

  await expect(page.locator('.hex-progress')).toContainText('6/6');
  await page.locator('.puzzle-btn-submit').click();
}

test.describe('第三章诺瓦盾恢复流程', () => {
  test('完成六边形拼图后只恢复一次剧情并进入第四章', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.clear());
    await page.goto('/?debug');
    await expect.poll(() => page.evaluate(() => Boolean(window.__GAME__))).toBe(true);

    await page.evaluate(async () => {
      await window.__GAME__.sceneManager.switchTo('game', { chapter: 3 });
    });
    await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });
    await page.keyboard.press('S');
    await expect(page.locator('.puzzle-ui h2')).toContainText('诺瓦盾的六道防线', { timeout: 10000 });
    await expect(page.locator('.hex-tip')).toContainText('拖动模块');
    await page.waitForTimeout(420);
    await page.screenshot({ path: 'test-screenshots/chapter-03-hex-workspace.png' });

    await solveChapterThreeHexPuzzle(page);
    await expect(page.locator('.puzzle-ui')).toHaveCount(0, { timeout: 8000 });

    // 跳过模式会在谜题闭合后继续清理后续叙事；核心断言是不可再次打开同一拼图，
    // 并且最终稳定进入第四章。
    await expect(page.locator('.game-hud')).toContainText('第 4 / 20 章', { timeout: 10000 });
    await expect(page.locator('.puzzle-ui')).toHaveCount(0);
  });
});
