import { test, expect } from '@playwright/test';

async function openChapter(page, chapter) {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/?debug');
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await expect.poll(() => page.evaluate(() => Boolean(window.__GAME__))).toBe(true);
  await page.evaluate(async (targetChapter) => {
    await window.__GAME__.sceneManager.switchTo('game', { chapter: targetChapter });
  }, chapter);
  await page.locator('.game-hud').waitFor({ state: 'visible', timeout: 10000 });
}

test.describe('暂停菜单存读档', () => {
  test('玩家可手动保存、打开读取界面并恢复存档章节', async ({ page }) => {
    await openChapter(page, 2);

    await page.locator('.hud-btn-pause').click();
    await expect(page.locator('.pause-overlay')).toBeVisible();
    await page.getByRole('button', { name: /WRITE ARCHIVE/ }).click();
    await expect(page.locator('.pause-toast')).toContainText('ARCHIVE WRITTEN // SLOT 00');

    await page.getByRole('button', { name: /LOAD ARCHIVE/ }).click();
    await expect(page.locator('.save-load-overlay')).toBeVisible({ timeout: 5000 });
    const manualSlot = page.locator('.save-load-overlay .save-slot[data-type="manual"]');
    await expect(manualSlot).toHaveCount(1);
    await manualSlot.getByRole('button', { name: 'LOAD' }).click();

    await expect(page.locator('.pause-overlay')).toHaveCount(0, { timeout: 10000 });
    await expect(page.locator('.game-hud')).toContainText('第 2 / 20 章', { timeout: 10000 });
  });

  test('玩家可从暂停菜单读取自动存档', async ({ page }) => {
    await openChapter(page, 3);
    await page.evaluate(() => window.__GAME__.saveManager.autosave());
    await expect.poll(() => page.evaluate(() => localStorage.getItem('omega_save_auto_0'))).not.toBeNull();

    await page.locator('.hud-btn-pause').click();
    await page.getByRole('button', { name: /LOAD ARCHIVE/ }).click();
    const autoSave = page.locator('.save-load-overlay .save-list-item[data-type="auto"]');
    await expect(autoSave).toHaveCount(1);
    await autoSave.getByRole('button', { name: 'LOAD' }).click();

    await expect(page.locator('.pause-overlay')).toHaveCount(0, { timeout: 10000 });
    await expect(page.locator('.game-hud')).toContainText('第 3 / 20 章', { timeout: 10000 });
  });
});
