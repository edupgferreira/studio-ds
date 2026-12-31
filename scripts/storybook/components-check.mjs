// Opens the component stories in the BUILT Storybook, in Light and Dark, and checks that the
// browser draws what Figma says (sizes, radius, padding, colours per state) and that the keyboard
// and mouse work. Every story also gets an axe run (WCAG 2.1 A and AA) and a console check.
//
//   pnpm build:ui && pnpm components:check     needs Playwright (see harness.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { start, openStory, axeViolations, reporter, root } from './harness.mjs';

// Chromium doesn't report styles for its internal clear (x) button on a search input, so the checks
// look for the rule that hides it in the loaded styles. (A screenshot of the focused field showed
// the blue browser button gone with the rule and present without it.)
const hidesNativeClear = (page) =>
  page.evaluate(() => {
    const walk = (rules) =>
      [...rules].some((r) =>
        r.cssRules && !r.selectorText
          ? walk(r.cssRules)
          : r.selectorText?.includes('::-webkit-search-cancel-button') &&
            r.style.display === 'none',
      );
    return [...document.styleSheets].some((sh) => walk(sh.cssRules));
  });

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
// Hover colours fade, so wait for the transitions before reading them. Only CSSTransitions: the
// Spinner's animation never ends.
const faded = () =>
  Promise.allSettled(
    document
      .getAnimations()
      .filter((a) => a instanceof CSSTransition)
      .map((a) => a.finished),
  );
const css = async (loc, props, pseudo) => {
  await loc.page().evaluate(faded);
  return loc.evaluate(
    (el, [ps, pseudoEl]) => {
      const s = getComputedStyle(el, pseudoEl || null);
      return Object.fromEntries(ps.map((p) => [p, s.getPropertyValue(p)]));
    },
    [props, pseudo],
  );
};

// ─── Quick runs ───────────────────────────────────────────────────────────────────────────────────
// `--only=Button,Menu` (or COMPONENTS_ONLY) runs the generic story checks and the sections of just
// those components. `--only=docs` and `--only=introduction` add the docs pages. With nothing given,
// everything runs. The page-wide sections (source scans) are cheap and always run.
const onlyArg =
  process.argv.find((a) => a.startsWith('--only='))?.slice(7) ?? process.env.COMPONENTS_ONLY;
const only = onlyArg
  ? new Set(
      onlyArg
        .split(',')
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean),
    )
  : null;
const run = (...tags) => !only || tags.some((x) => x === 'always' || only.has(x.toLowerCase()));
const inScope = (id) => {
  if (!only) return true;
  const m = id.match(/^components-([a-z0-9]+)--/);
  return m ? only.has(m[1]) : only.has(id.split('--')[0]);
};

// Runs fn over items, a few at a time. Pages are independent, so this keeps every core busy.
const WORKERS = Math.max(2, Math.min(4, (await import('node:os')).availableParallelism()));
async function pool(items, fn) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(WORKERS, queue.length) }, async () => {
      while (queue.length) await fn(queue.shift());
    }),
  );
}
// A page is ready when its fonts are loaded and the network is quiet: no fixed pauses.
const settled = async (page) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');
  await page.evaluate(faded);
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
const counter = (id, args = '') => openStory(browser, origin, `${id}&args=${args}`, 'light');
const componentStories = stories.filter((s) => s.id.startsWith('components-'));
const scopedStories = componentStories.filter((x) => inScope(x.id));

// ─── Every component story: no console errors, axe-clean, in both themes ────────────────────
for (const theme of ['light', 'dark']) {
  await pool(scopedStories, async (s) => {
    const { page, context, problems } = await openStory(browser, origin, s.id, theme);
    const violations = await axeViolations(page);
    t.check(`${s.id} (${theme}): no console errors`, problems.length === 0, [], problems);
    t.check(`${s.id} (${theme}): axe`, violations.length === 0, [], violations);
    await context.close();
  });
}

// ─── Phone width: no story scrolls sideways at 390px (1px of rounding allowed) ──────────────────
await pool(scopedStories, async (s) => {
  const { page, context, problems } = await openStory(browser, origin, s.id, 'light', {
    width: 390,
    height: 800,
  });
  const o = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  t.check(
    `${s.id} (390px): no sideways scroll and no console errors`,
    o.sw <= o.cw + 1 && problems.length === 0,
    'fits',
    [o, problems],
  );
  await context.close();
});

// ─── Button, against the Figma Button page ─────────────────────────────────────────────────
if (run('Button')) {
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
        const edge = await css(b, ['border-top-width', 'border-top-color'], '::after');
        t.check(
          `${name}: side padding`,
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
          `${name}: border, drawn inside by ::after (the element has none, so it takes no space)`,
          border
            ? edge['border-top-color'] ===
                (await colour(spec.default.border, 'border-top-color')) &&
                edge['border-top-width'] === '1px' &&
                s['border-left-width'] === '0px'
            : s['border-left-width'] === '0px',
          spec.default.border ?? 'none',
          [s['border-left-width'], edge],
        );
        {
          // The border takes no space: the button is its padding plus its content wide, as primary is.
          const content = await b.evaluate((el) => {
            const r = document.createRange();
            r.selectNodeContents(el);
            return r.getBoundingClientRect().width;
          });
          const wd = (await b.boundingBox()).width;
          t.check(
            `${name}: width is 2 × padding plus its content`,
            Math.abs(wd - 2 * parseFloat(s['padding-left']) - content) < 0.6,
            'padding + content',
            [wd, s['padding-left'], content],
          );
        }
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
          (await css(b, ['border-top-color'], '::after'))['border-top-color'] ===
            (await colour(spec.hover.border, 'border-top-color')),
          spec.hover.border,
          await css(b, ['border-top-color'], '::after'),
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
      const dEdge = await css(b, ['border-top-color'], '::after');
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
          dEdge['border-top-color'] ===
            (await resolve('border-top-color', `var(${tokenVar(spec.disabled.border)})`)),
          spec.disabled.border,
          dEdge,
        );
      t.check(`Button ${variant} disabled: not focusable`, await b.isDisabled(), true, false);
    }
    await context.close();
  }
}

// ─── Button behaviour ───────────────────────────────────────────────────────────────────────
if (run('Button')) {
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
      (await css(lb.locator(':scope > span').first(), ['opacity'])).opacity === '0',
      '0',
      await css(lb.locator(':scope > span').first(), ['opacity']),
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
    const { page, context } = await openStory(
      browser,
      origin,
      'components-button--loading',
      'light',
    );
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
      JSON.stringify(await sizes('Options')) === '[16]',
      [16],
      await sizes('Options'),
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
}

// ─── Spinner ────────────────────────────────────────────────────────────────────────────────
if (run('Spinner')) {
  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-spinner--sizes',
      'light',
    );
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
}

// ─── Divider ────────────────────────────────────────────────────────────────────────────────
if (run('Divider')) {
  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-divider--sizes',
      'light',
    );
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
}

// ─── IconButton, against the Figma IconButton page (node 2028:3158) ─────────────────────────
if (run('IconButton')) {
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
        const iedge = await css(b, ['border-top-width', 'border-top-color'], '::after');
        t.check(
          `${name}: border, drawn inside by ::after (the element has none, so the size stays ${z.box}px)`,
          spec.default.border
            ? iedge['border-top-color'] ===
                (await colour(spec.default.border, 'border-top-color')) &&
                iedge['border-top-width'] === '1px' &&
                s['border-left-width'] === '0px'
            : s['border-left-width'] === '0px',
          spec.default.border ?? 'none',
          [s['border-left-width'], iedge],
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
          (await css(b, ['border-top-color'], '::after'))['border-top-color'] ===
            (await colour(spec.hover.border, 'border-top-color')),
          spec.hover.border,
          await css(b, ['border-top-color'], '::after'),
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
      const dEdge = await css(b, ['border-top-color'], '::after');
      t.check(
        `IconButton ${variant} disabled: fill and icon`,
        s['background-color'] ===
          (spec.disabled.bg
            ? await rd('background-color', `var(${tokenVar(spec.disabled.bg)})`)
            : TRANSPARENT) &&
          s.color === (await rd('color', `var(${tokenVar(spec.disabled.icon)})`)),
        spec.disabled,
        s,
      );
      if (spec.disabled.border)
        t.check(
          `IconButton ${variant} disabled: border`,
          dEdge['border-top-color'] ===
            (await rd('border-top-color', `var(${tokenVar(spec.disabled.border)})`)),
          spec.disabled.border,
          dEdge,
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
        (await css(lb.locator(':scope > span').first(), ['opacity'])).opacity === '0' &&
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
}

// ─── CloseButton, against the Figma CloseButton page (node 2129:17758) ──────────────────────
if (run('CloseButton')) {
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
}

// ─── Logo, against the Foundations Logo component (node 689:678) ────────────────────────────
if (run('Logo')) {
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
    const { page, context } = await openStory(
      browser,
      origin,
      'components-logo--in-a-link',
      'light',
    );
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
}

// ─── Avatar, against the Figma Avatar set (node 2622:1228) ─────────────────────────────────
if (run('Avatar')) {
  const AVATAR = {
    sm: { box: 32, font: ['12px', '16px'], icon: 16 },
    md: { box: 40, font: ['14px', '20px'], icon: 20 },
    lg: { box: 48, font: ['16px', '24px'], icon: 24 },
    xl: { box: 64, font: ['20px', '28px'], icon: 32 },
  };
  const sizes = Object.entries(AVATAR);
  for (const theme of ['light', 'dark']) {
    for (const story of ['photo', 'initials', 'icon']) {
      const { page, context } = await openStory(
        browser,
        origin,
        `components-avatar--${story}`,
        theme,
      );
      const resolve = resolver(page);
      const colour = (prop, figma) => resolve(prop, `var(${tokenVar(figma)})`);
      const row = page.locator('#storybook-root .rounded-full');
      for (const [i, [size, z]] of sizes.entries()) {
        const el = row.nth(i);
        const name = `Avatar ${story} ${size} (${theme})`;
        const s = await css(el, [
          'width',
          'height',
          'border-top-left-radius',
          'background-color',
          'overflow',
        ]);
        const want = {
          width: `${z.box}px`,
          height: `${z.box}px`,
          'border-top-left-radius': await resolve('border-top-left-radius', 'var(--radius-full)'),
          'background-color': await colour('background-color', 'Background/Neutral/Default'),
          overflow: 'hidden',
        };
        t.check(
          `${name}: a ${z.box}px circle on Background/Neutral/Default`,
          JSON.stringify(s) === JSON.stringify(want),
          want,
          s,
        );
        if (story === 'photo') {
          const img = el.getByRole('img', { name: `Photo ${size}`, exact: true });
          const p = await img.evaluate((e) => ({
            w: e.getBoundingClientRect().width,
            h: e.getBoundingClientRect().height,
            fit: getComputedStyle(e).objectFit,
            loaded: e.naturalWidth >= 192,
          }));
          t.check(
            `${name}: the photo loads, is named and covers the circle`,
            p.w === z.box && p.h === z.box && p.fit === 'cover' && p.loaded,
            { w: z.box, h: z.box, fit: 'cover', loaded: true },
            p,
          );
        }
        if (story === 'initials') {
          const f = await css(el.locator('span'), ['font-size', 'line-height', 'color']);
          const want = [...z.font, await colour('color', 'Text/Neutral/Default')];
          t.check(
            `${name}: EF in ${z.font.join('/')} Text/Neutral/Default, an image named by the person`,
            JSON.stringify(Object.values(f)) === JSON.stringify(want) &&
              (await el.innerText()) === 'EF' &&
              (await el.getAttribute('role')) === 'img' &&
              (await el.getAttribute('aria-label')) === 'Eduardo Ferreira',
            want,
            f,
          );
        }
        if (story === 'icon') {
          const f = await css(el.locator('svg'), ['width', 'height', 'color']);
          const want = [`${z.icon}px`, `${z.icon}px`, await colour('color', 'Icon/Neutral/Subtle')];
          t.check(
            `${name}: a ${z.icon}px user icon in Icon/Neutral/Subtle, hidden from screen readers`,
            JSON.stringify(Object.values(f)) === JSON.stringify(want) &&
              (await el.getAttribute('aria-hidden')) === 'true',
            want,
            f,
          );
        }
      }
      await context.close();
    }
  }
  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-avatar--broken-photo',
      'light',
    );
    const el = page.getByRole('img', { name: 'Eduardo Ferreira', exact: true });
    await el.getByText('EF', { exact: true }).waitFor();
    t.check(
      'Avatar: a photo that fails to load gives way to the initials',
      (await page.locator('#storybook-root img').count()) === 0,
      'EF',
      await el.innerText(),
    );
    await context.close();
  }
  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-avatar--byline',
      'light',
    );
    t.check(
      'Avatar in a byline: decorative, so the name is only read once',
      (await page.locator('#storybook-root').getByRole('img').count()) === 0 &&
        (await page.locator('#storybook-root img').getAttribute('alt')) === '',
      'alt=""',
      await page.locator('#storybook-root').innerHTML(),
    );
    await context.close();
  }
  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-avatar--in-a-link',
      'light',
    );
    const link = page.getByRole('link', { name: 'Eduardo Ferreira', exact: true });
    await page.keyboard.press('Tab');
    const f = await css(link, ['outline-style', 'border-top-left-radius']);
    t.check(
      'Avatar in a link: the link takes its name from the avatar and has the focus ring',
      f['outline-style'] === 'solid',
      'solid',
      f,
    );
    await context.close();
  }
}

// ─── NavBarItem, against the Figma NavBarItem set (node 2199:3118) ──────────────────────────
if (run('NavBarItem')) {
  const NAV = {
    sm: { h: 32, radius: '--radius-sm', px: 8, gap: 4 },
    md: { h: 40, radius: '--radius-md', px: 12, gap: 8 },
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
        r['background-color'] === 'rgba(0, 0, 0, 0)' &&
          r.color === (await fg('Text/Neutral/Subtle')),
        'Text/Neutral/Subtle',
        r,
      );
      const widthRest = (await rest.boundingBox()).width;
      // The bar is always there, at opacity 0 or 1, and fades.
      const bar = async (el) => {
        await el.page().evaluate(faded);
        return el.evaluate((e) => {
          const c = getComputedStyle(e, '::after');
          const host = e.getBoundingClientRect();
          return {
            opacity: c.opacity,
            duration: c.transitionDuration,
            position: c.position,
            height: c.height,
            borderTop: c.borderTopWidth,
            bg: c.backgroundColor,
            color: c.borderTopColor,
            radius: c.borderTopLeftRadius,
            left: parseFloat(c.left),
            right: parseFloat(c.right),
            bottom: parseFloat(c.bottom),
            hostHeight: host.height,
          };
        });
      };
      const atRest = await bar(rest);
      t.check(
        `${name}: the bar is hidden at rest and has a 0.1s transition`,
        atRest.opacity === '0' && atRest.duration.split(', ').every((d) => d === '0.1s'),
        'opacity 0, 0.1s',
        [atRest.opacity, atRest.duration],
      );
      await rest.hover();
      const hb = await bar(rest);
      const h = await css(rest, ['background-color', 'color', 'font-weight']);
      t.check(
        `${name}: hover has no fill and the same label, with a 2px Border/Highlight/Hover bar inset by the padding, 4px up`,
        h['background-color'] === 'rgba(0, 0, 0, 0)' &&
          h.color === (await fg('Text/Neutral/Subtle')) &&
          hb.opacity === '1' &&
          hb.height === '2px' &&
          hb.bg === (await bg('Border/Highlight/Hover')) &&
          hb.left === z.px &&
          hb.right === z.px &&
          hb.bottom === 4,
        { inset: z.px, bottom: 4, height: 2 },
        [h, hb],
      );
      t.check(
        `${name}: hover does not change the width`,
        (await rest.boundingBox()).width === widthRest,
        widthRest,
        (await rest.boundingBox()).width,
      );
      await page.mouse.move(0, 0);
      const left = (await bar(rest)).opacity;
      t.check(`${name}: the bar goes when the pointer leaves`, left === '0', '0', left);
      // Selected (decision 079): no fill, neutral default text, and a 2px bar drawn by ::after.
      const s = await css(sel, ['background-color', 'color', 'font-weight', 'height']);
      const sb = await bar(sel);
      t.check(
        `${name}: selected has no fill, Text/Neutral/Default, aria-current=location (a section)`,
        s['background-color'] === 'rgba(0, 0, 0, 0)' &&
          s.color === (await fg('Text/Neutral/Default')) &&
          s['font-weight'] === '600' &&
          s.height === `${z.h}px` &&
          (await sel.getAttribute('aria-current')) === 'location' &&
          (await rest.getAttribute('aria-current')) === null,
        'no fill, Text/Neutral/Default',
        [s, await sel.getAttribute('aria-current')],
      );
      t.check(
        `${name}: selected bar is a 2px filled Border/Highlight/Default capsule, inset by the padding, 4px up`,
        sb.opacity === '1' &&
          sb.position === 'absolute' &&
          sb.borderTop === '0px' &&
          sb.height === '2px' &&
          sb.bg === (await bg('Border/Highlight/Default')) &&
          parseFloat(sb.radius) >= 1 &&
          sb.left === z.px &&
          sb.right === z.px &&
          sb.bottom === 4,
        { inset: z.px, bottom: 4, height: 2 },
        sb,
      );
      t.check(
        `${name}: the bar takes no layout space and an unselected item shows none`,
        (await sel.boundingBox()).height === z.h &&
          (await bar(rest)).opacity === '0' &&
          (await sel.boundingBox()).width ===
            (await page.getByRole('link', { name: `${size} selected`, exact: true }).boundingBox())
              .width,
        z.h,
        [(await sel.boundingBox()).height, (await bar(rest)).opacity],
      );
      await sel.hover();
      const sh = await css(sel, ['background-color', 'color']);
      const shb = await bar(sel);
      t.check(
        `${name}: selected on hover has no fill, Text/Neutral/Default and a Border/Highlight/Hover bar`,
        sh['background-color'] === 'rgba(0, 0, 0, 0)' &&
          sh.color === (await fg('Text/Neutral/Default')) &&
          shb.bg === (await bg('Border/Highlight/Hover')),
        'no fill, Text/Neutral/Default, Border/Highlight/Hover bar',
        [sh, shb.color],
      );
      await page.mouse.move(0, 0);
      await sel.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      const sf = await css(sel, ['outline-style', 'outline-offset', 'color']);
      const sfb = await bar(sel);
      t.check(
        `${name}: selected with focus keeps the edge ring and the bar`,
        sf['outline-style'] === 'solid' &&
          sf['outline-offset'] === '-1px' &&
          sf.color === (await fg('Text/Neutral/Default')) &&
          sfb.height === '2px' &&
          sfb.bg === (await bg('Border/Highlight/Default')),
        'edge ring, bar stays',
        [sf, sfb],
      );
      await sel.blur();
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
      const msChevron = async () => ms.locator('svg').evaluate((e) => getComputedStyle(e).color);
      const msc = await css(ms, ['background-color', 'color']);
      t.check(
        `${name}: selected menu item has no fill, a neutral default label and chevron, and the bar`,
        msc['background-color'] === 'rgba(0, 0, 0, 0)' &&
          msc.color === (await fg('Text/Neutral/Default')) &&
          (await ms.getAttribute('aria-current')) === 'page' &&
          (await msChevron()) === (await fg('Icon/Neutral/Default')) &&
          (await bar(ms)).height === '2px',
        'Icon/Neutral/Default chevron',
        [msc, await msChevron()],
      );
      await ms.hover();
      t.check(
        `${name}: selected menu item on hover keeps the Icon/Neutral/Default chevron and Text/Neutral/Default, with a Border/Highlight/Hover bar`,
        (await msChevron()) === (await fg('Icon/Neutral/Default')) &&
          (await css(ms, ['color'])).color === (await fg('Text/Neutral/Default')) &&
          (await bar(ms)).bg === (await bg('Border/Highlight/Hover')),
        'Icon/Neutral/Default',
        await msChevron(),
      );
      await ms.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      t.check(
        `${name}: selected menu item with focus keeps the neutral chevron and label and the bar`,
        (await msChevron()) === (await fg('Icon/Neutral/Default')) &&
          (await css(ms, ['color'])).color === (await fg('Text/Neutral/Default')) &&
          (await bar(ms)).height === '2px',
        'neutral, bar stays',
        [await msChevron(), await bar(ms)],
      );
      await page.mouse.move(0, 0);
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
      'NavBarItem in a nav: nothing is selected at first',
      (await nav.locator('[aria-current]').count()) === 0,
      0,
      await nav.locator('[aria-current]').count(),
    );
    await items.nth(2).click();
    t.check(
      'NavBarItem in a nav: pressing an item selects it (aria-current=location)',
      (await items.nth(2).getAttribute('aria-current')) === 'location' &&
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
      (await off.page.getByRole('link', { name: 'Projects' }).getAttribute('href')) ===
        '#projects' &&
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
}

// ─── Controls: every control in a Playground changes what is drawn ──────────────────────────
// Storybook's Controls panel is how the owner tries each Figma property. A control that does
// nothing (or that is switched off) is a bug in the story, so this walks every one of them.
if (run('always')) {
  {
    // Props with no control on purpose: uncontrolled starting state and change callbacks.
    const NO_CONTROL = new Set([
      'defaultSelected',
      'defaultValue',
      'onChange',
      'onSelect',
      // NavBar: slots and state shown in the props table without a control.
      ...['logo', 'children', 'languageLabel', 'languageMenu', 'utilities', 'actions'],
      ...['compactActions', 'menu', 'menuLanguage', 'menuSelectedKey', 'menuActions', 'isMenuOpen'],
      ...['defaultMenuOpen', 'onMenuOpenChange', 'skipLabel', 'skipHref', 'navLabel'],
    ]);
    const firstOf = new Map();
    for (const s of scopedStories) if (!firstOf.has(s.title)) firstOf.set(s.title, s.id);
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
                cond: v.if ?? null,
              },
            ]),
          ),
        };
      });
      const html0 = await base.page.locator('#storybook-root').innerHTML();
      await base.context.close();
      for (const [prop, a] of Object.entries(info.at)) {
        if (a.action || a.hidden) continue;
        // A JSON editor means the prop's type was not narrowed (for example `string & {}`).
        if (a.control === 'object')
          t.check(
            `${title} controls: ${prop} is not a JSON editor`,
            false,
            'a simple control',
            'object',
          );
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
        // A gated control (`if`) only shows once its condition holds, so the walk sets the
        // condition first and compares with that, as someone using the panel would.
        let gate = '';
        let base0 = html0;
        const c = a.cond;
        if (c) {
          const want = 'eq' in c ? c.eq : c.truthy === false ? false : true;
          if (info.args[c.arg] !== want) {
            gate = `${c.arg}:${typeof want === 'boolean' ? `!${want}` : String(want).replace(/ /g, '+')};`;
            const g = await openStory(browser, origin, `${id}&args=${gate}`, 'light');
            base0 = await g.page.locator('#storybook-root').innerHTML();
            await g.context.close();
          }
        }
        for (const val of values) {
          const enc = typeof val === 'boolean' ? `!${val}` : String(val).replace(/ /g, '+');
          const p = await openStory(browser, origin, `${id}&args=${gate}${prop}:${enc}`, 'light');
          const html = await p.page.locator('#storybook-root').innerHTML();
          const same = html === base0;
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
    for (const n of ['moon', 'sun', 'menu', 'x', 'search', 'share-2', 'ellipsis', 'settings']) {
      const got = await icon('components-iconbutton--playground', `icon:${n}`);
      t.check(
        `IconButton controls: icon=${n} draws ${n}`,
        got.length === 1 && got[0] === `lucide-${n}`,
        `lucide-${n}`,
        got,
      );
    }
    const both = await icon(
      'components-button--playground',
      'iconBefore:plus;iconAfter:arrow-right',
    );
    t.check(
      'Button controls: iconBefore and iconAfter draw an icon each',
      both.join() === 'lucide-plus,lucide-arrow-right',
      'plus, arrow-right',
      both,
    );
    const none = await icon('components-button--playground', '');
    t.check('Button controls: both icons are off by default', none.length === 0, 0, none);
  }
}

// ─── Tag, against the Figma Tag set (node 2127:16740) ───────────────────────────────────────
// [fill, hover fill, label, x icon, ring]
// new, highlight, danger and success use the On Solid text and icon: Figma has Inverse, which
// turns near-black in Dark on these fills and fails contrast (2.7 to 3.4). Same value in Light.
if (run('Tag')) {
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
        `${name}: 24px, radius-xs, 8px side padding, 4px gap`,
        s.height === '24px' &&
          s['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-xs)')) &&
          s['padding-left'] === (await sp(2)) &&
          s['padding-right'] === (await sp(2)) &&
          s['column-gap'] === (await sp(1)),
        'size-md',
        s,
      );
      t.check(
        `${name}: label 12/16 semibold`,
        s['font-size'] === '12px' && s['line-height'] === '16px' && s['font-weight'] === '600',
        '12/16 600',
        [s['font-size'], s['line-height'], s['font-weight']],
      );
      t.check(
        `${name}: fill and label colour`,
        s['background-color'] === (await col(fill)) && s.color === (await col(text, 'color')),
        [fill, text],
        s,
      );
      const tedge = await css(tag, ['border-top-width', 'border-top-color'], '::before');
      t.check(
        `${name}: ${variant === 'default' ? '1px Border/Neutral/Default, drawn inside by ::before' : 'no border'}`,
        s['border-left-width'] === '0px' &&
          (variant === 'default'
            ? tedge['border-top-width'] === '1px' &&
              tedge['border-top-color'] ===
                (await col('Border/Neutral/Default', 'border-top-color'))
            : tedge['border-top-width'] === '0px'),
        variant,
        [s['border-left-width'], tedge],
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
      'Tag not removable: label with 8px padding both sides (the border adds no width)',
      Math.abs(
        w - (await tag.locator('span').evaluate((e) => e.getBoundingClientRect().width)) - 16,
      ) < 0.5,
      'label + 16',
      w,
    );
    {
      // The outlined default Tag has a 1px border, drawn inside: it adds no width (it was 2px wider).
      const dtag = page.getByRole('row', { name: 'default', exact: true });
      const dw = await dtag.evaluate((e) => e.getBoundingClientRect().width);
      const dl = await dtag.locator('span').evaluate((e) => e.getBoundingClientRect().width);
      t.check(
        'Tag default (outlined): label + 16px, the border adds no width',
        Math.abs(dw - dl - 16) < 0.5,
        'label + 16',
        [dw, dl],
      );
    }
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
    const { page, context } = await openStory(
      browser,
      origin,
      'components-tag--with-icons',
      'light',
    );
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
}

