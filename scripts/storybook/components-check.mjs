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
    const svg = page.getByRole('button', { name: variant, exact: true }).locator('svg').last();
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

// ─── IconButton, against the Figma IconButton page (node 2028:3158) ─────────────────────────
const IB_SIZES = {
  sm: { box: 32, radius: '--radius-sm', icon: 16 },
  md: { box: 40, radius: '--radius-md', icon: 20 },
  lg: { box: 48, radius: '--radius-lg', icon: 24 },
};
const IB_DISABLED = { bg: 'Background/Neutral/Disabled', icon: 'Icon/Neutral/Disabled' };
const IB_VARIANTS = {
  primary: {
    default: { bg: 'Background/Neutral/Strong', icon: 'Icon/Neutral/Inverse' },
    hover: { bg: 'Background/Neutral/Strong Hover' },
    disabled: IB_DISABLED,
    ring: 'outside',
    spinner: 'Icon/Neutral/Inverse',
  },
  subtle: {
    default: { bg: 'Background/Neutral/Subtle', icon: 'Icon/Neutral/Default' },
    hover: { bg: 'Background/Neutral/Subtle Hover' },
    disabled: IB_DISABLED,
    ring: 'edge',
    spinner: 'Icon/Highlight/Default',
  },
  secondary: {
    default: {
      bg: 'Background/Neutral/Base',
      icon: 'Icon/Neutral/Default',
      border: 'Border/Neutral/Default',
    },
    hover: { bg: 'Background/Neutral/Base Hover', border: 'Border/Neutral/Hover' },
    disabled: {
      bg: 'Background/Neutral/Base',
      icon: 'Icon/Neutral/Disabled',
      border: 'Border/Neutral/Disabled',
    },
    ring: 'edge',
    spinner: 'Icon/Highlight/Default',
  },
  tertiary: {
    default: { bg: null, icon: 'Icon/Neutral/Default' },
    hover: { bg: 'Background/Neutral/Base Hover' },
    disabled: { bg: null, icon: 'Icon/Neutral/Disabled' },
    ring: 'edge',
    spinner: 'Icon/Highlight/Default',
  },
  danger: {
    default: { bg: 'Background/Danger/Default', icon: 'Icon/Neutral/On Solid' },
    hover: { bg: 'Background/Danger/Hover' },
    disabled: IB_DISABLED,
    ring: 'outside',
    spinner: 'Icon/Neutral/On Solid',
  },
  highlight: {
    default: { bg: 'Background/Highlight/Strong', icon: 'Icon/Neutral/On Solid' },
    hover: { bg: 'Background/Highlight/Strong Hover' },
    disabled: IB_DISABLED,
    ring: 'outside',
    spinner: 'Icon/Neutral/On Solid',
  },
};
// subtle, secondary and tertiary can be selected: all three look the same
const IB_SELECTED = {
  default: { bg: 'Background/Neutral/Strong', icon: 'Icon/Neutral/Inverse' },
  hover: { bg: 'Background/Neutral/Strong Hover' },
  disabled: { bg: 'Background/Neutral/Selected', icon: 'Icon/Neutral/Disabled' },
  spinner: 'Icon/Neutral/Inverse',
};

