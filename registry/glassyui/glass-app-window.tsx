import clsx from 'clsx';
import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { GlassPanel } from './glass-panel';
import './styles/app-window.css';

export type GlassAppWindowVariant = 'app' | 'browser';

export type GlassAppWindowBody = 'opaque' | 'tinted' | 'glass';

export type GlassAppWindowProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** 'app' has window lights and a centred title; 'browser' has an address capsule. */
  variant?: GlassAppWindowVariant;
  /** App: the centred title. */
  title?: ReactNode;
  /** Browser: the address, shown as text with a lock. */
  url?: string;
  /** Browser: back and forward glyphs. */
  navigation?: boolean;
  /** The three neutral window lights at the start of the bar. On by default. */
  lights?: boolean;
  /** Content at the start of the bar, after the lights. */
  leading?: ReactNode;
  /** Avatars, a segmented control or a menu at the end of the bar. */
  trailing?: ReactNode;
  /** A column beside the body that sits on the glass. */
  sidebar?: ReactNode;
  /** 'opaque' gives the body a solid viewport, 'tinted' a legibility tint, 'glass' none. */
  body?: GlassAppWindowBody;
  /** Chromium edge lens. On by default. */
  lens?: boolean;
  /** Names the window as a figure. Pass role="region" as well when the content inside is live. */
  label?: string;
};

/**
 * A glass desktop window around real product UI: an app title bar or a browser bar, an
 * optional sidebar and a body that is opaque, tinted or plain glass.
 */
export const GlassAppWindow = forwardRef<HTMLDivElement, GlassAppWindowProps>(
  (
    {
      body = 'opaque',
      children,
      className,
      label,
      leading,
      lens = true,
      lights = true,
      navigation = true,
      role,
      sidebar,
      title,
      trailing,
      url,
      variant = 'app',
      ...props
    },
    forwardedRef,
  ) => (
    <GlassPanel
      {...props}
      ref={forwardedRef}
      aria-label={label ?? props['aria-label']}
      className={clsx('lg-app-window', className)}
      data-body={body}
      data-variant={variant}
      lens={lens}
      role={role ?? (label ? 'figure' : undefined)}
      variant="panel"
    >
      <div className="lg-app-window-bar">
        <div className="lg-app-window-start">
          {lights ? (
            <span aria-hidden className="lg-app-window-lights">
              <span />
              <span />
              <span />
            </span>
          ) : null}
          {variant === 'browser' && navigation ? (
            <span aria-hidden className="lg-app-window-navigation">
              <svg viewBox="0 0 20 20">
                <path d="M12.2 4.8 7 10l5.2 5.2" />
              </svg>
              <svg viewBox="0 0 20 20">
                <path d="M7.8 4.8 13 10l-5.2 5.2" />
              </svg>
            </span>
          ) : null}
          {leading}
        </div>
        {variant === 'browser' ? (
          url ? (
            <span className="lg-app-window-address">
              <svg aria-hidden viewBox="0 0 20 20">
                <rect height="7.6" rx="1.8" width="10.4" x="4.8" y="8.6" />
                <path d="M7.3 8.6V6.7a2.7 2.7 0 0 1 5.4 0v1.9" />
              </svg>
              <span className="lg-app-window-url">{url}</span>
            </span>
          ) : (
            <span />
          )
        ) : (
          <div className="lg-app-window-title">{title}</div>
        )}
        <div className="lg-app-window-end">{trailing}</div>
      </div>
      <div className="lg-app-window-main">
        {sidebar ? <div className="lg-app-window-sidebar">{sidebar}</div> : null}
        <div className="lg-app-window-body">{children}</div>
      </div>
    </GlassPanel>
  ),
);

GlassAppWindow.displayName = 'GlassAppWindow';
