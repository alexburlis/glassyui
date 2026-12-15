import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

// The shadcn-theme guide's palette preview: in headless Chrome, the stock palette and pasted ones
// drawn by the theme in light and dark, the backdrop and tint controls, the copied outputs,
// visible rejection of unsupported input, desktop and mobile layouts, and no request leaving the
// site or carrying the paste; then WebKit and Firefox draw the same frost without the lens. With
// --baseline it records the guide as it was before the preview existed.
const positional = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));

const baseline = process.argv.includes('--baseline');

const [baseUrl, artifactArgument] = positional;

if (!baseUrl) {
  throw new Error(
    'Usage: node scripts/check-palette-preview.mjs <base-url> [artifacts] [--baseline]',
  );
}

const artifactDirectory = path.resolve(artifactArgument ?? '.artifacts/palette-preview');

fs.mkdirSync(artifactDirectory, { recursive: true });

const guideUrl = new URL('/guides/shadcn-theme', baseUrl).href;

const origin = new URL(baseUrl).origin;

const stylesheetUrl = new URL('/guides/shadcn-theme/palette-preview.css', baseUrl).href;

// Every paste carries this comment, and pasted addresses point at this host. Neither may ever
// appear in a request.
const MARKER = 'palette-marker-5d2e';

const PROBE_HOST = 'palette-probe.invalid';

const INSTALL = 'pnpm dlx shadcn@4.14.1 add @glassyui/glassy-theme';

const FRAME_TITLE = 'Stock shadcn/ui components with the Glassy UI theme in your palette';

const VALID = 'Previewing 18 colours from :root and 18 from .dark.';

const fixtures = new URL('../fixtures/shadcn-theme-consumer/', import.meta.url);

const stockGlobals = fs.readFileSync(new URL('new-york/app/globals.css', fixtures), 'utf8');

const { palettes } = JSON.parse(fs.readFileSync(new URL('palettes.json', fixtures), 'utf8'));

const block = (selector, tokens) =>
  `${selector} {\n${Object.entries(tokens)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n')}\n}\n`;

const marked = (css) => `/* ${MARKER} */\n${css}`;

const blueLight = block(':root', palettes.blue.light);

const bluePalette = blueLight + block('.dark', palettes.blue.dark);

const manifest = {
  baseUrl,
  mode: baseline ? 'baseline' : 'proof',
  startedAt: new Date().toISOString(),
  status: 'running',
  checks: [],
  screenshots: [],
};

const hash = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

const requests = [];

const dialogs = [];

const pageErrors = [];

const browsers = [];

let failure;

async function newPage(engine, viewport, mobile = false) {
  const browser =
    engine === chromium
      ? await chromium.launch({ channel: 'chrome', args: ['--disable-updater-scheduler'] })
      : await engine.launch();

  browsers.push(browser);

  const options = {
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 3 : 1,
  };

  // Only Chrome is asked to read the clipboard back; the other engines check rendering only.
  if (engine === chromium) options.permissions = ['clipboard-read', 'clipboard-write'];

  const context = await browser.newContext(options);

  context.on('request', (request) =>
    requests.push({ url: request.url(), method: request.method(), body: request.postData() }),
  );

  const page = await context.newPage();

  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  return { browser, page };
}

// A capture taller than the window is stitched as the page scrolls, which would draw the fixed
// site bar across the middle of it, so the bar is hidden while one is taken.
async function capture(target, name) {
  const file = `${name}.png`;

  await target.screenshot({
    path: path.join(artifactDirectory, file),
    animations: 'disabled',
    style: '.docs-topbar { visibility: hidden; }',
  });
  manifest.screenshots.push({ file, sha256: hash(path.join(artifactDirectory, file)) });
}

function record(name, detail = {}) {
  manifest.checks.push({ name, passed: true, ...detail });
}

// A fresh browser is asked about analytics once the site's settings load; the proof declines.
async function rejectAnalytics(page) {
  const privacy = page.getByRole('region', { name: 'Analytics privacy settings', exact: true });

  await privacy.getByRole('button', { name: 'Reject analytics', exact: true }).click();
  await privacy.waitFor({ state: 'hidden' });
}

async function openGuide(page) {
  await page.goto(guideUrl, { waitUntil: 'load' });
  await rejectAnalytics(page);

  const tool = page.getByRole('region', { name: 'Preview your palette', exact: true });
  const frameElement = tool.locator(`iframe[title="${FRAME_TITLE}"]`);

  await frameElement.scrollIntoViewIfNeeded();

  const frame = await (await frameElement.elementHandle()).contentFrame();

  await frame.locator('section.dark [data-slot="card"]').waitFor();

  return { tool, frameElement, frame };
}

