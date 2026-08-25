import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const logs = [];
const errors = [];
page.on('console', (msg) => logs.push(`[${msg.type()}] ${msg.text()}`));
page.on('pageerror', (err) => errors.push(err.message));

await page.goto('http://localhost:3000/', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 5000));

console.log('=== All console logs ===');
logs.forEach((l) => console.log(l));

console.log('\n=== All page errors ===');
errors.forEach((e) => console.log(e));

const sceneInfo = await page.evaluate(() => {
  const g = window.__GAME__;
  if (!g) return { error: 'window.__GAME__ not found' };
  return {
    currentScene: g.sceneManager?.getCurrent?.()?.name || 'none',
    isStarted: g.sceneManager != null,
    hasGame: !!g,
  };
});
console.log('\n=== Scene state ===');
console.log(JSON.stringify(sceneInfo, null, 2));

await browser.close();
