'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  GlassSegmentedControl,
  GlassSegmentedControlItem,
  GlassSlider,
  GlassTextarea,
} from '@/components/liquid';
import {
  PALETTE_TOKENS,
  STOCK_PALETTE,
  readPalette,
  tintOverride,
  type PaletteColours,
  type PaletteProblem,
  type PaletteReading,
  type TintDefaults,
} from '@/lib/shadcn-palette';
import { CopyCodeBlock } from './copy-code-block';
import { PalettePreviewPage, type PreviewBackdrop } from './palette-preview-stock';

const FRAME_TITLE = 'Stock shadcn/ui components with the Glassy UI theme in your palette';

// The preview is a page of its own, so the theme meets the stock components as it does in an
// app: its one stylesheet is the stock template compiled with the theme installed
// (scripts/build-palette-preview.mjs), and it carries no script.
const FRAME_DOCUMENT =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/guides/shadcn-theme/palette-preview.css"></head><body></body></html>';

// Typing pauses this long before the paste is read again.
const READ_DELAY = 250;

const SHOWN_ERRORS = 8;

const TINT_RANGE = { min: 50, max: 100 };

const STOCK_READING = readPalette(STOCK_PALETTE);

type FrameState = 'loading' | 'ready' | 'failed';

// The reader has refused anything but a plain colour; the browser then says which it can draw.
function checkInBrowser(reading: PaletteReading): PaletteReading {
  if (reading.errors.length > 0) return reading;

  const errors: PaletteProblem[] = [];

  for (const colours of [reading.light, reading.dark ?? {}]) {
    for (const [token, entry] of Object.entries(colours)) {
      if (!CSS.supports('color', entry.value)) {
        errors.push({
          line: entry.line,
          message: `Line ${entry.line}: this browser can't read --${token}: ${entry.value}.`,
        });
      }
    }
  }

  return errors.length > 0 ? { ...reading, light: {}, dark: null, radius: null, errors } : reading;
}

function paint(style: CSSStyleDeclaration, colours: PaletteColours, tint: number | null) {
  for (const token of PALETTE_TOKENS) {
    const entry = colours[token];

    if (entry) style.setProperty(`--${token}`, entry.value);
    else style.removeProperty(`--${token}`);
  }

  if (tint === null) style.removeProperty('--glassy-tint');
  else style.setProperty('--glassy-tint', `${tint}%`);
}

function summary(reading: PaletteReading) {
  const count = reading.errors.length;

  if (count > 0) {
    return `${count === 1 ? 'One problem' : `${count} problems`} to fix before the preview updates.`;
  }

  const light = Object.keys(reading.light).length;
  const dark = reading.dark ? ` and ${Object.keys(reading.dark).length} from .dark` : '';

  return `Previewing ${light} colours from :root${dark}.`;
}

/**
 * Paste a palette, see stock shadcn/ui components drawn by the Glassy UI theme in it, and copy
 * what installs it. Nothing pasted leaves the page or runs as CSS: only colour values the reader
 * accepts are set, one custom property at a time.
 */
