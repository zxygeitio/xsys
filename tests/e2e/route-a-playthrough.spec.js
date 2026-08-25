import { test, expect } from '@playwright/test';

async function advanceUntil(page, selector, limit = 40) {
  for (let step = 0; step < limit; step++) {
    if (await page.locator(selector).first().isVisible().catch(() => false)) return;
    await page.keyboard.press('Space');
    await page.waitForTimeout(100);
  }
  await expect(page.locator(selector).first()).toBeVisible({ timeout: 1000 });
}

async function openChapter(page, chapter) {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/?debug');
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await expect.poll(() => page.evaluate(() => Boolean(window.__GAME__))).toBe(true);
  await page.evaluate(async (targetChapter) => {
    await window.__GAME__.sceneManager.switchTo('game', { chapter: targetChapter });
  }, chapter);
  await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });
}

test.describe('第十五章真相路线', () => {
  test('路线 A 可完成挑战并进入第十六章', async ({ page }) => {
    await openChapter(page, 15);

    await advanceUntil(page, '.choice-button');
    await page.getByRole('button', { name: /真相——揭露诺瓦克阴谋/ }).click();
    await advanceUntil(page, '.puzzle-ui');
    await page.locator('.cipher-input').fill('THE TRUTH IS REVEALED');
    await page.locator('.puzzle-btn-submit').click();
    await expect(page.locator('.puzzle-ui')).toHaveCount(0, { timeout: 5000 });

    await expect(page.locator('.game-hud')).toContainText('第 16 / 20 章', { timeout: 10000 });
  });
});
