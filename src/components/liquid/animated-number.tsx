'use client';

import clsx from 'clsx';
import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { useAnnounce } from './internal/announcer';
import { motionReduced } from '../../../registry/glassyui/lib/liquid-motion';
import { mergeRefs } from './internal/merge-refs';
import { useInView } from './internal/use-in-view';
import './styles/animated-number.css';

export type GlassAnimatedNumberMode = 'roll' | 'count';

export type GlassAnimatedNumberStart = 'mount' | 'in-view' | 'change';

export type GlassAnimatedNumberProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  value: number;
  /** Formats the value, for example { style: 'currency', currency: 'USD' }. */
  format?: Intl.NumberFormatOptions;
  /** Defaults to en-US, so the server and the browser format the same text. */
  locale?: string;
  /** 'roll' turns each digit on its own reel; 'count' tweens the whole figure. */
  mode?: GlassAnimatedNumberMode;
  /**
   * Where the first animation starts from. Defaults to 0 when `start` is 'mount' or 'in-view',
   * and to value, so nothing moves, when it is 'change'.
   */
  from?: number;
  /** 'in-view' waits until it scrolls into view; 'change' animates only later updates. */
  start?: GlassAnimatedNumberStart;
  /** Milliseconds. Defaults to 760 for roll and 1100 for count. */
  duration?: number;
  /** Milliseconds between neighbouring reels, from the last digit. Defaults to 22. */
  stagger?: number;
  prefix?: ReactNode;
  suffix?: ReactNode;
  /** Speaks the new value after it settles. Off by default. */
  announce?: boolean;
};

/**
 * idle shows the value. waiting holds the starting figure until the number scrolls into view.
 * rolling is on its way from `from` to `value`; `previous` is the value it was set to before,
 * which is `from` unless the trip cut into another one part way. `run` tells one trip from the
 * next, and `speak` says whether the settled value is news worth announcing.
 */
type Motion =
  | { phase: 'idle'; value: number }
  | { phase: 'waiting'; value: number; from: number }
  | {
      phase: 'rolling';
      value: number;
      from: number;
      previous: number;
      run: number;
      speak: boolean;
    };

type MotionEvent =
  | { type: 'change'; to: number; from: number }
  | { type: 'hold'; from: number }
  | { type: 'play'; from: number }
  | { type: 'arrive' }
  | { type: 'settle'; run: number }
  | { type: 'finish' };

function step(motion: Motion, event: MotionEvent): Motion {
  switch (event.type) {
    case 'change':
      if (Object.is(motion.value, event.to)) return motion;

      // A figure still waiting to be seen keeps waiting, and rolls to the latest value.
      if (motion.phase === 'waiting') return { ...motion, value: event.to };

      return {
        phase: 'rolling',
        value: event.to,
        from: event.from,
        previous: motion.value,
        run: motion.phase === 'rolling' ? motion.run + 1 : 0,
        speak: true,
      };
    case 'hold':
      return motion.phase === 'idle'
        ? { phase: 'waiting', value: motion.value, from: event.from }
        : motion;
    case 'play':
      return motion.phase === 'idle'
        ? {
            phase: 'rolling',
            value: motion.value,
            from: event.from,
            previous: event.from,
            run: 0,
            speak: false,
          }
        : motion;
    case 'arrive':
      return motion.phase === 'waiting'
        ? {
            phase: 'rolling',
            value: motion.value,
            from: motion.from,
            previous: motion.from,
            run: 0,
            speak: false,
          }
        : motion;
    case 'settle':
      return motion.phase === 'rolling' && motion.run === event.run
        ? { phase: 'idle', value: motion.value }
        : motion;
    case 'finish':
      return motion.phase === 'idle' ? motion : { phase: 'idle', value: motion.value };
  }
}

type Glyph = { char: string; part: Intl.NumberFormatPartTypes };

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

const isDigit = (char: string) => char >= '0' && char <= '9';

function glyphsOf(formatter: Intl.NumberFormat, value: number): Glyph[] {
  return formatter
    .formatToParts(value)
    .flatMap((part) => Array.from(part.value, (char) => ({ char, part: part.type })));
}

