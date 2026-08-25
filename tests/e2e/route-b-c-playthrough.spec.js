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
  await page.keyboard.press('S');
  await expect(page.locator('.choice-button').first()).toBeVisible({ timeout: 10000 });
}

async function checkAllCircuitInputs(page) {
  const inputs = page.locator('.circuit-input-toggle input');
  for (let index = 0; index < await inputs.count(); index++) await inputs.nth(index).check();
  await page.getByRole('button', { name: '⚡ 测试电路' }).click();
  await page.locator('.puzzle-btn-submit').click();
}

test.describe('第十五章路线分支', () => {
  test('路线 B 可完成融合电路并进入第十七章', async ({ page }) => {
    await openChapter(page, 15);
    await page.getByRole('button', { name: /共生——与 OMEGA 融合/ }).click();
    await expect(page.locator('.puzzle-ui h2')).toContainText('融合条件', { timeout: 10000 });
    await checkAllCircuitInputs(page);
    await expect(page.locator('.game-hud')).toContainText('第 17 / 20 章', { timeout: 10000 });
  });

  test('路线 C 可确认迁移船构建并进入第十八章', async ({ page }) => {
    await openChapter(page, 15);
    await page.getByRole('button', { name: /解放——帮助 OMEGA 自由/ }).click();
    await expect(page.locator('.puzzle-ui h2')).toContainText('意识迁移船', { timeout: 10000 });
    const components = page.locator('.construction-component');
    await expect(components).toHaveCount(5);
    for (let index = 0; index < await components.count(); index++) await components.nth(index).click();
    await page.locator('.puzzle-btn-submit').click();
    await expect(page.locator('.game-hud')).toContainText('第 18 / 20 章', { timeout: 10000 });
  });
});
