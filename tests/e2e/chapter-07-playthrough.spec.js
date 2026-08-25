import { test, expect } from '@playwright/test';

async function openChapter(page, chapter) {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/?debug');
  await page.locator('.menu-container').waitFor({ state: 'visible', timeout: 10000 });
  await expect.poll(() => page.evaluate(() => Boolean(window.__GAME__))).toBe(true);
  await page.evaluate(async (targetChapter) => {
    await window.__GAME__.sceneManager.switchTo('game', { chapter: targetChapter });
  }, chapter);
  await page.locator('#dialog-box-instance').waitFor({ state: 'visible', timeout: 10000 });
}

async function solveTextPuzzle(page, answer, nextTitle) {
  const puzzle = page.locator('.puzzle-ui');
  await puzzle.locator('.cipher-input').fill(answer);
  await puzzle.locator('.puzzle-btn-submit').click();
  await expect(page.locator('.puzzle-ui')).toHaveCount(1, { timeout: 10000 });
  await expect(page.locator('.puzzle-ui h2')).toContainText(nextTitle, { timeout: 10000 });
}

test.describe('第七章连续解谜流程', () => {
  test('玩家可依次完成 Base64、凯撒与摩斯谜题并进入第八章', async ({ page }) => {
    await openChapter(page, 7);

    await page.keyboard.press('S');
    await expect(page.locator('.puzzle-ui h2')).toContainText('员工 ID 解码', { timeout: 10000 });
    await solveTextPuzzle(page, 'ASA-LECH', '访问权限验证');
    await solveTextPuzzle(page, 'EMPLOYEE ACCESS', '日志编码');

    const puzzle = page.locator('.puzzle-ui');
    await puzzle.locator('.cipher-input').fill('HELP ME FUND');
    await puzzle.locator('.puzzle-btn-submit').click();

    // 最后一个谜题后仍有发现剧情和玩家选择，按真实流程完成选择后才进入下一章。
    await page.keyboard.press('S');
    await expect(page.locator('.choice-button').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: '我必须继续。' }).click();
    await page.keyboard.press('S');
    await expect(page.locator('.game-hud')).toContainText('第 8 / 20 章', { timeout: 10000 });
    await expect(page.locator('.puzzle-ui')).toHaveCount(0);
  });
});
