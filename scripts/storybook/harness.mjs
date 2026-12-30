// Shared by the browser checks: serves the BUILT Storybook, opens a story in Light or Dark, and
// runs axe. Playwright is not a project dependency; set NODE_PATH if it is installed globally.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

export const root = path.resolve(import.meta.dirname, '../..');
const staticDir = path.join(root, 'packages/ui/storybook-static');

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

export async function start() {
  if (!fs.existsSync(path.join(staticDir, 'index.json'))) {
    console.error('Build Storybook first: pnpm build:ui');
    process.exit(1);
  }
  let chromium;
  try {
    ({ chromium } = createRequire(import.meta.url)('playwright'));
  } catch {
    console.error('Playwright is not installed. Install it, or set NODE_PATH to a global install.');
    process.exit(1);
  }
  const server = http.createServer((req, res) => {
    const file = path.join(staticDir, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(staticDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
      return res.writeHead(404).end();
    res
      .writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
      .end(fs.readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const index = JSON.parse(fs.readFileSync(path.join(staticDir, 'index.json'), 'utf8'));
  return {
    origin,
    stories: Object.values(index.entries).filter((e) => e.type === 'story'),
    browser,
    async close() {
      await browser.close();
      server.close();
    },
  };
}

// Opens a story in a fresh page. Resolves when the story has rendered and the theme is set.
export async function openStory(browser, origin, id, theme = 'light', viewport, options = {}) {
  const context = await browser.newContext({
    viewport: viewport ?? { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    ...options,
  });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()}`));
  await page.goto(`${origin}/iframe.html?viewMode=story&id=${id}&globals=theme:${theme}`);
  await page.waitForFunction(
    (t) => document.documentElement.getAttribute('data-theme') === t,
    theme,
    { timeout: 15000 },
  );
  await page.waitForSelector('#storybook-root > :not(template)', { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  return { page, context, problems };
}

// axe-core, WCAG 2.1 A and AA. Storybook's a11y add-on runs axe too, so retry while it is busy.
export async function axeViolations(page) {
  await page.addScriptTag({ path: path.join(root, 'node_modules/axe-core/axe.min.js') });
  for (let i = 0; i < 20; i++) {
    const r = await page.evaluate(async () => {
      try {
        const res = await window.axe.run(document.getElementById('storybook-root'), {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        });
        return res.violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        );
      } catch (e) {
        return String(e.message).includes('already running') ? null : [String(e.message)];
      }
    });
    if (r) return r;
    await page.waitForTimeout(250);
  }
  throw new Error('axe stayed busy');
}

// Collects results and prints a summary.
export function reporter(title) {
  const results = [];
  return {
    check(what, ok, expected, got) {
      results.push({ what, ok: !!ok, expected, got });
    },
    finish() {
      const failed = results.filter((r) => !r.ok);
      for (const r of failed)
        console.log(
          `FAIL ${r.what}\n   expected ${JSON.stringify(r.expected)}\n   got      ${JSON.stringify(r.got)}`,
        );
      console.log(`${title}: ${results.length - failed.length} passed, ${failed.length} failed`);
      process.exit(failed.length ? 1 : 0);
    },
  };
}
