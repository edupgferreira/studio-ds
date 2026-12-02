// Opens the component stories in the BUILT Storybook, in Light and Dark, and checks that the
// browser draws what Figma says (sizes, radius, padding, colours per state) and that the keyboard
// and mouse work. Every story also gets an axe run (WCAG 2.1 A and AA) and a console check.
//
//   pnpm build:ui && pnpm components:check     needs Playwright (see harness.mjs)
import { start, openStory, axeViolations, reporter } from './harness.mjs';

const { origin, stories, browser, close } = await start();
const t = reporter('components');
const tokenVar = (figma) => {
  // "Background/Neutral/Strong Hover" → --color-bg-neutral-strong-hover
  const [group, ...rest] = figma.split('/');
  const prefix = { Background: 'bg', Text: 'text', Border: 'border', Icon: 'icon' }[group];
  return `--color-${prefix}-${rest.join('-').toLowerCase().replace(/ /g, '-')}`;
};

// Resolves a CSS value (a var, a length) in the page as the browser computes it.
const resolver = (page) => (prop, value) =>
  page.evaluate(
    ([p, v]) => {
      const el = document.createElement('div');
      el.style.setProperty(p, v);
      el.style.position = 'absolute';
      document.getElementById('storybook-root').append(el);
      const out = getComputedStyle(el).getPropertyValue(p);
      el.remove();
      return out;
    },
    [prop, value],
  );
const css = (loc, props, pseudo) =>
  loc.evaluate(
    (el, [ps, pseudoEl]) => {
      const s = getComputedStyle(el, pseudoEl || null);
      return Object.fromEntries(ps.map((p) => [p, s.getPropertyValue(p)]));
    },
    [props, pseudo],
  );

// ─── Every component story: no console errors, axe-clean, in both themes ────────────────────
const componentStories = stories.filter((s) => s.id.startsWith('components-'));
for (const theme of ['light', 'dark']) {
  for (const s of componentStories) {
    const { page, context, problems } = await openStory(browser, origin, s.id, theme);
    t.check(`${s.id} (${theme}): no console errors`, problems.length === 0, [], problems);
    t.check(
      `${s.id} (${theme}): axe`,
      (await axeViolations(page)).length === 0,
      [],
      await axeViolations(page),
    );
    await context.close();
  }
}

// ─── Button, against the Figma Button page ─────────────────────────────────────────────────
const SIZES = {
  sm: {
    h: 32,
    radius: '--radius-sm',
    pad: 3,
    gap: 1,
    font: 14,
    weight: 600,
  },
  md: {
    h: 40,
    radius: '--radius-md',
    pad: 4,
    gap: 2,
    font: 14,
    weight: 600,
  },
  lg: {
    h: 48,
    radius: '--radius-lg',
    pad: 5,
    gap: 2,
    font: 16,
    weight: 600,
  },
};
// bg / text / border per state, as the Figma variants are bound (Button page, node 2002:50).
const NEUTRAL_DISABLED = { bg: 'Background/Neutral/Disabled', text: 'Text/Neutral/Disabled' };
const VARIANTS = {
  primary: {
    default: { bg: 'Background/Neutral/Strong', text: 'Text/Neutral/Inverse' },
    hover: { bg: 'Background/Neutral/Strong Hover' },
    disabled: NEUTRAL_DISABLED,
    ring: 'outside',
    spinner: 'Text/Neutral/Inverse',
  },
  subtle: {
    default: { bg: 'Background/Neutral/Subtle', text: 'Text/Neutral/Default' },
    hover: { bg: 'Background/Neutral/Subtle Hover' },
    disabled: NEUTRAL_DISABLED,
    ring: 'edge',
    spinner: 'Icon/Highlight/Default',
  },
  secondary: {
    default: {
      bg: 'Background/Neutral/Base',
      text: 'Text/Neutral/Default',
      border: 'Border/Neutral/Default',
    },
    hover: { bg: 'Background/Neutral/Base Hover', border: 'Border/Neutral/Hover' },
    disabled: {
      bg: 'Background/Neutral/Base',
      text: 'Text/Neutral/Disabled',
      border: 'Border/Neutral/Disabled',
    },
    ring: 'edge',
    spinner: 'Icon/Highlight/Default',
  },
  tertiary: {
    default: { bg: null, text: 'Text/Neutral/Default' },
    hover: { bg: 'Background/Neutral/Base Hover' },
    disabled: { bg: null, text: 'Text/Neutral/Disabled' },
    ring: 'edge',
    spinner: 'Icon/Highlight/Default',
  },
  danger: {
    default: { bg: 'Background/Danger/Default', text: 'Text/Neutral/On Solid' },
    hover: { bg: 'Background/Danger/Hover' },
    disabled: NEUTRAL_DISABLED,
    ring: 'outside',
    spinner: 'Text/Neutral/On Solid',
  },
  highlight: {
    default: { bg: 'Background/Highlight/Strong', text: 'Text/Neutral/On Solid' },
    hover: { bg: 'Background/Highlight/Strong Hover' },
    disabled: NEUTRAL_DISABLED,
    ring: 'outside',
    spinner: 'Text/Neutral/On Solid',
  },
};
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