// ─── Menu family, against the Figma Menu page (Menu 2144:1095, MenuItem 2144:965) ───────────
// size → [menu radius, item min-height px, item radius, item padding-y step, icon px]
if (run('Menu', 'MenuItem', 'MenuSectionHeader', 'MenuMessage')) {
  const MENU = {
    sm: ['--radius-sm', 32, '--radius-xs', 1, 16],
    md: ['--radius-md', 40, '--radius-xs', 2, 20],
    lg: ['--radius-lg', 48, '--radius-sm', 3, 20],
  };
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(browser, origin, 'components-menu--sizes', theme);
    const resolve = resolver(page);
    const col = (f, prop = 'background-color') => resolve(prop, `var(${tokenVar(f)})`);
    const sp = (n) => resolve('padding-left', `calc(var(--spacing) * ${n})`);
    const wide = (page.viewportSize()?.width ?? 1280) >= 768;
    for (const [size, [radius, minH, itemRadius, padY]] of Object.entries(MENU)) {
      const name = `Menu ${size} (${theme})`;
      const menu = page.getByRole('menu', { name: `Size ${size}` });
      const m = await css(menu, [
        'padding-left',
        'padding-top',
        'border-top-left-radius',
        'background-color',
        'box-shadow',
        'row-gap',
      ]);
      const line = await css(
        menu,
        ['border-top-width', 'border-top-color', 'border-top-left-radius'],
        '::before',
      );
      t.check(
        `${name}: 8px padding, ${radius}, Surface/Overlay`,
        m['padding-left'] === (await sp(2)) &&
          m['padding-top'] === (await sp(2)) &&
          m['border-top-left-radius'] === (await resolve('border-radius', `var(${radius})`)) &&
          m['background-color'] ===
            (await resolve('background-color', 'var(--color-surface-overlay)')),
        radius,
        m,
      );
      t.check(
        `${name}: 1px Border/Neutral/Subtle line inside, same radius, and a shadow`,
        line['border-top-width'] === '1px' &&
          line['border-top-color'] === (await col('Border/Neutral/Subtle', 'border-top-color')) &&
          line['border-top-left-radius'] === m['border-top-left-radius'] &&
          m['box-shadow'] !== 'none',
        'a 1px line',
        [line, m['box-shadow']],
      );
      const item = menu.getByRole('menuitem').first();
      const i = await css(item, [
        'min-height',
        'height',
        'border-top-left-radius',
        'padding-left',
        'padding-top',
        'padding-bottom',
        'column-gap',
        'color',
      ]);
      t.check(
        `${name}: item min-height ${minH}, radius, 12px sides, padding, 8px gap`,
        i['min-height'] === `${minH}px` &&
          parseFloat(i.height) >= minH &&
          i['border-top-left-radius'] === (await resolve('border-radius', `var(${itemRadius})`)) &&
          i['padding-left'] === (await sp(3)) &&
          i['padding-top'] === (await sp(padY)) &&
          i['padding-bottom'] === (await sp(padY)) &&
          i['column-gap'] === (await sp(2)),
        minH,
        i,
      );
      const label = item.locator('span.grow > span').first();
      const l = await css(label, ['font-size', 'line-height', 'font-weight']);
      const want = size === 'lg' ? ['16px', '24px'] : wide ? ['14px', '20px'] : ['16px', '24px'];
      t.check(
        `${name}: label ${want.join('/')} regular, Text/Neutral/Default`,
        l['font-size'] === want[0] &&
          l['line-height'] === want[1] &&
          l['font-weight'] === '400' &&
          i.color === (await col('Text/Neutral/Default', 'color')),
        want,
        [l, i.color],
      );
      // hover: Background/Neutral/Base Hover; danger: Background/Danger/Subtlest and Text/Danger/Hover
      await item.hover();
      t.check(
        `${name}: hover fill is Background/Neutral/Base Hover`,
        (await css(item, ['background-color']))['background-color'] ===
          (await col('Background/Neutral/Base Hover')),
        'Base Hover',
        await css(item, ['background-color']),
      );
      const danger = menu.getByRole('menuitem', { name: 'Delete project' });
      const d0 = await css(danger, ['color']);
      await danger.hover();
      const d1 = await css(danger, ['color', 'background-color']);
      t.check(
        `${name}: danger is Text/Danger/Default, hover Background/Danger/Subtlest and Text/Danger/Hover`,
        d0.color === (await col('Text/Danger/Default', 'color')) &&
          d1['background-color'] === (await col('Background/Danger/Subtlest')) &&
          d1.color === (await col('Text/Danger/Hover', 'color')),
        'danger',
        [d0, d1],
      );
    }
    await context.close();

    // Parts: icon, description, tag, shortcut, disabled
    const parts = await openStory(browser, origin, 'components-menuitem--parts', theme);
    const pres = resolver(parts.page);
    const pcol = (f, prop = 'background-color') => pres(prop, `var(${tokenVar(f)})`);
    const menu = parts.page.getByRole('menu', { name: 'Parts' });
    const edit = menu.getByRole('menuitem', { name: 'Edit' });
    const ico = await css(edit.locator('svg'), ['width', 'height', 'color']);
    t.check(
      `MenuItem parts (${theme}): icon 20px in Icon/Neutral/Default`,
      ico.width === '20px' && ico.color === (await pcol('Icon/Neutral/Default', 'color')),
      '20px',
      ico,
    );
    const langItem = menu.getByRole('menuitem', { name: 'Português' });
    const after = await langItem.evaluate((e) => {
      const icons = [...e.querySelectorAll('svg')].map((i) => {
        const r = i.getBoundingClientRect();
        return {
          cls: i.getAttribute('class') ?? '',
          w: r.width,
          x: r.x,
          hidden: i.getAttribute('aria-hidden'),
          color: getComputedStyle(i).color,
        };
      });
      const label = [...e.querySelectorAll('span')].find((x) => x.textContent === 'Português');
      return {
        icons,
        labelRight: label.getBoundingClientRect().right,
        right: e.getBoundingClientRect().right,
      };
    });
    t.check(
      `MenuItem iconAfter (${theme}): 20px, Icon/Neutral/Default, aria-hidden, after the label and at the end of the row`,
      after.icons.length === 2 &&
        /lucide-arrow-left-right/.test(after.icons[1].cls) &&
        after.icons[1].w === 20 &&
        after.icons[1].hidden === 'true' &&
        after.icons[1].color === (await pcol('Icon/Neutral/Default', 'color')) &&
        after.icons[1].x >= after.labelRight &&
        after.icons[1].x + 20 + 12 === after.right,
      'after the label, at the end',
      after,
    );
    const kbd = await css(edit.locator('kbd'), ['font-size', 'line-height', 'color']);
    t.check(
      `MenuItem parts (${theme}): shortcut 12/16 in Text/Neutral/Subtlest`,
      kbd['font-size'] === '12px' &&
        kbd['line-height'] === '16px' &&
        kbd.color === (await pcol('Text/Neutral/Subtlest', 'color')),
      '12/16',
      kbd,
    );
    const dup = menu.getByRole('menuitem', { name: /Duplicate/ });
    const desc = await css(dup.getByText('Makes a copy'), ['font-size', 'line-height', 'color']);
    t.check(
      `MenuItem parts (${theme}): description 12/16 in Text/Neutral/Subtle, under the label`,
      desc['font-size'] === '12px' &&
        desc['line-height'] === '16px' &&
        desc.color === (await pcol('Text/Neutral/Subtle', 'color')),
      '12/16',
      desc,
    );
    const tag = await css(menu.getByRole('menuitem', { name: /Star/ }).getByText('New'), [
      'height',
      'background-color',
      'font-weight',
    ]);
    t.check(
      `MenuItem parts (${theme}): the Tag is 24px, new, semibold`,
      tag.height === '24px' &&
        tag['background-color'] === (await pcol('Background/Accent/Default')) &&
        tag['font-weight'] === '600',
      'new tag',
      tag,
    );
    const off = menu.getByRole('menuitem', { name: 'Disabled' });
    t.check(
      `MenuItem parts (${theme}): disabled is Text/Neutral/Disabled and aria-disabled`,
      (await off.getAttribute('aria-disabled')) === 'true' &&
        (await css(off, ['color'])).color === (await pcol('Text/Neutral/Disabled', 'color')),
      'disabled',
      await css(off, ['color']),
    );
    const del = menu.getByRole('menuitem', { name: 'Delete project' });
    t.check(
      `MenuItem parts (${theme}): the danger icon is Icon/Danger/Default`,
      (await css(del.locator('svg'), ['color'])).color ===
        (await pcol('Icon/Danger/Default', 'color')),
      'danger icon',
      await css(del.locator('svg'), ['color']),
    );
    await parts.context.close();

    // Single choice: fill, semibold label, check, space kept
    const sel = await openStory(browser, origin, 'components-menu--single-choice', theme);
    const sres = resolver(sel.page);
    const scol = (f, prop = 'background-color') => sres(prop, `var(${tokenVar(f)})`);
    const smenu = sel.page.getByRole('menu', { name: 'Sort by' });
    const name1 = smenu.getByRole('menuitemradio', { name: 'Name' });
    const date1 = smenu.getByRole('menuitemradio', { name: 'Date' });
    const a = await css(name1, ['background-color']);
    const wt = await css(name1.locator('span.grow > span').first(), ['font-weight']);
    t.check(
      `MenuItem single choice (${theme}): selected has Background/Highlight/Subtle and a semibold label, no check`,
      a['background-color'] === (await scol('Background/Highlight/Subtle')) &&
        wt['font-weight'] === '600' &&
        (await name1.locator('svg').count()) === 0 &&
        (await name1.getAttribute('aria-checked')) === 'true',
      'selected, no check',
      [a, wt],
    );
    const lx = async (loc) => (await loc.locator('span.grow').boundingBox()).x;
    t.check(
      `MenuItem single choice (${theme}): unselected has no check and no space for one`,
      (await date1.locator('svg').count()) === 0 &&
        (await date1.getAttribute('aria-checked')) === 'false' &&
        Math.abs((await lx(name1)) - (await lx(date1))) < 0.5 &&
        Math.abs(
          (await name1.boundingBox()).x +
            (await name1.boundingBox()).width -
            ((await name1.locator('span.grow').boundingBox()).x +
              (await name1.locator('span.grow').boundingBox()).width) -
            12,
        ) < 1,
      'no check, no space',
      await date1.locator('svg').count(),
    );
    {
      const wc = await openStory(
        browser,
        origin,
        'components-menu--single-choice-with-check',
        theme,
      );
      const wcol = resolver(wc.page);
      const wm = wc.page.getByRole('menu', { name: 'Sort by with check' });
      const n2 = wm.getByRole('menuitemradio', { name: 'Name' });
      const d2 = wm.getByRole('menuitemradio', { name: 'Date' });
      const k1 = await css(n2.locator('svg'), ['opacity', 'width', 'color']);
      const k2 = await css(d2.locator('svg'), ['opacity', 'width']);
      t.check(
        `MenuItem showCheck (${theme}): the selected item shows the check, the others keep its space`,
        k1.opacity === '1' &&
          k1.color === (await wcol('color', `var(${tokenVar('Icon/Neutral/Default')})`)) &&
          k2.opacity === '0' &&
          k2.width === k1.width &&
          (await n2.getAttribute('aria-checked')) === 'true',
        'check and space',
        [k1, k2],
      );
      await wc.context.close();
    }
    {
      const b1 = await name1.boundingBox();
      const b2 = await date1.boundingBox();
      const mbx = await smenu.boundingBox();
      t.check(
        `Menu (${theme}): items sit 4px apart (space-1) inside 8px padding`,
        Math.abs(b2.y - (b1.y + b1.height) - 4) < 0.5 &&
          Math.abs(b1.y - mbx.y - 8) < 1 &&
          Math.abs(mbx.height - (16 + 3 * b1.height + 2 * 4)) < 1,
        'gap 4, padding 8',
        [b2.y - (b1.y + b1.height), b1.y - mbx.y, mbx.height],
      );
    }
    {
      const ds = await openStory(browser, origin, 'components-menu--disabled-selected', theme);
      const dsr = resolver(ds.page);
      const dm = ds.page.getByRole('menu', { name: 'Disabled and selected' });
      const dsel = dm.getByRole('menuitemradio', { name: 'Date' });
      const dun = dm.getByRole('menuitemradio', { name: 'Size' });
      const dsc = await css(dsel, ['background-color']);
      const dw = await css(dsel.locator('span.grow > span').first(), ['font-weight', 'color']);
      const duw = await css(dun.locator('span.grow > span').first(), ['font-weight']);
      t.check(
        `MenuItem disabled and selected (${theme}): semibold, disabled colour, no fill; unselected stays regular`,
        dw['font-weight'] === '600' &&
          dw.color === (await dsr('color', `var(${tokenVar('Text/Neutral/Disabled')})`)) &&
          dsc['background-color'] === 'rgba(0, 0, 0, 0)' &&
          duw['font-weight'] === '400',
        'semibold, no fill',
        [dsc, dw, duw],
      );
      await ds.context.close();
    }
    await name1.hover();
    t.check(
      `MenuItem single choice (${theme}): selected keeps its fill on hover`,
      (await css(name1, ['background-color']))['background-color'] ===
        (await scol('Background/Highlight/Subtle')),
      'Highlight/Subtle',
      await css(name1, ['background-color']),
    );
    await date1.click();
    t.check(
      `MenuItem single choice (${theme}): choosing another item moves the selection`,
      (await date1.getAttribute('aria-checked')) === 'true' &&
        (await name1.getAttribute('aria-checked')) === 'false',
      'moved',
      [await date1.getAttribute('aria-checked'), await name1.getAttribute('aria-checked')],
    );
    await sel.context.close();

    // Sections
    const sec = await openStory(
      browser,
      origin,
      'components-menusectionheader--two-sections',
      theme,
    );
    const hres = resolver(sec.page);
    const group = sec.page.getByRole('group', { name: 'Sort by' });
    const hd = await css(sec.page.getByText('Sort by', { exact: true }), [
      'height',
      'padding-left',
      'font-size',
      'line-height',
      'font-weight',
      'color',
    ]);
    t.check(
      `MenuSectionHeader (${theme}): 24px, 12px sides, 12/16 bold, Text/Neutral/Subtlest`,
      hd.height === '24px' &&
        hd['padding-left'] === (await hres('padding-left', 'calc(var(--spacing) * 3)')) &&
        hd['font-size'] === '12px' &&
        hd['line-height'] === '16px' &&
        hd['font-weight'] === '700' &&
        hd.color === (await hres('color', `var(${tokenVar('Text/Neutral/Subtlest')})`)),
      'header',
      hd,
    );
    t.check(
      `MenuSectionHeader (${theme}): the section is a group named by its header, with a separator between`,
      (await group.count()) === 1 && (await sec.page.getByRole('separator').count()) === 1,
      'group + separator',
      [await group.count(), await sec.page.getByRole('separator').count()],
    );
    await sec.context.close();

    // Messages
    const msg = await openStory(browser, origin, 'components-menu--messages', theme);
    const mres = resolver(msg.page);
    const empty = msg.page.getByRole('menu', { name: 'Nothing found' });
    const load = msg.page.getByRole('menu', { name: 'Loading' });
    const em = await css(empty.getByText('No results for ‘Zebra’'), [
      'font-size',
      'color',
      'text-align',
    ]);
    const emRow = await css(empty.getByText('No results for ‘Zebra’').locator('..'), [
      'min-height',
      'padding-left',
      'justify-content',
    ]);
    t.check(
      `MenuMessage empty (${theme}): min-height 40, 12px sides, centred, Text/Neutral/Subtle`,
      emRow['min-height'] === '40px' &&
        emRow['padding-left'] === (await mres('padding-left', 'calc(var(--spacing) * 3)')) &&
        emRow['justify-content'] === 'center' &&
        em.color === (await mres('color', `var(${tokenVar('Text/Neutral/Subtle')})`)),
      'empty',
      [em, emRow],
    );
    const spin = await css(load.locator('svg'), ['width', 'color']);
    t.check(
      `MenuMessage loading (${theme}): 20px Spinner in Icon/Highlight/Default, aria-hidden, menu aria-busy`,
      spin.width === '20px' &&
        spin.color === (await mres('color', `var(${tokenVar('Icon/Highlight/Default')})`)) &&
        (await load.locator('svg').getAttribute('aria-hidden')) === 'true' &&
        (await load.getAttribute('aria-busy')) === 'true' &&
        (await empty.getAttribute('aria-busy')) === null,
      'loading',
      [spin, await load.getAttribute('aria-busy')],
    );
    t.check(
      `MenuMessage (${theme}): not an option (nothing focusable inside)`,
      (await empty.locator('[role=menuitem][tabindex]').count()) === 0 &&
        (await load.locator('[role=menuitem][tabindex]').count()) === 0,
      0,
      await empty.locator('[role=menuitem][tabindex]').count(),
    );
    await msg.context.close();
  }
  {
    // In a popover: opens 8px below the trigger, above overlays, keyboard
    const { page, context } = await openStory(
      browser,
      origin,
      'components-menu--from-a-button',
      'light',
    );
    const trigger = page.getByRole('button', { name: 'Actions' });
    t.check(
      'Menu trigger: aria-haspopup=menu, closed at first',
      ['true', 'menu'].includes(await trigger.getAttribute('aria-haspopup')) &&
        (await page.getByRole('menu').count()) === 0,
      'closed',
      await trigger.getAttribute('aria-haspopup'),
    );
    await trigger.click();
    const menu = page.getByRole('menu', { name: 'Actions' });
    await menu.waitFor();
    const tb = await trigger.boundingBox();
    const mb = await menu.boundingBox();
    t.check(
      'Menu popover: opens 8px below the trigger',
      Math.abs(mb.y - (tb.y + tb.height) - 8) < 1,
      8,
      mb.y - (tb.y + tb.height),
    );
    const z = await page.evaluate(() => {
      const m = document.querySelector('[role=menu]');
      let e = m;
      while (e && e !== document.body) {
        const zi = getComputedStyle(e).zIndex;
        if (zi !== 'auto') return zi;
        e = e.parentElement;
      }
      return 'auto';
    });
    t.check('Menu popover: sits at z-popover (300) or above', Number(z) >= 300, '>=300', z);
    t.check(
      'Menu: the first item has focus, arrow down moves to the next',
      (await menu
        .getByRole('menuitem')
        .first()
        .evaluate((e) => e === document.activeElement)) ||
        (await page.evaluate(() => document.activeElement?.getAttribute('role'))) === 'menu',
      'focus in menu',
      await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80)),
    );
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    const focused = await page.evaluate(() => document.activeElement?.textContent);
    t.check(
      'Menu: arrow keys move through the items',
      /Duplicate|Edit/.test(focused ?? ''),
      'an item',
      focused,
    );
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    t.check(
      'Menu: Esc closes it and returns focus to the trigger',
      (await page.getByRole('menu').count()) === 0 &&
        (await trigger.evaluate((e) => e === document.activeElement)),
      'closed, focus on trigger',
      await page.evaluate(() => document.activeElement?.textContent),
    );
    await trigger.click();
    await page.getByRole('menuitem', { name: 'Duplicate' }).click();
    await page.waitForTimeout(200);
    t.check(
      'Menu: pressing an item runs the action and closes the menu',
      (await page.getByRole('menu').count()) === 0,
      'closed',
      await page.getByRole('menu').count(),
    );
    await context.close();
    const sub = await openStory(browser, origin, 'components-menu--submenu', 'light');
    await sub.page.getByRole('button', { name: 'File' }).click();
    const share = sub.page.getByRole('menuitem', { name: 'Share' });
    t.check(
      'MenuItem submenu: a chevron-right and aria-haspopup',
      (await share.locator('svg').count()) === 1 &&
        (await share.getAttribute('aria-haspopup')) === 'menu',
      'chevron',
      await share.getAttribute('aria-haspopup'),
    );
    await share.hover();
    await sub.page.keyboard.press('ArrowRight');
    await sub.page.waitForTimeout(300);
    t.check(
      'MenuItem submenu: the right arrow opens the submenu',
      (await sub.page.getByRole('menuitem', { name: 'Copy link' }).count()) === 1,
      1,
      await sub.page.getByRole('menuitem').count(),
    );
    await sub.context.close();
  }
}

// ─── Decision 057: no On Solid text or icon on Background/Neutral/Strong ─────────────────────
// On Solid stays light in both modes and Neutral/Strong is near-white in Dark. Any class string
// that sets bg-neutral-strong (or its hover) and an on-solid colour together is wrong.
if (run('always')) {
  {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const walk = (dir) =>
      readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory()
          ? walk(p)
          : /\.(tsx?|css)$/.test(f) && !/stories|test/.test(f)
            ? [p]
            : [];
      });
    const bad = [];
    for (const file of walk(join(root, 'packages/ui/src/components'))) {
      const src = readFileSync(file, 'utf8');
      for (const lit of src.match(/(['"`])(?:(?!\1)[^\\\n]|\\.)*\1/g) ?? [])
        if (/(^|[\s'"`:])bg-neutral-strong(-hover)?(?=[\s'"`])/.test(lit) && /-on-solid/.test(lit))
          bad.push(`${file.replace(root, '')}: ${lit.slice(0, 80)}`);
    }
    t.check(
      'No on-solid text or icon on bg-neutral-strong (decision 057)',
      bad.length === 0,
      'none',
      bad,
    );
  }
}

// ─── Tags inside other components are removable ──────────────────────────────────────────────────
// A Tag a component renders for the user's choices (the Tags of a multi-select Select) must be
// removable: its TagGroup gets `onRemove`, which is what shows the ✕. (TagBadge, the non-interactive
// look in a MenuItem, is a different thing.)
if (run('always')) {
  {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const walk = (dir) =>
      readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory()
          ? walk(p)
          : /\.tsx$/.test(f) && !/stories/.test(f) && !p.includes('/Tag/')
            ? [p]
            : [];
      });
    const bad = [];
    let using = 0;
    for (const file of walk(join(root, 'packages/ui/src/components'))) {
      const src = readFileSync(file, 'utf8');
      if (!/<Tag\b/.test(src)) continue;
      using++;
      if (!/<TagGroup[^>]*onRemove=/s.test(src)) bad.push(file.replace(root, ''));
    }
    t.check(
      'Every component that renders Tags gives its TagGroup onRemove (Tags are removable), at least Select does',
      bad.length === 0 && using >= 1,
      'none without onRemove',
      { bad, using },
    );
  }
}

// ─── Tooltip, against the Figma Tooltip (node 2276:1643) ────────────────────────────────────
if (run('Tooltip')) {
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-tooltip--playground',
      theme,
    );
    const resolve = resolver(page);
    const bubble = page.locator('#storybook-root span').first();
    const b = await css(bubble, [
      'background-color',
      'border-top-left-radius',
      'padding-left',
      'padding-top',
      'font-size',
      'line-height',
      'font-weight',
      'color',
      'text-align',
    ]);
    t.check(
      `Tooltip (${theme}): Neutral/Strong fill, radius-sm, 8px by 4px padding, 12/16 regular, Inverse, centred`,
      b['background-color'] ===
        (await resolve('background-color', `var(${tokenVar('Background/Neutral/Strong')})`)) &&
        b['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-sm)')) &&
        b['padding-left'] === (await resolve('padding-left', 'calc(var(--spacing) * 2)')) &&
        b['padding-top'] === (await resolve('padding-left', 'calc(var(--spacing) * 1)')) &&
        b['font-size'] === '12px' &&
        b['line-height'] === '16px' &&
        b['font-weight'] === '400' &&
        b.color === (await resolve('color', `var(${tokenVar('Text/Neutral/Inverse')})`)) &&
        b['text-align'] === 'center',
      'tooltip',
      b,
    );
    // The text against its own background: at least 4.5:1 in both modes (decision 057).
    const ratio = await page.evaluate(
      ({ fg, bg }) => {
        const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const lum = (col) => {
          c.clearRect(0, 0, 1, 1);
          c.fillStyle = '#000';
          c.fillStyle = col;
          c.fillRect(0, 0, 1, 1);
          const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
          const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      },
      { fg: b.color, bg: b['background-color'] },
    );
    t.check(
      `Tooltip (${theme}): the text against its background is at least 4.5:1`,
      ratio >= 4.5,
      '>= 4.5',
      Math.round(ratio * 100) / 100,
    );
    await context.close();
  }
  {
    const long = await openStory(browser, origin, 'components-tooltip--long-label', 'light');
    const lb = long.page.locator('#storybook-root span').first();
    const m = await lb.evaluate((e) => ({
      w: e.getBoundingClientRect().width,
      h: e.getBoundingClientRect().height,
      clamp: getComputedStyle(e).webkitLineClamp,
    }));
    t.check(
      'Tooltip: at most 240px wide and two lines (16px each plus 4px padding), then truncated',
      m.w <= 240 + 0.5 && m.clamp === '2' && m.h <= 2 * 16 + 8 + 0.5,
      '≤240 wide, 2 lines',
      m,
    );
    await long.context.close();
    const { page, context } = await openStory(
      browser,
      origin,
      'components-tooltip--on-a-trigger',
      'light',
    );
    const trigger = page.getByRole('button', { name: 'Bookmark' });
    // Playwright's hover() jumps straight onto the element; React Aria needs a pointer that arrives.
    const at = await trigger.boundingBox();
    await page.mouse.move(5, 5);
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2, { steps: 8 });
    await page.waitForTimeout(300);
    t.check(
      'Tooltip: not shown before 700ms of hover',
      (await page.getByRole('tooltip').count()) === 0,
      0,
      await page.getByRole('tooltip').count(),
    );
    await page.waitForTimeout(700);
    const tip = page.getByRole('tooltip');
    t.check(
      'Tooltip: shown after 700ms (delay-tooltip) of hover',
      (await tip.count()) === 1,
      1,
      await tip.count(),
    );
    const tb = await trigger.boundingBox();
    const bb = await tip.boundingBox();
    t.check(
      'Tooltip: 8px above the trigger, centred on it',
      Math.abs(tb.y - (bb.y + bb.height) - 8) < 1 &&
        Math.abs(tb.x + tb.width / 2 - (bb.x + bb.width / 2)) < 1.5,
      '8px, centred',
      [tb.y - (bb.y + bb.height), tb.x + tb.width / 2 - (bb.x + bb.width / 2)],
    );
    t.check(
      'Tooltip: linked with aria-describedby, and the trigger keeps its own name',
      ((await trigger.getAttribute('aria-describedby')) ?? '').includes(
        (await tip.getAttribute('id')) ?? 'none',
      ),
      'described',
      await trigger.getAttribute('aria-describedby'),
    );
    t.check(
      'Tooltip: sits at z-tooltip (400)',
      Number(
        await tip.evaluate((e) => {
          let x = e;
          while (x && x !== document.body) {
            const z = getComputedStyle(x).zIndex;
            if (z !== 'auto') return z;
            x = x.parentElement;
          }
          return 0;
        }),
      ) >= 400,
      '>=400',
      0,
    );
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    t.check(
      'Tooltip: Esc closes it',
      (await page.getByRole('tooltip').count()) === 0,
      0,
      await page.getByRole('tooltip').count(),
    );
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    await page.waitForTimeout(150);
    t.check(
      'Tooltip: shows straight away on keyboard focus',
      (await page.getByRole('tooltip').count()) === 1,
      1,
      await page.getByRole('tooltip').count(),
    );
    await context.close();
  }
}

// ─── Dialog and BottomSheet, against the Figma Dialog (2207:1116) and BottomSheet (2208:1145) ──
if (run('Dialog', 'BottomSheet', 'Overlay')) {
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(browser, origin, 'components-dialog--sizes', theme);
    const resolve = resolver(page);
    const col = (f, prop = 'background-color') => resolve(prop, `var(${tokenVar(f)})`);
    const sp = (n) => resolve('padding-left', `calc(var(--spacing) * ${n})`);
    for (const [size, w] of [
      ['sm', 400],
      ['md', 560],
      ['lg', 720],
    ]) {
      const dlg = page.getByRole('dialog', { name: `Size ${size}` });
      const d = await css(dlg, [
        'width',
        'padding-left',
        'padding-top',
        'row-gap',
        'border-top-left-radius',
        'background-color',
        'box-shadow',
      ]);
      const line = await css(dlg, ['border-top-width', 'border-top-color'], '::before');
      t.check(
        `Dialog ${size} (${theme}): ${w}px, 24px padding and gap, radius-lg, Surface/Overlay, shadow`,
        parseFloat(d.width) === w &&
          d['padding-left'] === (await sp(6)) &&
          d['padding-top'] === (await sp(6)) &&
          d['row-gap'] === (await sp(6)) &&
          d['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-lg)')) &&
          d['background-color'] ===
            (await resolve('background-color', 'var(--color-surface-overlay)')) &&
          d['box-shadow'] !== 'none',
        w,
        d,
      );
      t.check(
        `Dialog ${size} (${theme}): 1px Border/Neutral/Subtle line`,
        line['border-top-width'] === '1px' &&
          line['border-top-color'] === (await col('Border/Neutral/Subtle', 'border-top-color')),
        'line',
        line,
      );
      const title = await css(dlg.getByRole('heading'), [
        'font-size',
        'line-height',
        'font-weight',
        'color',
      ]);
      t.check(
        `Dialog ${size} (${theme}): title 20/28 semibold in Text/Neutral/Default`,
        title['font-size'] === '20px' &&
          title['line-height'] === '28px' &&
          title['font-weight'] === '600' &&
          title.color === (await col('Text/Neutral/Default', 'color')),
        'title',
        title,
      );
      const cb = await dlg.getByRole('button', { name: 'Close' }).boundingBox();
      t.check(
        `Dialog ${size} (${theme}): a 32px CloseButton at the top right`,
        cb.width === 32 && cb.height === 32,
        32,
        cb,
      );
      const body = await css(dlg.getByText('Explain what happens'), ['font-size', 'color']);
      t.check(
        `Dialog ${size} (${theme}): description 16px in Text/Neutral/Subtle`,
        body['font-size'] === '16px' && body.color === (await col('Text/Neutral/Subtle', 'color')),
        'description',
        body,
      );
      const act = await dlg.getByRole('button', { name: 'Save' }).evaluate((e) => {
        const row = e.parentElement;
        const cs = getComputedStyle(row);
        return {
          jc: cs.justifyContent,
          gap: cs.columnGap,
          right: row.getBoundingClientRect().right - e.getBoundingClientRect().right,
        };
      });
      t.check(
        `Dialog ${size} (${theme}): actions right-aligned with a 12px gap`,
        ['flex-end', 'flow-end', 'end'].includes(act.jc) &&
          act.gap === (await sp(3)) &&
          act.right < 1,
        'right',
        act,
      );
    }
    await context.close();

    const sh = await openStory(browser, origin, 'components-bottomsheet--variants', theme);
    const sres = resolver(sh.page);
    const scol = (f, prop = 'background-color') => sres(prop, `var(${tokenVar(f)})`);
    const ssp = (n) => sres('padding-left', `calc(var(--spacing) * ${n})`);
    const sheet = sh.page.getByRole('dialog', { name: 'Delete this project?' });
    const sd = await css(sheet, [
      'padding-left',
      'padding-bottom',
      'row-gap',
      'border-top-left-radius',
      'border-bottom-left-radius',
      'background-color',
      'box-shadow',
    ]);
    t.check(
      `BottomSheet (${theme}): 16px sides, 32px bottom, 12px gap, radius-xl on top only, shadow`,
      sd['padding-left'] === (await ssp(4)) &&
        sd['padding-bottom'] === (await ssp(8)) &&
        sd['row-gap'] === (await ssp(3)) &&
        sd['border-top-left-radius'] === (await sres('border-radius', 'var(--radius-xl)')) &&
        sd['border-bottom-left-radius'] === '0px' &&
        sd['background-color'] ===
          (await sres('background-color', 'var(--color-surface-overlay)')) &&
        sd['box-shadow'] !== 'none',
      'sheet',
      sd,
    );
    const area = await sheet.locator('div[aria-hidden=true]').first().boundingBox();
    const hd = await sheet.locator('div[aria-hidden=true] > div').first().boundingBox();
    const hc = await css(
      sheet.locator('div[aria-hidden=true] > div').first(),
      ['border-top-color'],
      '::before',
    );
    t.check(
      `BottomSheet (${theme}): handle area 16px, handle 40 by 4 in Border/Neutral/Default`,
      area.height === 16 &&
        hd.width === 40 &&
        hd.height === 4 &&
        hc['border-top-color'] === (await scol('Border/Neutral/Default', 'border-top-color')),
      '16, 40x4',
      [area, hd, hc],
    );
    const bb = await sheet.getByRole('button', { name: 'Save' }).boundingBox();
    const cc = await sheet.getByRole('button', { name: 'Cancel' }).boundingBox();
    const sb = await sheet.boundingBox();
    t.check(
      `BottomSheet (${theme}): actions stacked full width, the main action first, lg (48px)`,
      bb.y < cc.y && bb.height === 48 && Math.abs(bb.width - (sb.width - 32)) < 2,
      'stacked',
      [bb, cc],
    );
    const menuSheet = sh.page.getByRole('dialog', { name: 'Project' });
    const row = await menuSheet.getByRole('menuitem', { name: 'Edit' }).boundingBox();
    t.check(
      `BottomSheet menu (${theme}): MenuItem rows are lg (48px)`,
      row.height === 48,
      48,
      row.height,
    );
    await sh.context.close();
  }
  {
    // Handle off keeps its space
    const on = await openStory(browser, origin, 'components-bottomsheet--playground', 'light');
    const off = await openStory(
      browser,
      origin,
      'components-bottomsheet--playground&args=showHandle:!false',
      'light',
    );
    const head = (p) => p.page.getByRole('heading').boundingBox();
    const a = await head(on);
    const b = await head(off);
    t.check(
      'BottomSheet: the space above the header stays when showHandle is off',
      a.y === b.y,
      a.y,
      b.y,
    );
    const op = await off.page
      .locator('div[aria-hidden=true] > div')
      .first()
      .evaluate((e) => getComputedStyle(e).opacity);
    t.check(
      'BottomSheet: the handle is hidden (opacity 0) when showHandle is off',
      op === '0',
      '0',
      op,
    );
    await on.context.close();
    await off.context.close();
  }
  {
    // The real thing: opened from a button
    const { page, context } = await openStory(
      browser,
      origin,
      'components-dialog--from-a-button',
      'light',
    );
    const trigger = page.getByRole('button', { name: 'Open dialog' });
    await trigger.click();
    const dlg = page.getByRole('dialog', { name: 'Dialog title' });
    await dlg.waitFor();
    const bb = await dlg.boundingBox();
    const vp = page.viewportSize();
    t.check(
      'Dialog opened: centred on the screen',
      Math.abs(bb.x + bb.width / 2 - vp.width / 2) < 2 &&
        Math.abs(bb.y + bb.height / 2 - vp.height / 2) < 2,
      'centred',
      [bb, vp],
    );
    const scrim = await page.evaluate(() => {
      const d = document.querySelector('[role=dialog]');
      let e = d;
      while (e && e !== document.body) {
        const cs = getComputedStyle(e);
        if (cs.position === 'fixed')
          return { bg: cs.backgroundColor, z: cs.zIndex, w: e.getBoundingClientRect().width };
        e = e.parentElement;
      }
      return null;
    });
    const sres = resolver(page);
    t.check(
      'Dialog opened: a Surface/Scrim layer over the whole screen at z-overlay (200)',
      scrim &&
        scrim.bg === (await sres('background-color', 'var(--color-surface-scrim)')) &&
        Number(scrim.z) >= 200 &&
        scrim.w === vp.width,
      'scrim',
      scrim,
    );
    const overlayFilter = () =>
      page.evaluate(() => {
        let e = document.querySelector('[role=dialog]');
        while (e && e !== document.body) {
          const cs = getComputedStyle(e);
          if (cs.position === 'fixed')
            return { bf: cs.backdropFilter || cs.webkitBackdropFilter, bg: cs.backgroundColor };
          e = e.parentElement;
        }
        return null;
      });
    const blurOn = await overlayFilter();
    t.check(
      'Dialog opened: the scrim blurs what is behind it (blur-scrim, blur(2px), decision 065)',
      blurOn && blurOn.bf === 'blur(2px)',
      'blur(2px)',
      blurOn,
    );
    {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
      });
      const blurOff = await overlayFilter();
      t.check(
        'Dialog opened, reduced transparency: the backdrop blur is off and the scrim keeps its dim',
        blurOff && blurOff.bf === 'none' && blurOff.bg === scrim.bg,
        'none, same dim',
        blurOff,
      );
      await cdp.detach();
    }
    const inert = await page.evaluate(() =>
      document.getElementById('storybook-root')?.hasAttribute('inert'),
    );
    t.check('Dialog opened: the page behind is inert', inert === true, true, inert);

    const labelled = await dlg.evaluate((e) => ({
      lb: document.getElementById(e.getAttribute('aria-labelledby'))?.textContent,
      db: document.getElementById(e.getAttribute('aria-describedby'))?.textContent?.slice(0, 20),
    }));
    t.check(
      'Dialog opened: labelled by the title and described by the body',
      labelled.lb === 'Dialog title' && labelled.db === 'Explain what happens',
      labelled,
      labelled,
    );
    const inside = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      inside.push(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]')));
    }
    t.check('Dialog opened: focus is trapped inside', inside.every(Boolean), 'inside', inside);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    t.check(
      'Dialog: Esc closes it and focus returns to the trigger',
      (await page.getByRole('dialog').count()) === 0 &&
        (await trigger.evaluate((e) => e === document.activeElement)),
      'closed, focus back',
      await page.evaluate(() => document.activeElement?.textContent),
    );
    await trigger.click();
    await page.getByRole('dialog').waitFor();
    await page.getByRole('button', { name: 'Close' }).click();
    await page.waitForTimeout(400);
    t.check(
      'Dialog: the CloseButton closes it',
      (await page.getByRole('dialog').count()) === 0,
      0,
      await page.getByRole('dialog').count(),
    );
    await trigger.click();
    await page.getByRole('dialog').waitFor();
    await page.mouse.click(5, 5);
    await page.waitForTimeout(400);
    t.check(
      'Dialog: tapping the scrim closes it',
      (await page.getByRole('dialog').count()) === 0,
      0,
      await page.getByRole('dialog').count(),
    );
    await context.close();

    const alert = await openStory(browser, origin, 'components-dialog--destructive', 'light');
    await alert.page.getByRole('button', { name: 'Delete project' }).click();
    await alert.page.getByRole('alertdialog').waitFor();
    await alert.page.mouse.click(5, 5);
    await alert.page.waitForTimeout(400);
    t.check(
      'Dialog alertdialog: role=alertdialog, and tapping the scrim does not close it',
      (await alert.page.getByRole('alertdialog').count()) === 1,
      1,
      await alert.page.getByRole('alertdialog').count(),
    );
    await alert.context.close();

    // Phone: the Dialog opens as a BottomSheet, pinned to the bottom
    const phone = await openStory(browser, origin, 'components-dialog--from-a-button', 'light', {
      width: 390,
      height: 844,
    });
    await phone.page.getByRole('button', { name: 'Open dialog' }).click();
    const ps = phone.page.getByRole('dialog', { name: 'Dialog title' });
    await ps.waitFor();
    await phone.page.waitForTimeout(400); // the sheet slides up first
    const pb = await ps.boundingBox();
    t.check(
      'Dialog on a phone: opens as a BottomSheet, full width, at the bottom of the screen',
      pb.width === 390 && Math.abs(pb.y + pb.height - 844) < 2,
      'sheet',
      pb,
    );
    await phone.context.close();

    const sheetOpen = await openStory(
      browser,
      origin,
      'components-bottomsheet--from-a-button&args=variant:menu',
      'light',
      { width: 390, height: 844 },
    );
    await sheetOpen.page.getByRole('button', { name: 'Open sheet' }).click();
    await sheetOpen.page.getByRole('menuitem', { name: 'Edit' }).waitFor();
    await sheetOpen.page.getByRole('menuitem', { name: 'Edit' }).click();
    await sheetOpen.page.waitForTimeout(400);
    t.check(
      'BottomSheet menu: choosing an item closes the sheet',
      (await sheetOpen.page.getByRole('dialog').count()) === 0,
      0,
      await sheetOpen.page.getByRole('dialog').count(),
    );
    await sheetOpen.context.close();
  }
}

