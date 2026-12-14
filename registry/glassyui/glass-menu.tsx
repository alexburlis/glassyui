'use client';

import * as MenuPrimitive from '@radix-ui/react-dropdown-menu';
import clsx from 'clsx';
import { createContext, forwardRef, use, useCallback, useMemo, useRef, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { mergeRefs } from './lib/merge-refs';
import { GlassPanel } from './glass-panel';

const radixSlotProps = { asChild: true };

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]';

/** What Tab or Shift+Tab reaches from `from` among the visible, tabbable elements in page order. */
function tabbableFrom(from: HTMLElement, step: 1 | -1) {
  const order = Array.from(from.ownerDocument.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      element.getClientRects().length > 0 &&
      !element.closest('[inert], [role="menu"]'),
  );

  const index = order.indexOf(from);

  return index === -1 ? undefined : order[index + step];
}

type TabExit = {
  close: (from: HTMLElement, step: 1 | -1) => void;
  take: () => HTMLElement | undefined;
};

const MenuTabContext = createContext<TabExit | null>(null);

/**
 * Menus are non-modal by default, like the WAI-ARIA menu button: the page stays in the
 * accessibility tree and keeps its scroll. Tab and Shift+Tab close the menu and move on from its
 * trigger, as they would have from the trigger itself. Pass `modal` to lock the page instead.
 */
export function GlassMenu({
  defaultOpen = false,
  modal = false,
  onOpenChange,
  open: openProp,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Root>) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  // Where Tab sends focus once the menu has closed.
  const tabTarget = useRef<HTMLElement | undefined>(undefined);

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOwnOpen(next);

      onOpenChange?.(next);
    },
    [onOpenChange, openProp],
  );

  const tabExit = useMemo<TabExit>(
    () => ({
      close: (from, step) => {
        tabTarget.current = tabbableFrom(from, step);
        setOpen(false);
      },
      take: () => {
        const target = tabTarget.current;

        tabTarget.current = undefined;

        return target;
      },
    }),
    [setOpen],
  );

  return (
    <MenuTabContext value={tabExit}>
      <MenuPrimitive.Root modal={modal} onOpenChange={setOpen} open={open} {...props} />
    </MenuTabContext>
  );
}

export const GlassMenuTrigger = MenuPrimitive.Trigger;

export const GlassMenuGroup = MenuPrimitive.Group;

export const GlassMenuRadioGroup = MenuPrimitive.RadioGroup;

export const GlassMenuSub = MenuPrimitive.Sub;

export type GlassMenuContentProps = React.ComponentPropsWithoutRef<typeof MenuPrimitive.Content> & {
  /** How thick the glass is, as a multiple of regular. See GlassSurface. */
  thickness?: number;
};

export const GlassMenuContent = forwardRef<HTMLDivElement, GlassMenuContentProps>(
  (
    {
      children,
      className,
      onCloseAutoFocus,
      onInteractOutside,
      onKeyDown,
      sideOffset = 8,
      ...props
    },
    forwardedRef,
  ) => {
    const contentRef = useRef<HTMLDivElement | null>(null);
    const ref = useMemo(() => mergeRefs(contentRef, forwardedRef), [forwardedRef]);
    const tabExit = use(MenuTabContext);

    const trigger = () => {
      const triggerId = contentRef.current?.getAttribute('aria-labelledby');

      return triggerId ? contentRef.current?.ownerDocument.getElementById(triggerId) : null;
    };

    return (
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content
          ref={ref}
          sideOffset={sideOffset}
          {...props}
          onCloseAutoFocus={(event) => {
            onCloseAutoFocus?.(event);

            const target = tabExit?.take();

            if (event.defaultPrevented || !target) return;

            event.preventDefault();
            target.focus();
          }}
          onInteractOutside={(event) => {
            onInteractOutside?.(event);

            const opener = trigger();

            // The trigger already toggles the menu. Its closing layer stays mounted for the
            // exit animation and must not dismiss the same pointer click that reopens it.
            if (event.target instanceof Node && opener?.contains(event.target)) {
              event.preventDefault();
            }
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);

            if (event.defaultPrevented || event.key !== 'Tab' || event.altKey || event.ctrlKey) {
              return;
            }

            const opener = trigger();

            // Radix keeps Tab inside the menu; this closes it and moves on instead.
            if (opener && tabExit) tabExit.close(opener, event.shiftKey ? -1 : 1);
          }}
          {...radixSlotProps}
        >
          <GlassPanel
            elevation="raised"
            lens
            preset="prominent"
            refraction="none"
            variant="card"
            className={clsx('lg-menu-content', className)}
          >
            {children}
          </GlassPanel>
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    );
  },
);

