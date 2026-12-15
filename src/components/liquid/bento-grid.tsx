'use client';

import clsx from 'clsx';
import {
  createContext,
  forwardRef,
  use,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { motionReduced } from '../../../registry/glassyui/lib/liquid-motion';
import { mergeRefs } from './internal/merge-refs';
import { useInView } from './internal/use-in-view';
import { GlassPanel } from './panel';
import type { GlassPanelProps } from './panel';
import './styles/bento-grid.css';

export type GlassBentoGridProps = HTMLAttributes<HTMLDivElement> & {
  /** Columns at full width. Defaults to 12. */
  columns?: number;
  /** The space between tiles, in pixels. Defaults to 16. */
  gap?: number;
  /** Tiles rise into place in turn when the grid scrolls into view. On by default. */
  rise?: boolean;
  /** Milliseconds between one tile's rise and the next. Defaults to 85. */
  stagger?: number;
};

/**
 * Columns at the grid's own width, with the same keys as GlassMarquee's columns: `sm` from 640px,
 * `md` from 768px and `lg` from 1024px. A number is the span from md up, full width below it.
 */
export type GlassBentoSpan = number | { base: number; sm?: number; md?: number; lg?: number };

/** Widget sizes, in the library's size names. */
export type GlassBentoTileSize = 'sm' | 'md' | 'lg' | 'wide';

/** Omits the HTML title attribute, a string, so the tile's title can be a heading. */
export type GlassBentoTileProps = Omit<GlassPanelProps, 'title'> & {
  /** Breakpoint keys as on GlassMarquee's columns. */
  span?: GlassBentoSpan;
  /** Widget sizes, in the library's size names. */
  size?: GlassBentoTileSize;
  icon?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** The end of the header: "Next 14 days", or a hint such as "Try: format the date". */
  meta?: ReactNode;
  /** The title's heading level. Defaults to 3, under a section's h2. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The least height in pixels. */
  minHeight?: number;
};

type Rise = 'still' | 'waiting' | 'risen';

type Spans = { base: number; sm: number; md: number; lg: number };

const BentoContext = createContext(12);

// A widget is a quarter, a half or the whole row at md and up. Below md a small widget keeps half
// the row and the rest take all of it.
const sizeSpans = (size: GlassBentoTileSize, columns: number): Spans => {
  const half = Math.max(1, Math.round(columns / 2));
  const wide = size === 'sm' ? Math.max(1, Math.round(columns / 4)) : half;
  const md = size === 'wide' ? columns : wide;
  const small = size === 'sm' ? half : columns;

  return { base: small, sm: small, md, lg: md };
};

const resolveSpans = (
  span: GlassBentoSpan | undefined,
  size: GlassBentoTileSize | undefined,
  columns: number,
): Spans => {
  const fit = (value: number) => Math.min(Math.max(1, Math.round(value)), columns);

  if (span === undefined) {
    return size
      ? sizeSpans(size, columns)
      : { base: columns, sm: columns, md: columns, lg: columns };
  }

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Decode the public span prop, a number or a breakpoint map, at the component boundary.
  if (typeof span === 'number') {
    return { base: columns, sm: columns, md: fit(span), lg: fit(span) };
  }

  const sm = span.sm ?? span.base;
  const md = span.md ?? sm;

  return { base: fit(span.base), sm: fit(sm), md: fit(md), lg: fit(span.lg ?? md) };
};

/**
 * A grid of live feature tiles in mixed spans. With `rise`, tiles below the fold rise 40 pixels
 * into place one after another as the grid scrolls into view; tiles already on screen when the
 * page loads stay where they are, and content shows without JavaScript.
 */
export const GlassBentoGrid = forwardRef<HTMLDivElement, GlassBentoGridProps>(
  (
    { children, className, columns = 12, gap = 16, rise = true, stagger = 85, style, ...rest },
    forwardedRef,
  ) => {
    const [state, setState] = useState<Rise>('still');
    const { ref: viewRef, arrived } = useInView<HTMLDivElement>({ threshold: 0.04 });
    const gridRef = useRef<HTMLDivElement>(null);
    const ref = useMemo(() => mergeRefs(viewRef, gridRef, forwardedRef), [viewRef, forwardedRef]);

    // Only a grid still below the fold waits to rise, so nothing the server painted in view moves.
    useLayoutEffect(() => {
      const grid = gridRef.current;

      if (!grid || !rise || motionReduced()) return;

      if (grid.getBoundingClientRect().top >= window.innerHeight) setState('waiting');
    }, [rise]);

    if (state === 'waiting' && (arrived || !rise)) setState(rise ? 'risen' : 'still');

    const count = Math.max(1, Math.round(columns));

    return (
      <BentoContext value={count}>
        <div
          ref={ref}
          className={clsx('lg-bento-grid', className)}
          data-rise={state}
          // SAFETY: CSSProperties has no custom-property index; these add string-valued properties.
          style={
            {
              ...style,
              '--lg-bento-columns': count,
              '--lg-bento-gap': `${gap}px`,
              '--lg-bento-stagger': `${stagger}ms`,
            } as CSSProperties
          }
          {...rest}
        >
          {children}
        </div>
      </BentoContext>
    );
  },
);

GlassBentoGrid.displayName = 'GlassBentoGrid';

/**
 * One tile: a glass pane with an optional header of icon, title, description and meta. Large
 * tiles, half the grid or more, take the lens and quieter ones the subtle preset, which keeps a
 * grid within the 12 lens surfaces a page can show. With a title it is a region named by its
 * heading.
 */
export const GlassBentoTile = forwardRef<HTMLDivElement, GlassBentoTileProps>(
  (
    {
      children,
      className,
      description,
      headingLevel = 3,
      icon,
      lens,
      meta,
      minHeight,
      preset,
      size,
      span,
      style,
      title,
      variant = 'card',
      ...rest
    },
    forwardedRef,
  ) => {
    const columns = use(BentoContext);
    const spans = resolveSpans(span, size, columns);
    const large = size === 'lg' || size === 'wide' || Math.max(spans.md, spans.lg) * 2 >= columns;
    const headingId = useId();
    const Heading = `h${headingLevel}` as const;
    const header = icon || title || description || meta;

    return (
      <GlassPanel
        ref={forwardedRef}
        aria-labelledby={title ? headingId : undefined}
        className={clsx('lg-bento-tile', className)}
        data-size={size}
        lens={lens ?? large}
        preset={preset ?? (large ? 'standard' : 'subtle')}
        role={title ? 'region' : undefined}
        // SAFETY: CSSProperties has no custom-property index; these add string-valued properties.
        style={
          {
            ...style,
            ...(minHeight === undefined ? null : { minHeight }),
            '--lg-bento-span-base': spans.base,
            '--lg-bento-span-sm': spans.sm,
            '--lg-bento-span-md': spans.md,
            '--lg-bento-span-lg': spans.lg,
          } as CSSProperties
        }
        variant={variant}
        {...rest}
      >
        {header ? (
          <div className="lg-bento-tile-header">
            {icon ? (
              <span aria-hidden className="lg-bento-tile-icon">
                {icon}
              </span>
            ) : null}
            {title || description ? (
              <div className="lg-bento-tile-titles">
                {title ? (
                  <Heading className="lg-bento-tile-title" id={headingId}>
                    {title}
                  </Heading>
                ) : null}
                {description ? <p className="lg-bento-tile-description">{description}</p> : null}
              </div>
            ) : null}
            {meta ? <span className="lg-bento-tile-meta">{meta}</span> : null}
          </div>
        ) : null}
        {children}
      </GlassPanel>
    );
  },
);

GlassBentoTile.displayName = 'GlassBentoTile';