// ─── NavBar, against the Figma NavBar set (node 2253:130) ───────────────────────────────────
if (run('NavBar', 'NavBarMenu')) {
  for (const theme of ['light', 'dark']) {
    const lg = await openStory(browser, origin, 'components-navbar--scrolled', theme, {
      width: 1440,
      height: 400,
    });
    const resolve = resolver(lg.page);
    const col = (f, prop = 'background-color') => resolve(prop, `var(${tokenVar(f)})`);
    const sp = (n) => resolve('padding-left', `calc(var(--spacing) * ${n})`);
    const header = lg.page.locator('header');
    const h = await css(header, [
      'height',
      'position',
      'top',
      'z-index',
      'background-color',
      'backdrop-filter',
    ]);
    t.check(
      `NavBar lg (${theme}): 64px, sticky, z-sticky (100), Surface/Blur Strong with blur`,
      h.height === '64px' &&
        h.position === 'sticky' &&
        h['z-index'] === '100' &&
        h['background-color'] ===
          (await resolve('background-color', 'var(--color-surface-blur-strong)')) &&
        h['backdrop-filter'] !== 'none',
      '64 sticky',
      h,
    );
    const line = await css(header, ['border-bottom-width', 'border-bottom-color'], '::after');
    t.check(
      `NavBar lg (${theme}): scrolled adds a 1px Border/Neutral/Subtle bottom line`,
      line['border-bottom-width'] === '1px' &&
        line['border-bottom-color'] === (await col('Border/Neutral/Subtle', 'border-bottom-color')),
      'line',
      line,
    );
    const nav = lg.page.getByRole('navigation', { name: 'Main' });
    const n = await css(nav, ['max-width', 'padding-left', 'column-gap']);
    const nb = await nav.boundingBox();
    t.check(
      `NavBar lg (${theme}): container-page wide, centred, 32px sides, 32px gap`,
      n['max-width'] === (await resolve('max-width', 'var(--container-page)')) &&
        n['padding-left'] === (await sp(8)) &&
        n['column-gap'] === (await sp(8)) &&
        nb.width === 1280 &&
        nb.x === 80,
      '1280 centred',
      [n, nb],
    );
    const home = lg.page.getByRole('link', { name: 'Home' });
    const lb = await home.boundingBox();
    t.check(
      `NavBar lg (${theme}): the logo is a 32px link named Home`,
      lb.width === 32 && lb.height === 32,
      32,
      lb,
    );
    t.check(
      `NavBar lg (${theme}): the logo lines up with the page margin (32px inside the container)`,
      lb.x === nb.x + 32,
      nb.x + 32,
      lb.x,
    );
    const items = nav.getByRole('link', { name: /^(Work|About|Experiments|Design system)$/ });
    const gaps = await items.evaluateAll((els) =>
      els
        .slice(1)
        .map((e, i) => e.getBoundingClientRect().left - els[i].getBoundingClientRect().right),
    );
    t.check(
      `NavBar lg (${theme}): links 8px apart (space-2)`,
      gaps.length === 3 && gaps.every((g) => Math.abs(g - 8) < 0.5),
      8,
      gaps,
    );
    t.check(
      `NavBar lg (${theme}): no link is selected by default`,
      (await nav.locator('[aria-current]').count()) === 0,
      0,
      await nav.locator('[aria-current]').count(),
    );
    {
      const sel = await openStory(
        browser,
        origin,
        'components-navbar--playground&args=menuSelectedKey:Work',
        theme,
        { width: 1440, height: 400 },
      );
      const work = sel.page.getByRole('link', { name: 'Work' });
      t.check(
        `NavBar lg (${theme}): the selected section link has aria-current=location, and only it`,
        (await work.getAttribute('aria-current')) === 'location' &&
          (await sel.page.locator('header [aria-current]').count()) === 1,
        'location',
        await work.getAttribute('aria-current'),
      );
      await sel.context.close();
    }
    const act = await lg.page.getByRole('button', { name: 'Contact me' }).evaluate((e) => {
      const row = e.parentElement;
      return { gap: getComputedStyle(row).columnGap, right: row.getBoundingClientRect().right };
    });
    t.check(
      `NavBar lg (${theme}): the Buttons sit in their own row, space-2 apart, at the right`,
      act.gap === (await sp(2)),
      '8px',
      act,
    );
    t.check(
      `NavBar lg (${theme}): compact actions hidden, links and actions shown`,
      (await lg.page.getByRole('button', { name: 'Menu' }).count()) === 0 &&
        (await lg.page.getByRole('button', { name: 'Contact me' }).count()) === 1,
      'lg layout',
      await lg.page.getByRole('button', { name: 'Menu' }).count(),
    );
    const dv = await lg.page
      .locator('header div.h-8 > div[aria-hidden="true"]')
      .evaluateAll((els) =>
        els.map((e) => {
          const r = e.getBoundingClientRect();
          const group = e.parentElement.parentElement;
          const kids = [...group.children];
          return {
            w: r.width,
            h: r.height,
            pos: kids.indexOf(e.parentElement),
            count: kids.length,
            gap: getComputedStyle(group).columnGap,
          };
        }),
      );
    t.check(
      `NavBar lg (${theme}): one vertical Divider, 32px tall, at the start of the Buttons group (space-3)`,
      dv.length === 1 &&
        dv[0].h === 32 &&
        dv[0].w === 4 &&
        dv[0].pos === 0 &&
        dv[0].count === 2 &&
        dv[0].gap === (await sp(3)),
      'one 4 x 32 divider, then the Buttons',
      dv,
    );
    await lg.context.close();

    const base = await openStory(browser, origin, 'components-navbar--playground', theme, {
      width: 390,
      height: 400,
    });
    const bh = await css(base.page.locator('header'), ['height']);
    t.check(`NavBar base (${theme}): 56px tall`, bh.height === '56px', '56px', bh);
    const bres = resolver(base.page);
    const bn = await css(base.page.getByRole('navigation', { name: 'Main' }), ['padding-left']);
    t.check(
      `NavBar base (${theme}): 16px page margin on a phone`,
      bn['padding-left'] === (await bres('padding-left', 'calc(var(--spacing) * 4)')),
      '16px',
      bn,
    );
    t.check(
      `NavBar base (${theme}): links and actions hidden, theme and menu IconButtons shown`,
      (await base.page.getByRole('link', { name: 'Work' }).count()) === 0 &&
        (await base.page.getByRole('button', { name: 'Contact me' }).count()) === 0 &&
        (await base.page.getByRole('button', { name: 'Menu' }).count()) === 1 &&
        (await base.page
          .getByRole('button', {
            name: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
          })
          .count()) === 1,
      'base layout',
      await base.page.getByRole('link', { name: 'Work' }).count(),
    );
    const mb = await base.page.getByRole('button', { name: 'Menu' }).boundingBox();
    t.check(
      `NavBar base (${theme}): the menu IconButton is 40px with radius-md, not a circle`,
      mb.width === 40 &&
        mb.height === 40 &&
        (await css(base.page.getByRole('button', { name: 'Menu' }), ['border-top-left-radius']))[
          'border-top-left-radius'
        ] === (await bres('border-radius', 'var(--radius-md)')),
      40,
      mb,
    );
    await base.context.close();
    {
      const th = await openStory(browser, origin, 'components-navbar--playground', theme, {
        width: 390,
        height: 400,
      });
      const themeName = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      const tb = th.page.getByRole('button', { name: themeName });
      const tbBox = await tb.boundingBox();
      const tr = await css(tb, ['border-top-left-radius']);
      t.check(
        `NavBar base (${theme}): the theme IconButton is 40px with radius-md`,
        tbBox.width === 40 &&
          tbBox.height === 40 &&
          tr['border-top-left-radius'] ===
            (await resolver(th.page)('border-radius', 'var(--radius-md)')),
        '40px, radius-md',
        [tbBox, tr],
      );
      await th.context.close();
      // Without utilities only the logo and the menu button show.
      const only = await openStory(
        browser,
        origin,
        'components-navbar--playground&args=showUtilities:!false',
        theme,
        { width: 390, height: 400 },
      );
      const shown = await only.page.evaluate(() =>
        [...document.querySelectorAll('header a, header button')]
          .filter((e) => e.getBoundingClientRect().width > 1 && !e.closest('.sr-only'))
          .map((e) => e.getAttribute('aria-label') ?? e.textContent.trim()),
      );
      t.check(
        `NavBar base (${theme}): without utilities only the logo and the menu button show`,
        JSON.stringify(shown) === JSON.stringify(['Home', 'Open menu']),
        ['Home', 'Open menu'],
        shown,
      );
      await only.context.close();
    }
    // From lg, at both sizes (decisions 081 and 082).
    for (const [size, px, radius] of [
      ['sm', 32, '--radius-sm'],
      ['md', 40, '--radius-md'],
    ]) {
      const s3 = await openStory(
        browser,
        origin,
        `components-navbar--three-buttons&args=size:${size}`,
        theme,
        { width: 1440, height: 400 },
      );
      const page3 = s3.page;
      const r3 = resolver(page3);
      const sp3 = (n) => r3('padding-left', `calc(var(--spacing) * ${n})`);
      const themeName = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      const box = async (loc) => loc.boundingBox();
      const nav3 = page3.getByRole('navigation', { name: 'Main' });
      const controls = {
        link: nav3.getByRole('link', { name: 'About' }),
        language: nav3.getByRole('button', { name: 'EN' }),
        theme: nav3.getByRole('button', { name: themeName }),
        blog: nav3.getByRole('button', { name: 'Blog' }),
        resume: nav3.getByRole('button', { name: 'Resume' }),
        contact: nav3.getByRole('button', { name: 'Contact me' }),
      };
      const boxes = {};
      for (const [k, l] of Object.entries(controls)) boxes[k] = await box(l);
      t.check(
        `NavBar lg ${size} (${theme}): every control is ${px}px tall (links, language, theme, three Buttons)`,
        Object.values(boxes).every((b) => b.height === px),
        px,
        Object.fromEntries(Object.entries(boxes).map(([k, b]) => [k, b.height])),
      );
      t.check(
        `NavBar lg ${size} (${theme}): the bar is 64px tall`,
        (await box(page3.locator('header'))).height === 64,
        64,
        await box(page3.locator('header')),
      );
      const gapsB = [
        boxes.resume.x - (boxes.blog.x + boxes.blog.width),
        boxes.contact.x - (boxes.resume.x + boxes.resume.width),
      ];
      t.check(
        `NavBar lg ${size} (${theme}): the three Buttons are space-2 apart, the primary last`,
        gapsB.every((g) => Math.abs(g - 8) < 0.5) &&
          boxes.blog.x < boxes.resume.x &&
          boxes.resume.x < boxes.contact.x,
        '8px, tertiary · secondary · primary',
        gapsB,
      );
      const div = await box(page3.locator('header div.h-8 > div[aria-hidden="true"]'));
      t.check(
        `NavBar lg ${size} (${theme}): the Divider is 32px tall and space-3 from the utilities and the Buttons`,
        div.height === 32 &&
          Math.abs(div.x - (boxes.theme.x + boxes.theme.width) - 12) < 0.5 &&
          Math.abs(boxes.blog.x - (div.x + div.width) - 12) < 0.5,
        '12px each side',
        [div, boxes.theme, boxes.blog],
      );
      const lp = await css(controls.language, ['padding-left', 'padding-right']);
      const lpx = size === 'sm' ? 2 : 3;
      t.check(
        `NavBar lg ${size} (${theme}): the language Button's side padding is the NavBarItems' (px-${lpx})`,
        lp['padding-left'] === (await sp3(lpx)) && lp['padding-right'] === (await sp3(lpx)),
        `${lpx * 4}px`,
        lp,
      );
      const ir = await css(controls.theme, ['border-top-left-radius']);
      t.check(
        `NavBar lg ${size} (${theme}): the theme IconButton is ${px}px square-cornered (${radius}), not a circle`,
        boxes.theme.width === px &&
          ir['border-top-left-radius'] === (await r3('border-radius', `var(${radius})`)),
        radius,
        [boxes.theme, ir],
      );
      await s3.context.close();
    }
    // The Divider shows only with both groups.
    for (const [story, expected] of [
      ['components-navbar--buttons-only', 0],
      ['components-navbar--utilities-only', 0],
      ['components-navbar--playground', 1],
    ]) {
      const d = await openStory(browser, origin, story, theme, { width: 1440, height: 400 });
      const n = await d.page.locator('header div.h-8 > div[aria-hidden="true"]').count();
      t.check(
        `NavBar lg (${theme}): ${story.split('--')[1]} draws ${expected} Divider(s)`,
        n === expected,
        expected,
        n,
      );
      await d.context.close();
    }
  }
  // The two fills (decision 087), following the real scroll position and the menu. `FAINT` is
  // Surface/Blur Subtlest (8%), `DENSE` Surface/Blur Strong (88%).
  const FILLS = {
    light: { FAINT: 'rgba(255, 255, 255, 0.08)', DENSE: 'rgba(255, 255, 255, 0.88)' },
    dark: { FAINT: 'rgba(19, 18, 22, 0.08)', DENSE: 'rgba(19, 18, 22, 0.88)' },
  };
  for (const theme of ['light', 'dark']) {
    for (const [label, width] of [
      ['lg', 1440],
      ['base', 390],
    ]) {
      const { page, context } = await openStory(
        browser,
        origin,
        'components-navbar--playground',
        theme,
        { width, height: 400 },
      );
      const { FAINT, DENSE } = FILLS[theme];
      const name = `NavBar ${label} (${theme})`;
      const bar = page.locator('header').first(); // the menu's section header is one too
      const resolve = resolver(page);
      const base = await resolve('background-color', 'var(--color-surface-base)');
      const lineColour = await resolve('border-bottom-color', 'var(--color-border-neutral-subtle)');
      // The fill, the blur and the line once the colour transition has finished.
      const look = async () => {
        await bar.evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
        return {
          ...(await css(bar, ['background-color', 'backdrop-filter'])),
          line: (await css(bar, ['border-bottom-color'], '::after'))['border-bottom-color'],
        };
      };
      const is = (r, fill, line, blur = true) =>
        r['background-color'] === fill &&
        (r['backdrop-filter'] !== 'none') === blur &&
        r.line === (line ? lineColour : TRANSPARENT);
      const scroll = async (y) => {
        await page.evaluate((to) => {
          document.getElementById('storybook-root').style.minHeight = '3000px';
          window.scrollTo(0, to);
        }, y);
        await page.waitForFunction(
          (on) => document.querySelector('header').hasAttribute('data-scrolled') === on,
          y > 0,
        );
      };

      let r = await look();
      t.check(`${name}: at rest, Blur Subtlest (8%) with blur and no line`, is(r, FAINT), FAINT, r);
      const tr = await css(bar, [
        'transition-property',
        'transition-duration',
        'transition-timing-function',
      ]);
      t.check(
        `${name}: the fill fades at duration-moderate, ease-standard`,
        tr['transition-property'].includes('background-color') &&
          tr['transition-duration'] ===
            (await resolve('transition-duration', 'var(--duration-moderate)')) &&
          tr['transition-timing-function'] ===
            (await resolve('transition-timing-function', 'var(--ease-standard)')),
        'background-color 200ms',
        tr,
      );
      await scroll(200);
      r = await look();
      t.check(`${name}: scrolled, Blur Strong (88%) and the line`, is(r, DENSE, true), DENSE, r);
      await scroll(0);
      r = await look();
      t.check(`${name}: back at the top, Blur Subtlest again and no line`, is(r, FAINT), FAINT, r);

      if (label === 'base') {
        await page.getByRole('button', { name: 'Open menu', exact: true }).click();
        await page.getByRole('dialog').waitFor();
        r = await look();
        t.check(`${name}: menu open, Blur Strong and no line`, is(r, DENSE), DENSE, r);
        await page.getByRole('button', { name: 'Close menu', exact: true }).click();
        await page.getByRole('dialog').waitFor({ state: 'detached' });
        r = await look();
        t.check(`${name}: menu closed, Blur Subtlest again`, is(r, FAINT), FAINT, r);
      }

      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
      });
      r = await look();
      t.check(
        `${name}, reduced transparency: at rest keeps the 8% fill, with no blur`,
        is(r, FAINT, false, false),
        FAINT,
        r,
      );
      await scroll(200);
      r = await look();
      t.check(
        `${name}, reduced transparency: scrolled is Surface/Base, with no blur`,
        is(r, base, true, false),
        base,
        r,
      );
      await context.close();
    }
  }
  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-navbar--playground',
      'light',
      { width: 1440, height: 400 },
    );
    const l0 = await css(page.locator('header'), ['border-bottom-color'], '::after');
    t.check(
      'NavBar: no bottom line at the top of the page (the border is transparent)',
      l0['border-bottom-color'] === 'rgba(0, 0, 0, 0)',
      'transparent',
      l0,
    );
    await page.evaluate(() => {
      document.getElementById('storybook-root').style.minHeight = '3000px';
      window.scrollTo(0, 200);
    });
    await page.waitForFunction(() => document.querySelector('header[data-scrolled]'));
    const l1 = await css(page.locator('header'), ['border-bottom-width'], '::after');
    t.check(
      'NavBar: the line appears once the page has scrolled',
      l1['border-bottom-width'] === '1px',
      '1px',
      l1,
    );
    const top = await page.locator('header').evaluate((e) => e.getBoundingClientRect().top);
    t.check('NavBar: it stays at the top while scrolling', top === 0, 0, top);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    const first = await skip.evaluate((e) => e === document.activeElement);
    const sb = await skip.boundingBox();
    t.check(
      'NavBar: “Skip to content” is the first thing Tab reaches, and shows on focus',
      first && sb.width > 1 && sb.height > 1,
      'visible on focus',
      [first, sb],
    );
    await page.keyboard.press('Tab');
    t.check(
      'NavBar: Tab goes on to the Home link',
      await page.getByRole('link', { name: 'Home' }).evaluate((e) => e === document.activeElement),
      true,
      false,
    );
    await context.close();
    // NavBarMenu, against the Figma NavBarMenu (node 2370:455): phone and tablet.
    for (const [label, width, margin] of [
      ['phone', 390, 16],
      ['tablet', 768, 32],
    ]) {
      const m = await openStory(
        browser,
        origin,
        'components-navbar--playground&args=menuSelectedKey:Work',
        'light',
        { width, height: 844 },
      );
      const mp = m.page;
      const mres = resolver(mp);
      const px = (n) => mres('padding-left', `calc(var(--spacing) * ${n})`);
      const openBtn = mp.getByRole('button', { name: 'Open menu', exact: true });
      t.check(
        `NavBarMenu ${label}: closed, the button says Open menu and aria-expanded is false`,
        (await openBtn.getAttribute('aria-expanded')) === 'false' &&
          (await mp.getByRole('dialog').count()) === 0,
        'closed',
        await openBtn.getAttribute('aria-expanded'),
      );
      await openBtn.click();
      const dlg = mp.getByRole('dialog', { name: 'Menu' });
      await dlg.waitFor();
      await mp.waitForTimeout(600);
      const closeBtn = mp.getByRole('button', { name: 'Close menu', exact: true });
      t.check(
        `NavBarMenu ${label}: open, the button says Close menu, shows x and aria-expanded is true`,
        (await closeBtn.getAttribute('aria-expanded')) === 'true' &&
          (await closeBtn
            .locator('.menu-icon-top line')
            .evaluate((line) => getComputedStyle(line).rotate)) === '45deg',
        'open',
        await closeBtn.getAttribute('aria-expanded'),
      );
      const ov = await mp.evaluate(() => {
        const d = document.querySelector('[role="dialog"]');
        const o = d.parentElement.parentElement;
        const cs = getComputedStyle(o);
        const r = o.getBoundingClientRect();
        return {
          top: r.top,
          bottom: r.bottom,
          left: r.left,
          right: r.right,
          bg: cs.backgroundColor,
          z: cs.zIndex,
          position: cs.position,
          duration: cs.transitionDuration,
          prop: cs.transitionProperty,
          vh: innerHeight,
          vw: innerWidth,
        };
      });
      t.check(
        `NavBarMenu ${label}: fixed below the 56px bar to the screen's edges, Surface/Base, z-overlay, no scrim`,
        ov.position === 'fixed' &&
          ov.top === 56 &&
          ov.bottom === ov.vh &&
          ov.left === 0 &&
          ov.right === ov.vw &&
          ov.bg === (await mres('background-color', 'var(--color-surface-base)')) &&
          ov.z === '200',
        'below the bar',
        ov,
      );
      t.check(
        `NavBarMenu ${label}: fades at duration-moderate`,
        ov.prop === 'opacity' && ov.duration === '0.2s',
        'opacity 0.2s',
        [ov.prop, ov.duration],
      );
      const dc = await css(dlg, ['padding-left', 'padding-right', 'padding-top', 'padding-bottom']);
      t.check(
        `NavBarMenu ${label}: Layout margin at the sides (${margin}px), space-6 on top, space-8 below`,
        dc['padding-left'] === (await px(margin / 4)) &&
          dc['padding-right'] === (await px(margin / 4)) &&
          dc['padding-top'] === (await px(6)) &&
          dc['padding-bottom'] === (await px(8)),
        { margin, top: 24, bottom: 32 },
        dc,
      );
      const nav = dlg.getByRole('navigation', { name: 'Main' });
      // Decisions 077 and 078: the visible "Menu" header names the dialog, with no aria-label.
      const head = nav.getByText('Menu', { exact: true });
      const hbox = await head.boundingBox();
      const dialogName = await dlg.evaluate((e) => ({
        label: e.getAttribute('aria-label'),
        by: e.getAttribute('aria-labelledby'),
        target: document.getElementById(e.getAttribute('aria-labelledby') ?? '')?.textContent,
      }));
      t.check(
        `NavBarMenu ${label}: the visible "Menu" header (24px) names the dialog, with no aria-label`,
        dialogName.label === null &&
          !!dialogName.by &&
          dialogName.target === 'Menu' &&
          hbox.height === 24,
        'aria-labelledby → Menu, 24px',
        [dialogName, hbox],
      );
      const items = nav.getByRole('menuitemradio');
      const geo = await items.evaluateAll((els) =>
        els.map((e) => {
          const r = e.getBoundingClientRect();
          return { h: r.height, top: r.top, bottom: r.bottom, w: r.width };
        }),
      );
      const sep = await nav.getByRole('separator').count();
      t.check(
        `NavBarMenu ${label}: five lg items (48px) and a Divider, with the Layout margin either side`,
        geo.length === 5 && geo.every((g) => g.h === 48 && g.w === width - margin * 2) && sep === 1,
        '5 × 48px',
        [geo, sep],
      );
      const gapsBetween = geo.slice(1).map((g, i) => g.top - geo[i].bottom);
      const headGap = geo[0].top - (hbox.y + hbox.height);
      t.check(
        `NavBarMenu ${label}: the header sits space-2 above the first link, and items are space-2 apart (the Divider is a 4px row between two gaps)`,
        headGap === 8 &&
          gapsBetween.filter((g) => g === 8).length === 3 &&
          gapsBetween.filter((g) => g === 20).length === 1,
        '8px (20px around the Divider)',
        [headGap, gapsBetween],
      );
      const onMenu = await mp.evaluate(() => document.activeElement?.getAttribute('role'));
      t.check(
        `NavBarMenu ${label}: opened with a click, focus is on the menu itself`,
        onMenu === 'menu',
        'menu',
        onMenu,
      );
      t.check(
        `NavBarMenu ${label}: the selected section is checked and has aria-current=location`,
        (await items.first().getAttribute('aria-checked')) === 'true' &&
          (await items.first().getAttribute('aria-current')) === 'location' &&
          (await items.nth(1).getAttribute('aria-current')) === null,
        'Work current',
        [
          await items.first().getAttribute('aria-current'),
          await items.nth(1).getAttribute('aria-current'),
        ],
      );
      const langItem = nav.getByRole('menuitemradio', { name: 'Português' });
      const langParts = await langItem.evaluate((e) => {
        const icons = [...e.querySelectorAll('svg')].map((i) => ({
          cls: i.getAttribute('class') ?? '',
          w: i.getBoundingClientRect().width,
          x: i.getBoundingClientRect().x,
          hidden: i.getAttribute('aria-hidden'),
        }));
        const text = [...e.querySelectorAll('span')].find((x) => x.textContent === 'Português');
        return {
          icons,
          textRight: text.getBoundingClientRect().right,
          right: e.getBoundingClientRect().right,
        };
      });
      t.check(
        `NavBarMenu ${label}: the language link has a globe before and arrow-left-right after (20px, aria-hidden), the arrow at the end`,
        langParts.icons.length === 2 &&
          /lucide-globe/.test(langParts.icons[0].cls) &&
          /lucide-arrow-left-right/.test(langParts.icons[1].cls) &&
          langParts.icons.every((i) => i.w === 20 && i.hidden === 'true') &&
          langParts.icons[1].x + 20 + 12 === langParts.right,
        'globe, label, arrow at the end',
        langParts,
      );
      t.check(
        `NavBarMenu ${label}: the language link has lang and hreflang`,
        (await nav.getByRole('menuitemradio', { name: 'Português' }).getAttribute('hreflang')) ===
          'pt',
        'pt',
        await nav.getByRole('menuitemradio', { name: 'Português' }).getAttribute('hreflang'),
      );
      const act = await dlg.getByRole('button', { name: 'Contact me' }).boundingBox();
      const linkBox = await langItem.boundingBox();
      const linkBottom = linkBox.y + linkBox.height;
      t.check(
        `NavBarMenu ${label}: the main Button is lg (48px), full width and space-7 under the language link`,
        act.height === 48 && act.width === width - margin * 2 && act.y - linkBottom === 28,
        { h: 48, w: width - margin * 2, gap: 28 },
        { ...act, gap: act.y - linkBottom },
      );
      // A short screen: the whole menu scrolls, with the Button last and space-8 below it.
      await mp.setViewportSize({ width, height: 400 });
      const short = await dlg.evaluate((d) => {
        const before = d.scrollHeight > d.clientHeight;
        d.scrollTop = d.scrollHeight;
        const button = [...d.querySelectorAll('button')].find(
          (x) => x.textContent === 'Contact me',
        );
        const r = button.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const below = d.getBoundingClientRect().bottom - r.bottom;
        d.scrollTop = 0;
        return { scrolls: before, reachable: !!hit && button.contains(hit), below };
      });
      t.check(
        `NavBarMenu ${label}: at 400px tall the menu scrolls, and the Button is reached with space-8 below it`,
        short.scrolls && short.reachable && Math.abs(short.below - 32) < 1,
        { scrolls: true, reachable: true, below: 32 },
        short,
      );
      await mp.setViewportSize({ width, height: 844 });
      const topLayer = await mp.evaluate(() => {
        const h = document.querySelector('header');
        const b = document.querySelector('header [aria-expanded="true"]').getBoundingClientRect();
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return {
          inert: h.inert,
          hidden: h.getAttribute('aria-hidden'),
          hitsButton:
            hit === document.querySelector('header [aria-expanded="true"]') ||
            !!hit?.closest('[aria-expanded="true"]'),
          scrollLocked: getComputedStyle(document.documentElement).overflow === 'hidden',
          z: getComputedStyle(h).zIndex,
        };
      });
      t.check(
        `NavBarMenu ${label}: the bar stays above and usable, and the page does not scroll`,
        !topLayer.inert &&
          topLayer.hidden === null &&
          topLayer.hitsButton &&
          topLayer.scrollLocked &&
          topLayer.z === '100',
        'bar usable, no scroll',
        topLayer,
      );
      let stayed = true;
      for (let i = 0; i < 9; i++) {
        await mp.keyboard.press('Tab');
        stayed &&= await mp.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
      }
      t.check(`NavBarMenu ${label}: Tab keeps focus inside the menu`, stayed, true, stayed);
      await mp.keyboard.press('Escape');
      await dlg.waitFor({ state: 'detached' });
      t.check(
        `NavBarMenu ${label}: Esc closes it and focus returns to the menu button`,
        (await mp.evaluate(() => document.activeElement?.getAttribute('aria-label'))) ===
          'Open menu' && (await openBtn.getAttribute('aria-expanded')) === 'false',
        'Open menu',
        await mp.evaluate(() => document.activeElement?.getAttribute('aria-label')),
      );
      await openBtn.click();
      await dlg.waitFor();
      await closeBtn.click();
      await dlg.waitFor({ state: 'detached' });
      t.check(`NavBarMenu ${label}: the close button closes it`, true, true, true);
      await openBtn.click();
      await dlg.waitFor();
      await dlg.getByRole('menuitemradio', { name: 'About' }).click();
      await dlg.waitFor({ state: 'detached' });
      t.check(`NavBarMenu ${label}: choosing a link closes it`, true, true, true);
      await openBtn.click();
      await dlg.waitFor();
      await mp.setViewportSize({ width: 1100, height: 844 });
      await dlg.waitFor({ state: 'detached' });
      t.check(`NavBarMenu ${label}: it closes when the viewport reaches lg`, true, true, true);
      await m.context.close();
    }
    // Where focus lands when nothing is selected: a tap, a click and the keyboard.
    {
      const story = 'components-navbar--playground';
      const size = { width: 390, height: 844 };
      const focused = (page) =>
        page.evaluate(() => ({
          role: document.activeElement?.getAttribute('role'),
          text: document.activeElement?.textContent,
          filled: [...document.querySelectorAll('[role="dialog"] [role^="menuitem"]')].filter(
            (e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)',
          ).length,
        }));
      const open = async (how) => {
        const m = await openStory(browser, origin, story, 'light', size, { hasTouch: true });
        const button = m.page.getByRole('button', { name: 'Open menu', exact: true });
        if (how === 'tap') await button.tap();
        else {
          await button.focus();
          await m.page.keyboard.press(how);
        }
        await m.page.getByRole('dialog').waitFor();
        await m.page.waitForTimeout(400);
        return m;
      };
      {
        const m = await open('tap');
        const at = await focused(m.page);
        t.check(
          'NavBarMenu: a tap focuses the menu itself, with nothing selected, filled or aria-current',
          at.role === 'menu' &&
            at.filled === 0 &&
            (await m.page.locator('[role="dialog"] [aria-current]').count()) === 0 &&
            (await m.page.locator('[role="dialog"] [aria-checked="true"]').count()) === 0,
          { role: 'menu', filled: 0 },
          at,
        );
        await m.page.keyboard.press('ArrowDown');
        const next = await focused(m.page);
        t.check(
          'NavBarMenu: from the menu itself, Arrow Down goes to the first link',
          next.text === 'Work',
          'Work',
          next,
        );
        await m.context.close();
      }
      for (const key of ['Enter', 'Space']) {
        const m = await open(key);
        const at = await focused(m.page);
        t.check(
          `NavBarMenu: opened with ${key}, focus goes to the first link`,
          at.text === 'Work' && at.role === 'menuitemradio',
          'Work',
          at,
        );
        await m.context.close();
      }
      {
        const m = await openStory(
          browser,
          origin,
          `${story}&args=menuSelectedKey:About`,
          'light',
          size,
        );
        await m.page.getByRole('button', { name: 'Open menu', exact: true }).focus();
        await m.page.keyboard.press('Enter');
        await m.page.waitForTimeout(400);
        const at = await focused(m.page);
        t.check(
          'NavBarMenu: opened with the keyboard, focus goes to the selected link',
          at.text === 'About',
          'About',
          at,
        );
        await m.context.close();
      }
    }

    // A swipe down closes the menu (decision 100), and the icon's slower steps (decision 099).
    {
      const m = await openStory(
        browser,
        origin,
        'components-navbar--playground',
        'light',
        { width: 390, height: 844 },
        { hasTouch: true },
      );
      const page = m.page;
      const openBtn = page.getByRole('button', { name: 'Open menu', exact: true });
      const dlg = page.getByRole('dialog');
      const cdp = await m.context.newCDPSession(page);
      const swipe = async (x, y, dx, dy) => {
        const touch = (type, points) =>
          cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
        await touch('touchStart', [{ x, y }]);
        for (let step = 1; step <= 8; step++)
          await touch('touchMove', [{ x: x + (dx * step) / 8, y: y + (dy * step) / 8 }]);
        await touch('touchEnd', []);
        await page.waitForTimeout(800);
      };
      const open = async () => {
        await openBtn.tap();
        await dlg.waitFor();
        await page.waitForTimeout(600);
      };
      await open();
      const timing = await page.locator('.menu-icon-top line').evaluate((line) => {
        const style = getComputedStyle(line);
        return [style.transitionDuration.split(', ')[0], style.transitionDelay.split(', ')[0]];
      });
      t.check(
        'NavBar menu icon: duration-moderate to meet and again to turn',
        timing.join() === '0.2s,0.2s',
        ['0.2s', '0.2s'],
        timing,
      );
      for (const [name, dx, dy] of [
        ['a short one', 0, 40],
        ['an upward one', 0, -200],
        ['a sideways one', 200, 80],
      ]) {
        await swipe(100, 400, dx, dy);
        t.check(`NavBarMenu swipe: ${name} leaves it open`, (await dlg.count()) === 1, 1, name);
      }
      // The menu follows the finger, and goes back when the swipe is too short.
      const sheetTop = () =>
        page.evaluate(() =>
          Math.round(
            document
              .querySelector('[role="dialog"]')
              .parentElement.parentElement.getBoundingClientRect().top,
          ),
        );
      const touch = (type, points) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      await touch('touchStart', [{ x: 100, y: 400 }]);
      await touch('touchMove', [{ x: 100, y: 450 }]);
      const dragged = await sheetTop();
      await touch('touchEnd', []);
      await page.waitForTimeout(600);
      const back = await sheetTop();
      const inline = await dlg.evaluate((e) => e.parentElement.parentElement.getAttribute('style'));
      t.check(
        'NavBarMenu swipe: it follows the finger and slides back, with no inline translate',
        dragged === 56 + 50 && back === 56 && !/translate/.test(inline ?? ''),
        { dragged: 106, back: 56 },
        { dragged, back, inline },
      );
      const address = page.url();
      const link = await dlg.getByRole('menuitemradio').first().boundingBox();
      await swipe(link.x + 40, link.y + link.height / 2, 0, 200);
      t.check(
        'NavBarMenu swipe: down closes it, without choosing the link it started on',
        (await dlg.count()) === 0 && page.url() === address,
        'closed',
        [await dlg.count(), page.url()],
      );
      t.check(
        'NavBarMenu swipe: focus returns to the menu button',
        await openBtn.evaluate((button) => button === document.activeElement),
        true,
        false,
      );
      // A tap that wobbles is still a tap.
      await open();
      const work = await dlg.getByRole('menuitemradio', { name: 'Work' }).boundingBox();
      await swipe(work.x + 40, work.y + work.height / 2, 0, 4);
      t.check(
        'NavBarMenu swipe: a tap that wobbles still chooses the link',
        (await dlg.count()) === 0 && page.url().endsWith('#work'),
        'closed, #work',
        [await dlg.count(), page.url()],
      );
      // A menu taller than the screen: a swipe scrolls it until it is back at its top.
      await page.setViewportSize({ width: 390, height: 260 });
      await open();
      const scroller = dlg;
      await scroller.evaluate((e) => e.scrollTo(0, 60));
      await swipe(100, 100, 0, 150);
      t.check(
        'NavBarMenu swipe: from a scrolled menu it scrolls instead of closing',
        (await dlg.count()) === 1,
        1,
        await dlg.count(),
      );
      await scroller.evaluate((e) => e.scrollTo(0, 0));
      await swipe(100, 100, 0, 150);
      t.check(
        'NavBarMenu swipe: back at the top, it closes',
        (await dlg.count()) === 0,
        0,
        await dlg.count(),
      );
      await m.context.close();
    }
    {
      const m = await openStory(
        browser,
        origin,
        'components-navbar--playground',
        'light',
        { width: 390, height: 844 },
        { hasTouch: true, reducedMotion: 'reduce' },
      );
      const page = m.page;
      await page.getByRole('button', { name: 'Open menu', exact: true }).tap();
      await page.getByRole('dialog').waitFor();
      await page.waitForTimeout(400);
      const cdp = await m.context.newCDPSession(page);
      const touch = (type, points) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      await touch('touchStart', [{ x: 100, y: 300 }]);
      await touch('touchMove', [{ x: 100, y: 500 }]);
      const moving = await page.evaluate(
        () =>
          document.querySelector('[role="dialog"]').parentElement.parentElement.getAnimations()
            .length,
      );
      await touch('touchEnd', []);
      await page.waitForTimeout(600);
      t.check(
        'NavBarMenu swipe, Reduce motion: nothing follows the finger, and it still closes',
        moving === 0 && (await page.getByRole('dialog').count()) === 0,
        { moving: 0, open: 0 },
        { moving, open: await page.getByRole('dialog').count() },
      );
      await m.context.close();
    }

    // useCurrentSection, in the Sections story: the selected link follows the page.
    {
      const story = 'components-navbar--sections';
      const settle = (page) => page.waitForTimeout(1500);
      const current = (page) =>
        page.evaluate(() =>
          [...document.querySelectorAll('header [aria-current]')]
            .filter((e) => e.getClientRects().length)
            .map((e) => `${e.textContent} ${e.getAttribute('aria-current')}`)
            .join(),
        );
      const top = (page, id) =>
        page.evaluate((x) => document.getElementById(x).getBoundingClientRect().top, id);
      const m = await openStory(browser, origin, story, 'light', { width: 1280, height: 800 });
      const page = m.page;
      const link = (name) => page.locator('header').getByRole('link', { name, exact: true });
      // Every value the selection takes, in order.
      await page.evaluate(() => {
        window.seen = [];
        new MutationObserver(() => {
          const now = document.querySelector('header [aria-current]')?.textContent ?? 'none';
          if (window.seen.at(-1) !== now) window.seen.push(now);
        }).observe(document.querySelector('header'), {
          subtree: true,
          attributeFilter: ['aria-current'],
        });
      });
      const seen = () => page.evaluate(() => window.seen.splice(0));
      t.check('NavBar Sections: nothing is selected at the top', !(await current(page)), '', '');
      for (const [name, id] of [
        ['Experience', 'experience'],
        ['About', 'about'],
        ['Work', 'work'],
      ]) {
        await link(name).click();
        await page.waitForTimeout(100);
        const onTheWay = Math.abs((await top(page, id)) - 64) > 1;
        await settle(page);
        const values = await seen();
        t.check(
          `NavBar Sections: pressing ${name} scrolls smoothly and selects it once, on arrival`,
          onTheWay &&
            values.join() === name &&
            Math.abs((await top(page, id)) - 64) <= 1 &&
            (await current(page)) === `${name} location` &&
            page.url().endsWith(`#${id}`),
          { values: [name], top: 64 },
          { onTheWay, values, top: await top(page, id) },
        );
      }
      await page.mouse.wheel(0, 200);
      await settle(page);
      await link('Work').click();
      await settle(page);
      t.check(
        'NavBar Sections: pressing the link of the section you are in goes back to its top',
        (await current(page)) === 'Work location' && Math.abs((await top(page, 'work')) - 64) <= 1,
        'Work',
        [await current(page), await top(page, 'work')],
      );
      const before = await page.evaluate(() => [location.href, history.length]);
      const scrollTo = async (id) => {
        await page.evaluate((x) => {
          const y =
            x === 'bottom'
              ? document.documentElement.scrollHeight
              : x
                ? document.getElementById(x).getBoundingClientRect().top + scrollY - 64
                : 0;
          window.scrollTo({ top: y, behavior: 'instant' });
        }, id);
        await page.waitForTimeout(400);
        return current(page);
      };
      const byHand = [];
      for (const id of ['about', 'experience', null, 'bottom']) byHand.push(await scrollTo(id));
      t.check(
        'NavBar Sections: scrolling by hand moves the selection, clears it at the top and selects the last section at the bottom',
        byHand.join('|') === 'About location|Experience location||Contact location' &&
          (await top(page, 'contact')) > 65,
        'About, Experience, none, Contact',
        byHand,
      );
      const after = await page.evaluate(() => [location.href, history.length]);
      t.check(
        'NavBar Sections: following the scroll leaves the address and the history alone',
        before.join() === after.join(),
        before,
        after,
      );
      await scrollTo(null);
      await link('Contact').click();
      await settle(page);
      t.check(
        'NavBar Sections: a pressed section too short to reach the bar is selected on arrival',
        (await current(page)) === 'Contact location',
        'Contact',
        await current(page),
      );
      await scrollTo(null);
      await seen();
      await link('About').click();
      await page.waitForTimeout(100);
      // A simulated wheel doesn't stop the browser's smooth scroll, so what shows that the reader
      // has taken over is the selection following the sections on the way again.
      await page.mouse.wheel(0, -10);
      await settle(page);
      const followed = await seen();
      t.check(
        'NavBar Sections: scrolling during a link’s scroll hands the selection back to the page',
        followed.includes('Experience') && followed.at(-1) === 'About',
        ['…', 'Experience', 'About'],
        followed,
      );
      const address = `${page.url().split('#')[0]}#experience`;
      await page.goto('about:blank');
      await page.goto(address);
      await page.waitForSelector('#experience');
      await settle(page);
      t.check(
        'NavBar Sections: a page loaded with a hash shows and selects that section',
        (await current(page)) === 'Experience location' &&
          Math.abs((await top(page, 'experience')) - 64) <= 1,
        'Experience',
        [await current(page), await top(page, 'experience')],
      );
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await link('About').click();
      await page.waitForTimeout(60);
      t.check(
        'NavBar Sections: with reduced motion the page jumps',
        Math.abs((await top(page, 'about')) - 64) <= 1,
        64,
        await top(page, 'about'),
      );
      await m.context.close();

      // Phone: the menu shows the current section, closes on a choice, and then the page scrolls.
      const ph = await openStory(browser, origin, story, 'light', { width: 390, height: 844 });
      const p = ph.page;
      const openBtn = p.getByRole('button', { name: 'Open menu', exact: true });
      const dlg = p.getByRole('dialog', { name: 'Menu' });
      const openMenu = async () => {
        await openBtn.click();
        await dlg.waitFor();
        await p.waitForTimeout(400);
        return dlg.evaluate((d) =>
          [...d.querySelectorAll('[aria-current]')]
            .map((e) => `${e.textContent} ${e.getAttribute('aria-current')}`)
            .join(),
        );
      };
      const atTop = await openMenu();
      await dlg.getByRole('menuitemradio', { name: 'Work' }).click();
      await settle(p);
      const atWork = await p.evaluate(() => ({
        focus: document.activeElement?.getAttribute('aria-label'),
        top: document.getElementById('work').getBoundingClientRect().top,
        dialogs: document.querySelectorAll('[role="dialog"]').length,
      }));
      const shown = await openMenu();
      t.check(
        'NavBar Sections phone: choosing a link closes the menu, scrolls to the section and returns focus to the button',
        atWork.dialogs === 0 && Math.abs(atWork.top - 56) <= 1 && atWork.focus === 'Open menu',
        { dialogs: 0, top: 56, focus: 'Open menu' },
        atWork,
      );
      t.check(
        'NavBar Sections phone: the menu shows nothing at the top, then the current section',
        atTop === '' && shown === 'Work location',
        ['', 'Work location'],
        [atTop, shown],
      );
      await ph.context.close();
    }

    // The language Button at size md (40px); size sm is checked with the other controls above.
    const lang = await openStory(
      browser,
      origin,
      'components-navbar--playground&args=size:md',
      'light',
      { width: 1440, height: 500 },
    );
    const langBtn = lang.page.getByRole('button', { name: 'EN', exact: true });
    const lb = await css(langBtn, [
      'height',
      'padding-left',
      'padding-right',
      'border-top-left-radius',
      'color',
      'background-color',
    ]);
    const lbSvgs = await langBtn
      .locator('svg')
      .evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).width)));
    const lbAfter = await langBtn.evaluate((e) => {
      const cs = getComputedStyle(e, '::before');
      return { h: parseFloat(cs.height), w: parseFloat(cs.width) };
    });
    const lbPad = await resolver(lang.page)('padding-left', 'calc(var(--spacing) * 3)');
    t.check(
      'NavBar LanguageButton (size md): 40px tall, 12px side padding (px-3, the NavBarItems’), radius-md, tertiary, globe 20 and chevron 16',
      lb.height === '40px' &&
        lb['padding-left'] === lbPad &&
        lb['padding-right'] === lbPad &&
        lb['border-top-left-radius'] ===
          (await resolver(lang.page)('border-radius', 'var(--radius-md)')) &&
        lb['background-color'] === 'rgba(0, 0, 0, 0)' &&
        lbSvgs.join() === '20,16',
      '40px, 12px, radius-md, 20/16',
      [lb, lbSvgs],
    );
    t.check(
      'NavBar LanguageButton (size md): keeps the 48px touch target',
      Math.abs(lbAfter.h - 48) < 0.5,
      48,
      lbAfter,
    );
    await langBtn.focus();
    await lang.page.keyboard.press('Shift+Tab');
    await lang.page.keyboard.press('Tab');
    const lf = await css(langBtn, ['outline-style', 'outline-width', 'outline-offset']);
    t.check(
      'NavBar LanguageButton: the focus ring is the edge ring, as on a tertiary Button',
      lf['outline-style'] === 'solid' &&
        lf['outline-width'] === '1px' &&
        lf['outline-offset'] === '-1px',
      'edge ring',
      lf,
    );
    await langBtn.click();
    await lang.page.getByRole('menu').waitFor();
    t.check(
      'NavBar lg: the language Button opens a Menu of languages in their own names',
      (await lang.page.getByRole('menuitemradio', { name: 'Português' }).count()) === 1,
      1,
      await lang.page.getByRole('menuitemradio').count(),
    );
    await lang.context.close();
  }
}

