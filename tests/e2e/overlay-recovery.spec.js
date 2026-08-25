import { test, expect } from '@playwright/test';

async function openMenu(page) {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/?debug');
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await expect.poll(() => page.locator('.menu-container').evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('auto');
}

async function openGame(page) {
  await openMenu(page);
  await page.getByRole('button', { name: '开始游戏' }).click();
  await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });
  await expect(page.locator('#dialog-box-instance .dialog-text')).not.toHaveText('', { timeout: 10000 });
}

test.describe('覆盖层关闭后的输入恢复', () => {
  test('首页设置关闭和制作人员关闭后不会留下阻断输入的宿主层', async ({ page }) => {
    await openMenu(page);

    await page.getByRole('button', { name: '设置' }).click();
    await expect(page.locator('.settings-overlay')).toBeVisible();
    await expect(page.locator('.overlay-host')).toHaveCount(1);
    await page.locator('.settings-close').click();
    await expect(page.locator('.settings-overlay')).toHaveCount(0);
    await expect(page.locator('.overlay-host')).toHaveCount(0);

    await page.getByRole('button', { name: '设置' }).click();
    await expect(page.locator('.settings-overlay')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.settings-overlay')).toHaveCount(0);
    await expect(page.locator('.overlay-host')).toHaveCount(0);

    await page.getByRole('button', { name: '制作人员' }).click();
    await expect(page.locator('.credits-overlay')).toBeVisible();
    await page.locator('.credits-close').click();
    await expect(page.locator('.credits-overlay')).toHaveCount(0);

    await page.getByRole('button', { name: '开始游戏' }).click();
    await expect(page.locator('#dialog-box-instance')).toBeVisible({ timeout: 10000 });
  });

  test('首题主动放弃后不遗留谜题遮罩，底层对话继续可输入', async ({ page }) => {
    await openGame(page);
    await page.keyboard.press('Space');
    await page.keyboard.press('S');
    await page.getByRole('button', { name: '打开邮件' }).click();
    await page.keyboard.press('S');

    const puzzle = page.locator('.puzzle-ui');
    await expect(puzzle).toBeVisible({ timeout: 10000 });
    page.once('dialog', (dialog) => dialog.accept());
    await puzzle.getByRole('button', { name: 'ABORT' }).click();

    await expect(puzzle).toHaveCount(0, { timeout: 5000 });
    await expect(page.locator('.overlay-host, .pause-overlay, .save-load-overlay')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => window.__GAME__.sceneManager.getCurrent().name)).toBe('dialogue');
    await page.keyboard.press('Space');
    await expect(page.locator('#dialog-box-instance .dialog-text')).not.toHaveText('');
  });

  test('暂停中的设置和读档关闭后恢复暂停菜单及继续操作', async ({ page }) => {
    await openGame(page);

    await page.locator('.hud-btn-pause').click();
    const pause = page.locator('.pause-container');
    await expect(pause).toBeVisible();

    await pause.getByRole('button', { name: /SYSTEM SETTINGS/ }).click();
    await expect(page.locator('.settings-overlay')).toBeVisible();
    await page.locator('.settings-close').click();
    await expect(page.locator('.settings-overlay')).toHaveCount(0);
    await expect(page.locator('.overlay-host')).toHaveCount(0);
    await expect(pause).toBeVisible();

    await pause.getByRole('button', { name: /LOAD ARCHIVE/ }).click();
    await expect(page.locator('.save-load-overlay')).toBeVisible();
    await page.locator('.save-load-close').click();
    await expect(page.locator('.save-load-overlay')).toHaveCount(0);
    await expect(page.locator('.overlay-host')).toHaveCount(0);
    await expect(pause).toBeVisible();

    await pause.getByRole('button', { name: 'RESUME' }).click();
    await expect(page.locator('.pause-overlay')).toHaveCount(0);
    await expect(page.locator('#dialog-box-instance')).toBeVisible();
    await page.keyboard.press('Space');
    await expect(page.locator('#dialog-box-instance .dialog-text')).not.toHaveText('');
  });
});
