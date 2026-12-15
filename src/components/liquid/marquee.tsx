'use client';

import clsx from 'clsx';
import {
  Children,
  forwardRef,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  CSSProperties,
  FocusEvent as ReactFocusEvent,
  HTMLAttributes,
  ReactNode,
} from 'react';
import { GlassButton } from './button';
import { createFrameLoop, motionReduced } from '../../../registry/glassyui/lib/liquid-motion';
import { mergeRefs } from './internal/merge-refs';
import { useInView } from './internal/use-in-view';
import './styles/marquee.css';

export type GlassMarqueeDirection = 'horizontal' | 'vertical';

export type GlassMarqueeFade = 'mask' | 'overlay' | 'none';

/** Columns at the root's own width: `sm` from 640px, `md` from 768px, `lg` from 1024px. */
export type GlassMarqueeColumns = number | { base: number; sm?: number; md?: number; lg?: number };

export type GlassMarqueeProps = HTMLAttributes<HTMLDivElement> & {
  /** Names the region: "Customers" or "Creator testimonials". */
  label: string;
  direction?: GlassMarqueeDirection;
  /** Pixels a second. A vertical wall can take one speed per column. */
  speed?: number | number[];
  /** Pixels between items, and between columns of a wall. */
  gap?: number;
  /** Vertical only: columns per breakpoint, laid out as masonry. */
  columns?: GlassMarqueeColumns;
  /** Vertical only: the height of the moving window, as a CSS length. */
  height?: string;
  pauseOnHover?: boolean;
  pauseOnFocus?: boolean;
  /** A visible Pause toggle above the strip. */
  pauseControl?: boolean;
  /** Holds the strip still, for a pause button of your own. */
  paused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** 'mask' for plain content such as logos; 'overlay' paints the page colour over glass cards. */
  fade?: GlassMarqueeFade;
  /** Below this width, in pixels, items stand still as a grid. */
  staticBelow?: number;
  /** A still wall taller than its space: a collapsed height and a button that shows the rest. */
  collapsed?: { height: number; expandLabel: string; collapseLabel?: string };
};

type Layout =
  | { phase: 'pending' }
  | { phase: 'static' }
  | { phase: 'live'; columns: number; copies: number };

type Motion = {
  columns: number;
  factor: number;
  moving: boolean;
  offsets: number[];
  periods: number[];
  signs: number[];
  wake: () => void;
};

const DEFAULT_SPEED: Record<GlassMarqueeDirection, number | number[]> = {
  horizontal: 26,
  vertical: [15, 20, 17],
};

const DEFAULT_GAP: Record<GlassMarqueeDirection, number> = { horizontal: 88, vertical: 20 };

const DEFAULT_STATIC_BELOW: Record<GlassMarqueeDirection, number> = {
  horizontal: 720,
  vertical: 0,
};

const DEFAULT_COLUMNS: GlassMarqueeColumns = { base: 1, sm: 2, lg: 3 };

// Where each column starts in its loop, as a share of the loop, so neighbours never line up.
const COLUMN_PHASES = [0.08, 0.46, 0.27];

// The strip eases to a stop, or back to speed, in about 220 ms.
const EASE_SECONDS = 0.075;

function columnStyle(columns: GlassMarqueeColumns) {
  const breakpoints = columns instanceof Object ? columns : { base: columns };

  return Object.fromEntries(
    Object.entries(breakpoints)
      .filter(([, count]) => count !== undefined)
      .map(([key, count]) => [`--lg-marquee-columns-${key}`, String(count)]),
  );
}

// Splits the items into runs, so each column reads in the list's own order.
function chunk<T>(list: T[], count: number) {
  return Array.from({ length: count }, (_, column) =>
    list.slice(
      Math.floor((column * list.length) / count),
      Math.floor(((column + 1) * list.length) / count),
    ),
  );
}

function speedFor(speed: number | number[], index: number) {
  return Array.isArray(speed) ? (speed[index % speed.length] ?? 0) : speed;
}

// Writes a track's offset to its transform; the only thing the frame loop changes.
function place(track: HTMLElement, motion: Motion, index: number, vertical: boolean) {
  const shift = ((motion.signs[index] ?? -1) * (motion.offsets[index] ?? 0)).toFixed(2);

  track.style.transform = vertical
    ? `translate3d(0, ${shift}px, 0)`
    : `translate3d(${shift}px, 0, 0)`;
}

