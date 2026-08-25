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
}

test.describe('系统面板视觉巡检', () => {
  test('桌面设置面板具备清晰分组、焦点和关闭入口', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openMenu(page);
    await page.getByRole('button', { name: '设置' }).click();
    const settings = page.locator('.settings-overlay');
    await expect(settings).toBeVisible();
    await page.waitForTimeout(260);
    const exitHint = settings.locator('.settings-exit-hint');
    const close = settings.getByRole('button', { name: '关闭设置并返回' });
    await expect(exitHint).toHaveText('ESC // RETURN');
    await expect(close).toBeVisible();
    const headerLayout = await settings.locator('.settings-header').evaluate((header) => {
      const title = header.querySelector('.settings-title')?.getBoundingClientRect();
      const close = header.querySelector('.settings-close')?.getBoundingClientRect();
      const headerRect = header.getBoundingClientRect();
      return title && close && {
        titleRight: title.right,
        closeLeft: close.left,
        closeWidth: close.width,
        closeTop: close.top,
        closeBottom: close.bottom,
        headerTop: headerRect.top,
        headerBottom: headerRect.bottom,
      };
    });
    expect(headerLayout.closeWidth).toBeGreaterThanOrEqual(82);
    expect(headerLayout.closeLeft).toBeGreaterThan(headerLayout.titleRight);
    expect(headerLayout.closeTop).toBeGreaterThanOrEqual(headerLayout.headerTop);
    expect(headerLayout.closeBottom).toBeLessThanOrEqual(headerLayout.headerBottom);
    await settings.locator('input[data-setting="textSpeed"]').focus();
    await page.screenshot({ path: 'test-screenshots/system-settings-desktop.png' });
    await settings.locator('.settings-close').click();
    await expect(settings).toHaveCount(0);
  });

  test('桌面暂停读档面板具备明确的返回路径', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openGame(page);
    await page.locator('.hud-btn-pause').click();
    await page.getByRole('button', { name: /LOAD ARCHIVE/ }).click();
    const archive = page.locator('.save-load-overlay');
    await expect(archive).toBeVisible();
    await page.waitForTimeout(260);
    await page.screenshot({ path: 'test-screenshots/system-archive-desktop.png' });
    await archive.locator('.save-load-close').click();
    await expect(archive).toHaveCount(0);
  });

  test('移动端设置面板不溢出且关闭后可继续进入游戏', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openMenu(page);
    await page.getByRole('button', { name: '设置' }).click();
    const settings = page.locator('.settings-overlay');
    await expect(settings).toBeVisible();
    await page.waitForTimeout(260);
    const metrics = await settings.locator('.settings-container').evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, viewport: window.innerWidth };
    });
    expect(metrics.left).toBeGreaterThanOrEqual(0);
    expect(metrics.right).toBeLessThanOrEqual(metrics.viewport);
    await page.screenshot({ path: 'test-screenshots/system-settings-mobile.png' });
    await settings.locator('.settings-close').click();
    await page.getByRole('button', { name: '开始游戏' }).click();
    await expect(page.locator('#dialog-box-instance')).toBeVisible({ timeout: 10000 });
  });
});
