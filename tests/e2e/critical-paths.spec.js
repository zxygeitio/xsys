import { test, expect } from '@playwright/test';

async function openMainMenu(page) {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/');

  const menu = page.locator('.menu-container');
  await expect(menu).toBeVisible({ timeout: 10000 });
  return menu;
}

test.describe('OMEGA PROTOCOL 关键路径', () => {
  test('应用完成启动并进入主菜单', async ({ page }) => {
    const menu = await openMainMenu(page);

    await expect(menu.getByRole('heading', { name: 'OMEGA PROTOCOL' })).toBeVisible();
    await expect(page.locator('#loading-screen')).toHaveClass(/hidden/);
    await expect(page.locator('#game-canvas-wrapper')).not.toHaveClass(/hidden/);
  });

  test('主菜单提供可开始的游戏入口', async ({ page }) => {
    const menu = await openMainMenu(page);
    const startButton = menu.getByRole('button', { name: /开始游戏|继续游戏/ });

    await expect(startButton).toBeVisible();
    await expect(menu.getByRole('button', { name: '设置' })).toBeVisible();
    await expect(menu.getByRole('button', { name: '制作人员' })).toBeVisible();
  });

  test('从主菜单可进入第一章对话', async ({ page }) => {
    const menu = await openMainMenu(page);

    await menu.getByRole('button', { name: /开始游戏|继续游戏/ }).click();
    await expect(page.locator('#dialog-box-instance')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.game-hud')).toBeVisible();
    await expect(menu).toHaveCount(0);
  });
});
