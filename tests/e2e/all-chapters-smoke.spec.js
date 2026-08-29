import { test, expect } from '@playwright/test';

const chapters = Array.from({ length: 21 }, (_, index) => index + 1);

for (const chapter of chapters) {
  test(`第 ${chapter} 章可启动并显示首个剧情节点`, async ({ page }) => {
    await page.addInitScript(() => window.localStorage.clear());
    await page.goto('/?debug');
    await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
    await expect.poll(() => page.evaluate(() => Boolean(window.__GAME__))).toBe(true);

    await page.evaluate(async (targetChapter) => {
      await window.__GAME__.sceneManager.switchTo('game', { chapter: targetChapter });
    }, chapter);

    await expect(page.locator('.game-hud')).toHaveCount(1);
    await expect(page.locator('.game-hud')).toContainText(`第 ${chapter} / ${chapter > 20 ? 21 : 20} 章`);
    await expect(page.locator('#dialog-box-instance')).toBeVisible({ timeout: 10000 });
  });
}
