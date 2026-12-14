import clsx from 'clsx';
import { forwardRef, isValidElement } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { GlassAvatar } from './glass-avatar';
import type { GlassAvatarSize } from './glass-avatar';
import { GlassBadge } from './glass-badge';
import { GlassPanel } from './glass-panel';
import './styles/quote.css';

export type GlassQuoteVariant = 'card' | 'pull';

export type GlassQuoteSize = 'sm' | 'md' | 'lg';

export type GlassQuoteAuthor = {
  name: string;
  role?: ReactNode;
  /** A photo. Without one, the name gives coloured initials. */
  avatar?: string;
};

export type GlassQuoteProps = HTMLAttributes<HTMLElement> & {
  variant?: GlassQuoteVariant;
  size?: GlassQuoteSize;
  /** Who said it. A pull quote set inside an article can leave it out. */
  author?: GlassQuoteAuthor;
  /** A figure that makes the quote read as evidence, such as "$41.2k" and "first cohort". */
  metric?: { value: ReactNode; label: ReactNode };
  /** Chromium edge lens on a card. Give it to a single hero quote; cards in a wall go without. */
  lens?: boolean;
  /** The words: a string, or paragraphs. */
  children: ReactNode;
};

const AVATAR_SIZE: Record<GlassQuoteSize, GlassAvatarSize> = { sm: 'sm', md: 'md', lg: 'md' };

/**
 * A testimonial or quotation with its attribution. `card` is a glass card with an avatar, name,
 * role and an optional metric; `pull` is display type on the page with a hanging mark.
 */
export const GlassQuote = forwardRef<HTMLElement, GlassQuoteProps>(
  (
    { author, children, className, lens = false, metric, size = 'md', variant = 'card', ...props },
    forwardedRef,
  ) => {
    const words = (
      <blockquote className="lg-quote-text">
        {isValidElement(children) || Array.isArray(children) ? children : <p>{children}</p>}
      </blockquote>
    );

    // The caption names the person, so the avatar is decoration.
    const caption = author ? (
      <figcaption className="lg-quote-author">
        <GlassAvatar
          alt=""
          aria-hidden
          className="lg-quote-avatar"
          name={author.name}
          size={AVATAR_SIZE[size]}
          src={author.avatar}
        />
        <span className="lg-quote-who">
          <span className="lg-quote-name">{author.name}</span>
          {author.role ? <span className="lg-quote-role">{author.role}</span> : null}
        </span>
      </figcaption>
    ) : null;

    const evidence = metric ? (
      <p className="lg-quote-metric-row">
        <GlassBadge className="lg-quote-metric">
          <span className="lg-quote-metric-value">{metric.value}</span>
          {metric.label}
        </GlassBadge>
      </p>
    ) : null;

    return (
      <figure
        {...props}
        ref={forwardedRef}
        className={clsx('lg-quote', className)}
        data-size={size}
        data-variant={variant}
      >
        {variant === 'card' ? (
          <>
            {caption}
            {words}
            {evidence}
            {/* Last, so the caption stays the figure's first child; CSS lays it under the rest. */}
            <GlassPanel aria-hidden className="lg-quote-glass" lens={lens} variant="card" />
          </>
        ) : (
          <>
            {words}
            {evidence}
            {caption}
          </>
        )}
      </figure>
    );
  },
);

GlassQuote.displayName = 'GlassQuote';
