import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

// The palette preview applies a pasted palette to a live page, so its reader is the boundary that
// keeps pasted CSS from running: only colour values in :root and .dark reach the page, and nothing
// that could load a resource, refer to another variable or close a block gets through.
const require = createRequire(import.meta.url);

require('./register-tsx.mjs');

const {
  MAX_PALETTE_LENGTH,
  PALETTE_TOKENS,
  STOCK_PALETTE,
  readPalette,
  tintOverride,
} = require('../src/lib/shadcn-palette.ts');

const fixtures = new URL('../fixtures/shadcn-theme-consumer/', import.meta.url);

const stockGlobals = fs.readFileSync(new URL('new-york/app/globals.css', fixtures), 'utf8');

const { palettes } = JSON.parse(fs.readFileSync(new URL('palettes.json', fixtures), 'utf8'));

const block = (selector, tokens) =>
  `${selector} {\n${Object.entries(tokens)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n')}\n}\n`;

const everyToken = (value) =>
  Object.fromEntries(PALETTE_TOKENS.map((token) => [`--${token}`, value]));

const values = (colours) =>
  Object.fromEntries(Object.entries(colours).map(([token, entry]) => [`--${token}`, entry.value]));

const messages = (reading) => reading.errors.map((error) => error.message).join('\n');

const passed = [];

function check(name, run) {
  try {
    run();
  } catch (error) {
    error.message = `${name}: ${error.message}`;
    throw error;
  }

  passed.push(name);
}

check('reads the stock new-york globals.css whole', () => {
  const reading = readPalette(stockGlobals);

  assert.deepEqual(reading.errors, []);
  assert.equal(Object.keys(reading.light).length, PALETTE_TOKENS.length);
  assert.equal(Object.keys(reading.dark).length, PALETTE_TOKENS.length);
  assert.deepEqual(reading.light.primary, { value: 'oklch(0.205 0 0)', line: 52 });
  assert.deepEqual(reading.dark.border, { value: 'oklch(1 0 0 / 10%)', line: 95 });
  assert.equal(reading.radius.value, '0.625rem');
  assert.match(reading.notes.join('\n'), /--chart-1/);
  assert.doesNotMatch(reading.notes.join('\n'), /--radius/);
});

check("reads shadcn's colour themes wrapped in hsl(), with their radius", () => {
  for (const [name, palette] of Object.entries(palettes)) {
    const { '--radius': radius = null, ...light } = palette.light;
    const reading = readPalette(block(':root', palette.light) + block('.dark', palette.dark));

    assert.deepEqual(reading.errors, [], name);
    assert.deepEqual(values(reading.light), light, name);
    assert.deepEqual(values(reading.dark), palette.dark, name);
    assert.equal(reading.radius?.value ?? null, radius, name);
  }
});

check('reads hex, rgb() and keyword palettes inside @layer base', () => {
  const light = { ...everyToken('#FFF'), '--primary': 'rgb(37, 99, 235)', '--ring': 'black' };
  const dark = { ...everyToken('#0a0a0a80'), '--primary': 'oklch(0.62 0.19 260 / 90%)' };
  const reading = readPalette(`@layer base {\n${block(':root', light)}${block('.dark', dark)}}\n`);

  assert.deepEqual(reading.errors, []);
  assert.deepEqual(values(reading.light), light);
  assert.deepEqual(values(reading.dark), dark);
});

check('rejects url() and never returns it', () => {
  const light = { ...everyToken('#fff'), '--primary': 'url(https://palette-probe.invalid/a.png)' };
  const reading = readPalette(block(':root', light));

  assert.match(messages(reading), /Line 8: --primary uses url\(\)/);
  assert.equal(reading.light.primary, undefined);
});