// The frame's root holds the light palette and tint; the .dark section holds the dark ones. Stock
// components ease into new colours, so the state is read once every transition has finished.
async function frameState(frame) {
  await frame.waitForFunction(() => document.getAnimations().length === 0);

  return frame.evaluate(() => {
    const root = document.documentElement;
    const dark = document.querySelector('section.dark');
    const lightSection = document.querySelector('section:not(.dark)');

    const button = (section) =>
      section?.querySelector('[data-slot="button"][data-variant="default"]') ?? null;

    const card = lightSection?.querySelector('[data-slot="card"]') ?? null;

    return {
      lightPrimary: root.style.getPropertyValue('--primary'),
      lightTint: root.style.getPropertyValue('--glassy-tint'),
      darkPrimary: dark?.style.getPropertyValue('--primary') ?? null,
      darkTint: dark?.style.getPropertyValue('--glassy-tint') ?? null,
      lightButton: button(lightSection) && getComputedStyle(button(lightSection)).backgroundColor,
      darkButton: button(dark) && getComputedStyle(button(dark)).backgroundColor,
      cardFilter: card && getComputedStyle(card).backdropFilter,
      cardLensFilter: card && getComputedStyle(card, '::after').backdropFilter,
      lens: CSS.supports('-webkit-app-region', 'drag'),
      backgrounds: [lightSection, dark].map(
        (section) => section && getComputedStyle(section).backgroundImage,
      ),
    };
  });
}

async function paste(page, tool, text) {
  await tool.getByLabel('Your globals.css', { exact: true }).fill(text);
  // The reader waits for typing to pause before it reads again.
  await page.waitForTimeout(400);
}

async function inputInvalid(tool) {
  return tool.getByLabel('Your globals.css', { exact: true }).getAttribute('aria-invalid');
}

async function expectValid(tool, summary = VALID) {
  await tool.locator('.docs-palette-status').getByText(summary, { exact: true }).waitFor();
  assert.equal(await inputInvalid(tool), null);
  assert.equal(await tool.locator('.docs-palette-stale').count(), 0);
}

async function expectInvalid(tool, text) {
  await tool.locator('.docs-palette-errors').getByText(text).first().waitFor();
  assert.equal(await inputInvalid(tool), 'true');
  await tool.locator('.docs-palette-stale').waitFor();
}

async function copyEquals(page, region, expected) {
  await region.getByRole('button', { name: 'Copy', exact: true }).click();
  await page.waitForFunction(
    (text) => navigator.clipboard.readText().then((value) => value === text),
    expected,
  );
}

async function noOverflow(page) {
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'page fits the viewport',
  );
}

async function recordBaseline() {
  const { page } = await newPage(chromium, { width: 1280, height: 900 });

  await page.goto(guideUrl, { waitUntil: 'load' });
  await rejectAnalytics(page);

  const facts = await page.evaluate(() => ({
    h1: document.querySelector('h1')?.textContent ?? null,
    sections: [...document.querySelectorAll('article h2')].map((heading) => heading.textContent),
    textareas: document.querySelectorAll('article textarea').length,
    iframes: document.querySelectorAll('article iframe').length,
  }));

  const stylesheet = await page.request.get(stylesheetUrl);

  manifest.baseline = { ...facts, stylesheetStatus: stylesheet.status() };
  await capture(page, 'baseline-desktop');

  assert.equal(facts.h1, 'Make a shadcn/ui app glassy with one command');
  assert.ok(!facts.sections.includes('Preview your palette'), 'no preview section yet');
  assert.equal(facts.textareas, 0);
  assert.equal(facts.iframes, 0);
  assert.equal(stylesheet.status(), 404);
  record('guide before the preview', manifest.baseline);
}

