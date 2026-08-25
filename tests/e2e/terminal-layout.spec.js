import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('终端像素布局', () => {
  test('移动端首题面板保持在视口内且没有横向溢出', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.clear());
    await page.goto('/?debug');
    await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
    await page.getByRole('button', { name: /开始游戏/ }).click();
    await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });
    await expect(page.locator('.terminal-evidence-feed img')).toBeVisible({ timeout: 10000 });

    await page.keyboard.press('Space');
    await page.keyboard.press('S');
    await page.getByRole('button', { name: '打开邮件' }).click();
    await page.keyboard.press('S');

    const puzzle = page.locator('.puzzle-ui');
    await expect(puzzle).toHaveCount(1, { timeout: 10000 });
    await expect(puzzle.locator('.cipher-input')).toBeVisible();

    const layout = await page.evaluate(() => {
      const puzzleRect = document.querySelector('.puzzle-ui')?.getBoundingClientRect();
      const dialogRect = document.querySelector('#dialog-box-instance')?.getBoundingClientRect();
      return {
        viewportWidth: window.innerWidth,
        pageWidth: document.documentElement.scrollWidth,
        puzzle: puzzleRect && {
          left: puzzleRect.left,
          right: puzzleRect.right,
          top: puzzleRect.top,
          bottom: puzzleRect.bottom,
        },
        dialog: dialogRect && {
          left: dialogRect.left,
          right: dialogRect.right,
        },
      };
    });

    expect(layout.pageWidth).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.puzzle.left).toBeGreaterThanOrEqual(0);
    expect(layout.puzzle.right).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.dialog.left).toBeGreaterThanOrEqual(0);
    expect(layout.dialog.right).toBeLessThanOrEqual(layout.viewportWidth);

    await page.screenshot({ path: 'test-screenshots/terminal-mobile-puzzle.png' });
  });
});

test.describe('桌面端案例遥测与面板避让', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('遥测位于安全区，谜题打开后自动避让', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.clear());
    await page.goto('/?debug');
    await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
    await page.getByRole('button', { name: /开始游戏/ }).click();
    await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });

    const telemetry = page.locator('.hud-case-telemetry');
    await expect(telemetry).toBeVisible({ timeout: 10000 });

    const [telemetryRect, hudRect, dialogRect] = await Promise.all([
      telemetry.boundingBox(),
      page.locator('.game-hud').boundingBox(),
      page.locator('#dialog-box-instance').boundingBox(),
    ]);
    const desktopLayout = await page.evaluate(() => ({
      viewport: { width: window.innerWidth, height: window.innerHeight },
      pageWidth: document.documentElement.scrollWidth,
    }));
    const overlaps = (a, b) => Boolean(
      a && b && a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y,
    );
    const telemetryInsideHud = Boolean(
      telemetryRect && hudRect && telemetryRect.x >= hudRect.x && telemetryRect.x + telemetryRect.width <= hudRect.x + hudRect.width &&
      telemetryRect.y >= hudRect.y && telemetryRect.y + telemetryRect.height <= hudRect.y + hudRect.height,
    );

    expect(desktopLayout.pageWidth).toBeLessThanOrEqual(desktopLayout.viewport.width);
    expect(telemetryRect.x).toBeGreaterThanOrEqual(0);
    expect(telemetryRect.x + telemetryRect.width).toBeLessThanOrEqual(desktopLayout.viewport.width);
    expect(telemetryRect.y).toBeGreaterThanOrEqual(0);
    expect(telemetryRect.y + telemetryRect.height).toBeLessThanOrEqual(desktopLayout.viewport.height);
    expect(telemetryInsideHud).toBe(true);
    expect(overlaps(telemetryRect, dialogRect)).toBe(false);

    await page.screenshot({ path: 'test-screenshots/terminal-case-telemetry.png' });

    await page.keyboard.press('Space');
    await page.keyboard.press('S');
    await page.getByRole('button', { name: '打开邮件' }).click();
    await page.keyboard.press('S');
    await expect(page.locator('.puzzle-ui')).toHaveCount(1, { timeout: 10000 });
    await expect(page.locator('#dialog-box-instance')).toBeHidden();

    const puzzle = page.locator('.puzzle-ui');
    const [puzzleRect, puzzleTelemetryRect] = await Promise.all([
      puzzle.boundingBox(),
      telemetry.boundingBox(),
    ]);
    expect(puzzleRect.x).toBeGreaterThanOrEqual(0);
    expect(puzzleRect.x + puzzleRect.width).toBeLessThanOrEqual(desktopLayout.viewport.width);
    expect(puzzleRect.y).toBeGreaterThanOrEqual(0);
    expect(puzzleRect.y + puzzleRect.height).toBeLessThanOrEqual(desktopLayout.viewport.height);
    expect(overlaps(puzzleRect, puzzleTelemetryRect)).toBe(false);
    await page.screenshot({ path: 'test-screenshots/terminal-desktop-puzzle-clearance.png' });
  });
});
