'use client';

import clsx from 'clsx';
import { forwardRef, useId, useMemo, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import type { GlassBadgeTone } from './badge';
import { mergeRefs } from './internal/merge-refs';
import { useInView } from './internal/use-in-view';
import './styles/progress.css';

export type GlassProgressSize = 'sm' | 'md' | 'lg';

export type GlassProgressVariant = 'bar' | 'ring';

export type GlassProgressStart = 'mount' | 'in-view' | 'change';

export type GlassProgressProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /**
   * Ring only: the centre, such as the value or a countdown. Without it, `showValue` puts the
   * percentage there. Hide centre text that repeats the value with aria-hidden.
   */
  children?: ReactNode;
  /** The fill tone once the value reaches max. Defaults to `tone`. */
  completeTone?: GlassBadgeTone;
  /** Ring only: the diameter in pixels. Defaults to 48, 96 or 136 by size. */
  diameter?: number;
  /** Text above the bar, or under the ring. It also names the progress for assistive technology. */
  label?: ReactNode;
  /** The value that means done. Defaults to 100. */
  max?: number;
  /**
   * Ring only: settles with a small spring on reaching max. Turn it off for a ring that starts
   * full, such as a countdown. Defaults to true.
   */
  settle?: boolean;
  /** Shows the percentage beside the label, or in the ring's centre. */
  showValue?: boolean;
  size?: GlassProgressSize;
  /**
   * 'mount' and 'in-view' fill from empty when the progress mounts or first comes on screen;
   * 'change' animates only later values.
   */
  start?: GlassProgressStart;
  /** Ring only: the stroke width in pixels. Defaults to about a twelfth of the diameter. */
  strokeWidth?: number;
  /** The fill tone. Defaults to the accent blue. */
  tone?: GlassBadgeTone;
  /** How far along. Leave it out, or pass null, when the length is unknown. */
  value?: number | null;
  /** A track with a sliding fill, or a circle that fills clockwise from the top. */
  variant?: GlassProgressVariant;
};

const RING_DIAMETER: Record<GlassProgressSize, number> = { sm: 48, md: 96, lg: 136 };

/**
 * A glass track with a fill that slides to its value, or a ring that fills around its centre.
 * Without a value the bar's fill sweeps along and the ring's arc turns, for work of unknown
 * length.
 */
export const GlassProgress = forwardRef<HTMLDivElement, GlassProgressProps>(
  (
    {
      'aria-hidden': ariaHidden,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      children,
      className,
      completeTone,
      diameter,
      label,
      max = 100,
      settle: settles = true,
      showValue = false,
      size = 'md',
      start = 'change',
      strokeWidth,
      style,
      tone,
      value,
      variant = 'bar',
      ...props
    },
    forwardedRef,
  ) => {
    const labelId = useId();
    const { ref: viewRef, arrived } = useInView<HTMLDivElement>();

    const ref = useMemo(
      () => (start === 'in-view' ? mergeRefs(forwardedRef, viewRef) : forwardedRef),
      [forwardedRef, start, viewRef],
    );

    const known = value !== null && value !== undefined && Number.isFinite(value);
    const clamped = known ? Math.min(Math.max(value, 0), max) : 0;
    const percent = known && max > 0 ? (clamped / max) * 100 : 0;
    const state = !known ? 'indeterminate' : percent >= 100 ? 'complete' : 'loading';
    // A ring that arrives full settles only as it draws in; one that fills later settles then.
    const [fellShort, setFellShort] = useState(state !== 'complete');

    if (!fellShort && state !== 'complete') setFellShort(true);

    const progressbar = {
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy ?? (label ? labelId : undefined),
      'aria-valuemax': max,
      'aria-valuemin': 0,
      'aria-valuenow': known ? clamped : undefined,
      role: 'progressbar',
    };

    const shared = {
      className: clsx('lg-progress', className),
      'data-arrived': start === 'in-view' && arrived ? '' : undefined,
      'data-size': size,
      'data-start': start === 'change' ? undefined : start,
      'data-state': state,
      'data-tone': state === 'complete' ? (completeTone ?? tone) : tone,
      'data-variant': variant,
    };

    if (variant === 'bar') {
      return (
        <div {...props} {...shared} aria-hidden={ariaHidden} ref={ref} style={style}>
          {label || (showValue && known) ? (
            <div className="lg-progress-header">
              <span id={labelId}>{label}</span>
              {showValue && known ? (
                <span className="lg-progress-value">{Math.round(percent)}%</span>
              ) : null}
            </div>
          ) : null}
          <div {...progressbar} className="lg-progress-track">
            <div
              className="lg-progress-fill"
              // SAFETY: CSSProperties has no custom-property index; this adds one number-valued property.
              style={{ '--lg-progress': percent } as CSSProperties}
            />
          </div>
        </div>
      );
    }

    const ringSize = diameter ?? RING_DIAMETER[size];
    const stroke = strokeWidth ?? Math.max(3, Math.round(ringSize / 11));
    const radius = Math.max(0, (ringSize - stroke) / 2);
    let settle: 'arrival' | 'change' | undefined;

    if (state === 'complete' && settles) {
      if (fellShort) settle = 'change';
      else if (start !== 'change') settle = 'arrival';
    }

    const centre =
      children ??
      (showValue && known ? (
        <span aria-hidden className="lg-progress-ring-value">
          {Math.round(percent)}
          <small>%</small>
        </span>
      ) : null);

    return (
      <div
        {...props}
        {...shared}
        ref={ref}
        data-settle={settle}
        // SAFETY: CSSProperties has no custom-property index; this adds one string-valued property.
        style={{ ...style, '--lg-progress-diameter': `${ringSize}px` } as CSSProperties}
      >
        {/* The centre sits beside the progressbar, not inside it, so a timer in the centre can
            speak for itself while aria-hidden quiets the ring. */}
        <div {...progressbar} aria-hidden={ariaHidden} className="lg-progress-ring">
          <svg
            aria-hidden
            className="lg-progress-ring-svg"
            focusable="false"
            height={ringSize}
            viewBox={`0 0 ${ringSize} ${ringSize}`}
            width={ringSize}
          >
            <circle
              className="lg-progress-ring-track"
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              strokeWidth={stroke}
            />
            <circle
              className="lg-progress-ring-fill"
              cx={ringSize / 2}
              cy={ringSize / 2}
              pathLength={100}
              r={radius}
              strokeWidth={stroke}
              visibility={state === 'loading' && percent === 0 ? 'hidden' : undefined}
              // SAFETY: CSSProperties has no custom-property index; this adds one number-valued property.
              style={{ '--lg-progress': percent } as CSSProperties}
            />
          </svg>
        </div>
        {centre !== null ? <div className="lg-progress-ring-centre">{centre}</div> : null}
        {label ? (
          <span className="lg-progress-ring-label" id={labelId}>
            {label}
          </span>
        ) : null}
      </div>
    );
  },
);

GlassProgress.displayName = 'GlassProgress';
