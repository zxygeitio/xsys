import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:3000';

async function debugPage() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const logs = [];
  const errors = [];
  page.on('console', (msg) => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto(BASE_URL, { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 3000));

  console.log('=== 控制台日志 ===');
  logs.forEach((l) => console.log(l));

  console.log('\n=== 页面错误 ===');
  errors.forEach((e) => console.log(e));

  console.log('\n=== DOM 状态 ===');
  const state = await page.evaluate(() => {
    return {
      loadingScreen: !!document.getElementById('loading-screen'),
      loadingHidden: document.getElementById('loading-screen')?.classList.contains('hidden'),
      canvasWrapper: document.getElementById('game-canvas-wrapper')?.classList.contains('hidden'),
      menu: !!document.querySelector('.menu-container'),
      bootScene: document.body.innerHTML.includes('Boot'),
      bodyChildren: Array.from(document.body.children).map((c) => c.tagName + (c.id ? '#' + c.id : '') + (c.className ? '.' + c.className.split(' ')[0] : ''))
    };
  });
  console.log(JSON.stringify(state, null, 2));

  await page.screenshot({ path: 'test-screenshots/debug.png' });
  await browser.close();
}

debugPage();
