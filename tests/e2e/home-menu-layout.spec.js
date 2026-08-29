import { test, expect } from '@playwright/test';

async function openCleanMenu(page) {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/?debug');
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await expect.poll(() => page.locator('.menu-container').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
}

async function getMenuMetrics(page) {
  return page.locator('.menu-buttons .menu-button').evaluateAll((buttons) =>
    buttons.map((button) => {
      const rect = button.getBoundingClientRect();
      const style = getComputedStyle(button);
      return {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        top: Math.round(rect.top),
        bottom: Math.round(rect.bottom),
        height: Math.round(rect.height),
        columns: style.gridTemplateColumns,
        beforeWidth: getComputedStyle(button, '::before').width,
        beforeContent: getComputedStyle(button, '::before').content,
      };
    }),
  );
}

test.describe('首页像素按键布局', () => {
  test('桌面首页的图标列、文本列和按钮边界保持整齐', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openCleanMenu(page);

    const metrics = await getMenuMetrics(page);
    expect(metrics.length).toBeGreaterThanOrEqual(3);
    expect(new Set(metrics.map((item) => item.left))).toEqual(new Set([metrics[0].left]));
    expect(new Set(metrics.map((item) => item.right))).toEqual(new Set([metrics[0].right]));
    metrics.forEach((item) => {
      expect(item.columns).toMatch(/24px/);
      expect(item.beforeWidth).toBe('24px');
      expect(item.beforeContent).toContain('▶');
      expect(item.height).toBeGreaterThanOrEqual(50);
    });

    await page.screenshot({ path: 'test-screenshots/home-menu-desktop-aligned.png' });
    await page.getByRole('button', { name: '开始游戏' }).first().click();
    await expect(page.locator('#dialog-box-instance')).toBeVisible({ timeout: 10000 });
  });

  test('移动端首页的图标列、文本列和按钮边界保持整齐', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openCleanMenu(page);

    const metrics = await getMenuMetrics(page);
    expect(metrics.length).toBeGreaterThanOrEqual(3);
    expect(new Set(metrics.map((item) => item.left))).toEqual(new Set([metrics[0].left]));
    expect(new Set(metrics.map((item) => item.right))).toEqual(new Set([metrics[0].right]));
    metrics.forEach((item) => {
      expect(item.columns).toMatch(/20px/);
      expect(item.beforeWidth).toBe('20px');
      expect(item.beforeContent).toContain('▶');
      expect(item.height).toBeGreaterThanOrEqual(46);
    });

    await page.screenshot({ path: 'test-screenshots/home-menu-mobile-aligned.png' });
    await page.getByRole('button', { name: '开始游戏' }).first().click();
    await expect(page.locator('#dialog-box-instance')).toBeVisible({ timeout: 10000 });
  });
});