GlassMenuContent.displayName = 'GlassMenuContent';

export type GlassMenuItemProps = React.ComponentPropsWithoutRef<typeof MenuPrimitive.Item> & {
  /** Leaves room for a check or radio indicator so labels line up. */
  inset?: boolean;
  tone?: 'default' | 'destructive';
};

export const GlassMenuItem = forwardRef<HTMLDivElement, GlassMenuItemProps>(
  ({ className, inset = false, tone = 'default', ...props }, forwardedRef) => (
    <MenuPrimitive.Item
      ref={forwardedRef}
      data-tone={tone}
      className={clsx('lg-menu-item', inset && 'lg-menu-item--inset', className)}
      {...props}
    />
  ),
);

GlassMenuItem.displayName = 'GlassMenuItem';

export const GlassMenuCheckboxItem = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof MenuPrimitive.CheckboxItem>
>(({ children, className, ...props }, forwardedRef) => (
  <MenuPrimitive.CheckboxItem
    ref={forwardedRef}
    className={clsx('lg-menu-item lg-menu-item--inset', className)}
    {...props}
  >
    <MenuPrimitive.ItemIndicator className="lg-menu-indicator">
      <svg viewBox="0 0 16 16" aria-hidden>
        <path
          d="M3.5 8.5l3 3 6-7"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    </MenuPrimitive.ItemIndicator>
    {children}
  </MenuPrimitive.CheckboxItem>
));

GlassMenuCheckboxItem.displayName = 'GlassMenuCheckboxItem';

export const GlassMenuRadioItem = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof MenuPrimitive.RadioItem>
>(({ children, className, ...props }, forwardedRef) => (
  <MenuPrimitive.RadioItem
    ref={forwardedRef}
    className={clsx('lg-menu-item lg-menu-item--inset', className)}
    {...props}
  >
    <MenuPrimitive.ItemIndicator className="lg-menu-indicator">
      <svg viewBox="0 0 16 16" aria-hidden>
        <circle cx="8" cy="8" r="3.25" fill="currentColor" />
      </svg>
    </MenuPrimitive.ItemIndicator>
    {children}
  </MenuPrimitive.RadioItem>
));

GlassMenuRadioItem.displayName = 'GlassMenuRadioItem';

export const GlassMenuLabel = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof MenuPrimitive.Label>
>(({ className, ...props }, forwardedRef) => (
  <MenuPrimitive.Label ref={forwardedRef} className={clsx('lg-menu-label', className)} {...props} />
));

GlassMenuLabel.displayName = 'GlassMenuLabel';

export const GlassMenuSeparator = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof MenuPrimitive.Separator>
>(({ className, ...props }, forwardedRef) => (
  <MenuPrimitive.Separator
    ref={forwardedRef}
    className={clsx('lg-menu-separator', className)}
    {...props}
  />
));

GlassMenuSeparator.displayName = 'GlassMenuSeparator';

export function GlassMenuShortcut({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={clsx('lg-menu-shortcut', className)} {...props} />;
}

export const GlassMenuSubTrigger = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof MenuPrimitive.SubTrigger> & { inset?: boolean }
>(({ children, className, inset = false, ...props }, forwardedRef) => (
  <MenuPrimitive.SubTrigger
    ref={forwardedRef}
    className={clsx('lg-menu-item', inset && 'lg-menu-item--inset', className)}
    {...props}
  >
    {children}
    <svg viewBox="0 0 16 16" aria-hidden className="lg-menu-chevron">
      <path
        d="M6 3.5 10.5 8 6 12.5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  </MenuPrimitive.SubTrigger>
));

GlassMenuSubTrigger.displayName = 'GlassMenuSubTrigger';

export const GlassMenuSubContent = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof MenuPrimitive.SubContent>
>(({ alignOffset = -6, children, className, sideOffset = 6, ...props }, forwardedRef) => (
  <MenuPrimitive.Portal>
    <MenuPrimitive.SubContent
      ref={forwardedRef}
      alignOffset={alignOffset}
      sideOffset={sideOffset}
      {...props}
      {...radixSlotProps}
    >
      <GlassPanel
        elevation="raised"
        preset="prominent"
        refraction="none"
        variant="card"
        className={clsx('lg-menu-content', className)}
      >
        {children}
      </GlassPanel>
    </MenuPrimitive.SubContent>
  </MenuPrimitive.Portal>
));

GlassMenuSubContent.displayName = 'GlassMenuSubContent';