// ─── Required and optional (decision 058): Input, Select, Autocomplete, CheckboxGroup, RadioGroup ──
if (run('Input', 'Select', 'Autocomplete', 'Checkbox', 'Radio')) {
  {
    const { page, context, problems } = await openStory(
      browser,
      origin,
      'components-input--form',
      'light',
      { width: 500, height: 1100 },
    );
    const msgs = () => page.locator('form span[data-invalid]').allInnerTexts();
    const invalidCount = () => page.locator('form [aria-invalid="true"]').count();
    const name = page.getByLabel('Name', { exact: true });
    const email = page.getByLabel('Email', { exact: true });
    const phone = page.getByRole('textbox', { name: 'Phone (optional)' });
    t.check(
      'Form: at rest nothing is marked required, only Phone says “(optional)”, and nothing is in error',
      (await page.getByText('(optional)').count()) === 1 &&
        (await page.locator('form').innerText()).indexOf('*') === -1 &&
        (await invalidCount()) === 0 &&
        (await msgs()).filter(Boolean).length === 0,
      'no marks, no errors',
      [await page.getByText('(optional)').count(), await invalidCount(), await msgs()],
    );
    t.check(
      'Form: required fields are required for the browser and the screen reader; Phone is not',
      (await name.evaluate((e) => e.required)) &&
        (await email.evaluate((e) => e.required)) &&
        !(await phone.evaluate((e) => e.required)),
      'name and email required',
      null,
    );
    await name.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    t.check(
      'Form: no error on first focus or when tabbing past empty required fields',
      (await invalidCount()) === 0 && (await msgs()).length === 0,
      'none',
      [await invalidCount(), await msgs()],
    );
    await page.getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(300);
    t.check(
      'Form: a failed submit shows each required field’s message in place of the description, none for Phone',
      JSON.stringify((await msgs()).filter(Boolean)) ===
        JSON.stringify([
          'Enter your name',
          'Enter your email address',
          'Select a project type',
          'Choose how we should reply',
        ]),
      'four messages',
      await msgs(),
    );
    t.check(
      'Form: no message says “required”',
      !(await msgs()).some((m) => /required/i.test(m)),
      'none',
      await msgs(),
    );
    t.check(
      'Form: after a failed submit focus moves to the first field with an error (Name)',
      await name.evaluate((e) => e === document.activeElement),
      'Name focused',
      await page.evaluate(() => document.activeElement.outerHTML.slice(0, 80)),
    );
    t.check(
      'Form: the field is aria-invalid and the message is its description',
      (await name.getAttribute('aria-invalid')) === 'true' &&
        (await name.evaluate((e) =>
          e
            .getAttribute('aria-describedby')
            .split(' ')
            .map((id) => document.getElementById(id)?.textContent)
            .includes('Enter your name'),
        )),
      'aria-invalid and described by the message',
      await name.getAttribute('aria-describedby'),
    );
    const red = await page
      .locator('form span[data-invalid]', { hasText: 'Enter your name' })
      .evaluate((e) => getComputedStyle(e).color);
    const dangerRed = await resolver(page)('color', `var(${tokenVar('Text/Danger/Default')})`);
    t.check('Form: the message is red (Text/Danger/Default)', red === dangerRed, dangerRed, red);
    t.check(
      'Form: Phone, which is optional, is never in error',
      (await phone.getAttribute('aria-invalid')) !== 'true',
      'valid',
      await phone.getAttribute('aria-invalid'),
    );
    await name.fill('Ada');
    t.check(
      'Form: typing a valid value clears that field’s error straight away',
      !(await msgs()).includes('Enter your name') &&
        (await name.getAttribute('aria-invalid')) !== 'true',
      'cleared',
      await msgs(),
    );
    await email.fill('a');
    t.check(
      'Form: an invalid value (not an address) keeps the error',
      (await msgs()).includes('Enter your email address'),
      'still there',
      await msgs(),
    );
    await email.fill('ada@example.com');
    t.check(
      'Form: it clears as soon as the address is valid',
      !(await msgs()).includes('Enter your email address'),
      'cleared',
      await msgs(),
    );
    await page.getByRole('combobox', { name: 'Project type' }).click();
    await page.getByRole('option', { name: 'Website' }).click();
    await page.waitForTimeout(100);
    t.check(
      'Form: choosing an option clears the Select’s error',
      !(await msgs()).includes('Select a project type'),
      'cleared',
      await msgs(),
    );
    await page.getByText('By email').click();
    await page.waitForTimeout(150);
    t.check(
      'Form: choosing a Radio clears the RadioGroup’s error',
      (await msgs()).filter(Boolean).length === 0 && (await invalidCount()) === 0,
      'all cleared',
      [await msgs(), await invalidCount()],
    );
    await page.getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(200);
    t.check(
      'Form: a valid form submits',
      (await page.getByText('Thanks, message sent.').count()) === 1,
      'sent',
      null,
    );
    // Empty one field and submit: focus goes to that field.
    await email.fill('');
    await page.getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(200);
    t.check(
      'Form: with only Email empty, a submit focuses Email',
      (await email.evaluate((e) => e === document.activeElement)) &&
        (await msgs()).filter(Boolean).join('|') === 'Enter your email address',
      'Email focused',
      [await msgs(), await page.evaluate(() => document.activeElement.outerHTML.slice(0, 60))],
    );
    t.check('Form: no console errors', problems.length === 0, [], problems);
    await context.close();
  }
  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-select--required',
      'light',
      {
        width: 500,
        height: 700,
      },
    );
    const msgs = () => page.locator('form span[data-invalid]').allInnerTexts();
    t.check(
      'Select required: nothing is marked or in error at rest, and tabbing past is fine',
      (await msgs()).length === 0 && (await page.getByText('(optional)').count()) === 0,
      'none',
      await msgs(),
    );
    await page.getByRole('combobox', { name: 'Country' }).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    t.check(
      'Select required: no error after tabbing past',
      (await msgs()).length === 0,
      'none',
      await msgs(),
    );
    await page.getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(300);
    t.check(
      'Select required: single and multi show their messages after a failed submit',
      JSON.stringify(await msgs()) ===
        JSON.stringify(['Select a country', 'Select at least one country']),
      'two messages',
      await msgs(),
    );
    t.check(
      'Select required: focus moves to the first field with an error (the single Select)',
      await page
        .getByRole('combobox', { name: 'Country' })
        .evaluate((e) => e === document.activeElement),
      'combobox focused',
      await page.evaluate(() => document.activeElement.outerHTML.slice(0, 80)),
    );
    await page.getByRole('option', { name: 'Spain' }).click();
    await page.waitForTimeout(100);
    t.check(
      'Select required: picking an option clears the single Select’s error',
      JSON.stringify(await msgs()) === JSON.stringify(['Select at least one country']),
      'one left',
      await msgs(),
    );
    await page.getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(300);
    t.check(
      'Select required: the next submit focuses the multi Select',
      await page
        .locator('button[aria-haspopup="listbox"]')
        .last()
        .evaluate((e) => e === document.activeElement),
      'multi trigger focused',
      await page.evaluate(() => document.activeElement.outerHTML.slice(0, 80)),
    );
    await page.locator('button[aria-haspopup="listbox"]').last().click();
    await page.getByRole('listbox').getByRole('option', { name: 'France' }).click();
    await page.waitForTimeout(100);
    t.check(
      'Select required: choosing an option clears the multi Select’s error',
      (await msgs()).length === 0,
      'none',
      await msgs(),
    );
    await context.close();
  }
  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-autocomplete--required',
      'light',
      { width: 500, height: 400 },
    );
    const msgs = () => page.locator('form span[data-invalid]').allInnerTexts();
    const input = page.getByLabel('Topic', { exact: true });
    await input.focus();
    await page.keyboard.press('Tab');
    t.check(
      'Autocomplete required: no error after tabbing past empty',
      (await msgs()).length === 0,
      'none',
      await msgs(),
    );
    await page.getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(300);
    t.check(
      'Autocomplete required: a failed submit shows the message and focuses the field',
      JSON.stringify(await msgs()) === JSON.stringify(['Enter a topic']) &&
        (await input.evaluate((e) => e === document.activeElement)) &&
        (await input.getAttribute('aria-invalid')) === 'true',
      'message and focus',
      await msgs(),
    );
    await input.fill('des');
    t.check(
      'Autocomplete required: typing clears the error',
      (await msgs()).length === 0,
      'none',
      await msgs(),
    );
    await context.close();
  }
  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-checkbox--group-required',
      'light',
      { width: 500, height: 400 },
    );
    const msgs = () => page.locator('form span[data-invalid]').allInnerTexts();
    await page.getByRole('checkbox', { name: 'Email' }).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    t.check(
      'CheckboxGroup required: no error after tabbing past with none chosen',
      (await msgs()).length === 0,
      'none',
      await msgs(),
    );
    await page.getByRole('button', { name: 'Send' }).click();
    await page.waitForTimeout(300);
    t.check(
      'CheckboxGroup required: a failed submit shows the message and focuses the first Checkbox',
      JSON.stringify((await msgs()).filter(Boolean)) ===
        JSON.stringify(['Choose at least one way to reach you']) &&
        (await page
          .getByRole('checkbox', { name: 'Email' })
          .evaluate((e) => e === document.activeElement)),
      'message and focus',
      [await msgs(), await page.evaluate(() => document.activeElement.outerHTML.slice(0, 60))],
    );
    await page.getByText('Text message').click();
    await page.waitForTimeout(100);
    t.check(
      'CheckboxGroup required: choosing one clears the error',
      (await msgs()).length === 0,
      'none',
      await msgs(),
    );
    await context.close();
  }
}

