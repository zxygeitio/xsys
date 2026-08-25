import { test, expect } from '@playwright/test';

async function openChapter(page, chapter, route) {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/?debug');
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await expect.poll(() => page.evaluate(() => Boolean(window.__GAME__))).toBe(true);
  await page.evaluate(async ({ targetChapter, endingRoute }) => {
    window.__GAME__.variables.set('ending_route', endingRoute);
    await window.__GAME__.sceneManager.switchTo('game', { chapter: targetChapter });
  }, { targetChapter: chapter, endingRoute: route });
  await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });
}

test.describe('终局流程', () => {
  test('第 20 章完成后进入所选路线的结局', async ({ page }) => {
    await openChapter(page, 20, 'C');
    await page.keyboard.press('S');
    await expect(page.locator('.ending-overlay')).toContainText('解放', { timeout: 12000 });
  });

  test('隐藏第 21 章完成后进入轮回结局', async ({ page }) => {
    await openChapter(page, 21, 'D');
    await page.keyboard.press('S');
    await expect(page.locator('.puzzle-ui h2')).toContainText('所有真相的综合', { timeout: 10000 });
    await page.locator('.forensic-answer-input').fill('REINCARNATION');
    await page.locator('.puzzle-btn-submit').click();
    await page.keyboard.press('S');
    await expect(page.locator('.ending-overlay')).toContainText('轮回', { timeout: 12000 });
  });
});
