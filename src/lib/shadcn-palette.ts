/**
 * Reads a shadcn/ui palette pasted into the shadcn-theme guide's preview.
 *
 * Only colour values in `:root` and `.dark` rules are read, the way the theme captures them; every
 * other rule and declaration is skipped. A value reaches the preview only when it is a plain
 * colour: nothing that could load a resource, refer to another variable or end a block gets
 * through, and nothing pasted is ever applied as CSS.
 */

/** The colours the stock components and the theme read, in shadcn's own order. */
export const PALETTE_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'border',
  'input',
  'ring',
] as const;

type PaletteToken = (typeof PALETTE_TOKENS)[number];

/** A globals.css is a few kilobytes; anything far larger is not one. */
export const MAX_PALETTE_LENGTH = 65_536;

type PaletteEntry = { value: string; line: number };

export type PaletteColours = Partial<Record<PaletteToken, PaletteEntry>>;

export type PaletteProblem = { line: number | null; message: string };

export type PaletteReading = {
  light: PaletteColours;
  /** Null when the paste has no `.dark` block, so there is no dark preview. */
  dark: PaletteColours | null;
  radius: PaletteEntry | null;
  errors: PaletteProblem[];
  notes: string[];
};

export type TintDefaults = { light: number; dark: number };

/** shadcn's neutral template, the palette the preview opens with. */
export const STOCK_PALETTE = `:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.205 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.556 0 0);
}
`;

type Statement = { kind: 'statement'; text: string; line: number };

type Block = { kind: 'block'; prelude: string; line: number; children: Node[] };

type Node = Statement | Block;

/** The paste's top-level nodes, or the structural error that stopped reading it. */
type BlockTree = { nodes: Node[]; error: PaletteProblem | null };

type Mode = 'light' | 'dark';

// A globals.css needs only a few layers; bound nesting before the tree's visitor reads it.
const MAX_BLOCK_DEPTH = 64;

// Each number and each gap between arguments can be split only one way, so a long run of digits
// fails in linear time instead of backtracking through every split while the visitor types.
const NUMBER = String.raw`[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?`;

const ARGUMENT = String.raw`(?:${NUMBER}(?:%|deg|grad|rad|turn)?|none|srgb|srgb-linear|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz|xyz-d50|xyz-d65)`;

const SEPARATOR = String.raw`(?:\s*[,/]\s*|\s+)`;

const COLOUR = new RegExp(
  String.raw`^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*${ARGUMENT}(?:${SEPARATOR}${ARGUMENT})*\s*\)|[a-z]+)$`,
  'i',
);

// Valid for any property, so not a colour of the palette's own.
const NOT_COLOURS = new Set(['inherit', 'initial', 'unset', 'revert', 'currentcolor', 'none']);

// Tailwind CSS 3 palettes hold bare channels that only work inside hsl(var(--token)).
const TAILWIND_3_CHANNELS = new RegExp(
  String.raw`^${NUMBER}(?:deg)?\s+${NUMBER}%\s+${NUMBER}%(?:\s*\/\s*${NUMBER}%?)?$`,
  'i',
);

const LENGTH = new RegExp(String.raw`^(?:0|(?:\d+(?:\.\d*)?|\.\d+)(?:px|rem|em))$`, 'i');

const LONGEST_VALUE = 160;

const LIGHT_SELECTORS = new Set([':root', 'html']);

const DARK_SELECTORS = new Set(['.dark', 'html.dark', ':root.dark']);

const isToken = (name: string): name is PaletteToken =>
  PALETTE_TOKENS.some((token) => token === name);