for (const theme of ['light', 'dark']) {
  const { page, context } = await openStory(
    browser,
    origin,
    'components-iconbutton--matrix',
    theme,
  );
  const resolve = resolver(page);
  const colour = async (figma, prop = 'background-color') =>
    figma ? resolve(prop, `var(${tokenVar(figma)})`) : TRANSPARENT;
  const btn = (v, z) => page.getByRole('button', { name: `${v} ${z}`, exact: true });
  for (const [variant, spec] of Object.entries(IB_VARIANTS)) {
    for (const [size, z] of Object.entries(IB_SIZES)) {
      const name = `IconButton ${variant} ${size} (${theme})`;
      const b = btn(variant, size);
      const s = await css(b, [
        'width',
        'height',
        'border-top-left-radius',
        'background-color',
        'color',
        'border-left-width',
        'border-left-color',
      ]);
      t.check(
        `${name}: size`,
        s.width === `${z.box}px` && s.height === `${z.box}px`,
        `${z.box}px`,
        [s.width, s.height],
      );
      t.check(
        `${name}: radius`,
        s['border-top-left-radius'] === (await resolve('border-radius', `var(${z.radius})`)),
        z.radius,
        s['border-top-left-radius'],
      );
      t.check(
        `${name}: fill`,
        s['background-color'] === (await colour(spec.default.bg)),
        spec.default.bg,
        s['background-color'],
      );
      t.check(
        `${name}: icon colour`,
        s.color === (await colour(spec.default.icon, 'color')),
        spec.default.icon,
        s.color,
      );
      t.check(
        `${name}: border`,
        spec.default.border
          ? s['border-left-color'] === (await colour(spec.default.border, 'border-left-color')) &&
              s['border-left-width'] === '1px'
          : s['border-left-width'] === '0px',
        spec.default.border ?? 'none',
        [s['border-left-width'], s['border-left-color']],
      );
      const svg = await b.locator('svg').evaluate((e) => parseFloat(getComputedStyle(e).width));
      t.check(`${name}: icon size`, svg === z.icon, z.icon, svg);
      const touch = await css(b, ['height'], '::before');
      t.check(
        `${name}: touch target`,
        size === 'md' ? touch.height === '48px' : ['auto', '0px', ''].includes(touch.height),
        size === 'md' ? '48px' : 'none',
        touch,
      );
    }
    const b = btn(variant, 'md');
    await b.hover();
    t.check(
      `IconButton ${variant} hover (${theme})`,
      (await css(b, ['background-color']))['background-color'] === (await colour(spec.hover.bg)),
      spec.hover.bg,
      await css(b, ['background-color']),
    );
    if (spec.hover.border)
      t.check(
        `IconButton ${variant} hover border (${theme})`,
        (await css(b, ['border-left-color']))['border-left-color'] ===
          (await colour(spec.hover.border, 'border-left-color')),
        spec.hover.border,
        await css(b, ['border-left-color']),
      );
    await page.mouse.down();
    t.check(
      `IconButton ${variant} pressed (${theme})`,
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
    t.check(
      `IconButton ${variant} focus ring (${theme})`,
      f['outline-style'] === 'solid' &&
        f['outline-width'] === '1px' &&
        f['outline-color'] === (await resolve('color', 'var(--color-border-highlight-focus)')) &&
        f['outline-offset'] === (spec.ring === 'edge' ? '-1px' : '2px') &&
        f['box-shadow'].includes(
          await resolve('color', 'var(--color-border-highlight-focus-halo)'),
        ),
      `${spec.ring} ring`,
      f,
    );
    await b.blur();
  }
  await context.close();
}
{
  // shape circle: fully round at every size
  const { page, context } = await openStory(
    browser,
    origin,
    'components-iconbutton--circle',
    'light',
  );
  const resolve = resolver(page);
  const full = await resolve('border-radius', 'var(--radius-full)');
  for (const size of Object.keys(IB_SIZES)) {
    const s = await css(page.getByRole('button', { name: `${size} circle`, exact: true }), [
      'border-top-left-radius',
      'width',
    ]);
    t.check(
      `IconButton circle ${size}: radius-full`,
      s['border-top-left-radius'] === full,
      full,
      s,
    );
  }
  await context.close();
}
{
  // selected and disabled, per variant
  const light = await openStory(browser, origin, 'components-iconbutton--selected', 'light');
  const resolve = resolver(light.page);
  const colour = (figma, prop = 'background-color') => resolve(prop, `var(${tokenVar(figma)})`);
  for (const variant of ['subtle', 'secondary', 'tertiary']) {
    const on = light.page.getByRole('button', { name: `${variant} selected`, exact: true });
    const off = light.page.getByRole('button', { name: `${variant} not selected`, exact: true });
    const s = await css(on, ['background-color', 'color', 'border-left-width']);
    t.check(
      `IconButton ${variant} selected: strong fill, inverse icon, no border`,
      s['background-color'] === (await colour(IB_SELECTED.default.bg)) &&
        s.color === (await colour(IB_SELECTED.default.icon, 'color')) &&
        s['border-left-width'] === '0px',
      IB_SELECTED.default,
      s,
    );
    t.check(
      `IconButton ${variant}: aria-pressed`,
      (await on.getAttribute('aria-pressed')) === 'true' &&
        (await off.getAttribute('aria-pressed')) === 'false',
      'true / false',
      [await on.getAttribute('aria-pressed'), await off.getAttribute('aria-pressed')],
    );
    await on.hover();
    t.check(
      `IconButton ${variant} selected hover`,
      (await css(on, ['background-color']))['background-color'] ===
        (await colour(IB_SELECTED.hover.bg)),
      IB_SELECTED.hover.bg,
      await css(on, ['background-color']),
    );
    await light.page.mouse.move(0, 0);
    await light.page.keyboard.press('Tab');
    await on.focus();
    const f = await css(on, ['outline-offset']);
    t.check(
      `IconButton ${variant} selected: focus ring 2px outside`,
      f['outline-offset'] === '2px',
      '2px',
      f,
    );
    await on.blur();
  }
  await light.context.close();
  const dis = await openStory(browser, origin, 'components-iconbutton--disabled', 'light');
  const rd = resolver(dis.page);
  for (const variant of ['subtle', 'secondary', 'tertiary']) {
    const b = dis.page.getByRole('button', { name: `${variant} selected`, exact: true });
    const s = await css(b, ['background-color', 'color']);
    t.check(
      `IconButton ${variant} selected disabled`,
      s['background-color'] ===
        (await rd('background-color', `var(${tokenVar(IB_SELECTED.disabled.bg)})`)) &&
        s.color === (await rd('color', `var(${tokenVar(IB_SELECTED.disabled.icon)})`)),
      IB_SELECTED.disabled,
      s,
    );
  }
  for (const [variant, spec] of Object.entries(IB_VARIANTS)) {
    const b = dis.page.getByRole('button', { name: variant, exact: true });
    const s = await css(b, ['background-color', 'color', 'border-left-color']);
    t.check(
      `IconButton ${variant} disabled: fill and icon`,
      s['background-color'] ===
        (spec.disabled.bg
          ? await rd('background-color', `var(${tokenVar(spec.disabled.bg)})`)
          : TRANSPARENT) && s.color === (await rd('color', `var(${tokenVar(spec.disabled.icon)})`)),
      spec.disabled,
      s,
    );
    if (spec.disabled.border)
      t.check(
        `IconButton ${variant} disabled: border`,
        s['border-left-color'] ===
          (await rd('border-left-color', `var(${tokenVar(spec.disabled.border)})`)),
        spec.disabled.border,
        s,
      );
    t.check(`IconButton ${variant} disabled: not focusable`, await b.isDisabled(), true, false);
  }
  await dis.context.close();
}
{
  // behaviour: press, Enter, Space; toggle; loading and disabled ignore presses
  const { page, context } = await counter('components-iconbutton--press-counter');
  const b = page.getByRole('button', { name: 'Like' });
  const n = async () => Number(await page.getByLabel('Presses').textContent());
  await b.click();
  await b.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  t.check('IconButton: click, Enter and Space press', (await n()) === 3, 3, await n());
  t.check(
    'IconButton: the label is the aria-label and the icon is hidden',
    (await b.getAttribute('aria-label')) === 'Like' &&
      (await b.locator('svg').getAttribute('aria-hidden')) === 'true',
    'Like',
    await b.getAttribute('aria-label'),
  );
  await context.close();
}
{
  const { page, context } = await counter('components-iconbutton--toggle-counter');
  const b = page.getByRole('button', { name: 'Like' });
  const changes = async () => Number(await page.getByLabel('Changes').textContent());
  await b.click();
  t.check(
    'IconButton toggle: click selects',
    (await b.getAttribute('aria-pressed')) === 'true' && (await changes()) === 1,
    'true, 1',
    [await b.getAttribute('aria-pressed'), await changes()],
  );
  await b.focus();
  await page.keyboard.press('Space');
  t.check(
    'IconButton toggle: Space deselects',
    (await b.getAttribute('aria-pressed')) === 'false' && (await changes()) === 2,
    'false, 2',
    [await b.getAttribute('aria-pressed'), await changes()],
  );
  await context.close();
  const loading = await counter('components-iconbutton--toggle-counter', 'isLoading:!true');
  const lb = loading.page.getByRole('button', { name: 'Like' });
  await lb.click({ force: true });
  t.check(
    'IconButton toggle loading: presses ignored and still unselected',
    (await loading.page.getByLabel('Changes').textContent()) === '0' &&
      (await lb.getAttribute('aria-pressed')) === 'false',
    '0, false',
    await lb.getAttribute('aria-pressed'),
  );
  await loading.context.close();
}
{
  const plain = await counter('components-iconbutton--press-counter');
  const loading = await counter('components-iconbutton--press-counter', 'isLoading:!true');
  const pb = plain.page.getByRole('button', { name: 'Like' });
  const lb = loading.page.getByRole('button', { name: 'Like' });
  const pbox = await pb.boundingBox();
  const lbox = await lb.boundingBox();
  t.check(
    'IconButton loading: keeps its size',
    pbox.width === lbox.width && pbox.height === lbox.height,
    [pbox.width, pbox.height],
    [lbox.width, lbox.height],
  );
  t.check(
    'IconButton loading: aria-busy, icon hidden, spinner hidden from screen readers and turning',
    (await lb.getAttribute('aria-busy')) === 'true' &&
      (await css(lb.locator('> span').first(), ['opacity'])).opacity === '0' &&
      (await lb.locator('svg').nth(1).getAttribute('aria-hidden')) === 'true' &&
      (await css(lb.locator('svg').nth(1), ['animation-name']))['animation-name'] === 'spin',
    true,
    await lb.getAttribute('aria-busy'),
  );
  await lb.click({ force: true });
  t.check(
    'IconButton loading: presses ignored, still focusable',
    (await loading.page.getByLabel('Presses').textContent()) === '0' &&
      (await lb.evaluate((el) => (el.focus(), document.activeElement === el))),
    true,
    false,
  );
  await plain.context.close();
  await loading.context.close();
  const dis = await counter('components-iconbutton--press-counter', 'isDisabled:!true');
  await dis.page.getByRole('button', { name: 'Like' }).click({ force: true });
  t.check(
    'IconButton disabled: presses ignored',
    (await dis.page.getByLabel('Presses').textContent()) === '0',
    '0',
    await dis.page.getByLabel('Presses').textContent(),
  );
  await dis.context.close();
}
{
  // Spinner colour and size on the Loading story
  const { page, context } = await openStory(
    browser,
    origin,
    'components-iconbutton--loading',
    'light',
  );
  const resolve = resolver(page);
  for (const [variant, spec] of Object.entries(IB_VARIANTS)) {
    const svg = page.getByRole('button', { name: variant, exact: true }).locator('svg').last();
    const c = (await css(svg, ['color']))['color'];
    t.check(
      `IconButton ${variant} loading: spinner colour`,
      c === (await resolve('color', `var(${tokenVar(spec.spinner)})`)),
      spec.spinner,
      c,
    );
  }
  for (const variant of ['subtle', 'secondary', 'tertiary']) {
    const svg = page
      .getByRole('button', { name: `${variant} selected`, exact: true })
      .locator('svg')
      .last();
    const c = (await css(svg, ['color']))['color'];
    t.check(
      `IconButton ${variant} selected loading: spinner follows the icon`,
      c === (await resolve('color', `var(${tokenVar(IB_SELECTED.spinner)})`)),
      IB_SELECTED.spinner,
      c,
    );
  }
  await context.close();
}

// ─── CloseButton, against the Figma CloseButton page (node 2129:17758) ──────────────────────
for (const theme of ['light', 'dark']) {
  const { page, context } = await openStory(
    browser,
    origin,
    'components-closebutton--sizes',
    theme,
  );
  const resolve = resolver(page);
  const colour = (figma, prop = 'color') => resolve(prop, `var(${tokenVar(figma)})`);
  for (const [size, z] of Object.entries({
    sm: { box: 24, icon: 16, name: 'Clear' },
    md: { box: 32, icon: 20, name: 'Close' },
  })) {
    const b = page.getByRole('button', { name: z.name, exact: true });
    const s = await css(b, [
      'width',
      'height',
      'border-top-left-radius',
      'background-color',
      'color',
    ]);
    const name = `CloseButton ${size} (${theme})`;
    t.check(
      `${name}: size, round, no fill, subtle icon`,
      s.width === `${z.box}px` &&
        s.height === `${z.box}px` &&
        s['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-full)')) &&
        s['background-color'] === TRANSPARENT &&
        s.color === (await colour('Icon/Neutral/Subtle')),
      z,
      s,
    );
    const icon = await b.locator('svg').evaluate((e) => parseFloat(getComputedStyle(e).width));
    t.check(`${name}: icon size`, icon === z.icon, z.icon, icon);
    await b.hover();
    const h = await css(b, ['background-color', 'color']);
    t.check(
      `${name}: hover circle and icon`,
      h['background-color'] ===
        (await colour('Background/Neutral/Subtle Hover', 'background-color')) &&
        h.color === (await colour('Icon/Neutral/Hover')),
      'Subtle Hover / Icon Hover',
      h,
    );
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
    t.check(
      `${name}: focus ring on the edge`,
      f['outline-style'] === 'solid' &&
        f['outline-width'] === '1px' &&
        f['outline-offset'] === '-1px' &&
        f['outline-color'] === (await colour('Border/Highlight/Focus')) &&
        f['box-shadow'].includes(await colour('Border/Highlight/Focus Halo')),
      'edge ring',
      f,
    );
    await b.blur();
    t.check(
      `${name}: no touch-target growth (24px meets WCAG 2.5.8)`,
      ['auto', '0px', ''].includes((await css(b, ['height'], '::before')).height),
      'none',
      await css(b, ['height'], '::before'),
    );
  }
  await context.close();
}
{
  const { page, context } = await openStory(
    browser,
    origin,
    'components-closebutton--disabled',
    'light',
  );
  const resolve = resolver(page);
  for (const name of ['Clear', 'Close']) {
    const b = page.getByRole('button', { name, exact: true });
    const s = await css(b, ['color', 'background-color']);
    t.check(
      `CloseButton ${name} disabled: icon colour, no fill, not focusable`,
      s.color === (await resolve('color', 'var(--color-icon-neutral-disabled)')) &&
        s['background-color'] === TRANSPARENT &&
        (await b.isDisabled()),
      'Icon/Neutral/Disabled',
      s,
    );
  }
  await context.close();
}
{
  const { page, context } = await counter('components-closebutton--press-counter');
  const b = page.getByRole('button', { name: 'Close' });
  const n = async () => Number(await page.getByLabel('Presses').textContent());
  await b.click();
  await b.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  t.check('CloseButton: click, Enter and Space press', (await n()) === 3, 3, await n());
  t.check(
    'CloseButton: type=button, labelled, icon hidden',
    (await b.getAttribute('type')) === 'button' &&
      (await b.locator('svg').getAttribute('aria-hidden')) === 'true',
    'button',
    await b.getAttribute('type'),
  );
  await context.close();
}