async function proveDesktop() {
  const html = await (await fetch(guideUrl)).text();

  for (const marker of [
    'Make a shadcn/ui app glassy with one command',
    'Preview your palette',
    'Your CSS stays in this browser.',
    INSTALL,
  ]) {
    assert.ok(html.includes(marker), `server HTML holds ${marker}`);
  }

  record('server HTML holds the heading, explanation and install command');

  const { page } = await newPage(chromium, { width: 1280, height: 900 });
  const { tool, frame } = await openGuide(page);

  await expectValid(tool);

  const stock = await frameState(frame);

  assert.equal(stock.lightPrimary, 'oklch(0.205 0 0)');
  assert.equal(stock.darkPrimary, 'oklch(0.922 0 0)');
  assert.ok(stock.lens, 'Chrome matches the theme lens block');
  assert.match(stock.cardLensFilter, /blur\(/);
  assert.match(stock.cardLensFilter, /url\(/);
  record('stock palette drawn by the theme in both modes, with the lens in Chrome', stock);

  const unchecked = 'section:not(.dark) [data-slot="switch"][data-state="unchecked"]';

  assert.equal(await frame.locator(unchecked).count(), 1);
  await frame.locator(unchecked).click();
  await frame.waitForFunction((selector) => !document.querySelector(selector), unchecked);
  record('a stock switch in the preview toggles');

  await tool.getByText('Tint is at the theme’s default, so the command is all you need.').waitFor();
  record('an unchanged tint needs no extra tokens');
  await capture(tool, 'desktop-default');

  await paste(page, tool, marked(bluePalette));
  await expectValid(tool);

  // The status reads the same for both palettes, and stock buttons ease into a new colour, so
  // wait for both previews to settle on the blue palette's buttons before reading them.
  await frame.waitForFunction(
    ([light, dark]) =>
      document.documentElement.style.getPropertyValue('--primary') === light &&
      document.querySelector('section.dark').style.getPropertyValue('--primary') === dark &&
      document.getAnimations().length === 0,
    [palettes.blue.light['--primary'], palettes.blue.dark['--primary']],
  );

  const blue = await frameState(frame);

  assert.equal(blue.lightPrimary, palettes.blue.light['--primary']);
  assert.equal(blue.darkPrimary, palettes.blue.dark['--primary']);
  assert.notEqual(blue.lightButton, stock.lightButton);
  assert.notEqual(blue.darkButton, stock.darkButton);
  record("shadcn's blue palette replaces the stock one", blue);
  await capture(tool, 'desktop-blue');

  await paste(page, tool, marked(stockGlobals));
  await expectValid(tool);
  await tool.locator('.docs-palette-notes').getByText('--chart-1', { exact: false }).waitFor();
  record('a whole globals.css is read and its other tokens are listed');

  await tool.getByRole('radio', { name: 'Over an image', exact: true }).click();
  await frame.waitForFunction(() =>
    getComputedStyle(document.querySelector('section')).backgroundImage.includes('vermilion'),
  );

  const image = await frameState(frame);

  assert.match(image.backgrounds[0], /vermilion-light\.svg/);
  assert.match(image.backgrounds[1], /vermilion-dark\.svg/);
  record('the image backdrop sits behind both modes', { backgrounds: image.backgrounds });
  await capture(tool, 'desktop-image');

  const tint = tool.getByRole('slider', { name: 'Tint', exact: true });

  await tint.focus();

  for (let step = 0; step < 17; step += 1) await tint.press('ArrowLeft');

  const override = ':root {\n  --glassy-tint: 80%;\n}\n\n.dark {\n  --glassy-tint: 80%;\n}\n';
  const overrideRegion = tool.getByRole('region', { name: 'Tint override', exact: true });

  await overrideRegion.locator('code').filter({ hasText: '--glassy-tint: 80%' }).waitFor();
  assert.equal(await overrideRegion.locator('code').textContent(), override);

  const tinted = await frameState(frame);

  assert.equal(tinted.lightTint, '80%');
  assert.equal(tinted.darkTint, '80%');
  assert.notEqual(tinted.lightButton, image.lightButton, 'the light buttons are clearer');
  assert.notEqual(tinted.darkButton, image.darkButton, 'the dark buttons are clearer');
  await copyEquals(page, overrideRegion, override);
  record('Tint sets both modes and copies its override', tinted);

  const install = tool.getByRole('region', { name: 'Install the theme in your app', exact: true });

  await copyEquals(page, install, INSTALL);
  record('the install command copies exactly');
  await capture(tool, 'desktop-tinted');

  const lastValid = (await frameState(frame)).lightPrimary;

  const invalid = [
    [
      'url()',
      blueLight.replace('hsl(221.2 83.2% 53.3%)', `url(https://${PROBE_HOST}/primary.png)`),
      '--primary uses url()',
    ],
    [
      'var()',
      blueLight.replace('--card: hsl(0 0% 100%)', '--card: var(--background)'),
      'refers to another variable',
    ],
    ['Tailwind CSS 3', blueLight.replace('hsl(0 0% 100%)', '0 0% 100%'), 'Tailwind CSS 3'],
    ['no :root', block('.dark', palettes.blue.dark), 'No :root block'],
    [
      'markup',
      `<img src="https://${PROBE_HOST}/x.png" onerror="alert(1)"><script>alert(2)</script>`,
      'No :root block',
    ],
    ['oversize', `${blueLight}${' '.repeat(70_000)}`, 'Paste up to 64 KB'],
    [
      'excessive nesting',
      `${blueLight}${'a{'.repeat(20_000)}${'}'.repeat(20_000)}`,
      'blocks are nested too deeply',
    ],
    [
      'unknown keyword',
      blueLight.replace('hsl(221.2 83.2% 53.3%)', 'bleu'),
      "can't read --primary",
    ],
  ];

  for (const [name, text, message] of invalid) {
    await paste(page, tool, marked(text));
    await expectInvalid(tool, message);
    assert.equal(
      (await frameState(frame)).lightPrimary,
      lastValid,
      `${name} keeps the last preview`,
    );
    record(`rejects ${name}`, { message });

    if (name === 'url()') await capture(tool, 'desktop-invalid');
  }

  await paste(
    page,
    tool,
    marked(`@import url("https://${PROBE_HOST}/theme.css");\n${bluePalette}`),
  );
  await expectValid(tool);
  record('an @import in the paste is ignored, never loaded');
  await noOverflow(page);
}

async function proveMobile() {
  const { page } = await newPage(chromium, { width: 390, height: 844 }, true);
  const { tool, frameElement, frame } = await openGuide(page);

  await expectValid(tool);
  await noOverflow(page);

  const frameBox = await frameElement.boundingBox();

  assert.ok(frameBox && frameBox.x >= 0 && frameBox.x + frameBox.width <= 390, 'frame fits');
  record('mobile layout fits 390 pixels', { frame: frameBox });
  await capture(tool, 'mobile-default');

  await paste(
    page,
    tool,
    marked(blueLight.replace('hsl(221.2 83.2% 53.3%)', `url(https://${PROBE_HOST}/m.png)`)),
  );
  await expectInvalid(tool, '--primary uses url()');
  await noOverflow(page);
  await capture(tool, 'mobile-invalid');
  record('mobile invalid state stays inside the column');

  await paste(page, tool, marked(`${blueLight}${'a{'.repeat(20_000)}${'}'.repeat(20_000)}`));
  await expectInvalid(tool, 'blocks are nested too deeply');
  assert.equal((await frameState(frame)).lightPrimary, 'oklch(0.205 0 0)');
  await noOverflow(page);
  await capture(tool, 'mobile-nesting-invalid');
  record('mobile excessive nesting shows its error and keeps the last preview');

  await paste(page, tool, marked(bluePalette));
  await expectValid(tool);
  await frame.waitForFunction(
    (primary) => document.documentElement.style.getPropertyValue('--primary') === primary,
    palettes.blue.light['--primary'],
  );
  record('mobile preview accepts a normal palette after excessive nesting');
}

// Neither engine draws SVG filters in backdrop-filter, so the theme keeps them on plain frost.
async function proveFrostOnly(engine, name) {
  const { browser, page } = await newPage(engine, { width: 1280, height: 900 });
  const { tool, frame } = await openGuide(page);

  await expectValid(tool);

  const state = await frameState(frame);

  assert.equal(state.lens, false);
  assert.equal(state.lightPrimary, 'oklch(0.205 0 0)');
  assert.match(state.cardFilter, /blur\(/);
  assert.doesNotMatch(state.cardFilter, /url\(/);
  assert.doesNotMatch(state.cardLensFilter ?? '', /url\(/);
  record(`${name} draws the frost without the lens`, { version: browser.version(), ...state });
  await capture(tool, `${name}-default`);
}

try {
  if (baseline) {
    await recordBaseline();
  } else {
    await proveDesktop();
    await proveMobile();
    await proveFrostOnly(webkit, 'webkit');
    await proveFrostOnly(firefox, 'firefox');

    const external = requests.filter(
      (request) =>
        !request.url.startsWith(`${origin}/`) && !/^(data|about|blob):/.test(request.url),
    );

    const writes = requests.filter((request) => !['GET', 'HEAD'].includes(request.method));

    const carried = requests.filter((request) =>
      [MARKER, PROBE_HOST].some(
        (text) => request.url.includes(text) || request.body?.includes(text),
      ),
    );

    assert.deepEqual(external, [], 'no request leaves the local origin');
    assert.deepEqual(writes, [], 'every request is a GET or HEAD');
    assert.deepEqual(carried, [], 'no request carries the paste');
    record('no request leaves the origin, writes or carries the paste', {
      requests: requests.length,
      methods: [...new Set(requests.map((request) => request.method))],
      origins: [...new Set(requests.map((request) => new URL(request.url).origin))],
    });
  }

  assert.deepEqual(dialogs, [], 'no dialog opened');
  assert.deepEqual(pageErrors, [], 'no page error');
  manifest.browser = browsers[0]?.version();
  manifest.status = 'passed';
} catch (error) {
  failure = error;
  manifest.status = 'failed';
  manifest.error = error.stack ?? String(error);
} finally {
  manifest.finishedAt = new Date().toISOString();
  await Promise.all(browsers.map((browser) => browser.close()));
  fs.writeFileSync(
    path.join(artifactDirectory, baseline ? 'baseline.json' : 'result.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
}

if (failure) throw failure;

console.log(
  `Palette preview ${manifest.mode} passed: ${manifest.checks.length} checks, ${artifactDirectory}`,
);