for (const theme of ['light', 'dark']) {
  const { page, context } = await openStory(browser, origin, 'components-button--matrix', theme);
  const resolve = resolver(page);
  const colour = async (figma, prop = 'background-color') =>
    figma ? resolve(prop, `var(${tokenVar(figma)})`) : TRANSPARENT;
  const btn = (v, s) => page.getByRole('button', { name: `${v} ${s}`, exact: true });

  for (const [variant, spec] of Object.entries(VARIANTS)) {
    for (const [size, z] of Object.entries(SIZES)) {
      const name = `Button ${variant} ${size} (${theme})`;
      const b = btn(variant, size);
      const s = await css(b, [
        'height',
        'border-top-left-radius',
        'padding-left',
        'background-color',
        'color',
        'border-left-width',
        'border-left-color',
        'font-size',
        'font-weight',
        'font-family',
      ]);
      t.check(`${name}: height`, s.height === `${z.h}px`, `${z.h}px`, s.height);
      t.check(
        `${name}: radius`,
        s['border-top-left-radius'] === (await resolve('border-radius', `var(${z.radius})`)),
        z.radius,
        s['border-top-left-radius'],
      );
      const border = variant === 'secondary' ? 1 : 0;
      t.check(
        `${name}: side padding`,
        parseFloat(s['padding-left']) + border ===
          parseFloat(await resolve('width', `calc(var(--spacing) * ${z.pad})`)) ||
          parseFloat(s['padding-left']) ===
            parseFloat(await resolve('width', `calc(var(--spacing) * ${z.pad})`)),
        z.pad,
        s['padding-left'],
      );
      t.check(
        `${name}: fill`,
        s['background-color'] === (await colour(spec.default.bg)),
        spec.default.bg,
        s['background-color'],
      );
      t.check(
        `${name}: label colour`,
        s.color === (await colour(spec.default.text, 'color')),
        spec.default.text,
        s.color,
      );
      t.check(
        `${name}: border`,
        border
          ? s['border-left-color'] === (await colour(spec.default.border, 'border-left-color')) &&
              s['border-left-width'] === '1px'
          : s['border-left-width'] === '0px',
        spec.default.border ?? 'none',
        [s['border-left-width'], s['border-left-color']],
      );
      t.check(
        `${name}: type`,
        s['font-size'] === `${z.font}px` &&
          s['font-weight'] === `${z.weight}` &&
          s['font-family'].startsWith('Aileron'),
        `${z.font}px ${z.weight} Aileron`,
        [s['font-size'], s['font-weight'], s['font-family']],
      );
      const touch = await css(b, ['height', 'width'], '::before');
      t.check(
        `${name}: touch target`,
        size === 'md'
          ? touch.height === '48px'
          : touch.height === 'auto' || touch.height === '0px' || touch.height === '',
        size === 'md' ? '48px' : 'none',
        touch,
      );
    }
    // hover and pressed share one look; the ring depends on the fill (md only)
    const b = btn(variant, 'md');
    await b.hover();
    t.check(
      `Button ${variant} hover (${theme})`,
      (await css(b, ['background-color']))['background-color'] === (await colour(spec.hover.bg)),
      spec.hover.bg,
      await css(b, ['background-color']),
    );
    if (spec.hover.border)
      t.check(
        `Button ${variant} hover border (${theme})`,
        (await css(b, ['border-left-color']))['border-left-color'] ===
          (await colour(spec.hover.border, 'border-left-color')),
        spec.hover.border,
        await css(b, ['border-left-color']),
      );
    await page.mouse.down();
    t.check(
      `Button ${variant} pressed (${theme})`,
      (await css(b, ['background-color']))['background-color'] === (await colour(spec.hover.bg)),
      spec.hover.bg,
      await css(b, ['background-color']),
    );
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    await b.focus();
    const f = await css(b, [
      'outline-style',
      'outline-width',
      'outline-offset',
      'outline-color',
      'box-shadow',
    ]);
    const focusColour = await resolve('color', 'var(--color-border-highlight-focus)');
    t.check(
      `Button ${variant} focus ring (${theme})`,
      f['outline-style'] === 'solid' &&
        f['outline-width'] === '1px' &&
        f['outline-color'] === focusColour &&
        f['outline-offset'] === (spec.ring === 'edge' ? '-1px' : '2px') &&
        f['box-shadow'].includes(
          await resolve('color', 'var(--color-border-highlight-focus-halo)'),
        ),
      `${spec.ring} ring`,
      f,
    );
    await b.blur();
  }

  // disabled
  await context.close();
}

