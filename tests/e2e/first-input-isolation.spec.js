import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test.describe('首个谜题输入隔离', () => {
  test('玩家在首个答案框按回车只提交谜题，不会推进底层剧情或叠加弹窗', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.addInitScript(() => window.localStorage.clear());
    await page.goto('/?debug');
    await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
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
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'test-screenshots/terminal-dialog-optimized.png' });

    // S 为玩家提供的快速推进快捷键；先抵达首个剧情选择，再按正常路线进入首题。
    await page.keyboard.press('S');
    await expect(page.getByRole('button', { name: '打开邮件' })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: '打开邮件' }).click();
    await page.keyboard.press('S');
    const puzzle = page.locator('.puzzle-ui');
    await expect(puzzle).toHaveCount(1, { timeout: 10000 });
    await expect(puzzle).toContainText('神秘邮件');
    // 滑块从 0 开始，初始预览应显示仍是密文，避免直接泄露答案
    await expect(puzzle.locator('.cipher-preview')).toHaveText(
      '预览: NOVZA PU AOL TPKKSL AOLF DHAJO HUK DVUA ZAVW',
    );
    await page.waitForTimeout(250);
    await expect(puzzle).toHaveCount(1);
    await page.screenshot({ path: 'test-screenshots/terminal-first-puzzle.png' });

    // 连续空回车只能更新同一个错误提示，不能叠加弹窗或推进被暂停的对话场景。
    const answerInput = puzzle.locator('.cipher-input');
    const inputError = puzzle.locator('.puzzle-hint.error-hint');
    await answerInput.press('Enter');
    await expect(inputError).toHaveCount(1);
    await expect(inputError).toHaveText('请输入答案');
    await answerInput.press('Enter');
    await expect(inputError).toHaveCount(1);
    await expect(inputError).toHaveText('请输入答案');

    // 随后在真实输入框内按回车提交正确答案，仍不能触发底层对话。
    await answerInput.fill('GHOST IN THE MIDDLE THEY WATCH AND WONT STOP');
    await answerInput.press('Enter');

    await expect(puzzle).toHaveCount(0, { timeout: 5000 });
    await expect(page.locator('#dialog-box-instance')).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => window.__GAME__.sceneManager.getCurrent().name)).toBe('dialogue');
    await expect(page.locator('.puzzle-ui, .pause-overlay, .save-load-overlay')).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
});