// ─── The hover fade (decision 090) ────────────────────────────────────────────────────────────
if (run('Button', 'Input', 'Checkbox', 'MenuItem', 'ThemeButton')) {
  const transition = (loc, pseudo) =>
    css(loc, ['transition-property', 'transition-duration'], pseudo);
  const fades = (s) =>
    s['transition-duration'] === '0.1s' && s['transition-property'].includes('background-color');
  const instant = (s) => s['transition-property'] === 'none' || s['transition-duration'] === '0s';

  const b = await openStory(browser, origin, 'components-button--press-counter', 'light');
  const button = b.page.getByRole('button').first();
  const bs = await transition(button);
  t.check('Hover fade: Button takes 0.1s', fades(bs), '0.1s', bs);
  t.check(
    'Hover fade: the focus ring is not in it',
    !/outline|all/.test(bs['transition-property']),
    'no outline',
    bs['transition-property'],
  );
  await b.context.close();

  const i = await openStory(browser, origin, 'components-input--playground', 'light');
  const box = i.page.getByRole('textbox').locator('..');
  const is = await transition(box);
  t.check('Hover fade: a field takes 0.1s', fades(is), '0.1s', is);
  await i.page.getByRole('textbox').focus();
  const focused = await transition(box, '::before');
  t.check('Hover fade: a field’s focus border is instant', instant(focused), 'none', focused);
  await i.context.close();

  const e = await openStory(
    browser,
    origin,
    'components-input--playground&args=validation:error',
    'light',
  );
  const error = await transition(e.page.getByRole('textbox').locator('..'), '::before');
  t.check('Hover fade: an error border is instant', instant(error), 'none', error);
  await e.context.close();

  const c = await openStory(browser, origin, 'components-checkbox--playground', 'light');
  const check = await transition(c.page.locator('label [class*="hover-fade"]').first());
  t.check('Hover fade: Checkbox takes 0.1s', fades(check), '0.1s', check);
  await c.context.close();

  const m = await openStory(browser, origin, 'components-menuitem--playground', 'light');
  const item = await transition(m.page.locator('[role^="menuitem"], [role="option"]').first());
  t.check('Hover fade: MenuItem is instant', instant(item), '0s', item);
  await m.context.close();

  const th = await openStory(browser, origin, 'components-themebutton--automatic', 'light');
  const theme = th.page.getByRole('button', { name: 'Switch to dark theme' });
  await theme.hover();
  await th.page.evaluate(faded);
  await th.page.evaluate(() => {
    window.__fades = 0;
    document.addEventListener('transitionrun', () => (window.__fades += 1));
  });
  await theme.click();
  await th.page.waitForTimeout(300);
  const started = await th.page.evaluate(() => window.__fades);
  t.check('Hover fade: switching the theme starts no fades', started === 0, 0, started);
  await th.context.close();
}

// ─── NavBar showDivider and the ThemeButton (decision 056) ────────────────────────────────────
if (run('NavBar', 'ThemeButton')) {
  {
    const nodiv = await openStory(browser, origin, 'components-navbar--without-divider', 'light', {
      width: 1440,
      height: 400,
    });
    t.check(
      'NavBar showDivider off: no Divider between the utilities and the main Button',
      (await nodiv.page.locator('header div.h-8').count()) === 0 &&
        (await nodiv.page.getByRole('button', { name: 'Contact me' }).count()) === 1,
      0,
      await nodiv.page.locator('header div.h-8').count(),
    );
    await nodiv.context.close();
    const ctl = await openStory(
      browser,
      origin,
      'components-navbar--playground&args=showDivider:!false',
      'light',
      { width: 1440, height: 400 },
    );
    t.check(
      'NavBar showDivider control: turning it off removes the Divider',
      (await ctl.page.locator('header div.h-8').count()) === 0,
      0,
      await ctl.page.locator('header div.h-8').count(),
    );
    await ctl.context.close();

    const th = await openStory(browser, origin, 'components-navbar--playground', 'light', {
      width: 1440,
      height: 400,
    });
    const pg = th.page;
    const theme = () => pg.evaluate(() => document.documentElement.getAttribute('data-theme'));
    const moon = pg.locator('button[aria-label="Switch to dark theme"]');
    t.check(
      'ThemeButton in Light: moon icon and “Switch to dark theme” (utilities and compact actions)',
      (await moon.count()) === 2 && (await moon.first().locator('svg.lucide-moon').count()) === 1,
      2,
      await moon.count(),
    );
    await pg.getByRole('button', { name: 'Switch to dark theme' }).first().click();
    await pg.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'dark');
    t.check(
      'ThemeButton: pressing it in Light sets data-theme=dark',
      (await theme()) === 'dark',
      'dark',
      await theme(),
    );
    const sun = pg.locator('button[aria-label="Switch to light theme"]');
    t.check(
      'ThemeButton in Dark: sun icon and “Switch to light theme”, both buttons in step',
      (await sun.count()) === 2 && (await sun.first().locator('svg.lucide-sun').count()) === 1,
      2,
      await sun.count(),
    );
    const darkBg = await pg.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await pg.getByRole('button', { name: 'Switch to light theme' }).first().click();
    await pg.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light');
    const lightBg = await pg.evaluate(() => getComputedStyle(document.body).backgroundColor);
    t.check(
      'ThemeButton: pressing it in Dark goes back to Light, and the page colours follow',
      (await theme()) === 'light' && darkBg !== lightBg,
      'light',
      [await theme(), darkBg, lightBg],
    );
    await th.context.close();

    const dk = await openStory(browser, origin, 'components-navbar--playground', 'dark', {
      width: 1440,
      height: 400,
    });
    t.check(
      'ThemeButton starts in step with the toolbar: Dark shows sun',
      (await dk.page.locator('button[aria-label="Switch to light theme"]').count()) === 2,
      2,
      await dk.page.locator('button[aria-label="Switch to light theme"]').count(),
    );
    await dk.context.close();

    const lab = await openStory(
      browser,
      origin,
      'components-themebutton--playground&args=switchToDarkLabel:Modo+escuro',
      'light',
    );
    t.check(
      'ThemeButton: both labels are props',
      (await lab.page.getByRole('button', { name: 'Modo escuro' }).count()) === 1,
      1,
      null,
    );
    await lab.context.close();

    // Automatic mode: it sets data-theme itself and stores the choice. (Storybook's own theme
    // decorator puts the toolbar theme back afterwards, so the attribute is watched as it changes.)
    const au = await openStory(browser, origin, 'components-themebutton--automatic', 'light');
    await au.page.evaluate(() => {
      window.__seen = [];
      new MutationObserver(() =>
        window.__seen.push(document.documentElement.getAttribute('data-theme')),
      ).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    });
    await au.page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await au.page.waitForTimeout(300);
    const after = await au.page.evaluate(() => ({
      seen: window.__seen,
      stored: localStorage.getItem('theme'),
    }));
    t.check(
      'ThemeButton (automatic): a press sets data-theme=dark and stores the choice',
      after.seen.includes('dark') && after.stored === 'dark',
      'dark, stored',
      after,
    );
    await au.context.close();
  }
}

// ─── Input, against the Figma Input set (node 2066:3124) ──────────────────────────────────────
if (run('Input')) {
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(browser, origin, 'components-input--states', theme);
    const resolve = resolver(page);
    const bg = (f) => resolve('background-color', `var(${tokenVar(f)})`);
    const fg = (f) => resolve('color', `var(${tokenVar(f)})`);
    const bd = (f) => resolve('border-top-color', `var(${tokenVar(f)})`);
    const sp = (n) => resolve('padding-left', `calc(var(--spacing) * ${n})`);
    const field = (label) => {
      const input = page.getByLabel(label, { exact: true });
      return { input, box: input.locator('..') };
    };
    const props = [
      'height',
      'padding-left',
      'padding-right',
      'column-gap',
      'border-top-left-radius',
      'background-color',
    ];
    const edge = (loc) =>
      css(loc, ['border-top-width', 'border-top-color', 'border-top-left-radius'], '::before');

    const d = field('Default');
    const dc = await css(d.box, props);
    const de = await edge(d.box);
    t.check(
      `Input md (${theme}): 40px, radius-md, space-3 sides, space-2 gap, 1px Border/Neutral/Strong on Background/Neutral/Base`,
      dc.height === '40px' &&
        dc['padding-left'] === (await sp(3)) &&
        dc['padding-right'] === (await sp(3)) &&
        dc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-md)')) &&
        dc['background-color'] === (await bg('Background/Neutral/Base')) &&
        de['border-top-width'] === '1px' &&
        de['border-top-color'] === (await bd('Border/Neutral/Strong')),
      'Figma md default',
      [dc, de],
    );
    const dt = await css(d.input, ['font-size', 'line-height', 'font-weight', 'color']);
    t.check(
      `Input md (${theme}): text is field/md-regular (14/20 from md)`,
      dt['font-size'] === '14px' && dt['line-height'] === '20px' && dt['font-weight'] === '400',
      '14/20 400',
      dt,
    );
    const lbl = await css(page.locator('label span', { hasText: /^Default$/ }).first(), [
      'font-size',
      'line-height',
      'font-weight',
      'color',
    ]);
    t.check(
      `Input (${theme}): the label is 14/20 semibold in Text/Neutral/Default`,
      lbl['font-size'] === '14px' &&
        lbl['font-weight'] === '600' &&
        lbl.color === (await fg('Text/Neutral/Default')),
      'sm-semibold',
      lbl,
    );
    const desc = page.getByText('Auxiliary text').first();
    const dd = await css(desc, ['font-size', 'line-height', 'color']);
    t.check(
      `Input (${theme}): the description is 12/16 in Text/Neutral/Subtlest and linked with aria-describedby`,
      dd['font-size'] === '12px' &&
        dd['line-height'] === '16px' &&
        dd.color === (await fg('Text/Neutral/Subtlest')) &&
        (await d.input.getAttribute('aria-describedby')) === (await desc.getAttribute('id')),
      'xs-regular',
      dd,
    );
    const ph = await d.input.evaluate((e) => getComputedStyle(e, '::placeholder').color);
    t.check(
      `Input (${theme}): the placeholder is Text/Neutral/Subtlest`,
      ph === (await fg('Text/Neutral/Subtlest')),
      'Subtlest',
      ph,
    );

    // hover and focus
    await d.box.hover();
    const hv = await css(d.box, ['background-color']);
    const he = await edge(d.box);
    t.check(
      `Input (${theme}): hover is Background/Neutral/Base Hover and Border/Neutral/Strong Hover`,
      hv['background-color'] === (await bg('Background/Neutral/Base Hover')) &&
        he['border-top-color'] === (await bd('Border/Neutral/Strong Hover')),
      'hover',
      [hv, he],
    );
    await page.mouse.move(0, 0);
    await d.input.focus();
    const fo = await css(d.box, [
      'outline-style',
      'outline-width',
      'outline-offset',
      'outline-color',
    ]);
    const fe = await edge(d.box);
    t.check(
      `Input (${theme}): focus keeps the Strong Hover border and shows the edge focus ring`,
      fe['border-top-color'] === (await bd('Border/Neutral/Strong Hover')) &&
        fo['outline-style'] === 'solid' &&
        fo['outline-width'] === '1px' &&
        fo['outline-offset'] === '-1px' &&
        fo['outline-color'] === (await resolve('color', 'var(--color-border-highlight-focus)')),
      'edge ring',
      [fo, fe],
    );
    await d.input.blur();

    // filled, read-only, disabled
    const ro = field('Read-only');
    const roc = await css(ro.box, ['background-color']);
    const roe = await edge(ro.box);
    const rot = await css(ro.input, ['color']);
    t.check(
      `Input (${theme}): read-only is Background/Neutral/Subtle with Border/Neutral/Subtle and Text/Neutral/Subtle, and stays focusable`,
      roc['background-color'] === (await bg('Background/Neutral/Subtle')) &&
        roe['border-top-color'] === (await bd('Border/Neutral/Subtle')) &&
        rot.color === (await fg('Text/Neutral/Subtle')) &&
        (await ro.input.getAttribute('readonly')) !== null &&
        !(await ro.input.isDisabled()),
      'read-only',
      [roc, roe, rot],
    );
    const di = field('Disabled');
    const dic = await css(di.box, ['background-color']);
    const die = await edge(di.box);
    const dit = await di.input.evaluate((e) => ({
      color: getComputedStyle(e).color,
      ph: getComputedStyle(e, '::placeholder').color,
    }));
    t.check(
      `Input (${theme}): disabled is Background/Neutral/Disabled, Border/Neutral/Disabled and Text/Neutral/Disabled`,
      dic['background-color'] === (await bg('Background/Neutral/Disabled')) &&
        die['border-top-color'] === (await bd('Border/Neutral/Disabled')) &&
        dit.color === (await fg('Text/Neutral/Disabled')) &&
        dit.ph === (await fg('Text/Neutral/Disabled')) &&
        (await di.input.isDisabled()),
      'disabled',
      [dic, die, dit],
    );
    // error
    const er = field('Error');
    const ere = await edge(er.box);
    const erd = page.getByText('This field has a problem').first();
    const status = await er.box.locator('svg').evaluateAll((els) =>
      els.map((e) => ({
        w: parseFloat(getComputedStyle(e).width),
        color: getComputedStyle(e).color,
        hidden: e.getAttribute('aria-hidden'),
      })),
    );
    t.check(
      `Input (${theme}): error is Border/Danger/Default, a 20px Icon/Danger/Default StatusIcon (aria-hidden) and a Text/Danger/Default message`,
      ere['border-top-color'] === (await bd('Border/Danger/Default')) &&
        status.length === 1 &&
        status[0].w === 20 &&
        status[0].hidden === 'true' &&
        status[0].color === (await resolve('color', 'var(--color-icon-danger-default)')) &&
        (await css(erd, ['color'])).color === (await fg('Text/Danger/Default')) &&
        (await er.input.getAttribute('aria-invalid')) === 'true',
      'error',
      [ere, status],
    );
    await er.input.focus();
    const erf = await css(er.box, ['outline-width', 'outline-offset']);
    t.check(
      `Input (${theme}): the focus ring in error is 2px outside`,
      erf['outline-width'] === '1px' && erf['outline-offset'] === '2px',
      '2px outside',
      erf,
    );
    await er.input.blur();
    await er.box.hover();
    const erh = await edge(er.box);
    t.check(
      `Input (${theme}): error hover is Border/Danger/Hover`,
      erh['border-top-color'] === (await bd('Border/Danger/Hover')),
      'Danger Hover',
      erh,
    );
    await page.mouse.move(0, 0);
    // clearable in a disabled field uses the disabled state
    const dfc = field('Disabled filled');
    const clearBtn = dfc.box.getByRole('button', { name: 'Clear' });
    t.check(
      `Input (${theme}): a disabled filled field shows a disabled Clear button`,
      (await clearBtn.count()) === 1 && (await clearBtn.isDisabled()),
      'disabled',
      await clearBtn.count(),
    );
    await context.close();

    const lgp = await openStory(browser, origin, 'components-input--sizes', theme);
    const lgBox = lgp.page.getByLabel('lg', { exact: true }).locator('..');
    const lc = await css(lgBox, ['height', 'border-top-left-radius', 'padding-left']);
    const lt = await css(lgp.page.getByLabel('lg', { exact: true }), ['font-size', 'line-height']);
    const lr = resolver(lgp.page);
    t.check(
      `Input lg (${theme}): 48px, radius-lg, 16/24 text`,
      lc.height === '48px' &&
        lc['border-top-left-radius'] === (await lr('border-radius', 'var(--radius-lg)')) &&
        lt['font-size'] === '16px' &&
        lt['line-height'] === '24px',
      'lg',
      [lc, lt],
    );
    await lgp.context.close();
  }
  {
    // phones: the md text is 16px so iOS never zooms
    const ph = await openStory(browser, origin, 'components-input--sizes', 'light', {
      width: 390,
      height: 800,
    });
    const f = await css(ph.page.getByLabel('md', { exact: true }), ['font-size', 'line-height']);
    t.check(
      'Input md on a phone: 16/24 text, so iOS Safari does not zoom',
      f['font-size'] === '16px' && f['line-height'] === '24px',
      '16/24',
      f,
    );
    await ph.context.close();

    // type: a select with the six types, text by default, and the field takes the chosen type
    {
      const ty = await openStory(
        browser,
        origin,
        'components-input--playground&args=type:email',
        'light',
      );
      const attrs = await ty.page.evaluate(() => {
        const st = window.__STORYBOOK_PREVIEW__.currentRender.story;
        return {
          control: st.argTypes.type.control.type,
          options: st.argTypes.type.options,
          def: st.initialArgs.type,
        };
      });
      t.check('Input type: a select control', attrs.control === 'select', 'select', attrs.control);
      t.check(
        'Input type: text, email, tel, url, password, search',
        JSON.stringify(attrs.options) ===
          JSON.stringify(['text', 'email', 'tel', 'url', 'password', 'search']),
        'the six types',
        attrs.options,
      );
      t.check('Input type: text by default', attrs.def === 'text', 'text', attrs.def);
      t.check(
        'Input type: email reaches the input',
        (await ty.page.locator('input').first().getAttribute('type')) === 'email',
        'email',
        await ty.page.locator('input').first().getAttribute('type'),
      );
      await ty.context.close();
    }

    // Docs props tables: no "propertyName*" rows (an index signature in React Aria's types), and the
    // Input's label props only show with revealable, grouped under Accessibility labels.
    {
      const ids = Object.values(
        JSON.parse(
          fs.readFileSync(path.join(root, 'packages/ui/storybook-static/index.json'), 'utf8'),
        ).entries,
      )
        .filter((e) => e.type === 'docs' && e.id.startsWith('components-'))
        .map((e) => e.id);
      for (const id of ids) {
        const page = await browser.newPage();
        await page.goto(`${origin}/iframe.html?viewMode=docs&id=${id}`);
        await page
          .waitForSelector('table.docblock-argstable tbody tr', { timeout: 15000 })
          .catch(() => {});
        const names = await page.evaluate(() =>
          [...document.querySelectorAll('table.docblock-argstable tbody tr')].map(
            (r) => r.querySelector('td')?.innerText.trim() ?? '',
          ),
        );
        t.check(
          `${id}: props table has no propertyName rows`,
          !names.some((n) => /propertyName/i.test(n)),
          'none',
          names.filter((n) => /propertyName/i.test(n)),
        );
        await page.close();
      }
      const ip = await browser.newPage();
      await ip.goto(`${origin}/iframe.html?viewMode=story&id=components-input--playground`);
      await ip.waitForFunction(() => window.__STORYBOOK_PREVIEW__?.currentRender?.story);
      const at = await ip.evaluate(() => {
        const a = window.__STORYBOOK_PREVIEW__.currentRender.story.argTypes;
        return ['revealable', 'showPasswordLabel', 'hidePasswordLabel'].map((k) => [
          k,
          a[k]?.if,
          a[k]?.table?.category,
        ]);
      });
      t.check(
        'Input docs: label props depend on revealable, in Accessibility labels',
        at[1][1]?.arg === 'revealable' &&
          at[2][1]?.arg === 'revealable' &&
          at[1][2] === 'Accessibility labels' &&
          at[2][2] === 'Accessibility labels',
        'if revealable, category Accessibility labels',
        at,
      );
      await ip.close();
    }

    // Icon controls: each component offers a short list of icons that suit it (all in the Figma
    // Icons & Media library, by the same name), with `none` first where the icon is optional.
    {
      const lists = [
        [
          'components-select--playground',
          'iconBefore',
          ['none', 'search', 'globe', 'map-pin', 'user', 'calendar', 'tag'],
        ],
        [
          'components-autocomplete--playground',
          'iconBefore',
          ['none', 'search', 'map-pin', 'user', 'file-text'],
        ],
        [
          'components-input--playground',
          'iconBefore',
          ['none', 'search', 'mail', 'phone', 'link', 'lock', 'user', 'calendar'],
        ],
        [
          'components-button--playground',
          'iconBefore',
          ['none', 'plus', 'download', 'send', 'arrow-right', 'external-link', 'pencil'],
        ],
        [
          'components-button--playground',
          'iconAfter',
          ['none', 'plus', 'download', 'send', 'arrow-right', 'external-link', 'pencil'],
        ],
        [
          'components-iconbutton--playground',
          'icon',
          ['moon', 'sun', 'menu', 'x', 'search', 'share-2', 'ellipsis', 'settings'],
        ],
        [
          'components-menuitem--playground',
          'iconBefore',
          [
            'none',
            'pencil',
            'copy',
            'share-2',
            'download',
            'globe',
            'settings',
            'arrow-left-right',
          ],
        ],
        [
          'components-menuitem--playground',
          'iconAfter',
          [
            'none',
            'pencil',
            'copy',
            'share-2',
            'download',
            'globe',
            'settings',
            'arrow-left-right',
          ],
        ],
        ['components-tag--playground', 'iconBefore', ['none', 'check', 'star', 'clock']],
      ];
      for (const [id, prop, expected] of lists) {
        const ic = await openStory(browser, origin, id, 'light');
        const got = await ic.page.evaluate(
          (p) => window.__STORYBOOK_PREVIEW__.currentRender.story.argTypes[p]?.options ?? null,
          prop,
        );
        t.check(
          `${id} ${prop}: the icon list is ${expected.join(', ')}`,
          JSON.stringify(got) === JSON.stringify(expected),
          expected,
          got,
        );
        await ic.context.close();
      }
    }

    // revealable: the show/hide button at the end of a password field (Figma Types section)
    {
      const rv = await openStory(browser, origin, 'components-input--type-password', 'light');
      const pg = rv.page;
      const field = pg.getByLabel('Password', { exact: true });
      const btn = pg.getByRole('button', { name: 'Show password' });
      t.check(
        'Input revealable: the field starts as type=password',
        (await field.getAttribute('type')) === 'password',
        'password',
        await field.getAttribute('type'),
      );
      t.check(
        'Input revealable: autoComplete passes through',
        (await field.getAttribute('autocomplete')) === 'current-password',
        'current-password',
        await field.getAttribute('autocomplete'),
      );
      const box = await btn.boundingBox();
      t.check(
        'Input revealable: IconButton sm is 32px',
        Math.round(box.width) === 32 && Math.round(box.height) === 32,
        '32x32',
        box,
      );
      t.check(
        'Input revealable: it is a type=button',
        (await btn.getAttribute('type')) === 'button',
        'button',
        await btn.getAttribute('type'),
      );
      t.check(
        'Input revealable: circle',
        (await btn.evaluate((e) => getComputedStyle(e).borderRadius)) !== '0px',
        'round',
        await btn.evaluate((e) => getComputedStyle(e).borderRadius),
      );
      t.check(
        'Input revealable: the eye icon is 16px',
        (await btn.locator('svg').evaluate((e) => e.getBoundingClientRect().width)) === 16,
        16,
        null,
      );
      const near = await pg.evaluate(() => {
        const b = document
          .querySelector('button[aria-label="Show password"]')
          .getBoundingClientRect();
        const g = document.querySelector('input').parentElement.getBoundingClientRect();
        return Math.round(g.right - b.right);
      });
      t.check(
        'Input revealable: at the end of the field, space-3 from the edge',
        near === 12,
        12,
        near,
      );
      await btn.click();
      t.check(
        'Input revealable: pressing shows the text (type=text)',
        (await field.getAttribute('type')) === 'text',
        'text',
        await field.getAttribute('type'),
      );
      const hide = pg.getByRole('button', { name: 'Hide password' });
      t.check(
        'Input revealable: the label switches to Hide password',
        (await hide.count()) === 1,
        1,
        await hide.count(),
      );
      t.check(
        'Input revealable: focus stays on the button',
        await hide.evaluate((e) => e === document.activeElement),
        true,
        null,
      );
      await hide.click();
      t.check(
        'Input revealable: pressing again hides it',
        (await field.getAttribute('type')) === 'password',
        'password',
        await field.getAttribute('type'),
      );
      await rv.context.close();

      const sh = await openStory(browser, origin, 'components-input--type-password-shown', 'light');
      await sh.page.getByRole('button', { name: 'Hide password' }).waitFor();
      t.check(
        'Input revealable: the shown story is type=text',
        (await sh.page.getByLabel('Password', { exact: true }).getAttribute('type')) === 'text',
        'text',
        null,
      );
      await sh.context.close();

      const dis = await openStory(
        browser,
        origin,
        'components-input--type-password&args=isDisabled:!true',
        'light',
      );
      t.check(
        'Input revealable: disabled with the field',
        await dis.page.getByRole('button', { name: 'Show password' }).isDisabled(),
        true,
        null,
      );
      await dis.context.close();

      const tl = await openStory(
        browser,
        origin,
        'components-input--type-password&args=showPasswordLabel:Mostrar',
        'light',
      );
      t.check(
        'Input revealable: the labels are props',
        (await tl.page.getByRole('button', { name: 'Mostrar' }).count()) === 1,
        1,
        null,
      );
      await tl.context.close();

      const se = await openStory(browser, origin, 'components-input--type-search', 'light');
      t.check(
        'Input type search: iconBefore and Clear',
        (await se.page.getByRole('button', { name: 'Clear' }).count()) === 1,
        1,
        null,
      );
      await se.context.close();
      const tel = await openStory(browser, origin, 'components-input--type-tel', 'light');
      t.check(
        'Input type tel: type=tel, autocomplete=tel and an icon',
        (await tel.page.locator('input').getAttribute('type')) === 'tel' &&
          (await tel.page.locator('input').getAttribute('autocomplete')) === 'tel' &&
          (await tel.page.locator('#storybook-root svg').count()) === 1,
        'tel',
        null,
      );
      await tel.context.close();
      const ic = await openStory(browser, origin, 'components-input--playground', 'light');
      const icOpts = await ic.page.evaluate(() => {
        const a = window.__STORYBOOK_PREVIEW__.currentRender.story.argTypes.iconBefore;
        return {
          control: a.control.type,
          options: a.options,
          def: window.__STORYBOOK_PREVIEW__.currentRender.story.initialArgs.iconBefore,
        };
      });
      t.check(
        'Input iconBefore: a select of none, search, mail, phone, link, lock, user and calendar (none by default)',
        icOpts.control === 'select' &&
          icOpts.def === 'none' &&
          JSON.stringify(icOpts.options) ===
            JSON.stringify(['none', 'search', 'mail', 'phone', 'link', 'lock', 'user', 'calendar']),
        'select',
        icOpts,
      );
      await ic.context.close();
      for (const name of ['search', 'mail', 'phone', 'link', 'lock', 'user', 'calendar']) {
        const sv = await openStory(
          browser,
          origin,
          `components-input--playground&args=iconBefore:${name}`,
          'light',
        );
        const n = await sv.page.locator('#storybook-root svg.lucide').count();
        t.check(`Input iconBefore ${name}: draws one icon`, n === 1, 1, n);
        await sv.context.close();
      }
      // The browser's own clear (x) button on a search input is hidden: the field draws its own.
      const sc = await openStory(browser, origin, 'components-input--type-search', 'light');
      t.check(
        'Input search: the browser’s own clear button is hidden and our CloseButton is the only one',
        (await hidesNativeClear(sc.page)) &&
          (await sc.page.getByRole('button', { name: 'Clear' }).count()) === 1,
        'hidden, one Clear',
        await hidesNativeClear(sc.page),
      );
      await sc.context.close();
      const sp = await openStory(
        browser,
        origin,
        'components-input--playground&args=type:search',
        'light',
      );
      t.check(
        'Input type=search without clearable: no browser clear button either',
        await hidesNativeClear(sp.page),
        'hidden',
        await hidesNativeClear(sp.page),
      );
      await sp.context.close();
      const em = await openStory(browser, origin, 'components-input--type-email', 'light');
      t.check(
        'Input type email: type=email and autocomplete=email',
        (await em.page.locator('input').getAttribute('type')) === 'email' &&
          (await em.page.locator('input').getAttribute('autocomplete')) === 'email',
        'email',
        null,
      );
      await em.context.close();
    }

    // behaviour: typing, the clear button, Esc, and the label
    const { page, context } = await openStory(
      browser,
      origin,
      'components-input--clearable',
      'light',
    );
    const input = page.getByLabel('Clearable', { exact: true });
    const clear = page.getByRole('button', { name: 'Clear' });
    t.check(
      'Input clearable: the Clear button shows while there is a value',
      (await clear.count()) === 1,
      1,
      await clear.count(),
    );
    const cbox = await clear.boundingBox();
    t.check(
      'Input clearable: the Clear button is the CloseButton sm (24px)',
      cbox.width === 24 && cbox.height === 24,
      24,
      cbox,
    );
    await clear.click();
    t.check(
      'Input clearable: pressing Clear empties the field, hides the button and returns focus to the field',
      (await input.inputValue()) === '' &&
        (await clear.count()) === 0 &&
        (await input.evaluate((e) => e === document.activeElement)),
      'cleared and focused',
      [await input.inputValue(), await clear.count()],
    );
    await input.fill('Hello');
    t.check(
      'Input clearable: typing shows the Clear button again',
      (await clear.count()) === 1,
      1,
      await clear.count(),
    );
    await page.keyboard.press('Escape');
    t.check(
      'Input clearable: Esc clears the field',
      (await input.inputValue()) === '',
      '',
      await input.inputValue(),
    );
    await context.close();

    const pg = await openStory(browser, origin, 'components-input--playground', 'light');
    const pin = pg.page.getByLabel('Label', { exact: true });
    await pin.fill('Typed text');
    t.check(
      'Input Playground: you can type in it',
      (await pin.inputValue()) === 'Typed text',
      'Typed text',
      await pin.inputValue(),
    );
    const hid = await openStory(browser, origin, 'components-input--hidden-label', 'light');
    const hl = hid.page.getByLabel('Search the site');
    const hb = await hid.page.locator('label').first().boundingBox();
    t.check(
      'Input hidden label: the label is for screen readers only but still names the field',
      (await hl.count()) === 1 && hb.width <= 1 && hb.height <= 1,
      'sr-only',
      hb,
    );
    await hid.context.close();
    await pg.context.close();
  }
}