function digitsOf(glyphs: Glyph[]) {
  return glyphs.flatMap((glyph) => (isDigit(glyph.char) ? [Number(glyph.char)] : []));
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** The decimal point and the group separator, which a page may kern in monospaced faces. */
const isSeparator = (type: Intl.NumberFormatPartTypes) => type === 'decimal' || type === 'group';

/** A figure as text, with each separator in its own span marked by data-part. */
function figureParts(parts: Intl.NumberFormatPart[]): ReactNode[] {
  return parts.map((part, index) =>
    isSeparator(part.type) ? (
      <span key={index} className="lg-number-symbol" data-part={part.type}>
        {part.value}
      </span>
    ) : (
      part.value
    ),
  );
}

/** Writes a counting figure in place, keeping figureParts' markup. */
function writeParts(element: HTMLElement, parts: Intl.NumberFormatPart[]) {
  const document = element.ownerDocument;

  element.replaceChildren(
    ...parts.map((part) => {
      if (!isSeparator(part.type)) return part.value;

      const span = document.createElement('span');

      span.className = 'lg-number-symbol';
      span.dataset.part = part.type;
      span.textContent = part.value;

      return span;
    }),
  );
}

/** Decimal places a number is written with, up to the three a count could show. */
function placesOf(value: number) {
  const fraction = String(value).split('.')[1];

  return Math.min(fraction?.length ?? 0, 3);
}

/**
 * The formatter a count tweens with. Unless the format caps its digits, in-between values show
 * no more decimal places than the value before or the value after, so a count to 92 never reads
 * 77.339, even when it cuts into another count part way.
 */
function countFormatter(
  formatter: Intl.NumberFormat,
  locale: string,
  format: Intl.NumberFormatOptions | undefined,
  from: number,
  to: number,
) {
  const style = format?.style ?? 'decimal';

  if (
    format?.maximumFractionDigits !== undefined ||
    format?.maximumSignificantDigits !== undefined ||
    (style !== 'decimal' && style !== 'unit')
  ) {
    return formatter;
  }

  return new Intl.NumberFormat(locale, {
    ...format,
    maximumFractionDigits: Math.max(
      placesOf(from),
      placesOf(to),
      format?.minimumFractionDigits ?? 0,
    ),
  });
}

/** Each digit's advance in em, read from a strip so proportional figures roll true. */
function measureDigits(root: HTMLElement): number[] | null {
  const strip = root.querySelector<HTMLElement>('.lg-number-strip');
  const fontSize = Number.parseFloat(getComputedStyle(root).fontSize);

  if (!strip || strip.children.length !== DIGITS.length || !fontSize) return null;

  const scale = root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth : 1;

  return Array.from(
    strip.children,
    (digit) => Math.round((digit.getBoundingClientRect().width / scale / fontSize) * 1e4) / 1e4,
  );
}

/** What a screen reader reads: the prefix, the hidden value and the suffix, without the reels. */
function spokenText(root: HTMLElement) {
  return Array.from(root.children)
    .flatMap((child) => (child.getAttribute('aria-hidden') === 'true' ? [] : [child.textContent]))
    .join('')
    .trim();
}

/**
 * A figure that rolls digit by digit, or counts, to a new value. Hidden ghost digits hold the
 * width so neighbours never jump, and a visually hidden copy of the formatted value is what
 * assistive technology reads.
 */
export const GlassAnimatedNumber = forwardRef<HTMLSpanElement, GlassAnimatedNumberProps>(
  (
    {
      announce: shouldAnnounce = false,
      className,
      duration: durationProp,
      format,
      from: fromProp,
      locale = 'en-US',
      mode = 'roll',
      prefix,
      stagger = 22,
      start = 'change',
      style,
      suffix,
      value,
      ...props
    },
    forwardedRef,
  ) => {
    const duration = durationProp ?? (mode === 'roll' ? 760 : 1100);
    // The options' text stands in for the object, so an inline object keeps its formatter.
    const formatKey = JSON.stringify(format ?? {});

    const formatter = useMemo(
      // SAFETY: formatKey is JSON.stringify of Intl.NumberFormatOptions, so it parses back to them.
      () => new Intl.NumberFormat(locale, JSON.parse(formatKey) as Intl.NumberFormatOptions),
      [locale, formatKey],
    );

    // Only the first animation reads `from` and `start`; later changes animate on their own.
    const [opening] = useState(() => ({
      from: fromProp ?? (start === 'change' ? value : 0),
      mode,
      start,
      value,
    }));

    // On the server and until scripts run, the figure reads its final value. Only a roll on
    // mount moves before then: CSS rolls the reels in from `from` on first paint.
    const [motion, setMotion] = useState<Motion>(() =>
      opening.start === 'mount' && opening.mode === 'roll' && opening.from !== opening.value
        ? {
            phase: 'rolling',
            value: opening.value,
            from: opening.from,
            previous: opening.from,
            run: 0,
            speak: false,
          }
        : { phase: 'idle', value: opening.value },
    );

    const [digitWidths, setDigitWidths] = useState<number[] | null>(null);
    const rootRef = useRef<HTMLSpanElement | null>(null);
    const countRef = useRef<HTMLSpanElement | null>(null);
    // The value the counter shows this frame, so a new value mid-count starts from there.
    const shownRef = useRef(value);
    const announce = useAnnounce();
    const inView = useInView<HTMLSpanElement>();

    const ref = useMemo(
      () => mergeRefs(rootRef, forwardedRef, start === 'in-view' ? inView.ref : undefined),
      [forwardedRef, inView.ref, start],
    );

    useLayoutEffect(() => {
      if (opening.from === opening.value) return;

      if (motionReduced()) {
        setMotion((current) => step(current, { type: 'finish' }));
      } else if (opening.start === 'in-view') {
        setMotion((current) => step(current, { type: 'hold', from: opening.from }));
      } else if (opening.start === 'mount' && opening.mode === 'count') {
        shownRef.current = opening.from;
        setMotion((current) => step(current, { type: 'play', from: opening.from }));
      }
    }, [opening]);

    // A layout effect, so new reels mount in the same frame as the rolling state that animates
    // them in.
    useLayoutEffect(() => {
      setMotion((current) =>
        step(current, {
          type: 'change',
          to: value,
          from: mode === 'count' ? shownRef.current : current.value,
        }),
      );
    }, [mode, value]);

    useEffect(() => {
      if (inView.arrived) setMotion((current) => step(current, { type: 'arrive' }));
    }, [inView.arrived]);

    useLayoutEffect(() => {
      const root = rootRef.current;

      if (mode !== 'roll' || !root) return;

      let cancelled = false;

      const measure = () => {
        if (!cancelled) setDigitWidths(measureDigits(root));
      };

      measure();
      void document.fonts.ready.then(measure);

      return () => {
        cancelled = true;
      };
    }, [mode, formatter]);

    const glyphs = glyphsOf(formatter, motion.value);
    const reelCount = glyphs.filter((glyph) => isDigit(glyph.char)).length;

    // What a count writes with, from its first frame to its last.
    const counter = useMemo(
      () =>
        mode === 'count' && motion.phase === 'rolling'
          ? countFormatter(
              formatter,
              locale,
              // SAFETY: formatKey is JSON.stringify of Intl.NumberFormatOptions, so it parses back to them.
              JSON.parse(formatKey) as Intl.NumberFormatOptions,
              motion.previous,
              motion.value,
            )
          : formatter,
      [formatKey, formatter, locale, mode, motion],
    );

    useEffect(() => {
      if (motion.phase !== 'rolling') return;

      const trip = motion;

      const settle = () => {
        shownRef.current = trip.value;
        setMotion((current) => step(current, { type: 'settle', run: trip.run }));

        if (trip.speak && shouldAnnounce && rootRef.current) {
          announce(spokenText(rootRef.current));
        }
      };

      if (motionReduced()) {
        const frame = requestAnimationFrame(settle);

        return () => cancelAnimationFrame(frame);
      }

      if (mode === 'roll') {
        const timer = window.setTimeout(settle, duration + stagger * Math.max(reelCount - 1, 0));

        return () => window.clearTimeout(timer);
      }

      const element = countRef.current;
      const began = performance.now();
      let frame = 0;

      const tick = (now: number) => {
        const progress = Math.min(Math.max((now - began) / duration, 0), 1);
        const current = trip.from + (trip.value - trip.from) * easeOut(progress);

        shownRef.current = current;

        // This trip's span is keyed to it, so React drops what is written here when it ends.
        if (element) writeParts(element, counter.formatToParts(current));

        if (progress < 1) {
          frame = requestAnimationFrame(tick);
        } else {
          settle();
        }
      };

      frame = requestAnimationFrame(tick);

      return () => cancelAnimationFrame(frame);
    }, [announce, counter, duration, mode, motion, reelCount, shouldAnnounce, stagger]);

    const label = formatter.format(motion.value);
    const startDigits = motion.phase === 'idle' ? null : digitsOf(glyphsOf(formatter, motion.from));
    let place = reelCount;

    return (
      <span
        {...props}
        ref={ref}
        className={clsx('lg-number', className)}
        data-mode={mode}
        data-state={motion.phase}
        style={
          // SAFETY: CSSProperties has no custom-property index; this adds one string-valued property.
          { ...style, '--lg-number-duration': `${duration}ms` } as CSSProperties
        }
      >
        {prefix === undefined || prefix === null ? null : (
          <span className="lg-number-affix">{prefix}</span>
        )}
        <span className="lg-visually-hidden">{label}</span>
        {mode === 'count' ? (
          <span aria-hidden="true" className="lg-number-figure">
            <span className="lg-number-ghost">
              {figureParts(formatter.formatToParts(motion.value))}
            </span>
            <span
              // Each count gets its own span, since the count rewrites its contents; it also
              // changes with the format, whose parts React would otherwise patch in place.
              key={`${motion.phase === 'rolling' ? motion.run : motion.phase} ${locale} ${formatKey}`}
              ref={countRef}
              className="lg-number-count"
            >
              {figureParts(
                counter.formatToParts(motion.phase === 'idle' ? motion.value : motion.from),
              )}
            </span>
          </span>
        ) : (
          <span aria-hidden="true" className="lg-number-figure">
            {glyphs.map((glyph, index) => {
              if (!isDigit(glyph.char)) {
                return (
                  <span
                    key={`s${glyphs.length - index}`}
                    className="lg-number-symbol"
                    data-part={glyph.part}
                  >
                    {glyph.char}
                  </span>
                );
              }

              // Reels count from the last digit, so a new digit adds a reel on the left and the
              // last digit moves first.
              place -= 1;
              const target = Number(glyph.char);
              const origin = startDigits ? (startDigits.at(-1 - place) ?? 0) : target;
              const digit = motion.phase === 'waiting' ? origin : target;
              const width = digitWidths?.[digit];

              return (
                <span
                  key={`d${place}`}
                  className="lg-number-reel"
                  data-part={glyph.part}
                  style={
                    // SAFETY: CSSProperties has no custom-property index; these add number and string properties.
                    {
                      '--lg-number-digit': digit,
                      '--lg-number-from': origin,
                      '--lg-number-delay': `${place * stagger}ms`,
                      ...(width === undefined ? null : { '--lg-number-width': `${width}em` }),
                    } as CSSProperties
                  }
                >
                  <span className="lg-number-ghost">{DIGITS[digit]}</span>
                  <span className="lg-number-strip">
                    {DIGITS.map((char) => (
                      <span key={char}>{char}</span>
                    ))}
                  </span>
                </span>
              );
            })}
          </span>
        )}
        {suffix === undefined || suffix === null ? null : (
          <span className="lg-number-affix">{suffix}</span>
        )}
      </span>
    );
  },
);

GlassAnimatedNumber.displayName = 'GlassAnimatedNumber';
