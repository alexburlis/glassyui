'use client';

import clsx from 'clsx';
import { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  FocusEvent,
  HTMLAttributes,
  KeyboardEvent,
  PointerEvent,
  ReactNode,
} from 'react';
import type { GlassBadgeTone } from './badge';
import {
  createFrameLoop,
  createSpring,
  motionReduced,
  stepSpring,
} from '../../../registry/glassyui/lib/liquid-motion';
import type { FrameLoop } from '../../../registry/glassyui/lib/liquid-motion';
import { mergeRefs } from './internal/merge-refs';
import { useInView } from './internal/use-in-view';
import { GlassPanel } from './panel';
import './styles/line-chart.css';

export type GlassLineChartVariant = 'full' | 'spark';

export type GlassLineChartTick = {
  /** The data index the label sits under. */
  index: number;
  label: string;
  /** Hidden when the chart is narrow. */
  minor?: boolean;
};

export type GlassLineChartThreshold = {
  value: number;
  /** Shown above the line's left end, such as "800 ms". */
  label?: string;
};

export type GlassLineChartProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  data: number[];
  /** A quieter second series, such as the previous period. It fades in and out. */
  compare?: number[];
  /** Names the comparison series in the readout and the slider's value text. */
  compareLabel?: string;
  /** 'spark' drops the axes and shrinks to a line with a head dot. */
  variant?: GlassLineChartVariant;
  /** The values at the bottom and top of the plot. Defaults to rounded bounds of the data. */
  yDomain?: [number, number];
  scale?: 'linear' | 'sqrt';
  xTicks?: GlassLineChartTick[];
  threshold?: GlassLineChartThreshold;
  /** 'auto' turns orange while the latest value is above the threshold, and is blue otherwise. */
  tone?: GlassBadgeTone | 'auto';
  /** Formats values for the axis, the readout and the slider's value text. */
  formatValue: (value: number) => string;
  /** Names a point, such as its date, in the readout and the slider's value text. */
  formatIndex?: (index: number) => string;
  /** Names the chart; with the readout it names each point. */
  label: string;
  /** Follows the current value in the readout and the value text, such as "active users". */
  valueLabel?: string;
  /** Scrubbing by pointer and keyboard with a readout. Off for decorative sparks. */
  interactive?: boolean;
  /** Draws the line in the first time the chart comes on screen. */
  drawIn?: boolean;
  /** Appending a value, and dropping the oldest, slides the line left. */
  live?: boolean;
  index?: number;
  defaultIndex?: number | 'last';
  onIndexChange?: (index: number) => void;
  /** Replaces the readout's content for a point. */
  renderReadout?: (index: number) => ReactNode;
};

export type GlassSparklineProps = Omit<GlassLineChartProps, 'variant'>;

// The plot's coordinate space; the SVG stretches it to the element.
const WIDTH = 1000;

const HEIGHT = 300;

// Every series is resampled to this many segments, so a new range morphs point for point.
const SEGMENTS = 180;

const Y_INTERVALS = 3;

const PAGE_STEP = 7;

type YScale = { bottom: number; top: number; root: boolean };

type Series = { line: Float64Array; compare: Float64Array | null };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function niceStep(raw: number) {
  if (!(raw > 0)) return 1;

  const power = 10 ** Math.floor(Math.log10(raw));
  const mantissa = raw / power;
  let nice = 10;

  if (mantissa <= 1) nice = 1;
  else if (mantissa <= 2) nice = 2;
  else if (mantissa <= 2.5) nice = 2.5;
  else if (mantissa <= 5) nice = 5;

  return nice * power;
}

// Zero or below at the bottom, and a top that splits into three round steps.
function autoDomain(values: number[]): [number, number] {
  let low = 0;
  let high = 0;

  for (const value of values) {
    if (!Number.isFinite(value)) continue;

    low = Math.min(low, value);
    high = Math.max(high, value);
  }

  if (high === low) high = low + 1;

  const step = niceStep((high - low) / Y_INTERVALS);

  return [Math.floor(low / step) * step, Math.ceil(high / step) * step];
}