export function PalettePreview({
  installCommand,
  tint: defaults,
}: {
  installCommand: string;
  tint: TintDefaults;
}) {
  const [source, setSource] = useState(STOCK_PALETTE);
  const [reading, setReading] = useState(STOCK_READING);
  const [applied, setApplied] = useState(STOCK_READING);
  const [backdrop, setBackdrop] = useState<PreviewBackdrop>('plain');
  const [tint, setTint] = useState(defaults.light);
  const [frameState, setFrameState] = useState<FrameState>('loading');
  const [frameBody, setFrameBody] = useState<HTMLElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef<HTMLElement>(null);
  const errorsId = useId();
  const tintLabelId = useId();
  const invalid = reading.errors.length > 0;
  const override = tintOverride(tint, defaults, applied.dark !== null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = checkInBrowser(readPalette(source));

      setReading(next);

      if (next.errors.length === 0) setApplied(next);
    }, READ_DELAY);

    return () => window.clearTimeout(timer);
  }, [source]);

  // The frame's own page exists once its srcdoc has loaded, which can happen before hydration.
  // Its stylesheet then defines the theme's tint; without it the preview would be bare markup.
  useEffect(() => {
    const frame = frameRef.current;

    if (!frame) return;

    const attach = () => {
      const frameDocument = frame.contentDocument;
      const frameWindow = frameDocument?.defaultView;

      if (frameDocument?.URL !== 'about:srcdoc' || frameDocument.readyState !== 'complete') return;

      const styled = frameWindow
        ?.getComputedStyle(frameDocument.documentElement)
        .getPropertyValue('--glassy-tint')
        .trim();

      setFrameState(styled ? 'ready' : 'failed');
      setFrameBody(styled ? frameDocument.body : null);
    };

    attach();
    frame.addEventListener('load', attach);

    return () => frame.removeEventListener('load', attach);
  }, []);

  // The light palette sits on the frame's root, where an app's :root palette sits, and the dark
  // one on the .dark section. The tint is set only when it differs from the theme's own.
  useLayoutEffect(() => {
    const frameRoot = frameBody?.ownerDocument.documentElement;

    if (!frameRoot) return;

    paint(frameRoot.style, applied.light, tint === defaults.light ? null : tint);

    if (applied.radius) frameRoot.style.setProperty('--radius', applied.radius.value);
    else frameRoot.style.removeProperty('--radius');

    if (darkRef.current && applied.dark) {
      paint(darkRef.current.style, applied.dark, tint === defaults.dark ? null : tint);
    }
  }, [applied, defaults, frameBody, tint]);

  // The frame grows with its page, so the guide scrolls instead of the frame.
  useEffect(() => {
    const frame = frameRef.current;
    const content = contentRef.current;
    const frameWindow = frame?.contentWindow;

    if (!frame || !content || !frameWindow) return;

    // SAFETY: a same-origin frame's window is a full global object with its own constructors,
    // and an observer from that window watches layout inside it.
    const FrameResizeObserver = (frameWindow as Window & typeof globalThis).ResizeObserver;

    const fit = () => {
      frame.style.height = `${Math.ceil(content.getBoundingClientRect().height)}px`;
    };

    const observer = new FrameResizeObserver(fit);

    observer.observe(content);
    fit();

    return () => observer.disconnect();
  }, [frameBody]);

  return (
    <div className="docs-palette">
      <GlassTextarea
        aria-describedby={invalid ? errorsId : undefined}
        aria-invalid={invalid || undefined}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        className="docs-palette-input"
        label="Your globals.css"
        onChange={(event) => setSource(event.target.value)}
        rows={14}
        spellCheck={false}
        value={source}
        wrap="off"
      />
      <p className="docs-palette-status" role="status">
        {summary(reading)}
      </p>
      {invalid ? (
        <ul className="docs-palette-errors" id={errorsId}>
          {reading.errors.slice(0, SHOWN_ERRORS).map((error, index) => (
            <li key={`${index}-${error.message}`}>{error.message}</li>
          ))}
          {reading.errors.length > SHOWN_ERRORS ? (
            <li>{reading.errors.length - SHOWN_ERRORS} more after these.</li>
          ) : null}
        </ul>
      ) : reading.notes.length > 0 ? (
        <ul className="docs-palette-notes">
          {reading.notes.map((note, index) => (
            <li key={`${index}-${note}`}>{note}</li>
          ))}
        </ul>
      ) : null}
      <div className="docs-palette-controls">
        <GlassSegmentedControl
          aria-label="Backdrop"
          onValueChange={(value) => setBackdrop(value === 'image' ? 'image' : 'plain')}
          value={backdrop}
        >
          <GlassSegmentedControlItem value="plain">Plain page</GlassSegmentedControlItem>
          <GlassSegmentedControlItem value="image">Over an image</GlassSegmentedControlItem>
        </GlassSegmentedControl>
        <div className="docs-palette-tint">
          <span id={tintLabelId}>Tint</span>
          <GlassSlider
            aria-labelledby={tintLabelId}
            className="docs-palette-tint-slider"
            max={TINT_RANGE.max}
            min={TINT_RANGE.min}
            onValueChange={([value]) => setTint(value)}
            step={1}
            value={[tint]}
          />
          <output>{tint}%</output>
        </div>
      </div>
      <div className="docs-palette-frame">
        <iframe loading="lazy" ref={frameRef} srcDoc={FRAME_DOCUMENT} title={FRAME_TITLE} />
        {frameState === 'failed' ? (
          <p className="docs-palette-stale" role="alert">
            The preview couldn’t load. Reload the page to try again.
          </p>
        ) : invalid ? (
          <p className="docs-palette-stale">Not updated: showing your last valid palette</p>
        ) : null}
      </div>
      {frameBody
        ? createPortal(
            <PalettePreviewPage
              backdrop={backdrop}
              content={contentRef}
              dark={darkRef}
              showDark={applied.dark !== null}
            />,
            frameBody,
          )
        : null}
      <CopyCodeBlock code={installCommand} label="Install the theme in your app" language="shell" />
      {override ? (
        <>
          <p className="docs-palette-hint">
            After installing, add your tint to the end of <code>globals.css</code>:
          </p>
          <CopyCodeBlock code={override} label="Tint override" language="plain" />
        </>
      ) : (
        <p className="docs-palette-hint">
          Tint is at the theme’s default, so the command is all you need.
        </p>
      )}
    </div>
  );
}