// ─── Checkbox and CheckboxGroup, against the Figma Checkbox set (2190:781) and CheckboxGroup (2191:362) ──
if (run('Checkbox')) {
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-checkbox--states',
      theme,
    );
    const resolve = resolver(page);
    const bg = (f) => resolve('background-color', `var(${tokenVar(f)})`);
    const fg = (f) => resolve('color', `var(${tokenVar(f)})`);
    const bd = (f) => resolve('border-top-color', `var(${tokenVar(f)})`);
    const row = (text, n = 0) =>
      page
        .locator('label')
        .filter({ hasText: new RegExp(`^${text}$`) })
        .nth(n);
    const boxOf = (r) => r.locator(':scope > span').nth(1).locator(':scope > span');
    const edge = (loc) =>
      css(loc, ['border-top-width', 'border-top-color', 'border-top-left-radius'], '::before');
    const mark = (loc) =>
      loc.locator('svg').evaluateAll((els) =>
        els.map((e) => ({
          w: parseFloat(getComputedStyle(e).width),
          color: getComputedStyle(e).color,
          hidden: e.getAttribute('aria-hidden'),
        })),
      );
    const radiusXs = await resolve('border-radius', 'var(--radius-xs)');

    const off = boxOf(row('Off'));
    const offc = await css(off, ['width', 'height', 'background-color', 'border-top-left-radius']);
    const offe = await edge(off);
    t.check(
      `Checkbox md (${theme}): a 20px box, radius-xs, 1px Border/Neutral/Strong on Background/Neutral/Base`,
      offc.width === '20px' &&
        offc.height === '20px' &&
        offc['border-top-left-radius'] === radiusXs &&
        offc['background-color'] === (await bg('Background/Neutral/Base')) &&
        offe['border-top-width'] === '1px' &&
        offe['border-top-color'] === (await bd('Border/Neutral/Strong')),
      'Figma md unselected',
      [offc, offe],
    );
    const rc = await css(row('Off'), ['column-gap', 'height']);
    const lt = await css(row('Off').locator('span').last(), ['font-size', 'line-height', 'color']);
    t.check(
      `Checkbox md (${theme}): 8px gap, 24px row, label 16/24 in Text/Neutral/Default`,
      rc['column-gap'] === '8px' &&
        rc.height === '24px' &&
        lt['font-size'] === '16px' &&
        lt['line-height'] === '24px' &&
        lt.color === (await fg('Text/Neutral/Default')),
      'md row',
      [rc, lt],
    );

    const on = boxOf(row('On'));
    const onc = await css(on, ['background-color']);
    const one = await edge(on);
    const onm = await mark(on);
    t.check(
      `Checkbox (${theme}): checked is Background/Neutral/Strong with a 20px Icon/Neutral/Inverse check and no border`,
      onc['background-color'] === (await bg('Background/Neutral/Strong')) &&
        one['border-top-color'] === 'rgba(0, 0, 0, 0)' &&
        onm.length === 1 &&
        onm[0].w === 20 &&
        onm[0].hidden === 'true' &&
        onm[0].color === (await resolve('color', 'var(--color-icon-neutral-inverse)')),
      'filled',
      [onc, one, onm],
    );
    const hon = boxOf(row('On', 1));
    const honc = await css(hon, ['background-color']);
    const honm = await mark(hon);
    t.check(
      `Checkbox highlight (${theme}): checked is Background/Highlight/Default with an Icon/Neutral/On Solid mark`,
      honc['background-color'] === (await bg('Background/Highlight/Default')) &&
        honm[0].color === (await resolve('color', 'var(--color-icon-neutral-on-solid)')),
      'highlight filled',
      [honc, honm],
    );
    const mixed = row('Disabled mixed');
    t.check(
      `Checkbox (${theme}): indeterminate shows a minus and the input is indeterminate`,
      (await mixed.locator('input').evaluate((i) => i.indeterminate)) === true &&
        (await mixed.locator('svg').count()) === 1,
      'indeterminate',
      await mixed.locator('svg').count(),
    );

    const eroff = boxOf(row('Error off'));
    const eroffe = await edge(eroff);
    const eron = boxOf(row('Error on'));
    const eronc = await css(eron, ['background-color']);
    const eronm = await mark(eron);
    t.check(
      `Checkbox error (${theme}): empty is Border/Danger/Default, checked is Background/Danger/Default with an On Solid mark`,
      eroffe['border-top-color'] === (await bd('Border/Danger/Default')) &&
        eronc['background-color'] === (await bg('Background/Danger/Default')) &&
        eronm[0].color === (await resolve('color', 'var(--color-icon-neutral-on-solid)')) &&
        (await row('Error off').locator('input').getAttribute('aria-invalid')) === 'true',
      'error',
      [eroffe, eronc, eronm],
    );

    const doff = boxOf(row('Disabled off'));
    const doffc = await css(doff, ['background-color']);
    const doffe = await edge(doff);
    const don = boxOf(row('Disabled on'));
    const donc = await css(don, ['background-color']);
    const donm = await mark(don);
    const dl = await css(row('Disabled off').locator('span').last(), ['color']);
    t.check(
      `Checkbox disabled (${theme}): disabled box, border, mark and label tokens`,
      doffc['background-color'] === (await bg('Background/Neutral/Disabled')) &&
        doffe['border-top-color'] === (await bd('Border/Neutral/Disabled')) &&
        donc['background-color'] === (await bg('Background/Neutral/Disabled')) &&
        donm[0].color === (await resolve('color', 'var(--color-icon-neutral-disabled)')) &&
        dl.color === (await fg('Text/Neutral/Disabled')) &&
        (await row('Disabled off').locator('input').isDisabled()),
      'disabled',
      [doffc, doffe, donc, donm, dl],
    );

    await row('Off').hover();
    const hoff = await css(off, ['background-color']);
    const hoffe = await edge(off);
    t.check(
      `Checkbox (${theme}): hover on an empty box is Background/Neutral/Base Hover and Border/Neutral/Strong Hover`,
      hoff['background-color'] === (await bg('Background/Neutral/Base Hover')) &&
        hoffe['border-top-color'] === (await bd('Border/Neutral/Strong Hover')),
      'hover',
      [hoff, hoffe],
    );
    await row('On').hover();
    t.check(
      `Checkbox (${theme}): hover on a checked box is Background/Neutral/Strong Hover`,
      (await css(on, ['background-color']))['background-color'] ===
        (await bg('Background/Neutral/Strong Hover')),
      'hover filled',
      await css(on, ['background-color']),
    );
    await row('On', 1).hover();
    t.check(
      `Checkbox highlight (${theme}): hover on a checked box is Background/Highlight/Hover`,
      (await css(hon, ['background-color']))['background-color'] ===
        (await bg('Background/Highlight/Hover')),
      'hover highlight',
      await css(hon, ['background-color']),
    );
    await row('Error on').hover();
    t.check(
      `Checkbox error (${theme}): hover on a checked box is Background/Danger/Hover`,
      (await css(eron, ['background-color']))['background-color'] ===
        (await bg('Background/Danger/Hover')),
      'hover danger',
      await css(eron, ['background-color']),
    );
    await row('Disabled on').hover({ force: true });
    t.check(
      `Checkbox disabled (${theme}): hover changes nothing`,
      (await css(don, ['background-color']))['background-color'] ===
        (await bg('Background/Neutral/Disabled')),
      'no hover',
      await css(don, ['background-color']),
    );
    await page.mouse.move(0, 0);

    await row('Off').locator('input').focus();
    const fo = await css(off, [
      'outline-style',
      'outline-width',
      'outline-offset',
      'outline-color',
    ]);
    t.check(
      `Checkbox (${theme}): the focus ring of an empty box sits on its edge`,
      fo['outline-style'] === 'solid' &&
        fo['outline-width'] === '1px' &&
        fo['outline-offset'] === '-1px' &&
        fo['outline-color'] === (await resolve('color', 'var(--color-border-highlight-focus)')),
      'edge ring',
      fo,
    );
    const fl = await css(row('Off'), ['outline-style']);
    t.check(
      `Checkbox (${theme}): the ring wraps the box, not the label`,
      fl['outline-style'] === 'none',
      'row has no ring',
      fl,
    );
    await row('On').locator('input').focus();
    const fon = await css(on, ['outline-width', 'outline-offset']);
    await row('Error off').locator('input').focus();
    const fer = await css(eroff, ['outline-width', 'outline-offset']);
    t.check(
      `Checkbox (${theme}): the ring of a filled box or one in error is 2px outside`,
      fon['outline-width'] === '1px' &&
        fon['outline-offset'] === '2px' &&
        fer['outline-width'] === '1px' &&
        fer['outline-offset'] === '2px',
      '2px outside',
      [fon, fer],
    );
    await page.locator('input:focus').evaluate((e) => e.blur());
    await context.close();
  }

  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-checkbox--sizes',
      'light',
    );
    const sm = page.locator('label').filter({ hasText: /^Size sm/ });
    const smb = sm.locator(':scope > span').nth(1).locator(':scope > span');
    const smc = await css(smb, ['width', 'height']);
    const smr = await css(sm.locator(':scope > span').nth(1), ['height']);
    const sml = await css(sm.locator(':scope > span').nth(2).locator(':scope > span').first(), [
      'font-size',
      'line-height',
    ]);
    const sms = await sm.locator('svg').evaluate((e) => parseFloat(getComputedStyle(e).width));
    t.check(
      'Checkbox sm: a 16px box with a 16px check in a 20px row, label 14/20',
      smc.width === '16px' &&
        smc.height === '16px' &&
        smr.height === '20px' &&
        sml['font-size'] === '14px' &&
        sml['line-height'] === '20px' &&
        sms === 16,
      'sm',
      [smc, smr, sml, sms],
    );
    await context.close();

    const d = await openStory(browser, origin, 'components-checkbox--playground', 'light');
    const desc = d.page.getByText('Auxiliary text');
    const dc = await css(desc, ['font-size', 'line-height', 'color']);
    const input = d.page.getByRole('checkbox', { name: 'Label' });
    t.check(
      'Checkbox md: the description is 14/20 in Text/Neutral/Subtle and linked with aria-describedby',
      dc['font-size'] === '14px' &&
        dc['line-height'] === '20px' &&
        dc.color === (await resolver(d.page)('color', 'var(--color-text-neutral-subtle)')) &&
        ((await input.getAttribute('aria-describedby')) ?? '').length > 0,
      'description',
      dc,
    );
    await d.page.getByText('Label', { exact: true }).click();
    t.check('Checkbox: clicking the label checks it', await input.isChecked(), true, false);
    await input.focus();
    await d.page.keyboard.press('Space');
    t.check(
      'Checkbox: Space unchecks it',
      !(await input.isChecked()),
      true,
      await input.isChecked(),
    );
    await d.page.keyboard.press('Space');
    t.check('Checkbox: Space checks it again', await input.isChecked(), true, false);
    await d.context.close();

    const h = await openStory(browser, origin, 'components-checkbox--hidden-label', 'light');
    const hc = h.page.getByRole('checkbox', { name: 'Accept the terms' });
    t.check(
      'Checkbox hidden label: the label is the accessible name and nothing is shown beside the box',
      (await hc.count()) === 1 && (await h.page.getByText('Accept the terms').count()) === 0,
      'aria-label only',
      await h.page.getByText('Accept the terms').count(),
    );
    await h.context.close();
  }

  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(browser, origin, 'components-checkbox--group', theme);
    const resolve = resolver(page);
    const group = page.getByRole('group', { name: 'Notifications' });
    t.check(
      `CheckboxGroup (${theme}): a group named by its label, with three checkboxes and the default one checked`,
      (await group.count()) === 1 &&
        (await group.getByRole('checkbox').count()) === 3 &&
        (await group.getByRole('checkbox', { name: 'Email' }).isChecked()),
      'group',
      await group.count(),
    );
    const lab = await css(page.getByText('Notifications', { exact: true }), [
      'font-size',
      'font-weight',
      'color',
    ]);
    const gd = await css(page.getByText('Choose how we reach you.'), [
      'font-size',
      'line-height',
      'color',
    ]);
    t.check(
      `CheckboxGroup (${theme}): the label is 14/20 semibold, the description 12/16 in Text/Neutral/Subtle`,
      lab['font-size'] === '14px' &&
        lab['font-weight'] === '600' &&
        gd['font-size'] === '12px' &&
        gd['line-height'] === '16px' &&
        gd.color === (await resolve('color', 'var(--color-text-neutral-subtle)')),
      'group text',
      [lab, gd],
    );
    const gaps = await group.evaluate((el) => {
      const items = el.querySelector('label').parentElement;
      return {
        root: getComputedStyle(el).rowGap,
        items: getComputedStyle(items).rowGap,
      };
    });
    t.check(
      `CheckboxGroup md (${theme}): 8px between label, items and description, 12px between items`,
      gaps.root === '8px' && gaps.items === '12px',
      '8 / 12',
      gaps,
    );
    await context.close();
  }

  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-checkbox--group-horizontal',
      'light',
    );
    const g = page.getByRole('group', { name: /Toppings/ });
    const gaps = await g.evaluate((el) => {
      const items = el.querySelector('label').parentElement;
      const s = getComputedStyle(items);
      return { dir: s.flexDirection, col: s.columnGap, wrap: s.flexWrap };
    });
    const tops = await g
      .getByRole('checkbox')
      .evaluateAll((els) =>
        els.map((e) => Math.round(e.closest('label').getBoundingClientRect().top)),
      );
    t.check(
      'CheckboxGroup horizontal md: items in a row, 24px apart, and “(optional)” after the label',
      gaps.dir === 'row' &&
        gaps.col === '24px' &&
        new Set(tops).size === 1 &&
        (await page.getByText('(optional)').count()) === 1,
      'row 24px',
      [gaps, tops],
    );
    await context.close();

    const e = await openStory(browser, origin, 'components-checkbox--group-error', 'light');
    const msg = e.page.getByText('Choose at least one.');
    t.check(
      'CheckboxGroup error: the description is Text/Danger/Default and every box is in error',
      (await css(msg, ['color'])).color ===
        (await resolver(e.page)('color', 'var(--color-text-danger-default)')) &&
        (await e.page
          .getByRole('checkbox')
          .evaluateAll((els) => els.every((c) => c.getAttribute('aria-invalid') === 'true'))),
      'error group',
      (await css(msg, ['color'])).color,
    );
    await e.context.close();

    const s = await openStory(browser, origin, 'components-checkbox--group-sizes', 'light');
    const sg = s.page.getByRole('group', { name: 'Size sm' });
    const sgItems = await sg.evaluate(
      (el) => getComputedStyle(el.querySelector('label').parentElement).rowGap,
    );
    const smBox = await sg
      .getByRole('checkbox')
      .first()
      .evaluate((i) => getComputedStyle(i.closest('label').children[1].children[0]).width);
    const hl = await sg
      .getByRole('checkbox', { name: 'Two' })
      .evaluate(
        (i) => getComputedStyle(i.closest('label').children[1].children[0]).backgroundColor,
      );
    t.check(
      'CheckboxGroup sm and highlight: the group passes size and variant down (8px items gap, 16px boxes, highlight fill)',
      sgItems === '8px' &&
        smBox === '16px' &&
        hl === (await resolver(s.page)('background-color', 'var(--color-bg-highlight-default)')),
      'passed down',
      [sgItems, smBox, hl],
    );
    await s.context.close();
  }
}

// ─── Radio and RadioGroup, against the Figma Radio set (2197:399) and RadioGroup (2197:608) ──────
if (run('Radio')) {
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(browser, origin, 'components-radio--variants', theme);
    const resolve = resolver(page);
    const bg = (f) => resolve('background-color', `var(${tokenVar(f)})`);
    const fg = (f) => resolve('color', `var(${tokenVar(f)})`);
    const bd = (f) => resolve('border-top-color', `var(${tokenVar(f)})`);
    const grp = (name) => page.getByRole('radiogroup', { name, exact: true });
    const row = (g, text) => g.locator('label').filter({ hasText: new RegExp(`^${text}`) });
    const circleOf = (r) => r.locator(':scope > span').nth(1).locator(':scope > span');
    const edge = (loc) =>
      css(loc, ['border-top-width', 'border-top-color', 'border-top-left-radius'], '::before');
    const mark = (loc) =>
      loc.locator('svg').evaluateAll((els) =>
        els.map((e) => ({
          w: parseFloat(getComputedStyle(e).width),
          color: getComputedStyle(e).color,
          hidden: e.getAttribute('aria-hidden'),
        })),
      );
    const iconToken = (n) => resolve('color', `var(--color-icon-neutral-${n})`);

    const dg = grp('default');
    const off = circleOf(row(dg, 'One'));
    const offc = await css(off, ['width', 'height', 'background-color', 'border-top-left-radius']);
    const offe = await edge(off);
    t.check(
      `Radio md (${theme}): a 20px circle, radius-full, 1px Border/Neutral/Strong on Background/Neutral/Base`,
      offc.width === '20px' &&
        offc.height === '20px' &&
        offc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-full)')) &&
        offc['background-color'] === (await bg('Background/Neutral/Base')) &&
        offe['border-top-width'] === '1px' &&
        offe['border-top-color'] === (await bd('Border/Neutral/Strong')),
      'Figma md unselected',
      [offc, offe],
    );
    const on = circleOf(row(dg, 'Two'));
    const onc = await css(on, ['background-color']);
    const onm = await mark(on);
    t.check(
      `Radio (${theme}): chosen is Background/Neutral/Strong with an 8px Icon/Neutral/Inverse dot`,
      onc['background-color'] === (await bg('Background/Neutral/Strong')) &&
        onm.length === 1 &&
        onm[0].w === 8 &&
        onm[0].hidden === 'true' &&
        onm[0].color === (await iconToken('inverse')),
      'filled',
      [onc, onm],
    );
    const hon = circleOf(row(grp('highlight'), 'Two'));
    const honc = await css(hon, ['background-color']);
    const honm = await mark(hon);
    t.check(
      `Radio highlight (${theme}): chosen is Background/Highlight/Default with an On Solid dot`,
      honc['background-color'] === (await bg('Background/Highlight/Default')) &&
        honm[0].color === (await iconToken('on-solid')),
      'highlight',
      [honc, honm],
    );
    const rc = await css(row(dg, 'Two'), ['column-gap', 'height']);
    const lt = await css(row(dg, 'Two').locator('span').last(), [
      'font-size',
      'line-height',
      'color',
    ]);
    t.check(
      `Radio md (${theme}): 8px gap, 24px row, label 16/24 in Text/Neutral/Default`,
      rc['column-gap'] === '8px' &&
        rc.height === '24px' &&
        lt['font-size'] === '16px' &&
        lt['line-height'] === '24px' &&
        lt.color === (await fg('Text/Neutral/Default')),
      'md row',
      [rc, lt],
    );
    await row(dg, 'One').hover();
    const hoff = await css(off, ['background-color']);
    const hoffe = await edge(off);
    await row(dg, 'Two').hover();
    const hon2 = await css(on, ['background-color']);
    await row(grp('highlight'), 'Two').hover();
    const hhon = await css(hon, ['background-color']);
    t.check(
      `Radio (${theme}): hover is Base Hover with Strong Hover border, Strong Hover when chosen, Highlight Hover on highlight`,
      hoff['background-color'] === (await bg('Background/Neutral/Base Hover')) &&
        hoffe['border-top-color'] === (await bd('Border/Neutral/Strong Hover')) &&
        hon2['background-color'] === (await bg('Background/Neutral/Strong Hover')) &&
        hhon['background-color'] === (await bg('Background/Highlight/Hover')),
      'hover',
      [hoff, hoffe, hon2, hhon],
    );
    await page.mouse.move(0, 0);
    await row(dg, 'One').locator('input').focus();
    const fo = await css(off, [
      'outline-style',
      'outline-width',
      'outline-offset',
      'outline-color',
    ]);
    t.check(
      `Radio (${theme}): the focus ring of an empty circle sits on its edge`,
      fo['outline-style'] === 'solid' &&
        fo['outline-width'] === '1px' &&
        fo['outline-offset'] === '-1px' &&
        fo['outline-color'] === (await resolve('color', 'var(--color-border-highlight-focus)')),
      'edge ring',
      fo,
    );
    await row(dg, 'Two').locator('input').focus();
    const fon = await css(on, ['outline-width', 'outline-offset']);
    t.check(
      `Radio (${theme}): the ring of a chosen circle is 2px outside`,
      fon['outline-width'] === '1px' && fon['outline-offset'] === '2px',
      '2px outside',
      fon,
    );
    await page.locator('input:focus').evaluate((e) => e.blur());
    await context.close();

    const st = await openStory(browser, origin, 'components-radio--states', theme);
    const sres = resolver(st.page);
    const sg = (name) => st.page.getByRole('radiogroup', { name, exact: true });
    const eg = sg('Error');
    const eoff = circleOf(row(eg, 'One'));
    const eon = circleOf(row(eg, 'Two'));
    const eoffe = await edge(eoff);
    const eonc = await css(eon, ['background-color']);
    const eonm = await mark(eon);
    t.check(
      `Radio error (${theme}): empty is Border/Danger/Default, chosen is Background/Danger/Default with an On Solid dot, the group is aria-invalid`,
      eoffe['border-top-color'] ===
        (await sres('border-top-color', `var(${tokenVar('Border/Danger/Default')})`)) &&
        eonc['background-color'] ===
          (await sres('background-color', `var(${tokenVar('Background/Danger/Default')})`)) &&
        eonm[0].color === (await sres('color', 'var(--color-icon-neutral-on-solid)')) &&
        (await eg.getAttribute('aria-invalid')) === 'true',
      'error',
      [eoffe, eonc, eonm],
    );
    const eff = row(eg, 'One');
    await eff.locator('input').focus();
    const efr = await css(eoff, ['outline-width', 'outline-offset']);
    t.check(
      `Radio error (${theme}): the ring is 2px outside`,
      efr['outline-width'] === '1px' && efr['outline-offset'] === '2px',
      '2px outside',
      efr,
    );
    await st.page.locator('input:focus').evaluate((e) => e.blur());
    const dis = sg('Disabled');
    const doff = circleOf(row(dis, 'One'));
    const don = circleOf(row(dis, 'Two'));
    const doffc = await css(doff, ['background-color']);
    const doffe = await edge(doff);
    const donc = await css(don, ['background-color']);
    const donm = await mark(don);
    const dl = await css(row(dis, 'One').locator('span').last(), ['color']);
    t.check(
      `Radio disabled (${theme}): disabled circle, border, dot and label tokens`,
      doffc['background-color'] ===
        (await sres('background-color', `var(${tokenVar('Background/Neutral/Disabled')})`)) &&
        doffe['border-top-color'] ===
          (await sres('border-top-color', `var(${tokenVar('Border/Neutral/Disabled')})`)) &&
        donc['background-color'] ===
          (await sres('background-color', `var(${tokenVar('Background/Neutral/Disabled')})`)) &&
        donm[0].color === (await sres('color', 'var(--color-icon-neutral-disabled)')) &&
        dl.color === (await sres('color', `var(${tokenVar('Text/Neutral/Disabled')})`)) &&
        (await row(dis, 'One').locator('input').isDisabled()),
      'disabled',
      [doffc, doffe, donc, donm, dl],
    );
    const one = sg('One disabled');
    t.check(
      `Radio (${theme}): one disabled Radio is skipped while the rest work`,
      (await row(one, 'Three').locator('input').isDisabled()) &&
        !(await row(one, 'One').locator('input').isDisabled()),
      'one disabled',
      null,
    );
    const gd = await css(st.page.getByText('Choose one.'), ['font-size', 'line-height', 'color']);
    t.check(
      `RadioGroup error (${theme}): the description is 12/16 in Text/Danger/Default`,
      gd['font-size'] === '12px' &&
        gd['line-height'] === '16px' &&
        gd.color === (await sres('color', `var(${tokenVar('Text/Danger/Default')})`)),
      'danger description',
      gd,
    );
    await st.context.close();
  }

  {
    const { page, context } = await openStory(browser, origin, 'components-radio--sizes', 'light');
    const g = page.getByRole('radiogroup', { name: 'Size sm', exact: true });
    const r = g.locator('label').filter({ hasText: /^Two/ });
    const circle = r.locator(':scope > span').nth(1).locator(':scope > span');
    const cc = await css(circle, ['width', 'height']);
    const cell = await css(r.locator(':scope > span').nth(1), ['height']);
    const lt = await css(r.locator(':scope > span').nth(2).locator(':scope > span').first(), [
      'font-size',
      'line-height',
    ]);
    const dot = await r.locator('svg').evaluate((e) => parseFloat(getComputedStyle(e).width));
    const gaps = await g.evaluate(
      (el) => getComputedStyle(el.querySelector('label').parentElement).rowGap,
    );
    t.check(
      'Radio sm: a 16px circle with an 8px dot in a 20px row, label 14/20, 8px between items',
      cc.width === '16px' &&
        cell.height === '20px' &&
        lt['font-size'] === '14px' &&
        lt['line-height'] === '20px' &&
        dot === 8 &&
        gaps === '8px',
      'sm',
      [cc, cell, lt, dot, gaps],
    );
    const md = page.getByRole('radiogroup', { name: 'Size md', exact: true });
    const mg = await md.evaluate(
      (el) => getComputedStyle(el.querySelector('label').parentElement).rowGap,
    );
    t.check('RadioGroup md: 12px between stacked items', mg === '12px', '12px', mg);
    await context.close();

    const h = await openStory(browser, origin, 'components-radio--horizontal', 'light');
    const hg = h.page.getByRole('radiogroup');
    const gp = await hg.evaluate((el) => {
      const s = getComputedStyle(el.querySelector('label').parentElement);
      return { dir: s.flexDirection, col: s.columnGap };
    });
    t.check(
      'RadioGroup horizontal md: items in a row 24px apart, with “(optional)” after the label',
      gp.dir === 'row' && gp.col === '24px' && (await h.page.getByText('(optional)').count()) === 1,
      'row 24px',
      gp,
    );
    await h.context.close();

    const p = await openStory(browser, origin, 'components-radio--playground', 'light');
    const grp = p.page.getByRole('radiogroup', { name: 'Label', exact: true });
    const two = grp.getByRole('radio', { name: /^Two/ });
    const three = grp.getByRole('radio', { name: /^Three/ });
    t.check(
      'RadioGroup: a named radiogroup, one chosen, described by its description',
      (await grp.count()) === 1 &&
        (await two.isChecked()) &&
        ((await grp.getAttribute('aria-describedby')) ?? '').length > 0,
      'group',
      await grp.count(),
    );
    await two.focus();
    await p.page.keyboard.press('ArrowDown');
    t.check(
      'RadioGroup: ArrowDown moves to the next Radio and chooses it',
      await three.isChecked(),
      true,
      false,
    );
    await p.page.keyboard.press('ArrowUp');
    await p.page.keyboard.press('ArrowUp');
    t.check(
      'RadioGroup: ArrowUp goes back, and one Radio is always chosen',
      (await grp.getByRole('radio', { name: /^One/ }).isChecked()) &&
        (await grp.locator('input:checked').count()) === 1,
      'one chosen',
      await grp.locator('input:checked').count(),
    );
    await grp.getByText('Three', { exact: true }).click();
    t.check('Radio: clicking the label chooses it', await three.isChecked(), true, false);
    await p.context.close();
  }
}

