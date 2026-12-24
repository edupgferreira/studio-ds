// Builds the favicon and app icons from the Logo's mark and the tokens, as drawn in Figma
// (Components file, "Favicon & App icons" page). Output: packages/ui/src/brand.
//
//   pnpm icons        needs Playwright, like the Storybook checks (see scripts/storybook/harness.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ui = path.join(root, 'packages/ui/src');
const out = path.join(ui, 'brand');
const read = (file) => fs.readFileSync(path.join(ui, file), 'utf8');

const mark = JSON.parse(read('components/Logo/mark.json')).join('');
const primitives = read('tokens/primitive.css');
const [light, dark] = read('tokens/semantic.css').split('[data-theme="dark"] {');
const token = (block, name) => {
  const alias = block.match(new RegExp(`${name}: var\\((--[\\w-]+)\\)`))[1];
  return primitives.match(new RegExp(`${alias}: (#[0-9a-f]+)`))[1];
};
const colours = (block) => ({
  tile: token(block, '--color-bg-neutral-strong'),
  mark: token(block, '--color-icon-neutral-inverse'),
});
const L = colours(light);
const D = colours(dark);

// The mark is 18 by 13 on the Logo's 24 grid, starting at 3,6. `width` is its width on a tile of
// `size`; `offset` is how far below the centre it sits.
function icon({ size, radius, width, offset = 0, themed = false, px }) {
  const k = width / 18;
  const x = (size - width) / 2 - 3 * k;
  const y = (size - 13 * k) / 2 - 6 * k + offset;
  const style = themed
    ? `<style>.t{fill:${L.tile}}.m{fill:${L.mark}}@media(prefers-color-scheme:dark){.t{fill:${D.tile}}.m{fill:${D.mark}}}</style>`
    : `<style>.t{fill:${L.tile}}.m{fill:${L.mark}}</style>`;
  const sized = px ? ` width="${px}" height="${px}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"${sized}>${style}<rect class="t" width="${size}" height="${size}" rx="${radius}"/><path class="m" transform="translate(${+x.toFixed(4)} ${+y.toFixed(4)}) scale(${+k.toFixed(5)})" d="${mark}"/></svg>\n`;
}

const FAVICON = { size: 32, radius: 4, width: 26 }; // radius-xs, as the Logo at lg
const APPLE = { size: 64, radius: 0, width: 44 }; // iOS rounds the corners
const ANDROID = { size: 64, radius: 12, width: 48 }; // radius-md, as the Logo at 4xl
const MASKABLE = { size: 64, radius: 0, width: 36 }; // inside the safe circle, 80% of the width
const LOGO = { size: 32, radius: 4, width: 24, offset: 2 / 3 }; // the Logo at lg

// An .ico is a small directory followed by the PNGs themselves.
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let at = head.length;
  images.forEach(({ px, png }, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(px, e);
    head.writeUInt8(px, e + 1);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(png.length, e + 8);
    head.writeUInt32LE(at, e + 12);
    at += png.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.png)]);
}

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
async function png(shape, px) {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${icon({ ...shape, px })}`);
  return page.screenshot({ omitBackground: true });
}

fs.mkdirSync(out, { recursive: true });
const write = (name, data) => {
  fs.writeFileSync(path.join(out, name), data);
  console.log(`Wrote packages/ui/src/brand/${name}`);
};
write('logo.svg', icon(LOGO));
write('favicon.svg', icon({ ...FAVICON, themed: true }));
// The Logo's corners at each size: 2px (lg at half size), radius-xs and radius-sm.
const small = [];
for (const [px, radius] of [
  [16, 2],
  [32, 4],
  [48, 8],
]) {
  small.push({ px, png: await png({ ...FAVICON, radius: (radius * FAVICON.size) / px }, px) });
}
write('favicon.ico', ico(small));
write('apple-touch-icon.png', await png(APPLE, 180));
write('icon-192.png', await png(ANDROID, 192));
write('icon-512.png', await png(ANDROID, 512));
write('icon-maskable-512.png', await png(MASKABLE, 512));
await browser.close();