{
  const { page, context } = await openStory(
    browser,
    origin,
    'components-button--disabled',
    'light',
  );
  const resolve = resolver(page);
  for (const [variant, spec] of Object.entries(VARIANTS)) {
    const b = page.getByRole('button', { name: variant, exact: true });
    const s = await css(b, ['background-color', 'color', 'border-left-color', 'cursor']);
    t.check(
      `Button ${variant} disabled: fill`,
      s['background-color'] ===
        (spec.disabled.bg
          ? await resolve('background-color', `var(${tokenVar(spec.disabled.bg)})`)
          : TRANSPARENT),
      spec.disabled.bg,
      s['background-color'],
    );
    t.check(
      `Button ${variant} disabled: label`,
      s.color === (await resolve('color', `var(${tokenVar(spec.disabled.text)})`)),
      spec.disabled.text,
      s.color,
    );
    if (spec.disabled.border)
      t.check(
        `Button ${variant} disabled: border`,
        s['border-left-color'] ===
          (await resolve('border-left-color', `var(${tokenVar(spec.disabled.border)})`)),
        spec.disabled.border,
        s['border-left-color'],
      );
    t.check(`Button ${variant} disabled: not focusable`, await b.isDisabled(), true, false);
  }
  await context.close();
}

// ─── Button behaviour ───────────────────────────────────────────────────────────────────────
const counter = (id, args = '') => openStory(browser, origin, `${id}&args=${args}`, 'light');
{
  const { page, context } = await counter('components-button--press-counter');
  const b = page.getByRole('button', { name: 'Label' });
  const n = async () => Number(await page.getByLabel('Presses').textContent());
  await b.click();
  t.check('Button: click presses', (await n()) === 1, 1, await n());
  await b.focus();
  await page.keyboard.press('Enter');
  t.check('Button: Enter presses', (await n()) === 2, 2, await n());
  await page.keyboard.press('Space');
  t.check('Button: Space presses', (await n()) === 3, 3, await n());
  await context.close();
}
{
  const plain = await counter('components-button--press-counter');
  const loading = await counter('components-button--press-counter', 'isLoading:!true');
  const pb = plain.page.getByRole('button', { name: 'Label' });
  const lb = loading.page.getByRole('button', { name: 'Label' });
  t.check(
    'Button loading: keeps its width',
    (await pb.boundingBox()).width === (await lb.boundingBox()).width,
    (await pb.boundingBox()).width,
    (await lb.boundingBox()).width,
  );
  t.check(
    'Button loading: aria-busy',
    (await lb.getAttribute('aria-busy')) === 'true',
    'true',
    await lb.getAttribute('aria-busy'),
  );
  t.check(
    'Button loading: content hidden',
    (await css(lb.locator('> span').first(), ['opacity'])).opacity === '0',
    '0',
    await css(lb.locator('> span').first(), ['opacity']),
  );
  const spin = lb.locator('svg');
  t.check(
    'Button loading: spinner is aria-hidden and turning',
    (await spin.getAttribute('aria-hidden')) === 'true' &&
      (await css(spin, ['animation-name']))['animation-name'] === 'spin',
    'spin',
    await css(spin, ['animation-name']),
  );
  await lb.click({ force: true });
  t.check(
    'Button loading: presses ignored',
    (await loading.page.getByLabel('Presses').textContent()) === '0',
    '0',
    await loading.page.getByLabel('Presses').textContent(),
  );
  t.check(
    'Button loading: still focusable',
    await lb.evaluate((el) => (el.focus(), document.activeElement === el)),
    true,
    false,
  );
  await plain.context.close();
  await loading.context.close();
  const dis = await counter('components-button--press-counter', 'isDisabled:!true');
  await dis.page.getByRole('button', { name: 'Label' }).click({ force: true });
  t.check(
    'Button disabled: presses ignored',
    (await dis.page.getByLabel('Presses').textContent()) === '0',
    '0',
    await dis.page.getByLabel('Presses').textContent(),
  );
  await dis.context.close();
}
// Spinner colour per variant (Loading story)
{
  const { page, context } = await openStory(browser, origin, 'components-button--loading', 'light');
  const resolve = resolver(page);
  for (const [variant, spec] of Object.entries(VARIANTS)) {
    const svg = page.getByRole('button', { name: variant, exact: true }).locator('svg');
    const c = (await css(svg, ['color']))['color'];
    t.check(
      `Button ${variant} loading: spinner colour`,
      c === (await resolve('color', `var(${tokenVar(spec.spinner)})`)),
      spec.spinner,
      c,
    );
  }
  await context.close();
}
// Icons: 16 before in sm, 20 otherwise; 16 after
{
  const { page, context } = await openStory(
    browser,
    origin,
    'components-button--with-icons',
    'light',
  );
  const sizes = async (name) =>
    page
      .getByRole('button', { name })
      .locator('svg')
      .evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).width)));
  t.check(
    'Button icons: md before 20',
    JSON.stringify(await sizes('Add')) === '[20]',
    [20],
    await sizes('Add'),
  );
  t.check(
    'Button icons: after 16',
    JSON.stringify(await sizes('Next')) === '[16]',
    [16],
    await sizes('Next'),
  );
  t.check(
    'Button icons: sm before 16',
    JSON.stringify(await sizes('Small')) === '[16]',
    [16],
    await sizes('Small'),
  );
  t.check(
    'Button icons: aria-hidden',
    (await page.locator('button svg:not([aria-hidden="true"])').count()) === 0,
    0,
    await page.locator('button svg:not([aria-hidden="true"])').count(),
  );
  await context.close();
}

