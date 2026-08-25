import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const logs = [];
const errors = [];
page.on('console', (msg) => logs.push(`[${msg.type()}] ${msg.text()}`));
page.on('pageerror', (err) => errors.push(err.message));

await page.goto('http://localhost:3000/?debug=true', { waitUntil: 'load' });

// Wait longer to see what happens
for (let i = 0; i < 12; i++) {
  await new Promise((r) => setTimeout(r, 1000));
  const state = await page.evaluate(() => ({
    menu: !!document.querySelector('.menu-container'),
    bodyText: document.body.textContent.slice(0, 200),
  }));
  console.log(`[${i+1}s] menu=${state.menu}, text="${state.bodyText.slice(0, 100)}"`);
}

console.log('\n=== All logs ===');
logs.forEach((l) => console.log(l));

console.log('\n=== Page errors ===');
errors.forEach((e) => console.log(e));

const finalState = await page.evaluate(() => {
  const g = window.__GAME__;
  return g ? {
    currentScene: g.sceneManager?.getCurrent?.()?.name,
    hasGame: true,
  } : { hasGame: false };
});
console.log('\n=== Final state ===');
console.log(JSON.stringify(finalState, null, 2));

await browser.close();
