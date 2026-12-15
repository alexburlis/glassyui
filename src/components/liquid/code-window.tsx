'use client';

import * as TabsPrimitive from '@radix-ui/react-tabs';
import clsx from 'clsx';
import { Fragment, forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { GlassAppWindow } from './app-window';
import { GlassCopyButton } from './copy-field';
import { motionReduced } from '../../../registry/glassyui/lib/liquid-motion';
import { mergeRefs } from './internal/merge-refs';
import { useInView } from './internal/use-in-view';
import { GlassTabs, GlassTabsList, GlassTabsTrigger } from './tabs';
import './styles/code-window.css';

// Keep the Radix slot when a consumer CLI rewrites JSX attributes for another style.
const radixSlotProps = { asChild: true };

/**
 * A token's kind and its text. The window colours keyword, string, number, comment, function,
 * type, property, variable and punctuation; any other kind, such as 'plain', takes the ink.
 */
export type GlassCodeToken = readonly [kind: string, text: string];

/** One array of tokens per line. Joined in order, with a newline between lines, they are the code. */
export type GlassCodeLines = readonly (readonly GlassCodeToken[])[];

export type GlassCodeHighlighter = (code: string, language: string) => GlassCodeLines;

export type GlassCodeFile = {
  /** A short token, such as 'node'. It names the tab. */
  id: string;
  /** The tab's text, such as "Node". */
  label: string;
  /** Shown at the start of the bar, such as "send.ts". */
  filename?: string;
  code: string;
  /** js, ts, python, go, ruby, shell or json for the built-in colours; anything else stays plain. */
  language?: string;
  /** Tokens already worked out, which take the place of any highlighter. */
  tokens?: GlassCodeLines;
};

export type GlassCodeWindowTypeIn =
  | boolean
  | {
      /** Longest first type-in in milliseconds. Defaults to 1150. */
      duration?: number;
      /** Longest type-in after a file change. Defaults to 720. */
      changeDuration?: number;
    };

export type GlassCodeWindowProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> & {
  files: readonly GlassCodeFile[];
  /** The open file's id, when the page controls it. */
  file?: string;
  defaultFile?: string;
  onFileChange?: (id: string) => void;
  /** Names the file tabs. Defaults to "Files". */
  filesLabel?: string;
  lineNumbers?: boolean;
  copy?: boolean;
  /** The copy button's name. Defaults to "Copy code". */
  copyLabel?: string;
  /** Types the code in on arrival and on file change. Off by default; reduced motion shows it whole. */
  typeIn?: GlassCodeWindowTypeIn;
  /** Reserves height so switching files never resizes the window. Defaults to the longest file. */
  minLines?: number;
  /** Returns tokens per line. A small built-in tokenizer covers common languages. */
  highlight?: GlassCodeHighlighter;
  /** Run output under the code, such as a log. */
  footer?: ReactNode;
  /** The three window lights. Off by default. */
  lights?: boolean;
  /** Chromium edge lens. On by default. */
  lens?: boolean;
  /** Names the window as a figure. */
  label?: string;
};

type Grammar = 'script' | 'python' | 'go' | 'ruby' | 'shell' | 'json';

const languages = (grammar: Grammar, names: string) =>
  names.split(' ').map((name) => [name, grammar] as const);

// The language names each grammar answers to.
const GRAMMARS = new Map([
  ...languages('script', 'js jsx mjs cjs javascript node ts tsx typescript'),
  ...languages('python', 'py python'),
  ...languages('go', 'go golang'),
  ...languages('ruby', 'rb ruby'),
  ...languages('shell', 'sh bash zsh shell console terminal'),
  ...languages('json', 'json'),
]);

const words = (list: string) => new Set(list.split(' '));

const KEYWORDS: Record<Grammar, Set<string>> = {
  script: words(
    'as async await break case catch class const continue default delete do else enum export extends false finally for from function if implements import in instanceof interface let new null of return satisfies static super switch this throw true try type typeof undefined var void while yield',
  ),
  python: words(
    'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield',
  ),
  go: words(
    'any bool break case chan const continue default defer else error fallthrough false for func go goto if import int interface map nil package range return select string struct switch true type var',
  ),
  ruby: words(
    'begin class def do else elsif end ensure false if in module next nil require rescue return self then true unless until when while yield',
  ),
  shell: words(
    'case do done elif else esac exec export fi for function if in local readonly sudo then time until while',
  ),
  json: words('false null true'),
};

// After these shell words the next word is a command again.
const COMMAND_PREFIXES = words('do elif else exec if sudo then time until while');

const DOUBLE_QUOTED = String.raw`"(?:[^"\\\n]|\\.)*"`;

const SINGLE_QUOTED = String.raw`'(?:[^'\\\n]|\\.)*'`;

const NUMBER = String.raw`\b(?:0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\b`;

type Patterns = Partial<
  Record<'comment' | 'string' | 'number' | 'variable' | 'prompt' | 'word', string>
>;

const PATTERNS: Record<Grammar, Patterns> = {
  script: {
    comment: String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`,
    string: String.raw`\x60(?:[^\x60\\]|\\[\s\S])*\x60|${DOUBLE_QUOTED}|${SINGLE_QUOTED}`,
    number: NUMBER,
    word: String.raw`[A-Za-z_$][\w$]*`,
  },
  python: {
    comment: String.raw`#[^\n]*`,
    string: String.raw`\b[rbfuRBFU]{1,2}(?=["'])(?:${DOUBLE_QUOTED}|${SINGLE_QUOTED})|"""[\s\S]*?"""|'''[\s\S]*?'''|${DOUBLE_QUOTED}|${SINGLE_QUOTED}`,
    number: NUMBER,
    word: String.raw`[A-Za-z_]\w*`,
  },
  go: {
    comment: String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`,
    string: String.raw`\x60[^\x60]*\x60|${DOUBLE_QUOTED}|${SINGLE_QUOTED}`,
    number: NUMBER,
    word: String.raw`[A-Za-z_]\w*`,
  },
  ruby: {
    comment: String.raw`#[^\n]*`,
    string: String.raw`${DOUBLE_QUOTED}|${SINGLE_QUOTED}|%[wi]\[[^\]]*\]|(?<![:\w]):[A-Za-z_]\w*[?!]?`,
    number: NUMBER,
    variable: String.raw`@{1,2}[A-Za-z_]\w*`,
    word: String.raw`[A-Za-z_]\w*[?!]?`,
  },
  shell: {
    prompt: String.raw`^[$>](?=[ \t])`,
    comment: String.raw`(?<![^\s])#[^\n]*`,
    string: `${DOUBLE_QUOTED}|${SINGLE_QUOTED}`,
    variable: String.raw`\$\{[^}\n]*\}|\$[A-Za-z_]\w*|\$[0-9@#?*!$-]`,
    word: String.raw`[^\s"'$#|;&<>()\x60\\]+`,
  },
  json: {
    string: DOUBLE_QUOTED,
    number: String.raw`-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?`,
    word: String.raw`[A-Za-z]+`,
  },
};

const ORDER = ['prompt', 'comment', 'string', 'number', 'variable', 'word'] as const;

const EXPRESSIONS = new Map<Grammar, RegExp>();

function expressionFor(grammar: Grammar) {
  let expression = EXPRESSIONS.get(grammar);

  if (!expression) {
    const patterns = PATTERNS[grammar];

    const groups = ORDER.flatMap((name) => {
      const pattern = patterns[name];

      return pattern ? [`(?<${name}>${pattern})`] : [];
    });

    expression = new RegExp(`${groups.join('|')}|(?<space>\\s+)|(?<other>[\\s\\S])`, 'gm');
    EXPRESSIONS.set(grammar, expression);
  }

  return expression;
}

function wordKind(grammar: Grammar, word: string, code: string, start: number, end: number) {
  if (KEYWORDS[grammar].has(word)) return 'keyword';

  const rest = code.slice(end, end + 3);
  const previous = code[start - 1];
  const capital = /^[A-Z]/.test(word);

  if (rest[0] === '(') return previous === '.' || !capital ? 'function' : 'type';

  if (grammar === 'python' ? /^=(?!=)/.test(rest) : /^\s*:(?![:=])/.test(rest)) return 'property';

  if (capital) return 'type';

  return previous === '.' ? 'property' : 'plain';
}

/**
 * The built-in highlighter: a small tokenizer for JavaScript and TypeScript, Python, Go, Ruby,
 * shell and JSON. Other languages come back as plain lines.
 */
export function highlightCode(code: string, language = ''): GlassCodeLines {
  const grammar = GRAMMARS.get(language.toLowerCase());
  const lines: GlassCodeToken[][] = [[]];

  const push = (kind: string, text: string) => {
    text.split('\n').forEach((part, index) => {
      if (index > 0) lines.push([]);

      if (part) lines[lines.length - 1].push([kind, part]);
    });
  };

  if (!grammar) {
    push('plain', code);

    return lines;
  }

  const expression = expressionFor(grammar);
  let commandNext = true;

  for (const match of code.matchAll(expression)) {
    const groups = match.groups ?? {};
    const text = match[0];
    const start = match.index;

    if (groups.space !== undefined) {
      if (text.includes('\n') && code[start - 1] !== '\\') commandNext = true;

      push('plain', text);
    } else if (groups.prompt !== undefined) {
      commandNext = true;
      push('punctuation', text);
    } else if (groups.comment !== undefined) {
      push('comment', text);
    } else if (groups.string !== undefined) {
      const key = grammar === 'json' && /^\s*:/.test(code.slice(start + text.length));

      push(key ? 'property' : 'string', text);
    } else if (groups.number !== undefined) {
      push('number', text);
    } else if (groups.variable !== undefined) {
      push('variable', text);
    } else if (groups.word !== undefined) {
      if (grammar === 'shell') {
        const keyword = KEYWORDS.shell.has(text);

        const kind = keyword
          ? 'keyword'
          : commandNext
            ? 'function'
            : text.startsWith('-')
              ? 'property'
              : 'plain';

        commandNext = keyword && COMMAND_PREFIXES.has(text);
        push(kind, text);
      } else {
        push(wordKind(grammar, text, code, start, start + text.length), text);
      }
    } else {
      if (grammar === 'shell' && '|;&('.includes(text)) commandNext = true;

      push('punctuation', text);
    }
  }

  return lines;
}

/** The lines as far as `shown` characters reach, a newline counting as one. */
function revealLines(lines: GlassCodeLines, shown: number): GlassCodeLines {
  const visible: GlassCodeToken[][] = [];
  let left = shown;

  for (const line of lines) {
    const row: GlassCodeToken[] = [];

    visible.push(row);

    for (const [kind, text] of line) {
      if (left <= 0) return visible;

      row.push([kind, text.slice(0, left)]);
      left -= text.length;
    }

    if (left <= 0) return visible;

    left -= 1;
  }

  return visible;
}

type Reveal =
  | { phase: 'whole' }
  | { phase: 'waiting' }
  | { phase: 'typing'; run: number; shown: number; total: number; duration: number };

const WHOLE: Reveal = { phase: 'whole' };

const WAITING: Reveal = { phase: 'waiting' };

// The window has to be this far on screen before the first type-in, which starts a beat later.
const ARRIVAL_THRESHOLD = 0.35;

const ARRIVAL_DELAY = 240;

// A character takes at most this long, so a short file types in quickly.
const PER_CHARACTER = 4;

const TYPE_IN = { duration: 1150, changeDuration: 720 };

const typingFrom = (run: number, length: number, longest: number): Reveal => ({
  phase: 'typing',
  run,
  shown: 0,
  total: length,
  duration: Math.max(1, Math.min(longest, length * PER_CHARACTER)),
});

/**
 * An editor window for code in one or more files: file tabs, line numbers, a copy button and
 * an optional typed-in reveal, over a legibility tint on AppWindow's glass.
 */
export const GlassCodeWindow = forwardRef<HTMLDivElement, GlassCodeWindowProps>(
  (
    {
      className,
      copy = true,
      copyLabel = 'Copy code',
      defaultFile,
      file,
      files,
      filesLabel = 'Files',
      footer,
      highlight,
      label,
      lens = true,
      lights = false,
      lineNumbers = true,
      minLines,
      onFileChange,
      style,
      typeIn = false,
      ...props
    },
    forwardedRef,
  ) => {
    const [chosen, setChosen] = useState(defaultFile);
    const active = files.find((item) => item.id === (file ?? chosen)) ?? files[0];
    const code = active?.code ?? '';
    const language = active?.language ?? '';
    const tokens = active?.tokens;

    const lines = useMemo(
      () => tokens ?? (highlight ?? highlightCode)(code, language),
      [code, highlight, language, tokens],
    );

    const reserved = minLines ?? Math.max(1, ...files.map((item) => item.code.split('\n').length));
    const timing = typeIn === true ? TYPE_IN : typeIn === false ? null : { ...TYPE_IN, ...typeIn };
    const firstDuration = timing?.duration ?? TYPE_IN.duration;
    const changeDuration = timing?.changeDuration ?? TYPE_IN.changeDuration;
    const typing = timing !== null;
    const [reveal, setReveal] = useState<Reveal>(WHOLE);
    // Until hydration, CSS hides code that will type in, so it never shows whole and then blanks.
    const [hydrated, setHydrated] = useState(false);
    const run = useRef(0);
    const codeRef = useRef<HTMLElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const [overflows, setOverflows] = useState(false);

    const { ref: inViewRef, arrived } = useInView<HTMLDivElement>({
      threshold: ARRIVAL_THRESHOLD,
    });

    const ref = useMemo(() => mergeRefs(forwardedRef, inViewRef), [forwardedRef, inViewRef]);

    // Before the first paint on the client, a window that types in empties until it arrives.
    // Rendered on the server or without scripts, the code shows whole.
    useLayoutEffect(() => {
      setReveal(typing && !motionReduced() ? WAITING : WHOLE);
      setHydrated(true);
    }, [typing]);

    const fileId = active?.id;
    const shownFile = useRef(fileId);

    // A new file cancels a run and types in from the start. Other changes leave the run alone.
    useLayoutEffect(() => {
      if (shownFile.current === fileId) return;

      shownFile.current = fileId;
      run.current += 1;

      const next =
        typing && !motionReduced() ? typingFrom(run.current, code.length, changeDuration) : WHOLE;

      setReveal((current) => (current.phase === 'waiting' ? current : next));
    }, [changeDuration, code.length, fileId, typing]);

    const waiting = reveal.phase === 'waiting';

    useEffect(() => {
      if (!waiting || !arrived) return;

      const timer = window.setTimeout(() => {
        run.current += 1;
        setReveal(motionReduced() ? WHOLE : typingFrom(run.current, code.length, firstDuration));
      }, ARRIVAL_DELAY);

      return () => window.clearTimeout(timer);
    }, [arrived, code.length, firstDuration, waiting]);

    const typingRun = reveal.phase === 'typing' ? reveal.run : null;

    useEffect(() => {
      if (typingRun === null) return;

      let started: number | null = null;
      let frame = 0;

      // Time runs from the first frame, on the frames' own clock.
      const step = (now: number) => {
        const from = started ?? now;

        started = from;
        setReveal((current) => {
          if (current.phase !== 'typing' || current.run !== typingRun) return current;

          const progress = Math.min(1, (now - from) / current.duration);

          if (progress >= 1 || motionReduced()) return WHOLE;

          const shown = Math.round(current.total * progress);

          return shown === current.shown ? current : { ...current, shown };
        });
        frame = requestAnimationFrame(step);
      };

      frame = requestAnimationFrame(step);

      return () => cancelAnimationFrame(frame);
    }, [typingRun]);

    // A single file's code takes focus only when it scrolls sideways; a tab panel always does.
    useLayoutEffect(() => {
      const panel = panelRef.current;

      if (!panel) return;

      const measure = () => setOverflows(panel.scrollWidth > panel.clientWidth + 1);
      const observer = new ResizeObserver(measure);

      measure();
      observer.observe(panel);

      return () => observer.disconnect();
    }, [lines, reveal.phase]);

    const visible =
      reveal.phase === 'whole'
        ? lines
        : reveal.phase === 'waiting'
          ? []
          : revealLines(lines, reveal.shown);

    const partial = reveal.phase !== 'whole';

    const selectFile = (id: string) => {
      setChosen(id);
      onFileChange?.(id);
    };

    const tabbed = files.length > 1;
    const filename = active?.filename ?? (tabbed ? undefined : active?.label);

    const panelContent = (
      <>
        {lineNumbers ? (
          <ol aria-hidden className="lg-code-window-gutter">
            {visible.map((_, row) => (
              <li key={row}>{row + 1}</li>
            ))}
          </ol>
        ) : null}
        <pre aria-hidden={partial || undefined} className="lg-code-window-pre">
          <code ref={codeRef}>
            {visible.map((line, row) => (
              <Fragment key={row}>
                {row > 0 ? '\n' : null}
                {line.map(([kind, text], index) =>
                  kind === 'plain' || !kind ? (
                    text
                  ) : (
                    <span key={index} data-token={kind}>
                      {text}
                    </span>
                  ),
                )}
              </Fragment>
            ))}
            {reveal.phase === 'typing' ? (
              <span aria-hidden className="lg-code-window-caret" />
            ) : null}
          </code>
        </pre>
        {partial ? <span className="lg-visually-hidden">{code}</span> : null}
      </>
    );

    const panelProps = {
      className: 'lg-code-window-panel',
      'data-line-numbers': lineNumbers ? '' : undefined,
      ref: panelRef,
    };

    const editor = (
      <GlassAppWindow
        {...props}
        ref={ref}
        body="tinted"
        className={clsx('lg-code-window', className)}
        data-type-in={typing && !hydrated ? 'pending' : undefined}
        data-typing={reveal.phase === 'typing' ? '' : undefined}
        label={label}
        leading={
          filename ? (
            <span className="lg-code-window-file">
              <svg aria-hidden viewBox="0 0 20 20">
                <path d="M11.2 2.8H6a2 2 0 0 0-2 2v10.4a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7.6Z" />
                <path d="M11.2 2.8v4.8H16" />
              </svg>
              <span>{filename}</span>
            </span>
          ) : null
        }
        lens={lens}
        lights={lights}
        style={
          // SAFETY: CSSProperties has no custom-property index; this adds one number-valued property.
          { ...style, '--lg-code-min-lines': reserved } as CSSProperties
        }
        trailing={
          <>
            {tabbed ? (
              <GlassTabsList aria-label={filesLabel} className="lg-code-window-tabs">
                {files.map((item) => (
                  <GlassTabsTrigger key={item.id} value={item.id}>
                    {item.label}
                  </GlassTabsTrigger>
                ))}
              </GlassTabsList>
            ) : null}
            {copy ? (
              <GlassCopyButton
                aria-label={copyLabel}
                iconOnly
                selectOnFailure={codeRef}
                size="sm"
                value={code}
              />
            ) : null}
          </>
        }
      >
        {tabbed && active ? (
          <TabsPrimitive.Content {...panelProps} value={active.id}>
            {panelContent}
          </TabsPrimitive.Content>
        ) : (
          <div
            {...panelProps}
            aria-label={overflows ? (active?.label ?? label) : undefined}
            role={overflows ? 'region' : undefined}
            tabIndex={overflows ? 0 : undefined}
          >
            {panelContent}
          </div>
        )}
        {footer ? <div className="lg-code-window-footer">{footer}</div> : null}
      </GlassAppWindow>
    );

    return tabbed && active ? (
      <GlassTabs {...radixSlotProps} onValueChange={selectFile} value={active.id}>
        {editor}
      </GlassTabs>
    ) : (
      editor
    );
  },
);

GlassCodeWindow.displayName = 'GlassCodeWindow';