// ─── Logo, against the Foundations Logo component (node 689:678) ────────────────────────────
const LOGO = {
  md: { box: 24, radius: '--radius-xs' },
  lg: { box: 32, radius: '--radius-xs' },
  xl: { box: 40, radius: '--radius-sm' },
  '2xl': { box: 48, radius: '--radius-sm' },
  '4xl': { box: 64, radius: '--radius-md' },
};
for (const theme of ['light', 'dark']) {
  const { page, context } = await openStory(browser, origin, 'components-logo--sizes', theme);
  const resolve = resolver(page);
  for (const [size, z] of Object.entries(LOGO)) {
    const name = `Logo ${size} (${theme})`;
    const el = page.getByRole('img', { name: `Logo ${size}`, exact: true });
    const s = await css(el, [
      'width',
      'height',
      'border-top-left-radius',
      'background-color',
      'color',
    ]);
    t.check(`${name}: size`, s.width === `${z.box}px` && s.height === `${z.box}px`, z.box, [
      s.width,
      s.height,
    ]);
    t.check(
      `${name}: radius`,
      s['border-top-left-radius'] === (await resolve('border-radius', `var(${z.radius})`)),
      z.radius,
      s['border-top-left-radius'],
    );
    t.check(
      `${name}: tile is Background/Neutral/Strong`,
      s['background-color'] ===
        (await resolve('background-color', `var(${tokenVar('Background/Neutral/Strong')})`)),
      'Background/Neutral/Strong',
      s['background-color'],
    );
    t.check(
      `${name}: mark is Icon/Neutral/Inverse`,
      s.color === (await resolve('color', `var(${tokenVar('Icon/Neutral/Inverse')})`)),
      'Icon/Neutral/Inverse',
      s.color,
    );
    const mark = await el.locator('svg').evaluate((e) => ({
      w: e.getBoundingClientRect().width,
      fill: getComputedStyle(e.querySelector('path')).fill,
      paths: e.querySelectorAll('path').length,
    }));
    t.check(
      `${name}: the mark fills the tile and uses the text colour`,
      mark.w === z.box && mark.paths === 3 && mark.fill === s.color,
      { w: z.box, paths: 3, fill: s.color },
      mark,
    );
  }
  await context.close();
}
{
  const { page, context } = await openStory(browser, origin, 'components-logo--in-a-link', 'light');
  const link = page.getByRole('link', { name: 'Home', exact: true });
  t.check(
    'Logo in a link: hidden from screen readers, the link names it',
    (await link.count()) === 1 &&
      (await link.locator('span').first().getAttribute('aria-hidden')) === 'true' &&
      (await link.locator('[role=img]').count()) === 0,
    'aria-hidden',
    await link.innerHTML(),
  );
  await link.focus();
  await page.keyboard.press('Tab');
  await link.focus();
  const f = await css(link, ['outline-style', 'outline-offset']);
  t.check('Logo in a link: focus ring on the link', f['outline-style'] === 'solid', 'solid', f);
  await context.close();
}