function list(names: string[]) {
  const shown = names.length > 6 ? [...names.slice(0, 4), `${names.length - 4} more`] : names;

  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}` : shown[0];
}

function shorten(value: string) {
  return value.length > 40 ? `${value.slice(0, 39)}…` : value;
}

/**
 * Splits CSS into nested blocks and the statements between them, skipping comments and keeping
 * strings whole, so a brace or semicolon inside either never changes the structure.
 */
function parseBlocks(source: string): BlockTree {
  const stack: Block[] = [{ kind: 'block', prelude: '', line: 1, children: [] }];
  let text = '';
  let textLine: number | null = null;
  let line = 1;

  const flush = () => {
    const statement = text.trim();

    if (statement && textLine !== null) {
      stack[stack.length - 1].children.push({ kind: 'statement', text: statement, line: textLine });
    }

    text = '';
    textLine = null;
  };

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];

    if (character === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2);
      const stop = end === -1 ? source.length : end + 2;

      line += source.slice(index, stop).split('\n').length - 1;
      text += ' ';
      index = stop - 1;
      continue;
    }

    if (character === '"' || character === "'") {
      let end = index + 1;

      while (end < source.length && source[end] !== character && source[end] !== '\n') {
        end += source[end] === '\\' ? 2 : 1;
      }

      textLine ??= line;
      text += source.slice(index, end + 1);
      index = end;
      continue;
    }

    if (character === '{') {
      if (stack.length > MAX_BLOCK_DEPTH) {
        return {
          nodes: [],
          error: {
            line,
            message: `Line ${line}: blocks are nested too deeply. Paste the :root and .dark blocks alone.`,
          },
        };
      }

      stack.push({ kind: 'block', prelude: text.trim(), line: textLine ?? line, children: [] });
      text = '';
      textLine = null;
      continue;
    }

    if (character === '}') {
      if (stack.length === 1) {
        return {
          nodes: [],
          error: { line, message: `Line ${line}: this closing brace has no block to close.` },
        };
      }

      flush();

      const closed = stack.pop();

      if (closed) stack[stack.length - 1].children.push(closed);
      continue;
    }

    if (character === ';') {
      flush();
      continue;
    }

    if (character === '\n') line += 1;
    else if (textLine === null && character.trim()) textLine = line;

    text += character;
  }

  if (stack.length > 1) {
    const open = stack[stack.length - 1];

    return {
      nodes: [],
      error: { line: open.line, message: `Line ${open.line}: this block never closes.` },
    };
  }

  return { nodes: stack[0].children, error: null };
}

function selectorModes(prelude: string) {
  const modes = new Set<Mode>();

  for (const selector of prelude.split(',')) {
    const trimmed = selector.trim().replace(/\s+/g, ' ');

    if (LIGHT_SELECTORS.has(trimmed.toLowerCase())) modes.add('light');
    else if (DARK_SELECTORS.has(trimmed)) modes.add('dark');
  }

  return modes;
}

function declarations(block: Block) {
  const found: Array<{ name: string; value: string; line: number }> = [];

  for (const child of block.children) {
    if (child.kind !== 'statement') continue;

    const match = /^--([\w-]+)\s*:([\s\S]*)$/.exec(child.text);

    if (match) found.push({ name: match[1], value: match[2].trim(), line: child.line });
  }

  return found;
}

function colourProblem(value: string) {
  if (value === '') return 'is empty.';

  if (/url\(/i.test(value)) return 'uses url(). The preview reads colours only.';

  if (/var\(/i.test(value)) return 'refers to another variable. Paste its colour instead.';

  if (TAILWIND_3_CHANNELS.test(value)) {
    return `is a bare HSL value from a Tailwind CSS 3 app. The theme needs Tailwind CSS 4 colours, such as hsl(${value}).`;
  }

  if (value.length > LONGEST_VALUE || !COLOUR.test(value) || NOT_COLOURS.has(value.toLowerCase())) {
    return `isn't a colour the preview can read: ${shorten(value)}.`;
  }

  return null;
}

