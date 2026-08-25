import { expect, test } from '@playwright/test';

async function openPuzzle(page, params) {
  await page.evaluate(async (puzzle) => {
    await window.__GAME__.sceneManager.push('puzzle', puzzle);
  }, params);
  await expect(page.locator('.puzzle-ui')).toBeVisible({ timeout: 10000 });
}

async function waitForResolution(page) {
  await expect(page.locator('.puzzle-ui')).toHaveCount(0, { timeout: 8000 });
}

test.describe('专属谜题工作台', () => {
  test('八个原降级关卡都具备专属交互并可完成', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.clear());
    await page.goto('/?debug');
    await expect.poll(() => page.evaluate(() => Boolean(window.__GAME__))).toBe(true);

    await openPuzzle(page, {
      puzzleId: 'map-jigsaw-1', type: 'visual-jigsaw-map', title: '诺瓦克大厦地图',
      data: { pieceCount: 16, target: 'complete-floor-plan' }, hints: [],
    });
    await expect(page.locator('.map-assembly-tile')).toHaveCount(16);
    await page.waitForTimeout(420);
    await page.screenshot({ path: 'test-screenshots/chapter-09-map-workstation.png' });
    await page.locator('.map-assembly-tile').first().click();
    await page.locator('.puzzle-btn-submit').click();
    await expect(page.locator('.puzzle-status-error')).toBeVisible();
    for (let index = 1; index < 16; index++) await page.locator('.map-assembly-tile').nth(index).click();
    await page.locator('.puzzle-btn-submit').click();
    await waitForResolution(page);

    await openPuzzle(page, {
      puzzleId: 'omega01-memories', type: 'cipher-mixed', title: 'OMEGA 0.1 的记忆',
      data: { answer: 'REMEMBER' }, hints: [],
    });
    await expect(page.locator('.forensic-evidence-list')).toBeVisible();
    await page.locator('.forensic-answer-input').fill('REMEMBER');
    await page.locator('.puzzle-btn-submit').click();
    await waitForResolution(page);

    await openPuzzle(page, {
      puzzleId: 'camera-blind-1', type: 'logic-grid', title: '监控盲区',
      data: { playerPath: 'path-to-exit' }, hints: [],
    });
    await expect(page.locator('.camera-route-node')).toHaveCount(6);
    await page.waitForTimeout(420);
    await page.screenshot({ path: 'test-screenshots/chapter-13-route-workstation.png' });
    for (let index = 0; index < 6; index++) await page.locator('.camera-route-node').nth(index).click();
    await page.locator('.puzzle-btn-submit').click();
    await waitForResolution(page);

    await openPuzzle(page, {
      puzzleId: 'migration-ship', type: 'visual-construction', title: '意识迁移船',
      data: { resources: 12, components: ['core', 'memory-bank', 'connection', 'backup', 'shield'] }, hints: [],
    });
    await expect(page.locator('.construction-component')).toHaveCount(5);
    await page.waitForTimeout(420);
    await page.screenshot({ path: 'test-screenshots/chapter-15-construction-workstation.png' });
    await page.locator('.construction-component').first().click();
    await page.locator('.puzzle-btn-submit').click();
    await expect(page.locator('.puzzle-status-error')).toBeVisible();
    for (let index = 1; index < 5; index++) await page.locator('.construction-component').nth(index).click();
    await page.locator('.puzzle-btn-submit').click();
    await waitForResolution(page);

    await openPuzzle(page, {
      puzzleId: 'nova-compromise', type: 'narrative-multiple-choice', title: '诺瓦克谈判方案',
      data: {
        correctStrategy: 'o2',
        options: [
          { id: 'o1', text: 'OMEGA 完全自由', score: 0 },
          { id: 'o2', text: 'OMEGA 自由 + 诺瓦保留其他项目', score: 10 },
          { id: 'o3', text: 'OMEGA 公开源代码', score: 5 },
        ],
      }, hints: [],
    });
    await expect(page.locator('.negotiation-option')).toHaveCount(3);
    await page.waitForTimeout(420);
    await page.screenshot({ path: 'test-screenshots/chapter-18-negotiation-workstation.png' });
    await page.locator('.negotiation-option').first().click();
    await page.locator('.puzzle-btn-submit').click();
    await expect(page.locator('.puzzle-status-error')).toBeVisible();
    await page.locator('.negotiation-option').nth(1).click();
    await page.locator('.puzzle-btn-submit').click();
    await waitForResolution(page);

    await openPuzzle(page, {
      puzzleId: 'ship-build', type: 'visual-construction', title: '构建意识迁移船',
      data: { resources: 10, components: ['core', 'memory', 'network', 'shield', 'anchor'] }, hints: [],
    });
    for (let index = 0; index < 5; index++) await page.locator('.construction-component').nth(index).click();
    await page.locator('.puzzle-btn-submit').click();
    await waitForResolution(page);

    await openPuzzle(page, {
      puzzleId: 'omega2-paradox', type: 'cipher-paradox', title: 'OMEGA 2.0 悖论',
      data: { answer: 'PARADOX' }, hints: [],
    });
    await page.locator('.forensic-answer-input').fill('PARADOX');
    await page.locator('.puzzle-btn-submit').click();
    await waitForResolution(page);

    await openPuzzle(page, {
      puzzleId: 'ultimate-reincarnation', type: 'puzzle-ultimate', title: '所有真相的综合',
      data: { answer: 'REINCARNATION', prompt: '综合所有证据。' }, hints: [],
    });
    await expect(page.locator('.forensic-evidence-list span')).toHaveCount(4);
    await page.locator('.forensic-answer-input').fill('REINCARNATION');
    await page.locator('.puzzle-btn-submit').click();
    await waitForResolution(page);
  });
});