// How high a value sits, from 0 at the bottom of the plot to 1 at the top.
function heightOf(value: number, scale: YScale) {
  const span = scale.top - scale.bottom;
  const fraction = span > 0 ? clamp((value - scale.bottom) / span, 0, 1) : 0.5;

  return scale.root ? Math.sqrt(fraction) : fraction;
}

// A Catmull-Rom curve through every point, sampled at SEGMENTS + 1 evenly spaced places and
// mapped to plot coordinates.
function sampleCurve(values: readonly number[], scale: YScale) {
  const out = new Float64Array(SEGMENTS + 1);
  const last = values.length - 1;

  for (let k = 0; k <= SEGMENTS; k += 1) {
    let value = values[0] ?? 0;

    if (last > 0) {
      const u = (k / SEGMENTS) * last;
      const i = Math.min(last - 1, Math.floor(u));
      const t = u - i;
      const p0 = values[Math.max(0, i - 1)];
      const p1 = values[i];
      const p2 = values[i + 1];
      const p3 = values[Math.min(last, i + 2)];

      value =
        0.5 *
        (2 * p1 +
          (p2 - p0) * t +
          (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t +
          (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
    }

    out[k] = HEIGHT * (1 - heightOf(value, scale));
  }

  return out;
}

function linePath(ys: Float64Array) {
  let d = '';

  for (let k = 0; k <= SEGMENTS; k += 1) {
    d += `${k ? 'L' : 'M'}${((k * WIDTH) / SEGMENTS).toFixed(1)},${ys[k].toFixed(1)}`;
  }

  return d;
}

const areaPath = (line: string) => `${line}L${WIDTH},${HEIGHT}L0,${HEIGHT}Z`;

// Where a point sits across the plot, in percent.
const across = (index: number, count: number) => (count > 1 ? (index / (count - 1)) * 100 : 100);

// How far a key moves the index, as on a slider.
function stepFor(key: string) {
  switch (key) {
    case 'ArrowDown':
    case 'ArrowLeft':
      return -1;
    case 'ArrowRight':
    case 'ArrowUp':
      return 1;
    case 'PageDown':
      return -PAGE_STEP;
    case 'PageUp':
      return PAGE_STEP;
    default:
      return undefined;
  }
}

// A parent that passes an equal array in a new identity should not start a morph.
function sameSamples(a: Float64Array | null, b: Float64Array | null) {
  if (a === b) return true;

  if (!a || !b || a.length !== b.length) return false;

  for (let k = 0; k < a.length; k += 1) {
    if (a[k] !== b[k]) return false;
  }

  return true;
}

// Whether next is previous with its oldest value dropped and one value appended.
function shiftedByOne(previous: readonly number[], next: readonly number[]) {
  if (previous.length !== next.length || next.length < 2) return false;

  for (let i = 1; i < previous.length; i += 1) {
    if (previous[i] !== next[i - 1]) return false;
  }

  return true;
}

/**
 * An area line chart with a crosshair and a glass readout. It scrubs from the keyboard as a
 * slider, draws itself in once, morphs with a spring between ranges, and in the spark variant
 * shrinks to a compact sparkline that can stream live values against a threshold.
 */
export const GlassLineChart = forwardRef<HTMLDivElement, GlassLineChartProps>(
  (
    {
      className,
      compare,
      compareLabel = 'previous period',
      data,
      defaultIndex = 'last',
      drawIn,
      formatIndex,
      formatValue,
      index: indexProp,
      interactive,
      label,
      live = false,
      onBlur,
      onFocus,
      onIndexChange,
      onKeyDown,
      renderReadout,
      scale = 'linear',
      threshold,
      tone = 'blue',
      valueLabel,
      variant = 'full',
      xTicks,
      yDomain,
      ...props
    },
    forwardedRef,
  ) => {
    const spark = variant === 'spark';
    const scrubbable = (interactive ?? !spark) && data.length > 0;
    const drawsIn = drawIn ?? !live;
    const count = data.length;
    const last = Math.max(0, count - 1);
    const gradientId = `lg-line-chart-${useId().replace(/[^\w-]/g, '')}`;

    const { ref: viewRef, arrived } = useInView<HTMLDivElement>({ threshold: 0.35 });
    const rootRef = useRef<HTMLDivElement | null>(null);
    const ref = useMemo(() => mergeRefs(forwardedRef, viewRef, rootRef), [forwardedRef, viewRef]);
    const plotRef = useRef<HTMLDivElement>(null);
    const seriesRef = useRef<SVGGElement>(null);
    const lineRef = useRef<SVGPathElement>(null);
    const areaRef = useRef<SVGPathElement>(null);
    const compareRef = useRef<SVGPathElement>(null);
    const readoutRef = useRef<HTMLDivElement>(null);

    // The comparison series stays drawn after it is removed, so it can fade out.
    const [keptCompare, setKeptCompare] = useState(compare);

    if (compare !== undefined && compare !== keptCompare) setKeptCompare(compare);

    const showCompare = compare !== undefined;

    const [innerIndex, setInnerIndex] = useState(() =>
      defaultIndex === 'last' ? last : clamp(defaultIndex, 0, last),
    );

    const [trackedCount, setTrackedCount] = useState(count);

    // An uncontrolled index on the newest point stays on the newest point as data arrives.
    if (trackedCount !== count) {
      setTrackedCount(count);

      if (innerIndex >= trackedCount - 1) setInnerIndex(last);
    }

    const current = clamp(indexProp ?? innerIndex, 0, last);
    const [active, setActive] = useState(false);

    const [bottom, top] = useMemo(
      () =>
        yDomain ??
        autoDomain([...data, ...(showCompare ? (keptCompare ?? []) : []), threshold?.value ?? 0]),
      [data, keptCompare, showCompare, threshold?.value, yDomain],
    );

    const yScale = useMemo(() => ({ bottom, root: scale === 'sqrt', top }), [bottom, scale, top]);

    const target = useMemo<Series>(
      () => ({
        compare: keptCompare && keptCompare.length > 0 ? sampleCurve(keptCompare, yScale) : null,
        line: sampleCurve(data, yScale),
      }),
      [data, keptCompare, yScale],
    );

    const lineD = count > 0 ? linePath(target.line) : '';
    const compareD = target.compare ? linePath(target.compare) : '';

    const latest = data[last];
    const above = threshold !== undefined && latest !== undefined && latest > threshold.value;
    let resolvedTone: GlassBadgeTone = tone === 'auto' ? 'blue' : tone;

    if (tone === 'auto' && above) resolvedTone = 'orange';

    const point = data[current];
    const comparePoint = showCompare ? keptCompare?.[current] : undefined;
    const offsetOf = (value: number) => (1 - heightOf(value, yScale)) * 100;

    const position = {
      '--lg-line-chart-compare-y': comparePoint === undefined ? undefined : offsetOf(comparePoint),
      '--lg-line-chart-end-y': latest === undefined ? undefined : offsetOf(latest),
      '--lg-line-chart-threshold-y': threshold ? offsetOf(threshold.value) : undefined,
      '--lg-line-chart-x': across(current, count),
      '--lg-line-chart-y': point === undefined ? undefined : offsetOf(point),
    };

    // What is on screen now, so a morph starts from wherever the last one left off.
    const shown = useRef<Series | null>(null);
    const shownData = useRef<readonly number[] | null>(null);
    const lastSlide = useRef(0);
    const morph = useRef<FrameLoop | null>(null);

    useLayoutEffect(() => {
      const from = shown.current;
      const previousData = shownData.current;
      const plot = plotRef.current;
      const lineElement = lineRef.current;
      const areaElement = areaRef.current;
      const compareElement = compareRef.current;

      shown.current = target;
      shownData.current = data;
      morph.current?.stop();

      if (!from || !plot || !lineElement || !areaElement || count === 0 || motionReduced()) {
        return;
      }

      if (live && previousData && shiftedByOne(previousData, data)) {
        // The new point enters from the right edge as the line slides one step left, over
        // about the time between points.
        const now = performance.now();
        const duration = lastSlide.current ? clamp(now - lastSlide.current, 160, 2000) : 1000;

        lastSlide.current = now;
        seriesRef.current?.animate(
          [{ transform: `translateX(${WIDTH / (count - 1)}px)` }, { transform: 'none' }],
          { duration, easing: 'linear' },
        );

        return;
      }

      if (sameSamples(from.line, target.line) && sameSamples(from.compare, target.compare)) return;

      const fromLine = from.line;
      const fromCompare = from.compare;
      const toLine = target.line;
      const toCompare = target.compare;
      const line = new Float64Array(SEGMENTS + 1);
      const second = toCompare ? new Float64Array(SEGMENTS + 1) : null;
      const spring = createSpring(0.55, 0.18, 0);
      const endY = plot.style.getPropertyValue('--lg-line-chart-end-y');

      const paint = (t: number) => {
        for (let k = 0; k <= SEGMENTS; k += 1) {
          line[k] = fromLine[k] + (toLine[k] - fromLine[k]) * t;

          if (second && toCompare) {
            second[k] = fromCompare
              ? fromCompare[k] + (toCompare[k] - fromCompare[k]) * t
              : toCompare[k];
          }
        }

        const d = linePath(line);

        lineElement.setAttribute('d', d);
        areaElement.setAttribute('d', areaPath(d));

        if (second && compareElement) compareElement.setAttribute('d', linePath(second));
        plot.style.setProperty('--lg-line-chart-end-y', String((line[SEGMENTS] / HEIGHT) * 100));
        shown.current = { compare: second, line };
      };

      spring.target = 1;
      paint(0);

      const loop = createFrameLoop((dt) => {
        const moving = stepSpring(spring, dt, false);

        paint(spring.value);

        if (!moving) {
          // Hand the element back to the rendered geometry exactly.
          lineElement.setAttribute('d', linePath(toLine));
          areaElement.setAttribute('d', areaPath(linePath(toLine)));

          if (toCompare && compareElement) compareElement.setAttribute('d', linePath(toCompare));
          plot.style.setProperty('--lg-line-chart-end-y', endY);
          shown.current = target;
        }

        return moving;
      });

      morph.current = loop;
      loop.start();
    }, [count, data, live, target]);

    useEffect(() => () => morph.current?.stop(), []);

    // The readout sits beside the crosshair, on whichever side it fits, above the higher point.
    useLayoutEffect(() => {
      const plot = plotRef.current;
      const readout = readoutRef.current;

      if (!active || !plot || !readout || point === undefined) return;

      const width = plot.clientWidth;
      const height = plot.clientHeight;
      const readoutWidth = readout.offsetWidth;
      const readoutHeight = readout.offsetHeight;
      const x = (across(current, count) / 100) * width;
      const right = x + 14 + readoutWidth <= width;

      const ys = [
        offsetOf(point),
        comparePoint === undefined ? offsetOf(point) : offsetOf(comparePoint),
      ];

      let y = (Math.min(...ys) / 100) * height - readoutHeight - 14;

      if (y < -6) y = (Math.max(...ys) / 100) * height + 14;

      readout.style.setProperty(
        '--lg-line-chart-readout-x',
        `${right ? x + 14 : Math.max(0, x - 14 - readoutWidth)}px`,
      );
      readout.style.setProperty(
        '--lg-line-chart-readout-y',
        `${Math.max(-6, Math.min(height - readoutHeight, y))}px`,
      );
      readout.style.setProperty('--lg-line-chart-readout-origin', right ? '0%' : '100%');
    });

    const select = (next: number) => {
      const clamped = clamp(next, 0, last);

      setActive(true);

      if (clamped === current) return;

      if (indexProp === undefined) setInnerIndex(clamped);

      onIndexChange?.(clamped);
    };

    const indexAt = (clientX: number) => {
      const rect = plotRef.current?.getBoundingClientRect();

      if (!rect || rect.width === 0) return current;

      return Math.round(clamp((clientX - rect.left) / rect.width, 0, 1) * last);
    };

    const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
      if (scrubbable) select(indexAt(event.clientX));
    };

    const release = () => {
      if (!rootRef.current?.matches(':focus-visible')) setActive(false);
    };

    // A touch leaves the plot as it lifts, so a tapped or scrubbed readout stays until the chart
    // loses focus. A touch the page takes over to scroll is cancelled and lets it go.
    const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== 'touch') release();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);

      if (event.defaultPrevented || !scrubbable) return;

      const step = stepFor(event.key);

      if (step !== undefined) {
        event.preventDefault();
        select(current + step);
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        select(event.key === 'Home' ? 0 : last);
      } else if (event.key === 'Escape' && active) {
        event.preventDefault();
        setActive(false);
      }
    };

    const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
      onFocus?.(event);

      if (scrubbable && event.currentTarget.matches(':focus-visible')) setActive(true);
    };

    const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
      onBlur?.(event);
      setActive(false);
    };

    const describe = (at: number) => {
      const value = data[at];

      if (value === undefined) return undefined;

      const name = formatIndex ? `${formatIndex(at)}: ` : '';
      const unit = valueLabel ? ` ${valueLabel}` : '';
      const other = showCompare ? keptCompare?.[at] : undefined;
      const previous = other === undefined ? '' : `, ${compareLabel} ${formatValue(other)}`;

      return `${name}${formatValue(value)}${unit}${previous}`;
    };

    const yTicks = spark
      ? []
      : Array.from({ length: Y_INTERVALS + 1 }, (_, step) => {
          const value = top - ((top - bottom) * step) / Y_INTERVALS;

          return { at: offsetOf(value), step, value };
        });

    const tickKey = xTicks?.map((tick) => `${tick.index}:${tick.label}`).join('|') ?? '';

    const accessibility = scrubbable
      ? {
          'aria-label': label,
          'aria-valuemax': count,
          'aria-valuemin': 1,
          'aria-valuenow': current + 1,
          'aria-valuetext': describe(current),
          role: 'slider',
          tabIndex: 0,
        }
      : { 'aria-label': label, role: 'img' };

    return (
      <div
        {...accessibility}
        {...props}
        ref={ref}
        className={clsx('lg-line-chart', className)}
        data-active={scrubbable && active ? '' : undefined}
        data-arrived={arrived ? '' : undefined}
        data-compare={showCompare ? '' : undefined}
        data-draw-in={drawsIn ? '' : undefined}
        data-interactive={scrubbable ? '' : undefined}
        data-live={live ? '' : undefined}
        data-tone={resolvedTone}
        data-variant={variant}
        onBlur={handleBlur}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
      >
        {spark ? null : (
          <div aria-hidden className="lg-line-chart-y">
            {yTicks.map((tick) => (
              <span
                key={tick.step}
                className="lg-line-chart-y-tick"
                // SAFETY: CSSProperties has no custom-property index; this adds one number-valued property.
                style={{ '--lg-line-chart-at': tick.at } as CSSProperties}
              >
                {formatValue(tick.value)}
              </span>
            ))}
          </div>
        )}
        <div
          ref={plotRef}
          className="lg-line-chart-plot"
          onPointerCancel={release}
          onPointerDown={handlePointer}
          onPointerLeave={handlePointerLeave}
          onPointerMove={handlePointer}
          // SAFETY: CSSProperties has no custom-property index; these add number-valued properties.
          style={position as CSSProperties}
        >
          {yTicks.map((tick) => (
            <span
              key={tick.step}
              aria-hidden
              className="lg-line-chart-grid"
              data-baseline={tick.step === Y_INTERVALS ? '' : undefined}
              // SAFETY: CSSProperties has no custom-property index; this adds one number-valued property.
              style={{ '--lg-line-chart-at': tick.at } as CSSProperties}
            />
          ))}
          {spark ? <span aria-hidden className="lg-line-chart-grid" data-baseline="" /> : null}
          {threshold ? (
            <span aria-hidden className="lg-line-chart-threshold">
              {threshold.label ? (
                <span className="lg-line-chart-threshold-label">{threshold.label}</span>
              ) : null}
            </span>
          ) : null}
          <svg
            aria-hidden
            className="lg-line-chart-svg"
            focusable="false"
            preserveAspectRatio="none"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop className="lg-line-chart-wash" offset="0" />
                <stop className="lg-line-chart-wash" offset="1" />
              </linearGradient>
            </defs>
            {compareD ? (
              <path ref={compareRef} className="lg-line-chart-compare" d={compareD} />
            ) : null}
            <g ref={seriesRef}>
              {lineD ? (
                <>
                  <path
                    ref={areaRef}
                    className="lg-line-chart-area"
                    d={areaPath(lineD)}
                    fill={`url(#${gradientId})`}
                  />
                  <path ref={lineRef} className="lg-line-chart-line" d={lineD} />
                </>
              ) : null}
            </g>
          </svg>
          {scrubbable ? (
            <>
              <span aria-hidden className="lg-line-chart-cross" />
              {comparePoint === undefined ? null : (
                <span aria-hidden className="lg-line-chart-dot" data-series="compare" />
              )}
              <span aria-hidden className="lg-line-chart-dot" />
            </>
          ) : null}
          {latest === undefined ? null : (
            <>
              <span aria-hidden className="lg-line-chart-end" />
              {spark ? null : (
                <span aria-hidden className="lg-line-chart-end-label">
                  {formatValue(latest)}
                </span>
              )}
            </>
          )}
          {scrubbable ? (
            <GlassPanel
              ref={readoutRef}
              aria-hidden
              className="lg-tooltip-content lg-line-chart-readout"
              elevation="raised"
              refraction="none"
              variant="card"
            >
              {point === undefined
                ? null
                : (renderReadout?.(current) ?? (
                    <>
                      {formatIndex ? (
                        <p className="lg-line-chart-readout-title">{formatIndex(current)}</p>
                      ) : null}
                      <p className="lg-line-chart-readout-row">
                        <span className="lg-line-chart-key" />
                        <strong>{formatValue(point)}</strong>
                        {valueLabel ? <span>{valueLabel}</span> : null}
                      </p>
                      {comparePoint === undefined ? null : (
                        <p className="lg-line-chart-readout-row" data-series="compare">
                          <span className="lg-line-chart-key" />
                          <strong>{formatValue(comparePoint)}</strong>
                          <span>{compareLabel}</span>
                        </p>
                      )}
                    </>
                  ))}
            </GlassPanel>
          ) : null}
        </div>
        {spark || !xTicks || xTicks.length === 0 ? null : (
          <div key={tickKey} aria-hidden className="lg-line-chart-x">
            {xTicks.map((tick) => (
              <span
                key={`${tick.index}:${tick.label}`}
                className="lg-line-chart-x-tick"
                data-edge={tick.index <= 0 ? 'start' : tick.index >= last ? 'end' : undefined}
                data-minor={tick.minor ? '' : undefined}
                // SAFETY: CSSProperties has no custom-property index; this adds one number-valued property.
                style={{ '--lg-line-chart-at': across(tick.index, count) } as CSSProperties}
              >
                {tick.label}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  },
);

GlassLineChart.displayName = 'GlassLineChart';

/** The same chart with variant="spark": no axes, a head dot, and no scrubbing unless asked. */
export const GlassSparkline = forwardRef<HTMLDivElement, GlassSparklineProps>((props, ref) => (
  <GlassLineChart ref={ref} {...props} variant="spark" />
));

GlassSparkline.displayName = 'GlassSparkline';