/** Reads the palette from a pasted globals.css, or from its `:root` and `.dark` blocks alone. */
export function readPalette(source: string): PaletteReading {
  const reading: PaletteReading = { light: {}, dark: null, radius: null, errors: [], notes: [] };

  if (source.length > MAX_PALETTE_LENGTH) {
    reading.errors.push({
      line: null,
      message: `Paste up to 64 KB. This is ${Math.ceil(source.length / 1024)} KB.`,
    });

    return reading;
  }

  const { nodes, error } = parseBlocks(source);

  if (error) {
    reading.errors.push(error);

    return reading;
  }

  const declared = { light: new Set<string>(), dark: new Set<string>() };
  const unused = new Set<string>();
  let foundLight = false;

  const read = (block: Block, modes: Set<Mode>) => {
    for (const mode of modes) {
      if (mode === 'light') foundLight = true;

      const colours = mode === 'light' ? reading.light : (reading.dark ??= {});

      for (const { name, value, line } of declarations(block)) {
        if (name === 'radius' && mode === 'light') {
          if (LENGTH.test(value)) reading.radius = { value, line };
          else {
            reading.errors.push({
              line,
              message: `Line ${line}: --radius must be a length such as 0.625rem.`,
            });
          }
        } else if (isToken(name)) {
          declared[mode].add(name);

          const problem = colourProblem(value);

          if (problem) reading.errors.push({ line, message: `Line ${line}: --${name} ${problem}` });
          else colours[name] = { value, line };
        } else {
          unused.add(`--${name}`);
        }
      }
    }
  };

  // Rules the theme reads sit at the top level or in a layer; anything else that declares a
  // palette colour is reported, so a palette never vanishes without a word.
  const visit = (children: Node[], context: string | null) => {
    for (const node of children) {
      if (node.kind !== 'block') continue;

      if (node.prelude.startsWith('@')) {
        const name = /^@([\w-]+)/.exec(node.prelude)?.[1].toLowerCase();

        if (name === 'layer') visit(node.children, context);
        else if (['media', 'supports', 'container', 'scope', 'document'].includes(name ?? '')) {
          visit(node.children, context ?? node.prelude.replace(/\s+/g, ' '));
        }

        continue;
      }

      const modes = context === null ? selectorModes(node.prelude) : new Set<Mode>();

      if (modes.size > 0) {
        read(node, modes);
      } else if (declarations(node).some(({ name }) => isToken(name))) {
        const selector = shorten(node.prelude.replace(/\s+/g, ' '));

        reading.notes.push(
          `Line ${node.line}: ${selector}${context ? ` inside ${context}` : ''} isn't read; the theme takes colours from :root and .dark only.`,
        );
      }

      // Nested rules are never at the top level, so they are only reported.
      visit(node.children, context ?? node.prelude.replace(/\s+/g, ' '));
    }
  };

  visit(nodes, null);

  if (!foundLight) {
    reading.errors.push({
      line: null,
      message: 'No :root block found. Paste the :root block that holds your light colours.',
    });
  } else {
    const missing = PALETTE_TOKENS.filter((token) => !declared.light.has(token));

    if (missing.length > 0) {
      reading.errors.push({
        line: null,
        message: `:root is missing ${list(missing.map((token) => `--${token}`))}.`,
      });
    }
  }

  if (reading.dark === null) {
    reading.notes.push("No .dark block, so there's no dark preview.");
  } else {
    const inherited = PALETTE_TOKENS.filter((token) => !declared.dark.has(token));

    if (inherited.length > 0) {
      reading.notes.push(
        `.dark doesn't set ${list(inherited.map((token) => `--${token}`))}, so they come from :root, as in your app.`,
      );
    }
  }

  if (unused.size > 0) reading.notes.push(`Not used by the preview: ${list([...unused])}.`);

  if (reading.errors.length > 0) {
    reading.light = {};
    reading.dark = null;
    reading.radius = null;
  }

  return reading;
}

/** The token lines that reproduce a changed tint after installing; empty when nothing changed. */
export function tintOverride(tint: number, defaults: TintDefaults, hasDark: boolean) {
  const blocks = [
    tint === defaults.light ? null : ':root',
    hasDark && tint !== defaults.dark ? '.dark' : null,
  ].filter((selector) => selector !== null);

  return blocks.map((selector) => `${selector} {\n  --glassy-tint: ${tint}%;\n}\n`).join('\n');
}
