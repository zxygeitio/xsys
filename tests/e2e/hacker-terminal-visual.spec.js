import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test.describe('黑客终端视觉巡检', () => {
  test('主菜单、剧情、暂停和首题共享克制终端语言', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.clear());
    await page.goto('/?debug');
    await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
    await expect(page.locator('.menu-subtitle')).toHaveText('DECRYPTION SHELL // OPERATOR CONSOLE');
    await expect.poll(() => page.locator('.menu-container').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    const menuButtonMetrics = await page.locator('.menu-buttons .menu-button').evaluateAll((buttons) =>
      buttons.map((button) => {
        const style = getComputedStyle(button);
        const rect = button.getBoundingClientRect();
        return {
          display: style.display,
          columns: style.gridTemplateColumns,
          height: rect.height,
          beforeWidth: getComputedStyle(button, '::before').width,
        };
      }),
    );
    expect(menuButtonMetrics.length).toBeGreaterThanOrEqual(3);
    menuButtonMetrics.forEach((metric) => {
      expect(metric.display).toBe('grid');
      expect(metric.columns).toMatch(/24px/);
      expect(metric.height).toBeGreaterThanOrEqual(50);
      expect(metric.beforeWidth).toBe('24px');
    });
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'test-screenshots/hacker-menu.png' });

    await page.getByRole('button', { name: /开始游戏/ }).click();
    await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });
    const evidenceImage = page.locator('.terminal-evidence-feed img');
    await expect(evidenceImage).toBeVisible({ timeout: 10000 });
    await page.waitForFunction(() => {
      const image = document.querySelector('.terminal-evidence-feed img');
      return image?.complete && image.naturalWidth > 0;
    });
    await page.keyboard.press('Space');
    await expect(page.locator('#dialog-box-instance .dialog-text')).not.toHaveText('');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-screenshots/hacker-dialogue.png' });

    await page.locator('.hud-btn-pause').click();
    const pause = page.locator('.pause-container');
    await expect(pause).toBeVisible({ timeout: 5000 });
    await expect(pause).toContainText('SESSION HALTED');
    await page.waitForTimeout(260);
    await page.screenshot({ path: 'test-screenshots/hacker-pause.png' });

    await pause.locator('[data-action="resume"]').click();
    await page.keyboard.press('S');
    const ghostPortrait = page.locator('.dialog-portrait-image');
    const openEmail = page.getByRole('button', { name: '打开邮件' });
    await expect(openEmail).toBeVisible({ timeout: 10000 });
    await expect(ghostPortrait).toBeVisible({ timeout: 10000 });
    await expect(ghostPortrait).toHaveAttribute('src', /\/assets\/portraits\/ghost-curious\.png$/);
    await expect(page.locator('#dialog-box-instance .dialog-text')).toContainText('Ghost 盯着这封可疑的邮件');
    await page.screenshot({ path: 'test-screenshots/hacker-ghost-dialogue.png' });
    await openEmail.click();
    await page.keyboard.press('S');
    const puzzle = page.locator('.puzzle-ui');
    await expect(puzzle).toHaveCount(1, { timeout: 10000 });
    // 滑块从 0 开始，初始预览应显示仍是密文，避免直接泄露答案
    await expect(puzzle.locator('.cipher-preview')).toHaveText(
      '预览: NOVZA PU AOL TPKKSL AOLF DHAJO HUK DVUA ZAVW',
    );
    await page.screenshot({ path: 'test-screenshots/hacker-first-puzzle.png' });
  });
});