// ─── Spinner ────────────────────────────────────────────────────────────────────────────────
{
  const { page, context } = await openStory(browser, origin, 'components-spinner--sizes', 'light');
  const w = await page
    .locator('#storybook-root svg')
    .evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).width)));
  t.check('Spinner: sizes 16, 20, 24', JSON.stringify(w) === '[16,20,24]', [16, 20, 24], w);
  t.check(
    'Spinner: aria-hidden',
    (await page.locator('#storybook-root svg:not([aria-hidden="true"])').count()) === 0,
    0,
    0,
  );
  await context.close();
}

// ─── Divider ────────────────────────────────────────────────────────────────────────────────
{
  const { page, context } = await openStory(browser, origin, 'components-divider--sizes', 'light');
  const resolve = resolver(page);
  const seps = page.getByRole('separator');
  t.check('Divider: three separators', (await seps.count()) === 3, 3, await seps.count());
  const widths = ['1px', '2px', '4px'];
  for (let i = 0; i < 3; i++) {
    const box = await css(seps.nth(i), ['height']);
    const line = await css(
      seps.nth(i),
      ['border-top-width', 'border-top-color', 'border-top-left-radius'],
      '::before',
    );
    t.check(`Divider ${widths[i]}: box is 4px`, box.height === '4px', '4px', box.height);
    t.check(
      `Divider ${widths[i]}: line width`,
      line['border-top-width'] === widths[i],
      widths[i],
      line['border-top-width'],
    );
    t.check(
      `Divider ${widths[i]}: colour`,
      line['border-top-color'] === (await resolve('color', 'var(--color-border-neutral-subtle)')),
      'Border/Neutral/Subtle',
      line['border-top-color'],
    );
    t.check(
      `Divider ${widths[i]}: rounded ends`,
      parseFloat(line['border-top-left-radius']) >= 100,
      'radius-full',
      line['border-top-left-radius'],
    );
  }
  await context.close();
}
{
  const { page, context } = await openStory(
    browser,
    origin,
    'components-divider--vertical',
    'light',
  );
  const sep = page.getByRole('separator');
  t.check(
    'Divider vertical: aria-orientation',
    (await sep.getAttribute('aria-orientation')) === 'vertical',
    'vertical',
    await sep.getAttribute('aria-orientation'),
  );
  const b = await sep.boundingBox();
  t.check(
    'Divider vertical: 4px wide, fills the height',
    b.width === 4 && b.height === 40,
    [4, 40],
    b,
  );
  await context.close();
}
{
  const { page, context } = await openStory(
    browser,
    origin,
    'components-divider--decorative',
    'light',
  );
  t.check(
    'Divider decorative: not a separator',
    (await page.getByRole('separator').count()) === 0,
    0,
    await page.getByRole('separator').count(),
  );
  await context.close();
}

await close();
t.finish();
