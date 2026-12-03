import { start } from './harness.mjs';
const { origin, browser, close } = await start();
const index = await (await fetch(`${origin}/index.json`)).json();
for (const d of Object.values(index.entries).filter((e) => e.type === 'docs' && e.id !== 'introduction--docs')) {
  const page = await browser.newPage();
  await page.goto(`${origin}/iframe.html?viewMode=docs&id=${d.id}`);
  await page.locator('.sbdocs-content').waitFor(); await page.waitForTimeout(700);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.docblock-argstable tbody tr')].map((tr) => tr.querySelector('td')?.textContent?.trim().split(/\s/)[0].replace('*','')));
  console.log(d.id.replace('components-', '').replace('--docs', ''), rows.length, rows.join(' '));
  await page.close();
}
await close();
