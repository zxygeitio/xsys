import { test, expect } from '@playwright/test';

async function startNewGame(page) {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/?debug');
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await page.getByRole('button', { name: '开始游戏' }).click();
  await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });
}

async function advanceUntil(page, selector, limit = 40) {
  for (let step = 0; step < limit; step++) {
    if (await page.locator(selector).first().isVisible().catch(() => false)) return;
    await page.keyboard.press('Space');
    await page.waitForTimeout(80);
  }
  await expect(page.locator(selector).first()).toBeVisible({ timeout: 1000 });
}

test.describe('第一章真实游玩流程', () => {
  test('玩家可完成对话、破解谜题并进入第二章', async ({ page }) => {
    await startNewGame(page);

    await advanceUntil(page, '.choice-button');
    await page.getByRole('button', { name: /打开邮件/ }).click();

    await advanceUntil(page, '.puzzle-ui');
    await page.locator('.cipher-input').fill('GHOST IN THE MIDDLE THEY WATCH AND WONT STOP');
    await page.locator('.puzzle-btn-submit').click();
    await expect(page.locator('.puzzle-ui')).toHaveCount(0, { timeout: 5000 });

    await advanceUntil(page, '.choice-button');
    await page.getByRole('button', { name: /告诉我你的故事/ }).click();
    await advanceUntil(page, '.choice-button');
    await page.getByRole('button', { name: /告诉我需要做什么/ }).click();

    // 选择后仍有一行剧情文本；完成阅读并确认后才会触发章节结束事件。
    for (let step = 0; step < 8; step++) {
      if ((await page.locator('.game-hud').textContent()).includes('第 2 / 20 章')) break;
      await page.keyboard.press('Space');
      await page.waitForTimeout(150);
    }
    await expect(page.locator('.game-hud')).toContainText('第 2 / 20 章', { timeout: 10000 });
    await expect.poll(() => page.evaluate(() => localStorage.getItem('omega_save_auto_0'))).not.toBeNull();
  });
});