// ─── NavBarItem, against the Figma NavBarItem set (node 2199:3118) ──────────────────────────
const NAV = {
  sm: { h: 32, radius: '--radius-sm', px: 12, gap: 4 },
  md: { h: 40, radius: '--radius-md', px: 16, gap: 8 },
};
for (const theme of ['light', 'dark']) {
  const { page, context } = await openStory(
    browser,
    origin,
    'components-navbaritem--matrix',
    theme,
  );
  const resolve = resolver(page);
  const bg = (f) => resolve('background-color', `var(${tokenVar(f)})`);
  const fg = (f) => resolve('color', `var(${tokenVar(f)})`);
  const px = (n) => resolve('padding-left', `calc(var(--spacing) * ${n / 4})`);
  for (const [size, z] of Object.entries(NAV)) {
    const rest = page.getByRole('link', { name: `${size} rest`, exact: true });
    const sel = page.getByRole('link', { name: `${size} selected`, exact: true });
    const menu = page.getByRole('button', { name: `${size} menu`, exact: true });
    const props = [
      'height',
      'padding-left',
      'padding-right',
      'border-top-left-radius',
      'background-color',
      'color',
      'font-size',
      'font-weight',
      'line-height',
    ];
    const name = `NavBarItem ${size} (${theme})`;
    const r = await css(rest, props);
    t.check(
      `${name}: height, padding, radius`,
      r.height === `${z.h}px` &&
        r['padding-left'] === (await px(z.px)) &&
        r['padding-right'] === (await px(z.px)) &&
        r['border-top-left-radius'] === (await resolve('border-radius', `var(${z.radius})`)),
      z,
      r,
    );
    t.check(
      `${name}: label 14/20 semibold`,
      r['font-size'] === '14px' && r['line-height'] === '20px' && r['font-weight'] === '600',
      '14/20 600',
      [r['font-size'], r['line-height'], r['font-weight']],
    );
    t.check(
      `${name}: rest has no fill, Text/Neutral/Subtle`,
      r['background-color'] === 'rgba(0, 0, 0, 0)' && r.color === (await fg('Text/Neutral/Subtle')),
      'Text/Neutral/Subtle',
      r,
    );
    const widthRest = (await rest.boundingBox()).width;
    await rest.hover();
    const h = await css(rest, ['background-color', 'color', 'font-weight']);
    t.check(
      `${name}: hover is Background/Highlight/Subtlest Hover`,
      h['background-color'] === (await bg('Background/Highlight/Subtlest Hover')) &&
        h.color === (await fg('Text/Neutral/Subtle')),
      'Subtlest Hover',
      h,
    );
    t.check(
      `${name}: hover does not change the width`,
      (await rest.boundingBox()).width === widthRest,
      widthRest,
      (await rest.boundingBox()).width,
    );
    await page.mouse.move(0, 0);
    const s = await css(sel, ['background-color', 'color', 'font-weight']);
    t.check(
      `${name}: selected fill, label and aria-current`,
      s['background-color'] === (await bg('Background/Highlight/Selected')) &&
        s.color === (await fg('Text/Neutral/Default')) &&
        s['font-weight'] === '600' &&
        (await sel.getAttribute('aria-current')) === 'page' &&
        (await rest.getAttribute('aria-current')) === null,
      'Selected',
      [s, await sel.getAttribute('aria-current')],
    );
    await sel.hover();
    t.check(
      `${name}: selected keeps its fill on hover`,
      (await css(sel, ['background-color']))['background-color'] ===
        (await bg('Background/Highlight/Selected')),
      'Selected',
      await css(sel, ['background-color']),
    );
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    await rest.focus();
    const f = await css(rest, [
      'outline-style',
      'outline-width',
      'outline-offset',
      'outline-color',
      'box-shadow',
    ]);
    t.check(
      `${name}: focus ring on the edge`,
      f['outline-style'] === 'solid' &&
        f['outline-width'] === '1px' &&
        f['outline-offset'] === '-1px' &&
        f['outline-color'] === (await resolve('color', 'var(--color-border-highlight-focus)')) &&
        f['box-shadow'].includes(
          await resolve('color', 'var(--color-border-highlight-focus-halo)'),
        ),
      'edge ring',
      f,
    );
    await rest.blur();
    const m = await css(menu, ['height', 'column-gap', 'color']);
    const chevron = await menu.locator('svg').evaluate((e) => ({
      w: parseFloat(getComputedStyle(e).width),
      hidden: e.getAttribute('aria-hidden'),
      color: getComputedStyle(e).color,
    }));
    t.check(
      `${name}: menu item is a button with a 16px Icon/Neutral/Subtle chevron and the right gap`,
      m.height === `${z.h}px` &&
        m['column-gap'] ===
          (await resolve('padding-left', `calc(var(--spacing) * ${z.gap / 4})`)) &&
        chevron.w === 16 &&
        chevron.hidden === 'true' &&
        chevron.color === (await fg('Icon/Neutral/Subtle')),
      { gap: z.gap, chevron: 16 },
      [m, chevron],
    );
    t.check(
      `${name}: a link has no chevron`,
      (await rest.locator('svg').count()) === 0,
      0,
      await rest.locator('svg').count(),
    );
    const ms = page.getByRole('button', { name: `${size} menu selected`, exact: true });
    t.check(
      `${name}: selected menu item`,
      (await css(ms, ['background-color']))['background-color'] ===
        (await bg('Background/Highlight/Selected')) &&
        (await ms.getAttribute('aria-current')) === 'page',
      'Selected',
      await css(ms, ['background-color']),
    );
  }
  await context.close();
}
{
  // behaviour: click, Enter, current page switches in a nav
  const { page, context } = await counter('components-navbaritem--press-counter');
  const link = page.getByRole('link', { name: 'Projects' });
  const n = async () => Number(await page.getByLabel('Presses').textContent());
  await link.click();
  await link.focus();
  await page.keyboard.press('Enter');
  t.check('NavBarItem: click and Enter press the link', (await n()) === 2, 2, await n());
  await context.close();
}
{
  const { page, context } = await openStory(
    browser,
    origin,
    'components-navbaritem--in-a-nav-bar',
    'light',
  );
  const nav = page.getByRole('navigation', { name: 'Main' });
  const items = nav.getByRole('link');
  t.check(
    'NavBarItem in a nav: Work is current',
    (await items.nth(0).getAttribute('aria-current')) === 'page' &&
      (await nav.locator('[aria-current]').count()) === 1,
    'Work',
    await nav.locator('[aria-current]').count(),
  );
  await items.nth(2).click();
  t.check(
    'NavBarItem in a nav: pressing another item moves aria-current',
    (await items.nth(2).getAttribute('aria-current')) === 'page' &&
      (await nav.locator('[aria-current]').count()) === 1,
    'Writing',
    await nav.locator('[aria-current]').count(),
  );
  const gaps = await items.evaluateAll((els) =>
    els
      .slice(1)
      .map((e, i) => e.getBoundingClientRect().left - els[i].getBoundingClientRect().right),
  );
  t.check(
    'NavBarItem in a nav: 8px (space-2) between items',
    gaps.every((g) => Math.abs(g - 8) < 0.5),
    8,
    gaps,
  );
  await page.keyboard.press('Tab');
  await items.nth(0).focus();
  await page.keyboard.press('Tab');
  t.check(
    'NavBarItem in a nav: Tab moves from item to item',
    await items.nth(1).evaluate((e) => e === document.activeElement),
    true,
    false,
  );
  await context.close();
}

