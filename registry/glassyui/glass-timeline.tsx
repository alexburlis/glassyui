'use client';

import clsx from 'clsx';
import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { GlassBadge } from './glass-badge';
import type { GlassBadgeTone } from './glass-badge';
import { useAnnounce } from './lib/announcer';
import { mergeRefs } from './lib/merge-refs';
import './styles/timeline.css';

export type GlassTimelineItem = {
  /** Stable across renders. A feed uses it to tell which entries are new. */
  id: string;
  /** What the date column or the feed shows, such as "Oct 28, 2026" or "09:41". */
  time: ReactNode;
  /** The machine-readable moment for the `time` element, such as "2026-10-28". */
  dateTime?: string;
  /** Colours the dot and the tag. */
  tone?: GlassBadgeTone;
  /** A kind tag before the title, such as New, Improved or Fixed. */
  tag?: ReactNode;
  title: ReactNode;
  /** More about the entry. With details, the entry opens and closes. */
  details?: ReactNode;
  defaultOpen?: boolean;
  /** Added to the entry's list item, for styling one entry. */
  className?: string;
};

export type GlassTimelineVariant = 'changelog' | 'feed';

export type GlassTimelineProps = Omit<HTMLAttributes<HTMLOListElement>, 'children'> & {
  /** Newest first. */
  items: readonly GlassTimelineItem[];
  /**
   * 'changelog' has a date column and a highlighted latest dot; 'feed' is compact, keeps
   * `maxVisible` entries and fades the oldest as it leaves.
   */
  variant?: GlassTimelineVariant;
  /**
   * Feed: entries kept on screen. Once there are more, the oldest one shown fades out. Defaults
   * to 6.
   */
  maxVisible?: number;
  /** Feed: speaks entries that arrive after the first render through the provider's announcer. */
  live?: boolean;
  /** Changelog: the heading level of each title. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
};

function Chevron() {
  return (
    <svg aria-hidden className="lg-timeline-chevron" viewBox="0 0 20 20">
      <path
        d="M5.5 7.75 10 12.25l4.5-4.5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

/**
 * A vertical rail of dated entries with toned dots: a changelog with a date column, kind tags
 * and expandable details, or a compact feed with the newest entry on top.
 */
export const GlassTimeline = forwardRef<HTMLOListElement, GlassTimelineProps>(
  (
    {
      className,
      headingLevel = 3,
      items,
      live = false,
      maxVisible = 6,
      variant = 'changelog',
      ...props
    },
    forwardedRef,
  ) => {
    const listRef = useRef<HTMLOListElement>(null);
    const shownRef = useRef<ReadonlySet<string> | null>(null);
    const ref = useMemo(() => mergeRefs(listRef, forwardedRef), [forwardedRef]);
    const announce = useAnnounce();
    const feed = variant === 'feed';
    const limit = Math.max(1, Math.floor(maxVisible));

    const visible = useMemo(() => (feed ? items.slice(0, limit) : items), [feed, items, limit]);

    // The fade says more lies past the last entry, so a feed that only just fits has none.
    const full = feed && items.length > limit;

    // A badge is glass, and masking its ancestor would break it, so a feed with tags paints
    // the pane colour over its oldest entry instead.
    const fade = full ? (visible.some((item) => item.tag != null) ? 'overlay' : 'mask') : undefined;

    // Entries that were not on screen at the last commit arrive with motion, and a live feed
    // speaks them. Nothing is new on the first commit.
    useLayoutEffect(() => {
      const list = listRef.current;
      const shown = shownRef.current;

      shownRef.current = new Set(visible.map((item) => item.id));

      if (!feed || !list || !shown) return;

      const spoken: string[] = [];

      visible.forEach((item, index) => {
        const entry = list.children.item(index);

        if (shown.has(item.id) || !(entry instanceof HTMLElement)) return;

        entry.setAttribute('data-entering', '');

        const settle = (event: AnimationEvent) => {
          if (event.target !== entry) return;

          entry.removeAttribute('data-entering');
          entry.removeEventListener('animationend', settle);
        };

        entry.addEventListener('animationend', settle);

        const time = entry.querySelector('.lg-timeline-time')?.textContent ?? '';
        const title = entry.querySelector('.lg-timeline-title')?.textContent ?? '';

        spoken.push([time, title].filter(Boolean).join(', '));
      });

      if (live && spoken.length > 0) announce(spoken.join('. '));
    }, [announce, feed, live, visible]);

    const Heading = feed ? 'span' : (`h${headingLevel}` as const);

    return (
      <ol
        {...props}
        ref={ref}
        className={clsx('lg-timeline', className)}
        data-fade={fade}
        data-variant={variant}
      >
        {visible.map((item, index) => {
          const tone = item.tone ?? 'neutral';

          const heading = (
            <>
              {item.tag != null ? (
                <GlassBadge className="lg-timeline-tag" tone={tone}>
                  {item.tag}
                </GlassBadge>
              ) : null}
              <Heading className="lg-timeline-title">{item.title}</Heading>
            </>
          );

          return (
            <li
              key={item.id}
              className={clsx('lg-timeline-entry', item.className)}
              data-latest={index === 0 ? '' : undefined}
              data-tone={tone}
            >
              <time className="lg-timeline-time" dateTime={item.dateTime}>
                {item.time}
              </time>
              <span aria-hidden className="lg-timeline-rail">
                <span className="lg-timeline-dot" />
              </span>
              {item.details != null ? (
                <details className="lg-timeline-body" open={item.defaultOpen}>
                  <summary className="lg-timeline-summary">
                    {heading}
                    <Chevron />
                  </summary>
                  <div className="lg-timeline-details">{item.details}</div>
                </details>
              ) : (
                <div className="lg-timeline-body">
                  <div className="lg-timeline-summary">{heading}</div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    );
  },
);

GlassTimeline.displayName = 'GlassTimeline';