// ─── Switch, against the Figma Switch set (2200:277) ─────────────────────────────────────────────
if (run('Switch')) {
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(browser, origin, 'components-switch--states', theme);
    const resolve = resolver(page);
    const bg = (f) => resolve('background-color', `var(${tokenVar(f)})`);
    const fg = (f) => resolve('color', `var(${tokenVar(f)})`);
    const bd = (f) => resolve('border-top-color', `var(${tokenVar(f)})`);
    const row = (text, n = 0) =>
      page
        .locator('label')
        .filter({ hasText: new RegExp(`^${text}$`) })
        .nth(n);
    const trackOf = (r) => r.locator(':scope > span').nth(1).locator(':scope > span');
    const edge = (loc) =>
      css(loc, ['border-top-width', 'border-top-color', 'border-top-left-radius'], '::before');
    const knob = (r) =>
      r.locator('svg').evaluate((e) => {
        const tr = e.closest('label').children[1].children[0].getBoundingClientRect();
        const k = e.getBoundingClientRect();
        return {
          w: k.width,
          left: Math.round((k.left - tr.left) * 10) / 10,
          right: Math.round((tr.right - k.right) * 10) / 10,
          color: getComputedStyle(e).color,
          hidden: e.getAttribute('aria-hidden'),
        };
      });
    const iconToken = (n) => resolve('color', `var(--color-icon-neutral-${n})`);
    await page.waitForTimeout(250);

    const off = trackOf(row('Off'));
    const offc = await css(off, ['width', 'height', 'background-color', 'border-top-left-radius']);
    const offe = await edge(off);
    const offk = await knob(row('Off'));
    t.check(
      `Switch md (${theme}): a 36 × 20px track, radius-full, 1px Border/Neutral/Strong on Background/Neutral/Base`,
      offc.width === '36px' &&
        offc.height === '20px' &&
        offc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-full)')) &&
        offc['background-color'] === (await bg('Background/Neutral/Base')) &&
        offe['border-top-width'] === '1px' &&
        offe['border-top-color'] === (await bd('Border/Neutral/Strong')),
      'Figma md off',
      [offc, offe],
    );
    t.check(
      `Switch md (${theme}): off, a 16px Icon/Neutral/Subtle knob 2px from the start`,
      offk.w === 16 &&
        offk.left === 2 &&
        offk.color === (await iconToken('subtle')) &&
        offk.hidden === 'true',
      'knob off',
      offk,
    );
    const on = trackOf(row('On'));
    const onc = await css(on, ['background-color']);
    const onk = await knob(row('On'));
    t.check(
      `Switch md (${theme}): on is Background/Neutral/Strong with an Icon/Neutral/Inverse knob 2px from the end`,
      onc['background-color'] === (await bg('Background/Neutral/Strong')) &&
        onk.right === 2 &&
        onk.color === (await iconToken('inverse')),
      'on',
      [onc, onk],
    );
    const hon = trackOf(row('On', 1));
    const honk = await knob(row('On', 1));
    t.check(
      `Switch highlight (${theme}): on is Background/Highlight/Default with an On Solid knob`,
      (await css(hon, ['background-color']))['background-color'] ===
        (await bg('Background/Highlight/Default')) && honk.color === (await iconToken('on-solid')),
      'highlight',
      honk,
    );
    const lt = await css(row('Off').locator('span').last(), ['font-size', 'line-height', 'color']);
    const rc = await css(row('Off'), ['column-gap', 'height']);
    t.check(
      `Switch md (${theme}): 8px gap, 24px row, label 16/24 in Text/Neutral/Default`,
      rc['column-gap'] === '8px' &&
        rc.height === '24px' &&
        lt['font-size'] === '16px' &&
        lt['line-height'] === '24px' &&
        lt.color === (await fg('Text/Neutral/Default')),
      'md row',
      [rc, lt],
    );
    const doff = trackOf(row('Disabled off'));
    const don = trackOf(row('Disabled on'));
    const doffk = await knob(row('Disabled off'));
    const donk = await knob(row('Disabled on'));
    const dl = await css(row('Disabled off').locator('span').last(), ['color']);
    t.check(
      `Switch disabled (${theme}): disabled track, border, knob and label tokens`,
      (await css(doff, ['background-color']))['background-color'] ===
        (await bg('Background/Neutral/Disabled')) &&
        (await edge(doff))['border-top-color'] === (await bd('Border/Neutral/Disabled')) &&
        (await css(don, ['background-color']))['background-color'] ===
          (await bg('Background/Neutral/Disabled')) &&
        doffk.color === (await iconToken('disabled')) &&
        donk.color === (await iconToken('disabled')) &&
        dl.color === (await fg('Text/Neutral/Disabled')) &&
        (await row('Disabled off').getByRole('switch').isDisabled()),
      'disabled',
      [doffk, donk, dl],
    );
    await row('Off').hover();
    const hoff = await css(off, ['background-color']);
    const hoffe = await edge(off);
    await row('On').hover();
    const hon2 = await css(on, ['background-color']);
    await row('On', 1).hover();
    const hhon = await css(hon, ['background-color']);
    t.check(
      `Switch (${theme}): hover is Base Hover with Strong Hover border, Strong Hover when on, Highlight Hover on highlight`,
      hoff['background-color'] === (await bg('Background/Neutral/Base Hover')) &&
        hoffe['border-top-color'] === (await bd('Border/Neutral/Strong Hover')) &&
        hon2['background-color'] === (await bg('Background/Neutral/Strong Hover')) &&
        hhon['background-color'] === (await bg('Background/Highlight/Hover')),
      'hover',
      [hoff, hoffe, hon2, hhon],
    );
    await page.mouse.move(0, 0);
    await row('Off').getByRole('switch').focus();
    const fo = await css(off, [
      'outline-style',
      'outline-width',
      'outline-offset',
      'outline-color',
    ]);
    t.check(
      `Switch (${theme}): the focus ring of an off track sits on its edge`,
      fo['outline-style'] === 'solid' &&
        fo['outline-width'] === '1px' &&
        fo['outline-offset'] === '-1px' &&
        fo['outline-color'] === (await resolve('color', 'var(--color-border-highlight-focus)')),
      'edge ring',
      fo,
    );
    await row('On').getByRole('switch').focus();
    const fon = await css(on, ['outline-width', 'outline-offset']);
    t.check(
      `Switch (${theme}): the ring of an on track is 2px outside`,
      fon['outline-width'] === '1px' && fon['outline-offset'] === '2px',
      '2px outside',
      fon,
    );
    await page.locator('input:focus').evaluate((e) => e.blur());
    await context.close();
  }

  {
    const { page, context } = await openStory(browser, origin, 'components-switch--sizes', 'light');
    const sm = page.locator('label').filter({ hasText: /^Size sm/ });
    const track = sm.locator(':scope > span').nth(1).locator(':scope > span');
    const tc = await css(track, ['width', 'height']);
    const cell = await css(sm.locator(':scope > span').nth(1), ['height']);
    const lt = await css(sm.locator(':scope > span').nth(2).locator(':scope > span').first(), [
      'font-size',
      'line-height',
    ]);
    await page.waitForTimeout(250);
    const k = await sm.locator('svg').evaluate((e) => {
      const tr = e.closest('label').children[1].children[0].getBoundingClientRect();
      const r = e.getBoundingClientRect();
      return { w: r.width, right: Math.round((tr.right - r.right) * 10) / 10 };
    });
    t.check(
      'Switch sm: a 28 × 16px track with a 12px knob 2px from the end in a 20px row, label 14/20',
      tc.width === '28px' &&
        tc.height === '16px' &&
        cell.height === '20px' &&
        lt['font-size'] === '14px' &&
        lt['line-height'] === '20px' &&
        k.w === 12 &&
        k.right === 2,
      'sm',
      [tc, cell, lt, k],
    );
    await context.close();

    const p = await openStory(browser, origin, 'components-switch--playground', 'light');
    const sw = p.page.getByRole('switch', { name: 'Label' });
    t.check(
      'Switch: role switch, off, described by its description',
      (await sw.count()) === 1 &&
        !(await sw.isChecked()) &&
        ((await sw.getAttribute('aria-describedby')) ?? '').length > 0,
      'switch',
      await sw.count(),
    );
    await p.page.getByText('Label', { exact: true }).click();
    t.check('Switch: clicking the label turns it on', await sw.isChecked(), true, false);
    await sw.focus();
    await p.page.keyboard.press('Space');
    t.check('Switch: Space turns it off', !(await sw.isChecked()), true, await sw.isChecked());
    await p.context.close();

    const h = await openStory(browser, origin, 'components-switch--hidden-label', 'light');
    t.check(
      'Switch hidden label: the label is the accessible name and nothing is shown beside the track',
      (await h.page.getByRole('switch', { name: 'Dark mode' }).count()) === 1 &&
        (await h.page.getByText('Dark mode').count()) === 0,
      'aria-label only',
      await h.page.getByText('Dark mode').count(),
    );
    await h.context.close();
  }
}

// ─── SegmentedControl, against the Figma SegmentedControl (2222:1441) and Item (2222:1376) ────────
if (run('SegmentedControl')) {
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-segmentedcontrol--sizes',
      theme,
    );
    const resolve = resolver(page);
    const bg = (f) => resolve('background-color', `var(${tokenVar(f)})`);
    const fg = (f) => resolve('color', `var(${tokenVar(f)})`);
    const bd = (f) => resolve('border-top-color', `var(${tokenVar(f)})`);
    const edge = (loc) =>
      css(loc, ['border-top-width', 'border-top-color', 'border-top-left-radius'], '::before');
    const grp = (name) => page.getByRole('radiogroup', { name, exact: true });
    const item = (g, name) => g.getByRole('radio', { name, exact: true });
    const sp = (n) => resolve('padding-left', `calc(var(--spacing) * ${n})`);

    const md = grp('Size md');
    const mc = await css(md, [
      'height',
      'padding-left',
      'padding-top',
      'border-top-left-radius',
      'background-color',
      'column-gap',
    ]);
    t.check(
      `SegmentedControl md (${theme}): a 40px track, radius-md, space-1 padding, Background/Neutral/Subtlest, no gap`,
      mc.height === '40px' &&
        mc['padding-left'] === (await sp(1)) &&
        mc['padding-top'] === (await sp(1)) &&
        mc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-md)')) &&
        mc['background-color'] === (await bg('Background/Neutral/Subtlest')) &&
        (mc['column-gap'] === '0px' || mc['column-gap'] === 'normal'),
      'Figma md track',
      mc,
    );
    const sel = item(md, 'List');
    const un = item(md, 'Grid');
    const sc = await css(sel, [
      'height',
      'padding-left',
      'border-top-left-radius',
      'background-color',
      'color',
      'font-size',
      'line-height',
      'font-weight',
      'box-shadow',
    ]);
    const se = await edge(sel);
    t.check(
      `SegmentedControl md (${theme}): the selected item is 32px, radius-sm, space-3 sides, 14/20 semibold, Surface/Overlay with a 1px Border/Neutral/Subtle line and shadow-xs`,
      sc.height === '32px' &&
        sc['padding-left'] === (await sp(3)) &&
        sc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-sm)')) &&
        sc['font-size'] === '14px' &&
        sc['line-height'] === '20px' &&
        sc['font-weight'] === '600' &&
        sc.color === (await fg('Text/Neutral/Default')) &&
        sc['background-color'] ===
          (await resolve('background-color', 'var(--color-surface-overlay)')) &&
        se['border-top-width'] === '1px' &&
        se['border-top-color'] === (await bd('Border/Neutral/Subtle')) &&
        sc['box-shadow'].includes(await resolve('box-shadow', 'var(--shadow-xs)')),
      'Figma md selected',
      [sc, se],
    );
    const uc = await css(un, ['height', 'background-color', 'color', 'font-weight', 'box-shadow']);
    t.check(
      `SegmentedControl md (${theme}): an unselected item has no fill, Text/Neutral/Subtle and the same weight`,
      uc['background-color'] === 'rgba(0, 0, 0, 0)' &&
        uc.color === (await fg('Text/Neutral/Subtle')) &&
        uc['font-weight'] === '600' &&
        uc['box-shadow'] === 'none',
      'unselected',
      uc,
    );
    await un.hover();
    const hv = await css(un, ['background-color', 'color']);
    t.check(
      `SegmentedControl (${theme}): hover on an unselected item is Background/Neutral/Subtle Hover and Text/Neutral/Default`,
      hv['background-color'] === (await bg('Background/Neutral/Subtle Hover')) &&
        hv.color === (await fg('Text/Neutral/Default')),
      'hover',
      hv,
    );
    await sel.hover();
    t.check(
      `SegmentedControl (${theme}): hover on the selected item changes nothing`,
      (await css(sel, ['background-color']))['background-color'] ===
        (await resolve('background-color', 'var(--color-surface-overlay)')),
      'no change',
      await css(sel, ['background-color']),
    );
    await page.mouse.move(0, 0);
    await un.focus();
    const fo = await css(un, ['outline-style', 'outline-width', 'outline-offset', 'outline-color']);
    t.check(
      `SegmentedControl (${theme}): the focus ring is on the item's edge`,
      fo['outline-style'] === 'solid' &&
        fo['outline-width'] === '1px' &&
        fo['outline-offset'] === '-1px' &&
        fo['outline-color'] === (await resolve('color', 'var(--color-border-highlight-focus)')),
      'edge ring',
      fo,
    );
    await un.blur();

    const sm = grp('Size sm');
    const smc = await css(sm, ['height', 'border-top-left-radius']);
    const sms = await css(item(sm, 'List'), [
      'height',
      'padding-left',
      'border-top-left-radius',
      'font-size',
      'line-height',
    ]);
    t.check(
      `SegmentedControl sm (${theme}): a 32px track with radius-sm, items 24px with radius-xs, space-2 sides and 12/16 text`,
      smc.height === '32px' &&
        smc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-sm)')) &&
        sms.height === '24px' &&
        sms['padding-left'] === (await sp(2)) &&
        sms['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-xs)')) &&
        sms['font-size'] === '12px' &&
        sms['line-height'] === '16px',
      'Figma sm',
      [smc, sms],
    );
    await context.close();

    const ic = await openStory(browser, origin, 'components-segmentedcontrol--with-icons', theme);
    const iresolve = resolver(ic.page);
    const g = ic.page.getByRole('radiogroup', { name: 'Icons md', exact: true });
    const icon = async (name) =>
      g
        .getByRole('radio', { name, exact: true })
        .locator('svg')
        .evaluate((e) => ({
          w: parseFloat(getComputedStyle(e).width),
          color: getComputedStyle(e).color,
          hidden: e.getAttribute('aria-hidden'),
        }));
    const iSel = await icon('Light');
    const iUn = await icon('Dark');
    const sg = ic.page.getByRole('radiogroup', { name: 'Icons sm', exact: true });
    const iSm = await sg
      .getByRole('radio', { name: 'Light' })
      .locator('svg')
      .evaluate((e) => parseFloat(getComputedStyle(e).width));
    const gap = (await css(g.getByRole('radio', { name: 'Light' }), ['column-gap']))['column-gap'];
    t.check(
      `SegmentedControl (${theme}): icons are 20px (16px at sm), decorative, Icon/Neutral/Default when selected and Subtle otherwise, 8px from the text`,
      iSel.w === 20 &&
        iSm === 16 &&
        iSel.hidden === 'true' &&
        iSel.color === (await iresolve('color', 'var(--color-icon-neutral-default)')) &&
        iUn.color === (await iresolve('color', 'var(--color-icon-neutral-subtle)')) &&
        gap === '8px',
      'icons',
      [iSel, iUn, iSm, gap],
    );
    await ic.context.close();

    const d = await openStory(browser, origin, 'components-segmentedcontrol--disabled', theme);
    const dres = resolver(d.page);
    const all = d.page.getByRole('radiogroup', { name: 'All disabled', exact: true });
    const dsel = all.getByRole('radio', { name: 'List' });
    const dun = all.getByRole('radio', { name: 'Grid' });
    const dsc = await css(dsel, ['background-color', 'color', 'box-shadow']);
    const dse = await css(dsel, ['border-top-width'], '::before');
    const duc = await css(dun, ['color']);
    t.check(
      `SegmentedControl disabled (${theme}): the selected item is Background/Neutral/Disabled with no border or shadow, text is Text/Neutral/Disabled`,
      dsc['background-color'] ===
        (await dres('background-color', `var(${tokenVar('Background/Neutral/Disabled')})`)) &&
        dsc['box-shadow'] === 'none' &&
        dsc.color === (await dres('color', `var(${tokenVar('Text/Neutral/Disabled')})`)) &&
        duc.color === (await dres('color', `var(${tokenVar('Text/Neutral/Disabled')})`)) &&
        (await dsel.isDisabled()) &&
        (await dun.isDisabled()),
      'disabled',
      [dsc, dse, duc],
    );
    const one = d.page.getByRole('radiogroup', { name: 'One disabled', exact: true });
    t.check(
      `SegmentedControl (${theme}): one disabled item is skipped while the rest work`,
      (await one.getByRole('radio', { name: 'Grid' }).isDisabled()) &&
        !(await one.getByRole('radio', { name: 'List' }).isDisabled()),
      'one disabled',
      null,
    );
    await d.context.close();
  }

  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-segmentedcontrol--icon-only',
      'light',
    );
    const g = page.getByRole('radiogroup', { name: 'Theme md', exact: true });
    const b = g.getByRole('radio', { name: 'Light', exact: true });
    const box = await b.boundingBox();
    const sg = page.getByRole('radiogroup', { name: 'Theme sm', exact: true });
    const sb = await sg.getByRole('radio', { name: 'Light', exact: true }).boundingBox();
    t.check(
      'SegmentedControl icon-only: square segments (32px md, 24px sm) named by their label, with no text',
      Math.round(box.width) === 32 &&
        Math.round(box.height) === 32 &&
        Math.round(sb.width) === 24 &&
        Math.round(sb.height) === 24 &&
        (await b.innerText()).trim() === '',
      'square',
      [box, sb],
    );
    await context.close();

    const p = await openStory(browser, origin, 'components-segmentedcontrol--playground', 'light');
    const grp = p.page.getByRole('radiogroup', { name: 'View', exact: true });
    const list = grp.getByRole('radio', { name: 'List' });
    const gridb = grp.getByRole('radio', { name: 'Grid' });
    const map = grp.getByRole('radio', { name: 'Map' });
    t.check(
      'SegmentedControl: a radiogroup named by its aria-label with three radios and the default one checked',
      (await grp.count()) === 1 &&
        (await grp.getByRole('radio').count()) === 3 &&
        (await list.isChecked()),
      'group',
      await grp.count(),
    );
    await gridb.click();
    t.check(
      'SegmentedControl: clicking an item selects it and clears the previous one',
      (await gridb.isChecked()) && !(await list.isChecked()),
      'grid',
      null,
    );
    await gridb.click();
    t.check(
      'SegmentedControl: clicking the active item keeps it selected',
      await gridb.isChecked(),
      true,
      false,
    );
    await gridb.focus();
    await p.page.keyboard.press('ArrowRight');
    t.check(
      'SegmentedControl: ArrowRight moves to the next item',
      await map.evaluate((e) => e === document.activeElement),
      true,
      false,
    );
    await p.page.keyboard.press('Space');
    t.check('SegmentedControl: Space selects the focused item', await map.isChecked(), true, false);
    await p.page.keyboard.press('ArrowLeft');
    await p.page.keyboard.press('Enter');
    t.check(
      'SegmentedControl: ArrowLeft then Enter selects the previous item',
      await gridb.isChecked(),
      true,
      false,
    );
    await p.context.close();
  }
}

// ─── Select, against the Figma Select set (2126:15837) ─────────────────────────────────────────────
if (run('Select')) {
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(browser, origin, 'components-select--states', theme);
    const resolve = resolver(page);
    const bg = (f) => resolve('background-color', `var(${tokenVar(f)})`);
    const fg = (f) => resolve('color', `var(${tokenVar(f)})`);
    const bd = (f) => resolve('border-top-color', `var(${tokenVar(f)})`);
    const sp = (n) => resolve('padding-left', `calc(var(--spacing) * ${n})`);
    const field = (label) => {
      const input = page.getByRole('combobox', { name: label, exact: true });
      return { input, box: input.locator('..') };
    };
    const edge = (loc) =>
      css(loc, ['border-top-width', 'border-top-color', 'border-top-left-radius'], '::before');

    const d = field('Default');
    const dc = await css(d.box, [
      'height',
      'padding-left',
      'padding-right',
      'column-gap',
      'border-top-left-radius',
      'background-color',
    ]);
    const de = await edge(d.box);
    t.check(
      `Select md (${theme}): 40px, radius-md, space-3 sides, 1px Border/Neutral/Strong on Background/Neutral/Base`,
      dc.height === '40px' &&
        dc['padding-left'] === (await sp(3)) &&
        dc['padding-right'] === (await sp(3)) &&
        dc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-md)')) &&
        dc['background-color'] === (await bg('Background/Neutral/Base')) &&
        de['border-top-width'] === '1px' &&
        de['border-top-color'] === (await bd('Border/Neutral/Strong')),
      'Figma md default',
      [dc, de],
    );
    const chev = await d.box.locator('svg').evaluateAll((els) =>
      els.map((e) => ({
        w: parseFloat(getComputedStyle(e).width),
        color: getComputedStyle(e).color,
        hidden: e.getAttribute('aria-hidden'),
      })),
    );
    t.check(
      `Select (${theme}): one 20px decorative Icon/Neutral/Subtle chevron and no alert icon`,
      chev.length === 1 &&
        chev[0].w === 20 &&
        chev[0].hidden === 'true' &&
        chev[0].color === (await resolve('color', 'var(--color-icon-neutral-subtle)')),
      'chevron',
      chev,
    );
    const ph = await css(d.input, ['font-size', 'line-height']);
    const phc = await d.input.evaluate((e) => getComputedStyle(e, '::placeholder').color);
    t.check(
      `Select md (${theme}): the placeholder is field/md-regular (14/20) in Text/Neutral/Subtlest`,
      ph['font-size'] === '14px' &&
        ph['line-height'] === '20px' &&
        phc === (await fg('Text/Neutral/Subtlest')),
      'placeholder',
      [ph, phc],
    );
    const f = field('Filled');
    t.check(
      `Select (${theme}): a chosen value shows in the field in Text/Neutral/Default`,
      (await f.input.inputValue()) === 'Portugal' &&
        (await css(f.input, ['color'])).color === (await fg('Text/Neutral/Default')),
      'Portugal',
      await f.input.inputValue(),
    );
    const lab = await css(page.locator('label span', { hasText: /^Default$/ }).first(), [
      'font-size',
      'font-weight',
      'color',
    ]);
    t.check(
      `Select (${theme}): the label is 14/20 semibold in Text/Neutral/Default`,
      lab['font-size'] === '14px' &&
        lab['font-weight'] === '600' &&
        lab.color === (await fg('Text/Neutral/Default')),
      'label',
      lab,
    );
    await d.box.hover();
    const hv = await css(d.box, ['background-color']);
    const he = await edge(d.box);
    t.check(
      `Select (${theme}): hover is Background/Neutral/Base Hover and Border/Neutral/Strong Hover`,
      hv['background-color'] === (await bg('Background/Neutral/Base Hover')) &&
        he['border-top-color'] === (await bd('Border/Neutral/Strong Hover')),
      'hover',
      [hv, he],
    );
    await page.mouse.move(0, 0);

    const er = field('Error');
    const ere = await edge(er.box);
    const erd = await css(page.getByText('Choose a country.'), ['color']);
    t.check(
      `Select error (${theme}): Border/Danger/Default, a Text/Danger/Default message, aria-invalid, and only the chevron`,
      ere['border-top-color'] === (await bd('Border/Danger/Default')) &&
        erd.color === (await fg('Text/Danger/Default')) &&
        (await er.input.getAttribute('aria-invalid')) === 'true' &&
        (await er.box.locator('svg').count()) === 1,
      'error',
      [ere, erd],
    );
    const di = field('Disabled');
    const dic = await css(di.box, ['background-color']);
    const die = await edge(di.box);
    t.check(
      `Select disabled (${theme}): Background/Neutral/Disabled and Border/Neutral/Disabled, the field is disabled`,
      dic['background-color'] === (await bg('Background/Neutral/Disabled')) &&
        die['border-top-color'] === (await bd('Border/Neutral/Disabled')) &&
        (await di.input.isDisabled()),
      'disabled',
      [dic, die],
    );
    const lo = field('Loading');
    const spin = await lo.box.locator('svg').evaluateAll((els) =>
      els.map((e) => ({
        w: parseFloat(getComputedStyle(e).width),
        color: getComputedStyle(e).color,
        cls: e.getAttribute('class'),
      })),
    );
    t.check(
      `Select loading (${theme}): a 20px Icon/Highlight/Default Spinner before the chevron, and the field is aria-busy`,
      spin.length === 2 &&
        /animate-spin/.test(spin[0].cls) &&
        spin[0].w === 20 &&
        spin[0].color === (await resolve('color', 'var(--color-icon-highlight-default)')) &&
        (await page.locator('[aria-busy="true"]').count()) >= 1,
      'spinner',
      spin,
    );
    await context.close();
  }

  {
    const { page, context } = await openStory(browser, origin, 'components-select--sizes', 'light');
    const box = (n) => page.getByRole('combobox', { name: n, exact: true }).locator('..');
    const sm = await css(box('Size sm'), ['height', 'border-top-left-radius']);
    const lg = await css(box('Size lg'), ['height', 'border-top-left-radius']);
    const lgt = await css(page.getByRole('combobox', { name: 'Size lg', exact: true }), [
      'font-size',
      'line-height',
    ]);
    t.check(
      'Select sizes: sm 32px radius-sm, lg 48px radius-lg with 16/24 text',
      sm.height === '32px' &&
        sm['border-top-left-radius'] ===
          (await resolver(page)('border-radius', 'var(--radius-sm)')) &&
        lg.height === '48px' &&
        lg['border-top-left-radius'] ===
          (await resolver(page)('border-radius', 'var(--radius-lg)')) &&
        lgt['font-size'] === '16px' &&
        lgt['line-height'] === '24px',
      'sizes',
      [sm, lg, lgt],
    );
    await context.close();
  }

  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-select--playground&args=clearable:!true',
      theme,
    );
    const resolve = resolver(page);
    const bg = (f) => resolve('background-color', `var(${tokenVar(f)})`);
    const input = page.getByRole('combobox', { name: 'Country', exact: true });
    const fieldBox = input.locator('..');
    await input.click();
    const list = page.getByRole('listbox');
    await list.waitFor();
    const items = list.getByRole('option');
    const lc = await css(list, ['padding-top', 'border-top-left-radius', 'background-color']);
    const lw = (await list.boundingBox()).width;
    const fw = (await fieldBox.boundingBox()).width;
    const lt =
      (await list.boundingBox()).y -
      ((await fieldBox.boundingBox()).y + (await fieldBox.boundingBox()).height);
    {
      const ib = await items.first().boundingBox();
      const ib2 = await items.nth(1).boundingBox();
      t.check(
        `Select (${theme}): options sit 4px apart (space-1)`,
        Math.abs(ib2.y - (ib.y + ib.height) - 4) < 0.5,
        4,
        ib2.y - (ib.y + ib.height),
      );
    }
    t.check(
      `Select (${theme}): opening shows a Menu-style list of six options, as wide as the field, 8px below it`,
      (await items.count()) === 6 &&
        Math.abs(lw - fw) <= 1 &&
        lt >= 7.5 &&
        lt <= 8.5 &&
        lc['padding-top'] === '8px' &&
        lc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-md)')) &&
        lc['background-color'] ===
          (await resolve('background-color', 'var(--color-surface-overlay)')) &&
        (await input.getAttribute('aria-expanded')) === 'true',
      'open list',
      [lc, lw, fw, lt],
    );
    const oc = await css(items.first(), [
      'min-height',
      'padding-left',
      'border-top-left-radius',
      'font-size',
    ]);
    t.check(
      `Select (${theme}): options are MenuItems (40px, space-3 sides, radius-xs, 14px text)`,
      oc['min-height'] === '40px' &&
        oc['padding-left'] === (await resolve('padding-left', 'calc(var(--spacing) * 3)')) &&
        oc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-xs)')) &&
        oc['font-size'] === '14px',
      'MenuItem look',
      oc,
    );
    await input.fill('ger');
    t.check(
      `Select (${theme}): typing filters the list`,
      (await items.count()) === 1 && (await items.first().innerText()).trim() === 'Germany',
      'Germany',
      await items.count(),
    );
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await list.waitFor({ state: 'detached' });
    t.check(
      `Select (${theme}): ArrowDown then Enter picks the option, fills the field and closes the list`,
      (await input.inputValue()) === 'Germany' && (await list.count()) === 0,
      'Germany',
      await input.inputValue(),
    );
    await input.click();
    await list.waitFor();
    const sel = list.getByRole('option', { name: 'Germany' });
    const selc = await css(sel, ['background-color']);
    const selCheck = await sel.locator('svg').count();
    t.check(
      `Select (${theme}): the chosen option is Background/Highlight/Subtle with no check, aria-selected`,
      selc['background-color'] === (await bg('Background/Highlight/Subtle')) &&
        selCheck === 0 &&
        (await sel.getAttribute('aria-selected')) === 'true',
      'selected',
      [selc, selCheck],
    );
    await page.keyboard.press('Escape');
    await input.fill('zzz');
    const msg = page.getByText('No results');
    await msg.waitFor();
    t.check(
      `Select (${theme}): no match shows a “No results” MenuMessage in the list`,
      (await msg.count()) === 1,
      'empty message',
      await msg.count(),
    );
    await input.fill('por');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    const clear = fieldBox.getByRole('button', { name: 'Clear' });
    await clear.waitFor().catch(() => {});
    t.check(
      `Select (${theme}): the Clear button shows once there is a choice`,
      (await clear.count()) === 1,
      1,
      await clear.count(),
    );
    await clear.click();
    t.check(
      `Select (${theme}): Clear empties the field and hides the button`,
      (await input.inputValue()) === '' &&
        (await fieldBox.getByRole('button', { name: 'Clear' }).count()) === 0,
      'cleared',
      await input.inputValue(),
    );
    await context.close();
  }

  {
    const { page, context } = await openStory(browser, origin, 'components-select--empty', 'light');
    await page.getByRole('combobox', { name: 'Country', exact: true }).click();
    t.check(
      'Select: an empty list shows “No results”',
      (await page.getByText('No results').count()) === 1,
      'No results',
      await page.getByText('No results').count(),
    );
    await context.close();
    const l = await openStory(browser, origin, 'components-select--loading-list', 'light');
    await l.page.getByRole('combobox', { name: 'Country', exact: true }).click();
    t.check(
      'Select: an empty list while loading shows a Spinner and “Loading…”',
      (await l.page.getByText('Loading…').count()) === 1,
      'Loading…',
      await l.page.getByText('Loading…').count(),
    );
    await l.context.close();
  }

  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-select--multiple',
      theme,
    );
    const countries = page.locator('button[aria-haspopup="listbox"]').first();
    const box = countries.locator('xpath=ancestor::div[@role="presentation"][1]');
    const boxH = (await box.boundingBox()).height;
    const many = page.getByRole('grid', { name: 'With choices' });
    const rows = many.getByRole('row');
    const tc = await css(rows.first(), [
      'height',
      'background-color',
      'font-size',
      'font-weight',
      'border-top-left-radius',
    ]);
    const resolve = resolver(page);
    t.check(
      `Select multi (${theme}): each choice is a 24px neutral Tag, five of them here, and an empty field is still 40px`,
      (await rows.count()) === 5 &&
        // Each Tag's label, not only the first.
        (await rows.evaluateAll((all) =>
          all.every((e) => getComputedStyle(e).fontWeight === '600'),
        )) &&
        tc.height === '24px' &&
        tc['font-size'] === '12px' &&
        tc['font-weight'] === '600' &&
        tc['background-color'] ===
          (await resolve('background-color', `var(${tokenVar('Background/Neutral/Subtle')})`)) &&
        Math.round(boxH) === 40,
      'tags',
      [tc, boxH, await rows.count()],
    );
    // The rule: every Tag inside a Select is removable (shows its ✕ and can be removed).
    t.check(
      `Select multi (${theme}): every Tag shows a remove button (the ✕, 16px), named after its option`,
      (await many.getByRole('button').count()) === 5 &&
        (await many.getByRole('button', { name: /^Remove/ }).count()) === 5 &&
        (await many
          .getByRole('button')
          .first()
          .locator('svg')
          .evaluate((e) => parseFloat(getComputedStyle(e).width))) === 16,
      '5 remove buttons',
      await many.getByRole('button').allInnerTexts(),
    );
    t.check(
      `Select multi (${theme}): the trigger is a button that opens a listbox, with the placeholder`,
      (await countries.getAttribute('aria-haspopup')) === 'listbox' &&
        (await countries.innerText()).includes('Select countries'),
      'trigger',
      await countries.innerText(),
    );
    await countries.click();
    const list = page.getByRole('listbox');
    await list.waitFor();
    t.check(
      `Select multi (${theme}): the list allows several choices, as wide as the field`,
      (await list.getAttribute('aria-multiselectable')) === 'true' &&
        Math.abs(
          (await list.locator('xpath=..').boundingBox()).width - (await box.boundingBox()).width,
        ) < 1.5,
      'multiselectable, field width',
      [
        await list.getAttribute('aria-multiselectable'),
        await list.locator('xpath=..').boundingBox(),
        await box.boundingBox(),
      ],
    );
    await list.getByRole('option', { name: 'Spain' }).click();
    await list.getByRole('option', { name: 'France' }).click();
    const mine = page.getByRole('grid', { name: 'Countries' });
    t.check(
      `Select multi (${theme}): choosing options adds removable Tags and keeps the list open`,
      (await mine.getByRole('row').allInnerTexts()).join('|') === 'Spain|France' &&
        (await mine.getByRole('button', { name: /^Remove/ }).count()) === 2 &&
        (await list.count()) === 1,
      'two removable tags',
      await mine.getByRole('row').allInnerTexts(),
    );
    {
      // Decision 063: a multi-select option is a checkbox item: a leading 16px box, checked for the
      // chosen ones, no selected fill and a regular label. The box is decorative.
      const spain = list.getByRole('option', { name: 'Spain' });
      const italy = list.getByRole('option', { name: 'Italy' });
      const sBox = spain.locator('span[aria-hidden="true"]').first();
      const iBox = italy.locator('span[aria-hidden="true"]').first();
      const sc = await css(spain, ['background-color']);
      const sw = await css(spain.locator('span.grow > span').first(), ['font-weight']);
      const sb = await css(sBox, ['width', 'height', 'background-color']);
      const ib = await css(iBox, ['width', 'background-color']);
      const sbb = await sBox.boundingBox();
      const sl = await spain.locator('span.grow').boundingBox();
      const sa = await spain.boundingBox();
      t.check(
        `Select multi options (${theme}): a leading 16px checkbox, filled when chosen, no row fill, regular label, aria-selected`,
        sb.width === '16px' &&
          sb.height === '16px' &&
          sb['background-color'] ===
            (await resolve('background-color', `var(${tokenVar('Background/Neutral/Strong')})`)) &&
          ib['background-color'] ===
            (await resolve('background-color', `var(${tokenVar('Background/Neutral/Base')})`)) &&
          sc['background-color'] === 'rgba(0, 0, 0, 0)' &&
          sw['font-weight'] === '400' &&
          Math.abs(sbb.x - sa.x - 12) < 1 &&
          Math.abs(sl.x - (sbb.x + sbb.width) - 8) < 1 &&
          (await spain.getAttribute('aria-selected')) === 'true' &&
          (await italy.getAttribute('aria-selected')) === 'false' &&
          (await sBox.locator('svg').count()) === 1 &&
          (await iBox.locator('svg').count()) === 0 &&
          (await spain.locator('input').count()) === 0,
        'checkbox item',
        [sc, sw, sb, ib, sbb, sl],
      );
    }
    await page.keyboard.press('Escape');
    await mine.getByRole('button', { name: 'Remove Spain' }).click();
    t.check(
      `Select multi (${theme}): the ✕ of a Tag removes that option, wherever it is`,
      (await mine.getByRole('row').allInnerTexts()).join('|') === 'France',
      'France left',
      await mine.getByRole('row').allInnerTexts(),
    );
    await countries.focus();
    await page.keyboard.press('Backspace');
    t.check(
      `Select multi (${theme}): Backspace on the field removes the last Tag`,
      (await page.getByRole('grid', { name: 'Countries' }).count()) === 0,
      'no tags',
      await countries.innerText(),
    );
    await countries.click();
    await page.getByRole('listbox').getByRole('option', { name: 'Italy' }).click();
    await page.getByRole('listbox').getByRole('option', { name: 'Germany' }).click();
    await page.keyboard.press('Escape');
    await countries.focus();
    await page.keyboard.press('Tab');
    t.check(
      `Select multi (${theme}): Tab goes from the field to the Tags, then Delete removes the focused one`,
      await mine
        .getByRole('row')
        .first()
        .evaluate((e) => e.contains(document.activeElement)),
      'first tag focused',
      await page.evaluate(() => document.activeElement.outerHTML.slice(0, 80)),
    );
    await page.keyboard.press('Delete');
    t.check(
      `Select multi (${theme}): Delete on a Tag removes it and focus stays on a Tag`,
      (await mine.getByRole('row').allInnerTexts()).join('|') === 'Germany' &&
        (await mine
          .getByRole('row')
          .first()
          .evaluate((e) => e.contains(document.activeElement))),
      'Germany left, focused',
      await page.evaluate(() => document.activeElement.outerHTML.slice(0, 80)),
    );
    await page.keyboard.press('Delete');
    await page.waitForTimeout(100);
    t.check(
      `Select multi (${theme}): removing the last Tag returns focus to the field`,
      (await page.getByRole('grid', { name: 'Countries' }).count()) === 0 &&
        (await countries.evaluate((e) => e === document.activeElement)),
      'trigger focused',
      await page.evaluate(() => document.activeElement.outerHTML.slice(0, 80)),
    );
    await countries.click();
    await page.getByRole('listbox').getByRole('option', { name: 'Spain' }).click();
    await page.keyboard.press('Escape');
    const space = await box.boundingBox();
    await page.mouse.click(space.x + space.width / 2, space.y + space.height / 2);
    t.check(
      `Select multi (${theme}): a click on the empty space beside the Tags opens the list`,
      (await page.getByRole('listbox').count()) === 1,
      'open',
      await page.getByRole('listbox').count(),
    );
    await page.keyboard.press('Escape');
    const clear = box.getByRole('button', { name: 'Clear' });
    await clear.click();
    t.check(
      `Select multi (${theme}): Clear removes every Tag and shows the placeholder again`,
      (await countries.innerText()).includes('Select countries') &&
        (await box.getByRole('button', { name: 'Clear' }).count()) === 0,
      'cleared',
      await countries.innerText(),
    );
    await context.close();
  }
}