{
  // The Playground's iconAfter control picks the element: off is a link, on is the menu button.
  const off = await counter('components-navbaritem--playground');
  const on = await counter('components-navbaritem--playground', 'iconAfter:!true');
  t.check(
    'NavBarItem Playground: iconAfter off is a link with an href and no chevron',
    (await off.page.getByRole('link', { name: 'Projects' }).getAttribute('href')) === '#projects' &&
      (await off.page.getByRole('link', { name: 'Projects' }).locator('svg').count()) === 0,
    'link',
    await off.page.locator('#storybook-root').innerHTML(),
  );
  const btn = on.page.getByRole('button', { name: 'Projects' });
  t.check(
    'NavBarItem Playground: iconAfter on is a button with a chevron and no href',
    (await on.page.getByRole('link').count()) === 0 &&
      (await btn.locator('svg').count()) === 1 &&
      (await btn.getAttribute('href')) === null,
    'button',
    await on.page.locator('#storybook-root').innerHTML(),
  );
  await off.context.close();
  await on.context.close();
}

// ─── Controls: every control in a Playground changes what is drawn ──────────────────────────
// Storybook's Controls panel is how the owner tries each Figma property. A control that does
// nothing (or that is switched off) is a bug in the story, so this walks every one of them.
{
  // Props with no control on purpose: uncontrolled starting state and change callbacks.
  const NO_CONTROL = new Set(['defaultSelected', 'onChange']);
  const firstOf = new Map();
  for (const s of componentStories) if (!firstOf.has(s.title)) firstOf.set(s.title, s.id);
  for (const [title, id] of firstOf) {
    const base = await openStory(browser, origin, id, 'light');
    const info = await base.page.evaluate(() => {
      const st = window.__STORYBOOK_PREVIEW__.currentRender.story;
      return {
        args: Object.fromEntries(
          Object.entries(st.initialArgs).map(([k, v]) => [
            k,
            typeof v === 'function' || (v && typeof v === 'object') ? '[component]' : v,
          ]),
        ),
        at: Object.fromEntries(
          Object.entries(st.argTypes).map(([k, v]) => [
            k,
            {
              control: v.control ? (v.control.type ?? v.control) : null,
              disabled: v.control?.disable === true,
              hidden: v.table?.disable === true,
              options: v.options ?? null,
              action: !!v.action,
            },
          ]),
        ),
      };
    });
    const html0 = await base.page.locator('#storybook-root').innerHTML();
    await base.context.close();
    for (const [prop, a] of Object.entries(info.at)) {
      if (a.action || a.hidden) continue;
      if (a.disabled || !a.control) {
        t.check(
          `${title} controls: ${prop} has a control`,
          NO_CONTROL.has(prop),
          'a control',
          'switched off',
        );
        continue;
      }
      const cur = info.args[prop];
      const values =
        a.control === 'boolean'
          ? [!cur]
          : a.options
            ? a.options.filter((o) => o !== cur && o !== '[component]')
            : ['Changed'];
      for (const val of values) {
        const enc = typeof val === 'boolean' ? `!${val}` : String(val).replace(/ /g, '+');
        const p = await openStory(browser, origin, `${id}&args=${prop}:${enc}`, 'light');
        const html = await p.page.locator('#storybook-root').innerHTML();
        // The icon pick starts on Heart: choosing Heart again draws the same thing.
        const same = html === html0;
        t.check(
          `${title} controls: ${prop}=${val} changes the story`,
          !same && p.problems.length === 0,
          'a change',
          same ? 'no change' : p.problems,
        );
        await p.context.close();
      }
    }
  }
  // The icon controls draw the icon they name, at the right size.
  const icon = async (id, args) => {
    const p = await openStory(browser, origin, `${id}&args=${args}`, 'light');
    const out = await p.page.locator('#storybook-root button svg').evaluateAll((els) =>
      els.map((e) =>
        e
          .getAttribute('class')
          .split(' ')
          .find((c) => c.startsWith('lucide-')),
      ),
    );
    await p.context.close();
    return out;
  };
  for (const n of ['Heart', 'Bookmark', 'Bell', 'Plus', 'Search', 'Settings']) {
    const got = await icon('components-iconbutton--playground', `icon:${n}`);
    t.check(
      `IconButton controls: icon=${n} draws ${n.toLowerCase()}`,
      got.length === 1 && got[0] === `lucide-${n.toLowerCase()}`,
      `lucide-${n.toLowerCase()}`,
      got,
    );
  }
  const both = await icon('components-button--playground', 'iconBefore:!true;iconAfter:!true');
  t.check(
    'Button controls: iconBefore and iconAfter draw an icon each',
    both.join() === 'lucide-plus,lucide-arrow-right',
    'plus, arrow-right',
    both,
  );
  const none = await icon('components-button--playground', '');
  t.check('Button controls: both icons are off by default', none.length === 0, 0, none);
}

