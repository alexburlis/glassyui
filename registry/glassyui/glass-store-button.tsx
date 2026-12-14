'use client';

import clsx from 'clsx';
import { forwardRef, useCallback, useSyncExternalStore } from 'react';
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { GlassButton } from './glass-button';
import type { ButtonProps, ButtonVariant } from './glass-button';
import './styles/store-button.css';

// Keep the Radix slot when a consumer CLI rewrites JSX attributes for another style.
const radixSlotProps = { asChild: true };

export type GlassStorePlatform = 'ios' | 'android';

/** The visitor's device: a phone of either platform, a computer, or not known yet (the server). */
export type GlassVisitorPlatform = GlassStorePlatform | 'desktop' | 'unknown';

/** It renders a link, so it takes anchor attributes, not ButtonProps' button attributes. */
export type GlassStoreButtonProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> &
  Pick<ButtonProps, 'lens' | 'size'> & {
    platform: GlassStorePlatform;
    href: string;
    /** The small first line. Defaults to "Download for" or "Get it on". */
    eyebrow?: string;
    /** The large second line. Defaults to "iPhone" or "Android". */
    label?: string;
    /** Replaces the phone glyph, such as an SVG of your own. It is decorative and keeps the glyph's size. */
    glyph?: ReactNode;
    /** As on GlassButton. 'auto' is 'prominent' on the visitor's own platform and 'primary' elsewhere. */
    variant?: ButtonVariant | 'auto';
    /** On a computer, called in place of opening the store, for example to show a QRCode. */
    onDesktop?: (platform: GlassStorePlatform) => void;
  };

const DEFAULTS: Record<GlassStorePlatform, { eyebrow: string; label: string }> = {
  ios: { eyebrow: 'Download for', label: 'iPhone' },
  android: { eyebrow: 'Get it on', label: 'Android' },
};

let visitorPlatform: GlassVisitorPlatform | undefined;

// The device never changes during a visit, so it is read once and nothing subscribes.
const subscribe = () => () => {};

const readPlatform = (): GlassVisitorPlatform => {
  if (visitorPlatform) return visitorPlatform;

  const agent = navigator.userAgent;

  // iPadOS asks for the desktop site and reports itself as a Mac; touch gives it away.
  if (/Android/i.test(agent)) visitorPlatform = 'android';
  else if (
    /iPhone|iPad|iPod/i.test(agent) ||
    (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)
  )
    visitorPlatform = 'ios';
  else visitorPlatform = 'desktop';

  return visitorPlatform;
};

const readServerPlatform = (): GlassVisitorPlatform => 'unknown';

/**
 * The visitor's platform, for choosing which store leads or whether to hand off to a QR code.
 * It is 'unknown' on the server and while the page hydrates, so both render the same markup.
 */
export function useVisitorPlatform(): GlassVisitorPlatform {
  return useSyncExternalStore(subscribe, readPlatform, readServerPlatform);
}

function StoreGlyph({ platform }: { platform: GlassStorePlatform }) {
  return (
    <svg
      aria-hidden
      className="lg-store-button-glyph"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      {platform === 'ios' ? (
        <>
          <rect height="18.8" rx="3.2" width="11.4" x="6.3" y="2.6" />
          <path d="M10.4 5.4h3.2" />
        </>
      ) : (
        <>
          <rect height="18.8" rx="2.2" width="11.4" x="6.3" y="2.6" />
          <circle cx="12" cy="5.5" fill="currentColor" r="0.95" stroke="none" />
          <path d="M10 18.6h4" />
        </>
      )}
    </svg>
  );
}

/**
 * A two-line app download link on the glass slab, with an original phone glyph and no store
 * artwork. With `variant="auto"` the visitor's own platform is the prominent one; detection
 * never hides a platform. On a computer, `onDesktop` can hand off to a QR code instead of
 * opening the store.
 */
export const GlassStoreButton = forwardRef<HTMLAnchorElement, GlassStoreButtonProps>(
  (
    {
      className,
      eyebrow,
      glyph,
      label,
      lens,
      onClick,
      onDesktop,
      platform,
      size = 'lg',
      variant = 'auto',
      ...rest
    },
    forwardedRef,
  ) => {
    const visitor = useVisitorPlatform();
    const lead = visitor === platform;
    const resolved: ButtonVariant = variant === 'auto' ? (lead ? 'prominent' : 'primary') : variant;

    const handleClick = useCallback(
      (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);

        // A modified click opens the store page in a new tab or window, as a link should.
        const plain =
          event.button === 0 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey;

        if (event.defaultPrevented || !onDesktop || !plain || readPlatform() !== 'desktop') return;

        event.preventDefault();
        onDesktop(platform);
      },
      [onClick, onDesktop, platform],
    );

    return (
      <GlassButton {...radixSlotProps} lens={lens} size={size} variant={resolved}>
        <a
          ref={forwardedRef}
          className={clsx('lg-store-button', className)}
          data-lead={lead ? '' : undefined}
          data-platform={platform}
          onClick={handleClick}
          {...rest}
        >
          {glyph === undefined ? (
            <StoreGlyph platform={platform} />
          ) : (
            <span aria-hidden className="lg-store-button-glyph" data-custom="">
              {glyph}
            </span>
          )}
          <span className="lg-store-button-text">
            <span className="lg-store-button-eyebrow">{eyebrow ?? DEFAULTS[platform].eyebrow}</span>{' '}
            <span className="lg-store-button-label">{label ?? DEFAULTS[platform].label}</span>
          </span>
        </a>
      </GlassButton>
    );
  },
);

GlassStoreButton.displayName = 'GlassStoreButton';