function PauseIcon() {
  return (
    <svg aria-hidden className="lg-marquee-icon" viewBox="0 0 16 16">
      <rect height="10" rx="1" width="3" x="4" y="3" />
      <rect height="10" rx="1" width="3" x="9" y="3" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg aria-hidden className="lg-marquee-icon lg-marquee-chevron" viewBox="0 0 16 16">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

/**
 * The page's one ambient loop: a strip of logos or a wall of cards in columns that drift at
 * their own speeds. It eases to a stop on hover and focus, pauses off screen and in hidden tabs,
 * and stands still under reduced motion and below `staticBelow`.
 */
export const GlassMarquee = forwardRef<HTMLDivElement, GlassMarqueeProps>(
  (
    {
      children,
      className,
      collapsed,
      columns = DEFAULT_COLUMNS,
      direction = 'horizontal',
      fade,
      gap,
      height,
      label,
      onPausedChange,
      pauseControl = false,
      pauseOnFocus = true,
      pauseOnHover = true,
      paused,
      speed,
      staticBelow,
      style,
      ...props
    },
    forwardedRef,
  ) => {
    const vertical = direction === 'vertical';
    const fadeMode = fade ?? (vertical ? 'overlay' : 'mask');
    const stillBelow = staticBelow ?? DEFAULT_STATIC_BELOW[direction];
    const pixelsPerSecond = speed ?? DEFAULT_SPEED[direction];
    const items = Children.toArray(children);
    const itemCount = items.length;

    const viewportId = useId();
    const rootRef = useRef<HTMLDivElement | null>(null);
    const viewportRef = useRef<HTMLDivElement | null>(null);
    const listRef = useRef<HTMLDivElement | null>(null);
    const moreRef = useRef<HTMLDivElement | null>(null);
    const tracksRef = useRef<Array<HTMLDivElement | null>>([]);
    // The top of the expand button's row when it was pressed to show fewer.
    const foldedFrom = useRef<number | null>(null);

    const motionRef = useRef<Motion>({
      columns: 0,
      factor: 0,
      moving: false,
      offsets: [],
      periods: [],
      signs: [],
      wake: () => {},
    });

    const speedRef = useRef(pixelsPerSecond);

    const [layout, setLayout] = useState<Layout>({ phase: 'pending' });
    const [hover, setHover] = useState(false);
    const [focus, setFocus] = useState(false);
    const [ownPaused, setOwnPaused] = useState(false);
    const [open, setOpen] = useState(false);
    const [overflows, setOverflows] = useState(true);
    const { inView, ref: inViewRef } = useInView<HTMLDivElement>({ rootMargin: '80px 0px' });

    const ref = useMemo(
      () => mergeRefs(rootRef, inViewRef, forwardedRef),
      [forwardedRef, inViewRef],
    );

    const live = layout.phase === 'live';
    // Until the script decides, a wall is drawn as it will stand: moving or still, by the
    // visitor's motion preference in marquee.css, so the page below it holds its place.
    const pending = vertical && layout.phase === 'pending';
    const userPaused = paused ?? ownPaused;
    const held = (pauseOnHover && hover) || (pauseOnFocus && focus);
    const moving = live && inView && !userPaused && !held;
    const collapsedHeight = collapsed?.height;
    const collapsible = vertical && collapsedHeight !== undefined && !live;
    const clipped = collapsible && !open && overflows;

    useEffect(() => {
      speedRef.current = pixelsPerSecond;
    }, [pixelsPerSecond]);

    // Chooses between the still grid and the moving strip, and how many columns a wall has.
    useLayoutEffect(() => {
      const root = rootRef.current;
      const viewport = viewportRef.current;

      if (!root || !viewport) return;

      const decide = () => {
        if (itemCount === 0 || motionReduced() || root.clientWidth < stillBelow) {
          setLayout((previous) => (previous.phase === 'static' ? previous : { phase: 'static' }));

          return;
        }

        const fromStyle = Number.parseInt(
          getComputedStyle(viewport).getPropertyValue('--lg-marquee-n'),
          10,
        );

        const count = vertical ? Math.min(Math.max(fromStyle || 1, 1), itemCount) : 1;

        setLayout((previous) =>
          previous.phase === 'live' && previous.columns === count
            ? previous
            : { phase: 'live', columns: count, copies: 1 },
        );
      };

      decide();

      const resize = new ResizeObserver(decide);
      const preference = new MutationObserver(decide);
      const query = window.matchMedia('(prefers-reduced-motion: reduce)');

      resize.observe(root);
      preference.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-lg-reduce-motion'],
      });
      query.addEventListener('change', decide);

      return () => {
        resize.disconnect();
        preference.disconnect();
        query.removeEventListener('change', decide);
      };
    }, [itemCount, stillBelow, vertical]);

    // Measures each loop and adds copies until a track covers the window at every offset.
    useLayoutEffect(() => {
      const viewport = viewportRef.current;

      if (layout.phase !== 'live' || !viewport) return;

      const motion = motionRef.current;
      const tracks = tracksRef.current.slice(0, layout.columns);

      if (motion.columns !== layout.columns) {
        motion.columns = layout.columns;
        motion.offsets = [];
      }

      const measure = () => {
        const extent = vertical ? viewport.clientHeight : viewport.clientWidth;
        let copies = 1;

        tracks.forEach((track, index) => {
          const real = track?.children[0];
          const copy = track?.children[1];

          if (!track || !(real instanceof HTMLElement) || !(copy instanceof HTMLElement)) return;

          const period = vertical
            ? copy.offsetTop - real.offsetTop
            : Math.abs(copy.offsetLeft - real.offsetLeft);

          // A right-to-left strip lays its copies out to the left, so it moves the other way.
          const sign = vertical || copy.offsetLeft > real.offsetLeft ? -1 : 1;

          if (period <= 0) return;

          copies = Math.max(copies, Math.ceil(extent / period));
          motion.periods[index] = period;
          motion.signs[index] = sign;

          const offset = motion.offsets[index];

          motion.offsets[index] =
            offset === undefined
              ? (vertical ? (COLUMN_PHASES[index % COLUMN_PHASES.length] ?? 0) : 0) * period
              : offset % period;
          place(track, motion, index, vertical);
        });

        setLayout((previous) =>
          previous.phase === 'live' && previous.copies !== copies
            ? { ...previous, copies }
            : previous,
        );
      };

      measure();

      const resize = new ResizeObserver(measure);

      resize.observe(viewport);
      tracks.forEach((track) => {
        if (track?.firstElementChild) resize.observe(track.firstElementChild);
      });

      return () => resize.disconnect();
    }, [layout, vertical]);

    // One frame loop drives every track while the strip is live.
    useEffect(() => {
      if (!live) return;

      const motion = motionRef.current;

      const loop = createFrameLoop((dt) => {
        const target = motion.moving && !document.hidden ? 1 : 0;

        motion.factor += (target - motion.factor) * (1 - Math.exp(-dt / EASE_SECONDS));

        if (target === 0 && motion.factor < 0.003) {
          motion.factor = 0;

          return false;
        }

        tracksRef.current.slice(0, motion.columns).forEach((track, index) => {
          const period = motion.periods[index];

          if (!track || !period) return;

          motion.offsets[index] =
            ((motion.offsets[index] ?? 0) +
              speedFor(speedRef.current, index) * motion.factor * dt) %
            period;
          place(track, motion, index, vertical);
        });

        return true;
      });

      motion.wake = loop.start;
      loop.start();
      document.addEventListener('visibilitychange', loop.start);

      return () => {
        loop.stop();
        motion.wake = () => {};

        document.removeEventListener('visibilitychange', loop.start);
      };
    }, [live, vertical]);

    useEffect(() => {
      const motion = motionRef.current;

      motion.moving = moving;
      motion.wake();
    }, [moving]);

    // A still wall only offers to expand when it is taller than its collapsed height.
    useLayoutEffect(() => {
      const list = listRef.current;

      if (!collapsible || !list || collapsedHeight === undefined) return;

      const measure = () => setOverflows(list.scrollHeight > collapsedHeight + 1);
      const resize = new ResizeObserver(measure);

      measure();
      resize.observe(list);

      return () => resize.disconnect();
    }, [collapsedHeight, collapsible]);

    // Showing fewer pulls the button up past the top of the window, so the page follows it and
    // the button stays where it was pressed.
    useLayoutEffect(() => {
      const top = foldedFrom.current;
      const more = moreRef.current;

      foldedFrom.current = null;

      if (top === null || !more) return;

      window.scrollBy({ top: more.getBoundingClientRect().top - top, behavior: 'instant' });
    }, [open]);

    // Moves a focused item that has drifted out of the window back into its middle.
    const reveal = (event: ReactFocusEvent<HTMLDivElement>) => {
      const viewport = viewportRef.current;
      const target = event.target instanceof Element ? event.target : null;
      const item = target?.closest<HTMLElement>('.lg-marquee-item') ?? null;
      const index = tracksRef.current.findIndex((track) => track?.contains(item));
      const track = tracksRef.current[index];
      const motion = motionRef.current;
      const period = motion.periods[index];

      if (!live || !viewport || !item || !track || !period) return;

      const sign = motion.signs[index] ?? -1;
      const start = (rect: DOMRect) => (vertical ? rect.top : sign < 0 ? rect.left : -rect.right);
      const itemRect = item.getBoundingClientRect();
      const size = vertical ? itemRect.height : itemRect.width;
      const extent = vertical ? viewport.clientHeight : viewport.clientWidth;
      const shown = start(itemRect) - start(viewport.getBoundingClientRect());

      if (shown >= 0 && shown + size <= extent) return;

      const offset = Math.min(
        Math.max(0, start(itemRect) - start(track.getBoundingClientRect()) - (extent - size) / 2),
        period - 0.01,
      );

      motion.offsets[index] = offset;
      place(track, motion, index, vertical);
    };

    const togglePaused = () => {
      const next = !userPaused;

      if (paused === undefined) setOwnPaused(next);
      onPausedChange?.(next);
    };

    const realItems = (list: ReactNode[]) =>
      list.map((child, index) => (
        <div
          key={isValidElement(child) ? (child.key ?? index) : index}
          className="lg-marquee-item"
          role="listitem"
        >
          {child}
        </div>
      ));

    const copiedGroups = (list: ReactNode[], copies: number) =>
      Array.from({ length: copies }, (_, copy) => (
        <div key={copy} aria-hidden className="lg-marquee-group" inert>
          {list.map((child, index) => (
            <div
              key={isValidElement(child) ? (child.key ?? index) : index}
              className="lg-marquee-item"
            >
              {child}
            </div>
          ))}
        </div>
      ));

    // A strip has one column. Copies follow the real run inside the same moving track.
    const columnsOf = (count: number, copies: number) =>
      chunk(items, count).map((run, index) => (
        <div key={index} className="lg-marquee-column" role="none">
          <div
            ref={(node) => {
              tracksRef.current[index] = node;
            }}
            className="lg-marquee-track"
            role="none"
          >
            <div className="lg-marquee-group" role="none">
              {realItems(run)}
            </div>
            {copiedGroups(run, copies)}
          </div>
        </div>
      ));

    const state = live ? (userPaused || held ? 'paused' : 'running') : 'static';

    return (
      <div
        {...props}
        ref={ref}
        className={clsx('lg-marquee', className)}
        data-collapsed={clipped ? 'true' : undefined}
        data-direction={direction}
        data-fade={fadeMode}
        data-pending={pending ? '' : undefined}
        data-state={state}
        style={
          // SAFETY: CSSProperties has no custom-property index; these add string-valued properties.
          {
            ...(vertical ? columnStyle(columns) : null),
            '--lg-marquee-gap': `${gap ?? DEFAULT_GAP[direction]}px`,
            '--lg-marquee-height': height,
            '--lg-marquee-collapsed-height': collapsed ? `${collapsed.height}px` : undefined,
            ...style,
          } as CSSProperties
        }
      >
        {pauseControl && (live || pending) ? (
          <div className="lg-marquee-controls">
            <GlassButton
              aria-controls={viewportId}
              aria-pressed={userPaused}
              className="lg-marquee-toggle"
              onClick={togglePaused}
              size="sm"
              variant={userPaused ? 'prominent' : 'primary'}
            >
              <PauseIcon />
              Pause
            </GlassButton>
          </div>
        ) : null}
        <div className="lg-marquee-frame">
          <div
            ref={viewportRef}
            aria-label={label}
            className="lg-marquee-viewport"
            id={viewportId}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false);
            }}
            onFocus={(event) => {
              setFocus(true);
              reveal(event);
            }}
            onPointerEnter={() => setHover(true)}
            onPointerLeave={() => setHover(false)}
            role="region"
            tabIndex={live && pauseOnFocus ? 0 : undefined}
          >
            <div ref={listRef} className="lg-marquee-list" role="list">
              {layout.phase === 'live' ? (
                columnsOf(layout.columns, layout.copies)
              ) : (
                <div className="lg-marquee-group" role="none">
                  {realItems(items)}
                </div>
              )}
            </div>
          </div>
          {fadeMode === 'overlay' ? (
            <>
              <div aria-hidden className="lg-marquee-fade" data-edge={vertical ? 'top' : 'left'} />
              <div
                aria-hidden
                className="lg-marquee-fade"
                data-edge={vertical ? 'bottom' : 'right'}
              />
            </>
          ) : null}
        </div>
        {collapsible && collapsed && overflows ? (
          <div ref={moreRef} className="lg-marquee-more">
            <GlassButton
              aria-controls={viewportId}
              aria-expanded={open}
              onClick={() => {
                if (open) foldedFrom.current = moreRef.current?.getBoundingClientRect().top ?? null;

                setOpen(!open);
              }}
            >
              {open ? (collapsed.collapseLabel ?? 'Show fewer') : collapsed.expandLabel}
              <ChevronIcon />
            </GlassButton>
          </div>
        ) : null}
      </div>
    );
  },
);

GlassMarquee.displayName = 'GlassMarquee';