check('rejects references, escapes, !important and keywords that are not colours', () => {
  const cases = [
    ['var(--background)', /--card refers to another variable/],
    ['\\75 rl(https://palette-probe.invalid/a.png)', /--card isn't a colour/],
    ['#fff !important', /--card isn't a colour/],
    ['inherit', /--card isn't a colour/],
    ['currentColor', /--card isn't a colour/],
    ['oklch(from var(--primary) l c h)', /--card refers to another variable/],
    ['color-mix(in oklab, red, blue)', /--card isn't a colour/],
    ['', /--card is empty/],
  ];

  for (const [value, message] of cases) {
    const reading = readPalette(block(':root', { ...everyToken('#fff'), '--card': value }));

    assert.match(messages(reading), message, value);
    assert.equal(reading.light.card, undefined, value);
  }
});

check('explains bare Tailwind CSS 3 channels', () => {
  const reading = readPalette(
    block(':root', { ...everyToken('#fff'), '--primary': '222.2 47.4% 11.2%' }),
  );

  assert.match(messages(reading), /--primary is a bare HSL value from a Tailwind CSS 3 app/);
});

check('ignores @import, @theme and every other rule', () => {
  const source = [
    '@import url("https://palette-probe.invalid/a.css");',
    '@import "tailwindcss";',
    '@theme inline { --color-primary: var(--primary); }',
    'body { background: url(https://palette-probe.invalid/b.png); }',
    block(':root', everyToken('#fff')),
  ].join('\n');

  const reading = readPalette(source);

  assert.deepEqual(reading.errors, []);
  assert.deepEqual(values(reading.light), everyToken('#fff'));
  assert.doesNotMatch(JSON.stringify(reading), /palette-probe/);
});

check('reports palettes under selectors the theme does not read', () => {
  const source = [
    block(':root', everyToken('#fff')),
    block('[data-theme="dark"]', { '--primary': '#000' }),
    '@media (prefers-color-scheme: dark) {',
    block(':root', { '--primary': '#111' }),
    '}',
  ].join('\n');

  const reading = readPalette(source);
  const notes = reading.notes.join('\n');

  assert.deepEqual(reading.errors, []);
  assert.equal(reading.light.primary.value, '#fff');
  assert.equal(reading.dark, null);
  assert.match(notes, /Line 22: \[data-theme="dark"\]/);
  assert.match(notes, /Line 27: :root inside @media \(prefers-color-scheme: dark\)/);
  assert.match(notes, /no dark preview/);
});

check('accepts the other selectors for the same elements', () => {
  const reading = readPalette(
    block('html', everyToken('#fff')) + block(':root.dark', { '--primary': '#000' }),
  );

  assert.deepEqual(reading.errors, []);
  assert.equal(reading.dark.primary.value, '#000');
});

check('requires a :root block with every colour', () => {
  assert.match(messages(readPalette(block('.dark', everyToken('#000')))), /No :root block/);

  const partial = everyToken('#fff');

  delete partial['--popover'];
  delete partial['--accent'];

  assert.match(
    messages(readPalette(block(':root', partial))),
    /:root is missing --popover and --accent/,
  );
});

check('lets .dark leave colours to :root and allows no .dark', () => {
  const reading = readPalette(
    block(':root', everyToken('#fff')) + block('.dark', { '--primary': '#000' }),
  );

  assert.deepEqual(reading.errors, []);
  assert.deepEqual(Object.keys(reading.dark), ['primary']);
  assert.match(reading.notes.join('\n'), /\.dark doesn't set --background, --foreground/);
  assert.equal(readPalette(block(':root', everyToken('#fff'))).dark, null);
});

check('rejects blocks that never close or close twice', () => {
  assert.match(
    messages(readPalette(':root {\n  --primary: #fff;\n')),
    /Line 1: this block never closes/,
  );
  assert.match(
    messages(readPalette(`${block(':root', everyToken('#fff'))}}\n`)),
    /Line 21: this closing brace/,
  );
});

check('rejects input over the size limit', () => {
  const reading = readPalette(
    `${block(':root', everyToken('#fff'))}${' '.repeat(MAX_PALETTE_LENGTH)}`,
  );

  assert.match(messages(reading), /Paste up to 64 KB/);
  assert.deepEqual(reading.light, {});
});

// The reader runs on the page as the visitor types, so a crafted value must fail fast, not stall it.
check('rejects crafted values without stalling the page', () => {
  const crafted = [
    ['--primary', `rgb(${'1'.repeat(20)}x)`, /--primary isn't a colour/],
    ['--primary', `${'1'.repeat(60_000)} 5% x`, /--primary isn't a colour/],
    ['--radius', `${'1'.repeat(60_000)}x`, /--radius must be a length/],
  ];

  for (const [name, value, message] of crafted) {
    const started = performance.now();
    const reading = readPalette(block(':root', { ...everyToken('#fff'), [name]: value }));

    assert.ok(
      performance.now() - started < 100,
      `${name}: ${value.slice(0, 12)}… took over 100 ms`,
    );
    assert.match(messages(reading), message);
  }

  const nested = `${STOCK_PALETTE}${'a{'.repeat(20_000)}${'}'.repeat(20_000)}`;

  assert.ok(nested.length < MAX_PALETTE_LENGTH);

  const reading = readPalette(nested);

  assert.match(messages(reading), /blocks are nested too deeply/);
  assert.deepEqual(reading.light, {});
  assert.equal(reading.dark, null);
});

check('keeps comments and strings out of the structure', () => {
  const source = [
    '/* } :root { --primary: url(https://palette-probe.invalid/a.png); } */',
    '.note::after { content: "} :root { --primary: red; }"; }',
    block(':root', everyToken('#fff')),
  ].join('\n');

  const reading = readPalette(source);

  assert.deepEqual(reading.errors, []);
  assert.equal(reading.light.primary.value, '#fff');
});

check('ends a block at a smuggled brace instead of reading past it', () => {
  const smuggled = `:root {\n${Object.entries(everyToken('#fff'))
    .map(([name, value]) => `  ${name}: ${value};`)
    .join(
      '\n',
    )}\n  --primary: red; } body { --primary: url(https://palette-probe.invalid/a.png) }\n`;

  const reading = readPalette(smuggled);

  assert.deepEqual(reading.errors, []);
  assert.equal(reading.light.primary.value, 'red');
  assert.doesNotMatch(JSON.stringify(reading), /palette-probe/);
});

check('lets a later declaration win', () => {
  const reading = readPalette(
    block(':root', everyToken('#fff')) + block(':root', { '--primary': '#123456' }),
  );

  assert.deepEqual(reading.light.primary, { value: '#123456', line: 22 });
});

check('writes a tint override only for the modes that changed', () => {
  const defaults = { light: 97, dark: 97 };

  assert.equal(tintOverride(97, defaults, true), '');
  assert.equal(
    tintOverride(80, defaults, true),
    ':root {\n  --glassy-tint: 80%;\n}\n\n.dark {\n  --glassy-tint: 80%;\n}\n',
  );
  assert.equal(tintOverride(80, defaults, false), ':root {\n  --glassy-tint: 80%;\n}\n');
  assert.equal(
    tintOverride(90, { light: 90, dark: 97 }, true),
    '.dark {\n  --glassy-tint: 90%;\n}\n',
  );
});

for (const name of passed) console.log(`ok - ${name}`);

console.log(`${passed.length} palette input checks passed.`);