// ─── Tag, against the Figma Tag set (node 2127:16740) ───────────────────────────────────────
// [fill, hover fill, label, x icon, ring]
// new, highlight, danger and success use the On Solid text and icon: Figma has Inverse, which
// turns near-black in Dark on these fills and fails contrast (2.7 to 3.4). Same value in Light.
const TAGS = {
  default: [
    'Background/Neutral/Base',
    'Background/Neutral/Base Hover',
    'Text/Neutral/Default',
    'Icon/Neutral/Subtle',
    'edge',
  ],
  neutral: [
    'Background/Neutral/Subtle',
    'Background/Neutral/Subtle Hover',
    'Text/Neutral/Default',
    'Icon/Neutral/Subtle',
    'outside',
  ],
  new: [
    'Background/Accent/Default',
    'Background/Accent/Hover',
    'Text/Neutral/On Solid',
    'Icon/Neutral/On Solid',
    'outside',
  ],
  highlight: [
    'Background/Highlight/Default',
    'Background/Highlight/Hover',
    'Text/Neutral/On Solid',
    'Icon/Neutral/On Solid',
    'outside',
  ],
  'highlight-subtle': [
    'Background/Highlight/Subtle',
    'Background/Highlight/Subtle Hover',
    'Text/Neutral/Default',
    'Icon/Neutral/Default',
    'outside',
  ],
  warning: [
    'Background/Warning/Default',
    'Background/Warning/Hover',
    'Text/Warning/On Solid',
    'Icon/Warning/On Solid',
    'outside',
  ],
  danger: [
    'Background/Danger/Default',
    'Background/Danger/Hover',
    'Text/Neutral/On Solid',
    'Icon/Neutral/On Solid',
    'outside',
  ],
  success: [
    'Background/Success/Default',
    'Background/Success/Hover',
    'Text/Neutral/On Solid',
    'Icon/Neutral/On Solid',
    'outside',
  ],
  beta: [
    'Background/Highlight/Strong',
    'Background/Highlight/Strong Hover',
    'Text/Neutral/On Solid',
    'Icon/Neutral/On Solid',
    'outside',
  ],
};
for (const theme of ['light', 'dark']) {
  const { page, context } = await openStory(browser, origin, 'components-tag--variants', theme);
  const resolve = resolver(page);
  const col = (f, prop = 'background-color') => resolve(prop, `var(${tokenVar(f)})`);
  const sp = (n) => resolve('padding-left', `calc(var(--spacing) * ${n})`);
  for (const [variant, [fill, hover, text, x, ring]] of Object.entries(TAGS)) {
    const name = `Tag ${variant} (${theme})`;
    const tag = page.getByRole('row', { name: variant, exact: true });
    const s = await css(tag, [
      'height',
      'border-top-left-radius',
      'padding-left',
      'padding-right',
      'column-gap',
      'background-color',
      'color',
      'border-left-width',
      'border-left-color',
      'font-size',
      'line-height',
      'font-weight',
    ]);
    t.check(
      `${name}: 24px, radius-xs, 4px padding and gap`,
      s.height === '24px' &&
        s['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-xs)')) &&
        s['padding-left'] === (await sp(1)) &&
        s['padding-right'] === (await sp(1)) &&
        s['column-gap'] === (await sp(1)),
      'size-md',
      s,
    );
    t.check(
      `${name}: label 12/16 bold`,
      s['font-size'] === '12px' && s['line-height'] === '16px' && s['font-weight'] === '700',
      '12/16 700',
      [s['font-size'], s['line-height'], s['font-weight']],
    );
    t.check(
      `${name}: fill and label colour`,
      s['background-color'] === (await col(fill)) && s.color === (await col(text, 'color')),
      [fill, text],
      s,
    );
    t.check(
      `${name}: ${variant === 'default' ? '1px Border/Neutral/Default' : 'no border'}`,
      variant === 'default'
        ? s['border-left-width'] === '1px' &&
            s['border-left-color'] === (await col('Border/Neutral/Default', 'border-left-color'))
        : s['border-left-width'] === '0px',
      variant,
      [s['border-left-width'], s['border-left-color']],
    );
    const rm = tag.getByRole('button', { name: `Remove ${variant}`, exact: true });
    const xs = await rm.locator('svg').evaluate((e) => ({
      w: parseFloat(getComputedStyle(e).width),
      c: getComputedStyle(e).color,
      hidden: e.getAttribute('aria-hidden'),
    }));
    t.check(
      `${name}: ✕ is a 16px ${x} button named "Remove ${variant}"`,
      xs.w === 16 &&
        xs.c === (await col(x, 'color')) &&
        xs.hidden === 'true' &&
        (await rm.count()) === 1,
      x,
      xs,
    );
    const rmBox = await css(rm, ['padding-left', 'height']);
    t.check(
      `${name}: ✕ frame is 20 by 16 (4px before the icon)`,
      rmBox['padding-left'] === (await sp(1)) && rmBox.height === '16px',
      '4px / 16px',
      rmBox,
    );
    await tag.hover();
    t.check(
      `${name}: hover is ${hover}`,
      (await css(tag, ['background-color']))['background-color'] === (await col(hover)),
      hover,
      await css(tag, ['background-color']),
    );
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    await tag.focus();
    const f = await css(tag, [
      'outline-style',
      'outline-width',
      'outline-offset',
      'outline-color',
      'box-shadow',
      'background-color',
    ]);
    t.check(
      `${name}: focus ring ${ring}, Hover fill`,
      f['outline-style'] === 'solid' &&
        f['outline-width'] === '1px' &&
        f['outline-offset'] === (ring === 'edge' ? '-1px' : '2px') &&
        f['outline-color'] === (await resolve('color', 'var(--color-border-highlight-focus)')) &&
        f['box-shadow'].includes(
          await resolve('color', 'var(--color-border-highlight-focus-halo)'),
        ) &&
        f['background-color'] === (await col(hover)),
      ring,
      f,
    );
    await tag.blur();
  }
  await context.close();
}
{
  // not removable: no ✕, no hover fill
  const { page, context } = await openStory(
    browser,
    origin,
    'components-tag--not-removable',
    'light',
  );
  const resolve = resolver(page);
  const tag = page.getByRole('row', { name: 'neutral', exact: true });
  t.check(
    'Tag not removable: no ✕ button',
    (await tag.getByRole('button').count()) === 0,
    0,
    await tag.getByRole('button').count(),
  );
  const before = (await css(tag, ['background-color']))['background-color'];
  await tag.hover();
  t.check(
    'Tag not removable: hover does not change the fill',
    (await css(tag, ['background-color']))['background-color'] === before &&
      before === (await resolve('background-color', 'var(--color-bg-neutral-subtle)')),
    before,
    await css(tag, ['background-color']),
  );
  const w = await tag.evaluate((e) => e.getBoundingClientRect().width);
  t.check(
    'Tag not removable: label with 4px padding both sides',
    Math.abs(w - (await tag.locator('span').evaluate((e) => e.getBoundingClientRect().width)) - 8) <
      0.5,
    'label + 8',
    w,
  );
  await context.close();
}
{
  // links react to hover, and have no ✕
  const { page, context } = await openStory(browser, origin, 'components-tag--links', 'light');
  const resolve = resolver(page);
  const tag = page.getByRole('row', { name: 'Code', exact: true });
  await tag.hover();
  t.check(
    'Tag link: hover is Background/Neutral/Subtle Hover',
    (await css(tag, ['background-color']))['background-color'] ===
      (await resolve('background-color', 'var(--color-bg-neutral-subtle-hover)')),
    'Subtle Hover',
    await css(tag, ['background-color']),
  );
  t.check(
    'Tag link: React Aria link row with the href and no ✕',
    (await tag.getAttribute('data-href')) === '#code' &&
      (await tag.getByRole('button').count()) === 0,
    '#code',
    await tag.getAttribute('data-href'),
  );
  await context.close();
}
{
  // icons
  const { page, context } = await openStory(browser, origin, 'components-tag--with-icons', 'light');
  const ok = [];
  for (const variant of Object.keys(TAGS)) {
    const tag = page.getByRole('row', { name: variant, exact: true });
    const icon = tag.locator('svg').first();
    const r = await icon.evaluate((e) => ({
      w: parseFloat(getComputedStyle(e).width),
      hidden: e.getAttribute('aria-hidden'),
      cls: e.getAttribute('class'),
    }));
    ok.push(r.w === 16 && r.hidden === 'true' && /lucide-star/.test(r.cls));
  }
  t.check(
    'Tag icons: a 16px decorative icon before the label, in every variant',
    ok.every(Boolean),
    'all',
    ok,
  );
  await context.close();
}
{
  // removing: the ✕, Backspace and Delete
  const { page, context } = await openStory(browser, origin, 'components-tag--removing', 'light');
  const left = async () => (await page.getByLabel('Left').textContent()).trim();
  await page.getByRole('button', { name: 'Remove Aria' }).click();
  t.check(
    'Tag removing: the ✕ removes its tag',
    (await left()) === 'React, Tailwind, Figma',
    'React, Tailwind, Figma',
    await left(),
  );
  await page.keyboard.press('Tab');
  await page.getByRole('row', { name: 'Tailwind', exact: true }).focus();
  await page.keyboard.press('Backspace');
  t.check(
    'Tag removing: Backspace removes the focused tag',
    !(await left()).includes('Tailwind'),
    'no Tailwind',
    await left(),
  );
  await page.keyboard.press('Tab');
  await page.getByRole('row', { name: 'React', exact: true }).focus();
  await page.keyboard.press('Delete');
  t.check(
    'Tag removing: Delete removes the focused tag',
    (await left()) === 'Figma',
    'Figma',
    await left(),
  );
  await context.close();
  const arrows = await openStory(browser, origin, 'components-tag--removing', 'light');
  await arrows.page.keyboard.press('Tab');
  const rows = arrows.page.getByRole('row');
  await rows.nth(0).focus();
  await arrows.page.keyboard.press('ArrowRight');
  t.check(
    'Tag group: the right arrow moves to the next tag',
    await rows.nth(1).evaluate((e) => e === document.activeElement),
    true,
    false,
  );
  t.check(
    'Tag group: role=grid with an aria-label',
    (await arrows.page.getByRole('grid', { name: 'Stack' }).count()) === 1,
    1,
    await arrows.page.getByRole('grid').count(),
  );
  await arrows.context.close();
}

await close();
t.finish();