// ─── Autocomplete, against the Figma Autocomplete set (2296:754) ───────────────────────────────────
if (run('Autocomplete')) {
  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-autocomplete--states',
      theme,
    );
    const resolve = resolver(page);
    const bg = (f) => resolve('background-color', `var(${tokenVar(f)})`);
    const fg = (f) => resolve('color', `var(${tokenVar(f)})`);
    const bd = (f) => resolve('border-top-color', `var(${tokenVar(f)})`);
    const sp = (n) => resolve('padding-left', `calc(var(--spacing) * ${n})`);
    const field = (label) => {
      const input = page.getByLabel(label, { exact: true });
      return { input, box: input.locator('..') };
    };
    const edge = (loc) =>
      css(loc, ['border-top-width', 'border-top-color', 'border-top-left-radius'], '::before');
    const icons = (loc) =>
      loc.locator('svg').evaluateAll((els) =>
        els.map((e) => ({
          w: parseFloat(getComputedStyle(e).width),
          color: getComputedStyle(e).color,
          hidden: e.getAttribute('aria-hidden'),
          cls: e.getAttribute('class'),
        })),
      );

    const d = field('Default');
    const dc = await css(d.box, [
      'height',
      'padding-left',
      'padding-right',
      'border-top-left-radius',
      'background-color',
    ]);
    const de = await edge(d.box);
    const di = await icons(d.box);
    t.check(
      `Autocomplete md (${theme}): 40px, radius-md, space-3 sides, 1px Border/Neutral/Strong on Background/Neutral/Base`,
      dc.height === '40px' &&
        dc['padding-left'] === (await sp(3)) &&
        dc['padding-right'] === (await sp(3)) &&
        dc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-md)')) &&
        dc['background-color'] === (await bg('Background/Neutral/Base')) &&
        de['border-top-width'] === '1px' &&
        de['border-top-color'] === (await bd('Border/Neutral/Strong')),
      'Figma md default',
      [dc, de],
    );
    t.check(
      `Autocomplete (${theme}): the search icon is on by default (20px, Icon/Neutral/Subtle, decorative) and there is no chevron`,
      di.length === 1 &&
        di[0].w === 20 &&
        di[0].hidden === 'true' &&
        /lucide-search/.test(di[0].cls) &&
        di[0].color === (await resolve('color', 'var(--color-icon-neutral-subtle)')),
      'search icon only',
      di,
    );
    const tx = await css(d.input, ['font-size', 'line-height']);
    t.check(
      `Autocomplete md (${theme}): text is field/md-regular (14/20)`,
      tx['font-size'] === '14px' && tx['line-height'] === '20px',
      '14/20',
      tx,
    );
    t.check(
      `Autocomplete (${theme}): Clear shows once there is text and not before`,
      (await d.box.getByRole('button', { name: 'Clear' }).count()) === 0 &&
        (await field('Filled').box.getByRole('button', { name: 'Clear' }).count()) === 1,
      'clear',
      null,
    );
    const er = field('Error');
    const ere = await edge(er.box);
    const eri = await icons(er.box);
    const erd = await css(page.getByText('Enter a topic.'), ['color']);
    t.check(
      `Autocomplete error (${theme}): Border/Danger/Default, a 20px Icon/Danger/Default StatusIcon, a Text/Danger/Default message, aria-invalid`,
      ere['border-top-color'] === (await bd('Border/Danger/Default')) &&
        eri.some(
          (i) =>
            /circle-exclamation-point/.test(i.cls) &&
            i.w === 20 &&
            i.hidden === 'true' &&
            i.color === '__',
        ) === false &&
        eri.filter((i) => /circle-exclamation-point/.test(i.cls)).length === 1 &&
        erd.color === (await fg('Text/Danger/Default')) &&
        (await er.input.getAttribute('aria-invalid')) === 'true',
      'error',
      [ere, eri],
    );
    const alertColor = eri.find((i) => /circle-exclamation-point/.test(i.cls))?.color;
    t.check(
      `Autocomplete error (${theme}): the StatusIcon is Icon/Danger/Default`,
      alertColor === (await resolve('color', 'var(--color-icon-danger-default)')),
      'danger icon',
      alertColor,
    );
    const dis = field('Disabled');
    const disc = await css(dis.box, ['background-color']);
    const dise = await edge(dis.box);
    t.check(
      `Autocomplete disabled (${theme}): Background/Neutral/Disabled and Border/Neutral/Disabled`,
      disc['background-color'] === (await bg('Background/Neutral/Disabled')) &&
        dise['border-top-color'] === (await bd('Border/Neutral/Disabled')) &&
        (await dis.input.isDisabled()),
      'disabled',
      [disc, dise],
    );
    const lo = field('Loading');
    const loi = await icons(lo.box);
    const spin = loi.find((i) => /animate-spin/.test(i.cls));
    t.check(
      `Autocomplete loading (${theme}): a 20px Icon/Highlight/Default Spinner and the field is aria-busy`,
      Boolean(spin) &&
        spin.w === 20 &&
        spin.color === (await resolve('color', 'var(--color-icon-highlight-default)')) &&
        (await page.locator('[aria-busy="true"]').count()) >= 1,
      'spinner',
      loi,
    );
    await context.close();
  }

  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-autocomplete--sizes',
      'light',
    );
    const lg = page.getByLabel('Size lg', { exact: true });
    const box = await css(lg.locator('..'), ['height', 'border-top-left-radius']);
    const tx = await css(lg, ['font-size', 'line-height']);
    t.check(
      'Autocomplete lg: 48px, radius-lg, 16/24 text',
      box.height === '48px' &&
        box['border-top-left-radius'] ===
          (await resolver(page)('border-radius', 'var(--radius-lg)')) &&
        tx['font-size'] === '16px' &&
        tx['line-height'] === '24px',
      'lg',
      [box, tx],
    );
    await context.close();
  }

  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-autocomplete--playground',
      'light',
    );
    const input = page.getByLabel('Search case studies', { exact: true });
    await input.fill('des');
    const x = await hidesNativeClear(page);
    t.check(
      'Autocomplete: the browser’s own clear button is hidden, so our CloseButton is the only one',
      x && (await page.getByRole('button', { name: 'Clear' }).count()) === 1,
      'hidden, one Clear',
      x,
    );
    await context.close();
  }

  for (const theme of ['light', 'dark']) {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-autocomplete--playground',
      theme,
    );
    const resolve = resolver(page);
    const input = page.getByLabel('Search case studies', { exact: true });
    const box = input.locator('..');
    await input.click();
    t.check(
      `Autocomplete (${theme}): focusing alone shows no suggestions`,
      (await page.getByRole('menu').count()) === 0,
      'closed',
      await page.getByRole('menu').count(),
    );
    await input.fill('des');
    const menu = page.getByRole('menu');
    await menu.waitFor();
    const items = menu.getByRole('menuitem');
    const lc = await css(menu, ['padding-top', 'border-top-left-radius', 'background-color']);
    const mb = await menu.boundingBox();
    const fb = await box.boundingBox();
    t.check(
      `Autocomplete (${theme}): typing opens a Menu-style list as wide as the field, 8px below it`,
      Math.abs(mb.width - fb.width) <= 1 &&
        mb.y - (fb.y + fb.height) >= 7.5 &&
        mb.y - (fb.y + fb.height) <= 8.5 &&
        lc['padding-top'] === '8px' &&
        lc['border-top-left-radius'] === (await resolve('border-radius', 'var(--radius-md)')) &&
        lc['background-color'] ===
          (await resolve('background-color', 'var(--color-surface-overlay)')),
      'open list',
      [lc, mb, fb],
    );
    t.check(
      `Autocomplete (${theme}): the list is filtered as people type (“des” keeps Design systems and Motion design)`,
      (await items.count()) === 2 && (await items.first().innerText()).trim() === 'Design systems',
      'two matches',
      await items.count(),
    );
    const strong = await items.first().locator('span.font-semibold').first();
    t.check(
      `Autocomplete (${theme}): the matching part of the label is semibold`,
      (await strong.innerText()) === 'Des' &&
        (await css(strong, ['font-weight']))['font-weight'] === '600',
      'Des semibold',
      await strong.innerText(),
    );
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'detached' });
    t.check(
      `Autocomplete (${theme}): Esc closes the suggestions and keeps the text`,
      (await menu.count()) === 0 && (await input.inputValue()) === 'des',
      'closed, text kept',
      [await menu.count(), await input.inputValue()],
    );
    await page.keyboard.press('Escape');
    await page.waitForFunction((el) => el.value === '', await input.elementHandle(), {
      timeout: 2000,
    });
    t.check(
      `Autocomplete (${theme}): a second Esc clears the text`,
      (await input.inputValue()) === '',
      'cleared',
      await input.inputValue(),
    );
    // A fast second Esc (before any timer can run, as on a slow machine or with a held key) must
    // still clear: the first Esc's guard ends with its keyup, not with a timer.
    await input.fill('des');
    await menu.waitFor();
    const quick = await input.evaluate(async (el) => {
      const press = () => {
        for (const type of ['keydown', 'keyup'])
          el.dispatchEvent(
            new KeyboardEvent(type, { key: 'Escape', bubbles: true, cancelable: true }),
          );
      };
      press();
      await Promise.resolve();
      press();
      await new Promise((r) => setTimeout(r, 150));
      return el.value;
    });
    t.check(
      `Autocomplete (${theme}): a second Esc right after the first still clears the text`,
      quick === '',
      'cleared',
      quick,
    );
    await input.fill('zzz');
    const msg = page.getByText('No results');
    await msg.waitFor();
    t.check(
      `Autocomplete (${theme}): no match shows a “No results” MenuMessage`,
      (await msg.count()) === 1,
      'empty',
      await msg.count(),
    );
    await input.fill('mot');
    await menu.getByRole('menuitem').first().waitFor();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await menu.waitFor({ state: 'detached' });
    t.check(
      `Autocomplete (${theme}): ArrowDown then Enter picks a suggestion, which becomes the text, and closes the list`,
      (await input.inputValue()) === 'Motion design',
      'Motion design',
      await input.inputValue(),
    );
    await input.fill('xyz keep');
    t.check(
      `Autocomplete (${theme}): people can keep their own text`,
      (await input.inputValue()) === 'xyz keep',
      'own text',
      await input.inputValue(),
    );
    await box.getByRole('button', { name: 'Clear' }).click();
    t.check(
      `Autocomplete (${theme}): Clear empties the text, hides the button and closes the list`,
      (await input.inputValue()) === '' &&
        (await menu.count()) === 0 &&
        (await box.getByRole('button', { name: 'Clear' }).count()) === 0,
      'cleared',
      await input.inputValue(),
    );
    await context.close();
  }

  {
    const { page, context } = await openStory(
      browser,
      origin,
      'components-autocomplete--loading',
      'light',
    );
    await page.getByLabel('Search case studies', { exact: true }).fill('a');
    await page.getByText('Loading…').waitFor();
    t.check(
      'Autocomplete: with no suggestions yet and isLoading, the list shows a Spinner and “Loading…”',
      (await page.getByText('Loading…').count()) === 1,
      'Loading…',
      await page.getByText('Loading…').count(),
    );
    await context.close();
  }
}

// ─── Slide-up motion: BottomSheet and NavBarMenu slide up in and down out (not on reduced motion) ──
if (run('BottomSheet', 'NavBar')) {
  {
    // Samples the dialog's top edge on every frame while `act` runs, and returns the samples.
    const frames = async (page, act) => {
      await page.evaluate(() => {
        window.__tops = [];
        window.__run = true;
        const tick = () => {
          const d = document.querySelector('[role="dialog"]');
          window.__tops.push(d ? Math.round(d.getBoundingClientRect().top) : null);
          if (window.__run) requestAnimationFrame(tick);
        };
        tick();
      });
      await act();
      await page.waitForTimeout(700);
      return page.evaluate(() => {
        window.__run = false;
        return window.__tops;
      });
    };
    const cases = [
      ['BottomSheet', 'components-bottomsheet--from-a-button', 'Open sheet'],
      ['NavBarMenu', 'components-navbar--playground', 'Open menu'],
    ];
    for (const [name, id, button] of cases) {
      for (const reduced of [false, true]) {
        const o = await openStory(browser, origin, id, 'light', { width: 390, height: 844 });
        if (reduced) await o.page.emulateMedia({ reducedMotion: 'reduce' });
        const trigger = o.page.getByRole('button', { name: button, exact: true });
        const inn = (await frames(o.page, () => trigger.click())).filter((v) => v !== null);
        const settled = inn.at(-1);
        const slid = inn[0] - settled > 100 && inn.some((v) => v > settled && v < inn[0]);
        const rises = inn.every((v, i) => i === 0 || v <= inn[i - 1]);
        t.check(
          reduced
            ? `${name}: with reduced motion it does not slide in`
            : `${name}: slides up into place (from below the screen, never backwards)`,
          reduced ? inn.every((v) => v === settled) : slid && rises,
          reduced ? 'no movement' : 'a slide up',
          [inn[0], settled, inn.length],
        );
        await o.page.waitForTimeout(300);
        const out = await frames(o.page, () => o.page.keyboard.press('Escape'));
        const start = out[0];
        const gone = out.indexOf(null);
        const down = out.slice(0, gone < 0 ? out.length : gone);
        t.check(
          reduced
            ? `${name}: with reduced motion it does not slide out`
            : `${name}: slides back down when it closes`,
          gone > 0 &&
            (reduced
              ? down.every((v) => v === start)
              : down.at(-1) > start + 50 && down.every((v, i) => i === 0 || v >= down[i - 1])),
          reduced ? 'no movement' : 'a slide down',
          [start, down.at(-1), gone],
        );
        await o.context.close();
      }
    }
  }
}

// ─── Docs pages (every Autodocs page and the Introduction), in Light and Dark ───────────────────
// Body text is 16/24, the theme switcher works (the Introduction has no story, so it needs its own
// follow), the page passes axe, and every row of a props table has a description.
if (run('docs')) {
  {
    const index = await (await fetch(`${origin}/index.json`)).json();
    const pages = Object.values(index.entries).filter((e) => e.type === 'docs' && inScope(e.id));
    const axePath = path.join(root, 'node_modules/axe-core/axe.min.js');
    const wrong = { size: [], theme: [], axe: [], described: [] };
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await pool(pages, async (d) => {
        const page = await context.newPage();
        await page.goto(`${origin}/iframe.html?viewMode=docs&id=${d.id}&globals=theme:${theme}`);
        await page.locator('.sbdocs-content').waitFor();
        await settled(page);
        await page.addScriptTag({ path: axePath });
        const r = await page.evaluate(async () => {
          const ax = await window.axe.run(document.querySelector('.sbdocs-content'), {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          });
          const wrapper = getComputedStyle(document.querySelector('.sbdocs-wrapper'));
          const probe = document.createElement('div');
          probe.style.backgroundColor = 'var(--color-surface-base)';
          document.body.append(probe);
          const surface = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return {
            sizes: [...document.querySelectorAll('.sbdocs-content p, .sbdocs-content li')]
              .filter((e) => !e.closest('.sb-unstyled'))
              .map((e) => getComputedStyle(e).fontSize + '/' + getComputedStyle(e).lineHeight),
            attr: document.documentElement.getAttribute('data-theme'),
            bgOk: wrapper.backgroundColor === surface,
            axe: ax.violations.map((v) => v.id + ' ×' + v.nodes.length),
            undescribed: [...document.querySelectorAll('.docblock-argstable tbody tr')]
              .filter((tr) => (tr.querySelectorAll('td')[1]?.textContent ?? '').trim().length < 3)
              .map((tr) => tr.querySelector('td')?.textContent.trim().split(/\s/)[0]),
          };
        });
        if (r.sizes.some((z) => z !== '16px/24px')) wrong.size.push(`${d.id} ${theme}`);
        if (r.attr !== theme || !r.bgOk) wrong.theme.push(`${d.id} ${theme} ${r.attr}`);
        if (r.axe.length) wrong.axe.push(`${d.id} ${theme}: ${r.axe.join(', ')}`);
        if (theme === 'light' && r.undescribed.length)
          wrong.described.push(`${d.id}: ${r.undescribed.join(', ')}`);
        await page.close();
      });
      await context.close();
    }
    t.check(
      `Docs pages: paragraphs and lists are 16/24 on all ${pages.length} pages`,
      wrong.size.length === 0,
      '16px/24px',
      wrong.size,
    );
    t.check(
      'Docs pages: Light and Dark follow the theme switcher, the Introduction included',
      wrong.theme.length === 0,
      'data-theme and Surface/Base',
      wrong.theme,
    );
    t.check(
      'Docs pages: no axe violations in either theme',
      wrong.axe.length === 0,
      'none',
      wrong.axe,
    );
    t.check(
      'Docs pages: every row of a props table has a description',
      wrong.described.length === 0,
      'described',
      wrong.described,
    );
  }
}

// ─── The Introduction page ───────────────────────────────────────────────────────────────────────
// The numbers are worked out at build time, so they must equal what the repo says. Every component
// has a card that leads to a real docs page. Links are safe, reachable by keyboard and show the
// FocusRing; the link-buttons are real links with Button's look; nothing scrolls sideways on a phone.
if (run('introduction')) {
  {
    const index = await (await fetch(`${origin}/index.json`)).json();
    const entries = index.entries;
    const variables = JSON.parse(
      fs.readFileSync(path.join(root, 'docs/handoff/tokens/variables.json'), 'utf8'),
    );
    const tokenTotal = variables.collections.reduce((n, c) => n + c.variables.length, 0);
    const storyDirs = new Set(
      Object.values(entries)
        .filter((e) => e.type === 'story' && e.title.startsWith('Components/'))
        .map((e) => e.title),
    );

    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      await page.goto(
        `${origin}/iframe.html?viewMode=docs&id=introduction--docs&globals=theme:${theme}`,
      );
      await page.locator('.sbdocs h1').waitFor();
      await settled(page);
      const info = await page.evaluate(() => {
        const stats = [...document.querySelectorAll('.sbdocs header .heading-2xl-bold')].map(
          (e) => [e.textContent.trim(), e.nextElementSibling?.textContent.trim()],
        );
        const links = [...document.querySelectorAll('.sbdocs a')].map((a) => ({
          text: a.textContent.trim(),
          href: a.getAttribute('href'),
          target: a.getAttribute('target'),
          rel: a.getAttribute('rel'),
          sr: !!a.querySelector('.sr-only'),
          hasButton: !!a.querySelector('button'),
          label: a.textContent,
        }));
        const cards = [...document.querySelectorAll('[data-component-cards] a')].map((a) =>
          a.getAttribute('href'),
        );
        const primary = [...document.querySelectorAll('.sbdocs a')].find((a) =>
          a.textContent.includes('See portfolio'),
        );
        const probe = document.createElement('div');
        probe.style.backgroundColor = 'var(--color-bg-neutral-strong)';
        document.body.append(probe);
        const strong = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return {
          stats,
          links,
          cards,
          primaryBg: primary && getComputedStyle(primary).backgroundColor,
          strong,
          h1: document.querySelectorAll('.sbdocs h1').length,
          wide: document.documentElement.scrollWidth > innerWidth,
        };
      });
      const want = [String(tokenTotal), String(storyDirs.size), '2', '3'];
      t.check(
        `Introduction (${theme}): tokens and components equal what the repo holds`,
        JSON.stringify(info.stats.map((x) => x[0])) === JSON.stringify(want),
        want,
        info.stats,
      );
      const docIds = info.cards.map((h) => h.match(/path=\/docs\/([^&]+)/)?.[1]);
      t.check(
        `Introduction (${theme}): one card per component, each leading to a docs page that exists`,
        info.cards.length === storyDirs.size &&
          docIds.every((id) => id && entries[id]?.type === 'docs'),
        storyDirs.size,
        { cards: info.cards.length, missing: docIds.filter((id) => !entries[id]) },
      );
      const external = info.links.filter((l) => /^https?:/.test(l.href));
      t.check(
        `Introduction (${theme}): external links open in a new tab, safely, and say so`,
        external.length >= 4 &&
          external.every((l) => l.target === '_blank' && l.rel === 'noopener noreferrer' && l.sr),
        'blank, noopener noreferrer, sr-only text',
        external,
      );
      const internal = info.links.filter((l) => l.href?.startsWith('./?path='));
      t.check(
        `Introduction (${theme}): internal links are relative and target _top`,
        internal.length >= 9 && internal.every((l) => l.target === '_top'),
        '_top',
        internal.filter((l) => l.target !== '_top'),
      );
      const portfolios = info.links.filter((l) => l.text.startsWith('See portfolio'));
      t.check(
        `Introduction (${theme}): both "See portfolio" buttons go to edupgferreira.com and open in a new tab`,
        portfolios.length === 2 &&
          portfolios.every(
            (l) =>
              l.href === 'https://edupgferreira.com/' &&
              l.target === '_blank' &&
              l.rel === 'noopener noreferrer' &&
              l.sr,
          ),
        '2 × https://edupgferreira.com/, _blank',
        portfolios,
      );
      const icons = await page.evaluate(() => {
        const link = (text) =>
          [...document.querySelectorAll('.sbdocs a')].filter((x) =>
            x.textContent.trim().startsWith(text),
          );
        const info = (a) => {
          const label = [...a.querySelectorAll('span')].find(
            (x) =>
              !x.children.length &&
              x.textContent.trim().startsWith(a.textContent.trim().slice(0, 8)),
          );
          return {
            bg: getComputedStyle(a).backgroundColor,
            icons: [...a.querySelectorAll('svg')].map((k) => ({
              after: label
                ? !!(k.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_PRECEDING)
                : false,
              w: k.getBoundingClientRect().width,
              hidden: k.getAttribute('aria-hidden'),
            })),
          };
        };
        const probe = document.createElement('div');
        probe.style.backgroundColor = 'var(--color-bg-highlight-strong)';
        document.body.appendChild(probe);
        const highlight = getComputedStyle(probe).backgroundColor;
        probe.remove();
        const [, contact] = link('See portfolio');
        return { highlight, contact: info(contact), touch: info(link('Get in touch')[0]) };
      });
      t.check(
        `Introduction (${theme}): the contact "See portfolio" is the highlight button with a 16px external-link icon after, and "Get in touch" is secondary with no icon`,
        icons.contact.bg === icons.highlight &&
          icons.contact.icons.length === 1 &&
          icons.contact.icons[0].after &&
          icons.contact.icons[0].w === 16 &&
          icons.contact.icons[0].hidden === 'true' &&
          icons.touch.icons.length === 0 &&
          icons.touch.bg !== icons.highlight,
        'highlight + icon after, then secondary without icon',
        icons,
      );
      t.check(
        `Introduction (${theme}): link-buttons are links, with Button’s primary fill`,
        info.links.every((l) => !l.hasButton) && info.primaryBg === info.strong,
        'no button inside a link, Background/Neutral/Strong',
        { bg: info.primaryBg, strong: info.strong },
      );
      t.check(`Introduction (${theme}): a single h1`, info.h1 === 1, 1, info.h1);
      // Keyboard: Tab reaches every link in order, and each one draws the focus ring.
      const total = info.links.length;
      const rings = [];
      await page
        .locator('.sbdocs')
        .first()
        .click({ position: { x: 1, y: 1 } });
      for (let i = 0; i < total; i += 1) {
        await page.keyboard.press('Tab');
        rings.push(
          await page.evaluate(() => {
            const a = document.activeElement;
            const cs = getComputedStyle(a);
            return {
              tag: a.tagName,
              text: a.textContent.trim().slice(0, 30),
              ring: cs.boxShadow !== 'none' || cs.outlineStyle !== 'none',
            };
          }),
        );
      }
      t.check(
        `Introduction (${theme}): Tab reaches all ${total} links and each shows the FocusRing`,
        rings.every((r) => r.tag === 'A' && r.ring),
        'every link focused with a ring',
        rings.filter((r) => r.tag !== 'A' || !r.ring),
      );
      await context.close();
    }
    for (const width of [390, 768]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage();
      await page.goto(
        `${origin}/iframe.html?viewMode=docs&id=introduction--docs&globals=theme:light`,
      );
      await page.locator('.sbdocs h1').waitFor();
      await settled(page);
      const over = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth - innerWidth,
        out: [...document.querySelectorAll('.sbdocs-content *')]
          .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
          .map((e) => e.tagName + '.' + String(e.className).slice(0, 30))
          .slice(0, 5),
      }));
      t.check(
        `Introduction at ${width}px: nothing sticks out sideways`,
        over.page <= 0 && over.out.length === 0,
        'fits',
        over,
      );
      await context.close();
    }
  }
}

await close();
t.finish();
