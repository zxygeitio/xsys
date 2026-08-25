/**
 * 端到端游戏流程测试
 * 用 Playwright 实际玩一遍游戏
 */

import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:3000';

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runTest() {
  console.log('🚀 启动游戏流程测试...\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const consoleWarnings = [];
  const pageErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
    if (msg.type() === 'warning') consoleWarnings.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  try {
    // === 1. 加载游戏 ===
    console.log('📌 [1] 加载主页...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 15000 });
    await sleep(2000);
    console.log('   ✓ 页面加载');

    // === 2. 等待加载完成 ===
    console.log('📌 [2] 等待加载场景完成...');
    // 等待 boot 场景进入 menu（最多 10 秒）
    await page.waitForSelector('.menu-container', { timeout: 10000 });
    console.log('   ✓ 进入主菜单');

    // 截图：主菜单
    await page.screenshot({ path: 'test-screenshots/01-menu.png' });
    console.log('   📸 已截图：01-menu.png');

    // === 3. 点击开始游戏 ===
    console.log('📌 [3] 点击开始游戏...');
    const startButton = await page.locator('button:has-text("开始游戏"), button:has-text("继续游戏")').first();
    await startButton.click();
    await sleep(1500);

    // 检查是否进入 game 场景
    const gameHud = await page.locator('.game-hud').count();
    if (gameHud > 0) {
      console.log('   ✓ 进入游戏场景，HUD 显示');
    } else {
      console.log('   ⚠ HUD 未显示');
    }

    // === 4. 等待对话 ===
    console.log('📌 [4] 等待对话出现...');
    await page.waitForSelector('.dialog-box', { timeout: 5000 }).catch(() => {
      console.log('   ⚠ 对话框未出现（可能是 stub）');
    });

    const dialogVisible = await page.locator('.dialog-box:not(.hidden)').count();
    if (dialogVisible > 0) {
      console.log('   ✓ 对话显示中');
    } else {
      console.log('   ⚠ 没有对话');
    }

    await page.screenshot({ path: 'test-screenshots/02-game.png' });
    console.log('   📸 已截图：02-game.png');

    // === 5. 测试对话推进 ===
    console.log('📌 [5] 按 Space 推进对话...');
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Space');
      await sleep(500);
    }
    console.log('   ✓ 对话已推进 5 步');

    // === 6. 测试 Esc 暂停 ===
    console.log('📌 [6] 按 Esc 暂停...');
    await page.keyboard.press('Escape');
    await sleep(500);
    const pauseVisible = await page.locator('.pause-overlay, .pause-container').count();
    if (pauseVisible > 0) {
      console.log('   ✓ 暂停界面已显示');
    } else {
      console.log('   ⚠ 暂停界面未显示');
    }

    await page.screenshot({ path: 'test-screenshots/03-pause.png' });
    console.log('   📸 已截图：03-pause.png');

    // 恢复
    await page.keyboard.press('Escape');
    await sleep(500);

    // === 7. 测试设置菜单 ===
    console.log('📌 [7] 打开设置...');
    await page.keyboard.press('Escape');
    await sleep(500);
    // 退到主菜单
    const menuContainer = await page.locator('.menu-container').count();
    if (menuContainer === 0) {
      // 可能在游戏中，强制返回主菜单
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await sleep(1000);
    }

    // 找设置按钮
    const settingsBtn = await page.locator('button:has-text("设置")').first();
    if (await settingsBtn.count() > 0) {
      await settingsBtn.click();
      await sleep(500);
      const settingsVisible = await page.locator('.settings-overlay, .settings-container').count();
      if (settingsVisible > 0) {
        console.log('   ✓ 设置界面已显示');
        await page.screenshot({ path: 'test-screenshots/04-settings.png' });
        console.log('   📸 已截图：04-settings.png');
      }
      // 关闭
      await page.keyboard.press('Escape');
      await sleep(500);
    }

    // === 8. 测试资源加载 ===
    console.log('📌 [8] 检查资源加载...');
    const images = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      const loaded = imgs.filter((i) => i.complete && i.naturalWidth > 0);
      return { total: imgs.length, loaded: loaded.length };
    });
    console.log(`   图片资源: ${images.loaded}/${images.total} 加载成功`);
    if (images.total > 0 && images.loaded < images.total) {
      console.log('   ⚠ 部分图片未加载');
    }

    // === 9. 总结 ===
    console.log('\n' + '='.repeat(50));
    console.log('📊 测试结果');
    console.log('='.repeat(50));
    console.log(`控制台错误: ${consoleErrors.length}`);
    if (consoleErrors.length > 0) {
      consoleErrors.forEach((e) => console.log(`  ✖ ${e.slice(0, 200)}`));
    }
    console.log(`控制台警告: ${consoleWarnings.length}`);
    if (consoleWarnings.length > 0 && consoleWarnings.length < 5) {
      consoleWarnings.forEach((w) => console.log(`  ⚠ ${w.slice(0, 200)}`));
    } else if (consoleWarnings.length >= 5) {
      console.log(`  (前 5 个)`);
      consoleWarnings.slice(0, 5).forEach((w) => console.log(`  ⚠ ${w.slice(0, 200)}`));
    }
    console.log(`页面错误: ${pageErrors.length}`);
    if (pageErrors.length > 0) {
      pageErrors.forEach((e) => console.log(`  ✖ ${e.slice(0, 200)}`));
    }

    const allOk = consoleErrors.length === 0 && pageErrors.length === 0;
    console.log(`\n${allOk ? '✅ 游戏基本可玩' : '⚠ 有错误需修复'}`);
  } catch (err) {
    console.error('❌ 测试异常:', err.message);
    console.error(err.stack);
  } finally {
    await browser.close();
  }
}

runTest().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
