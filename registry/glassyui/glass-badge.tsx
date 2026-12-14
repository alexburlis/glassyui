'use client';

import './styles/liquid.css';

import { Slot, Slottable } from '@radix-ui/react-slot';
import clsx from 'clsx';
import { cloneElement, forwardRef, isValidElement, use, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import './styles/badge.css';

export type GlassBadgeTone = 'neutral' | 'blue' | 'green' | 'orange' | 'red' | 'purple';

/** `true` draws a plain dot; 'halo' rings it softly; 'pulse' also pings once when the tone changes. */
export type GlassBadgeDot = boolean | 'halo' | 'pulse';

export type GlassBadgeProps = HTMLAttributes<HTMLSpanElement> & {
  /** Renders its one child, such as a link, with the badge's material. */
  asChild?: boolean;
  /** Leading status dot in the tone colour. */
  dot?: GlassBadgeDot;
  /** Colours the dot alone, such as a green dot on a neutral badge. Defaults to the tone. */
  dotTone?: GlassBadgeTone;
  /** Replaces the label on screens up to 560 px wide; the full label stays the accessible name. */
  shortLabel?: ReactNode;
  tone?: GlassBadgeTone;
};

const REACT_LAZY = Symbol.for('react.lazy');

// A server component's element can reach a client component as a lazy reference, which React 19
// does in development. Slot unwraps one before slotting it, so the label wrapper has to as well.
function isLazyNode(node: unknown): node is { _payload: Promise<ReactNode> } {
  return (
    node instanceof Object &&
    '$$typeof' in node &&
    node.$$typeof === REACT_LAZY &&
    '_payload' in node &&
    node._payload instanceof Promise
  );
}

// A slotted child's content moves into the label, so the short label can stand in for it.
function withLabel(children: ReactNode) {
  if (!isValidElement<{ children?: ReactNode }>(children)) return children;

  return cloneElement(
    children,
    undefined,
    <span className="lg-badge-label">{children.props.children}</span>,
  );
}

// Counts tone changes after the first render, so a pulse pings on a change and never on arrival.
function useToneChanges(tone: GlassBadgeTone) {
  const [seen, setSeen] = useState({ changes: 0, tone });

  if (seen.tone === tone) return seen.changes;

  setSeen({ changes: seen.changes + 1, tone });

  return seen.changes + 1;
}

export const GlassBadge = forwardRef<HTMLSpanElement, GlassBadgeProps>(
  (
    {
      asChild = false,
      children,
      className,
      dot = false,
      dotTone,
      shortLabel,
      tone = 'neutral',
      ...props
    },
    forwardedRef,
  ) => {
    const changes = useToneChanges(dotTone ?? tone);
    const shortened = shortLabel !== undefined && shortLabel !== null;
    const slotted = asChild && isLazyNode(children) ? use(children._payload) : children;
    const Component = asChild ? Slot : 'span';

    let label: ReactNode = children;

    if (asChild) {
      label = <Slottable>{shortened ? withLabel(slotted) : slotted}</Slottable>;
    } else if (shortened) {
      label = <span className="lg-badge-label">{children}</span>;
    }

    return (
      <Component
        ref={forwardedRef}
        data-dot={dot === 'halo' || dot === 'pulse' ? dot : undefined}
        data-tone={tone}
        className={clsx('lg-badge', className)}
        {...props}
      >
        {dot ? (
          <span aria-hidden className="lg-badge-dot" data-tone={dotTone}>
            {dot === 'pulse' && changes > 0 ? (
              <span key={changes} className="lg-badge-ping" />
            ) : null}
          </span>
        ) : null}
        {label}
        {shortened ? (
          <span aria-hidden className="lg-badge-short">
            {shortLabel}
          </span>
        ) : null}
      </Component>
    );
  },
);

GlassBadge.displayName = 'GlassBadge';
