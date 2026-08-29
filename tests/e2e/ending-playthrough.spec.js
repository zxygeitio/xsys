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
    // ch20 现在是 A/B/C 三分支多节点叙事；手动推进 Space 直到 ending-overlay 出现。
    // 每个 line 节点需要完成打字机 + Space；每拍 150ms，80 拍 = 12s + 打字机 6s ≈ 18s。
    let overlayShown = false;
    for (let i = 0; i < 80 && !overlayShown; i++) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(200);
      overlayShown = await page.locator('.ending-overlay').isVisible().catch(() => false);
    }
    if (!overlayShown) {
      // 第一次失败前再给一次机会：等待打字机完成再 Space
      await page.waitForTimeout(2000);
      await page.keyboard.press('Space');
      await page.waitForTimeout(800);
      overlayShown = await page.locator('.ending-overlay').isVisible().catch(() => false);
    }
    await expect(page.locator('.ending-overlay')).toBeVisible({ timeout: 1000 });
    await expect(page.locator('.ending-overlay')).toContainText('解放');
  });

  test('隐藏第 21 章完成后进入轮回结局', async ({ page }) => {
    await openChapter(page, 21, 'D');
    // ch21 是多节点叙事：先推进对话到 puzzle-ui 出现，再解开谜题，最后继续到 ending。
    for (let i = 0; i < 30 && !(await page.locator('.puzzle-ui').isVisible().catch(() => false)); i++) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(200);
    }
    await expect(page.locator('.puzzle-ui h2')).toContainText('所有真相的综合', { timeout: 10000 });
    await page.locator('.forensic-answer-input').fill('REINCARNATION');
    await page.locator('.puzzle-btn-submit').click();
    let overlayShown = false;
    for (let i = 0; i < 80 && !overlayShown; i++) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(200);
      overlayShown = await page.locator('.ending-overlay').isVisible().catch(() => false);
    }
    if (!overlayShown) {
      await page.waitForTimeout(2000);
      await page.keyboard.press('Space');
      await page.waitForTimeout(800);
    }
    await expect(page.locator('.ending-overlay')).toBeVisible({ timeout: 1000 });
    await expect(page.locator('.ending-overlay')).toContainText('轮回');
  });
});
