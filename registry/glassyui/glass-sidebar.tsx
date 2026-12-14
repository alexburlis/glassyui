'use client';

import { Slot } from '@radix-ui/react-slot';
import clsx from 'clsx';
import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  use,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AnchorHTMLAttributes,
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
} from 'react';
import { GlassBadge } from './glass-badge';
import type { GlassBadgeTone } from './glass-badge';
import { GlassButton } from './glass-button';
import { mergeRefs } from './lib/merge-refs';
import { GlassPanel } from './glass-panel';
import { GlassSheet, GlassSheetContent, GlassSheetTitle, GlassSheetTrigger } from './glass-sheet';
import {
  GlassTooltip,
  GlassTooltipContent,
  GlassTooltipProvider,
  GlassTooltipTrigger,
} from './glass-tooltip';
import './styles/sidebar.css';

// Keep the Radix slot when a consumer CLI rewrites JSX attributes for another style.
const radixSlotProps = { asChild: true };

/** Viewport widths: sm is 40rem, md 48rem and lg 64rem. */
export type GlassSidebarBreakpoint = 'sm' | 'md' | 'lg';

type SidebarContextValue = {
  /** Icon-only: headings give way to separators and labels to tooltips. */
  rail: boolean;
  /** Called when an item is chosen, so the mobile sheet can close. */
  navigate: () => void;
};

const SidebarContext = createContext<SidebarContextValue>({
  rail: false,
  navigate: () => undefined,
});

const STOP = 'data-lg-sidebar-stop';

/** Items and group toggles the arrow keys move between, in order, skipping hidden ones. */
function focusStops(nav: HTMLElement) {
  return Array.from(nav.querySelectorAll<HTMLElement>(`[${STOP}]`)).filter(
    (stop) => stop.getClientRects().length > 0,
  );
}

function isCurrent(element: HTMLElement) {
  const current = element.getAttribute('aria-current');

  return current !== null && current !== 'false';
}

const REACT_LAZY = Symbol.for('react.lazy');

// A server component's element can reach a client component as a lazy reference, which React 19
// does in development. The item reads the slotted link's label, so it unwraps one first.
function isLazyNode(node: ReactNode): node is ReactNode & { _payload: Promise<ReactNode> } {
  return (
    node instanceof Object &&
    '$$typeof' in node &&
    node.$$typeof === REACT_LAZY &&
    '_payload' in node &&
    node._payload instanceof Promise
  );
}

/**
 * The list of groups. One item or group toggle is in the tab order; the arrow keys, Home and End
 * move between the rest. The tab stop follows focus and otherwise rests on the current page.
 */
function SidebarNav({ children, id, label }: { children: ReactNode; id?: string; label: string }) {
  const navRef = useRef<HTMLElement>(null);
  const stopRef = useRef<HTMLElement | null>(null);
  const { rail } = useContext(SidebarContext);

  // The tab stop is kept in the DOM, not in state, so groups that open, close or change their
  // items never re-render the whole list. Rail mode hides the group toggles, so it resyncs.
  useLayoutEffect(() => {
    const nav = navRef.current;

    if (!nav) return;

    const sync = () => {
      const stops = focusStops(nav);
      const focused = stops.find((stop) => stop === document.activeElement);
      const remembered = stops.find((stop) => stop === stopRef.current);
      const current = focused ?? remembered ?? stops.find(isCurrent) ?? stops[0];

      stopRef.current = current ?? null;

      for (const stop of stops) stop.tabIndex = stop === current ? 0 : -1;
    };

    sync();

    const observer = new MutationObserver((records) => {
      // A new current page takes the tab stop back from wherever focus last was.
      if (records.some((record) => record.attributeName === 'aria-current')) {
        stopRef.current = null;
      }

      sync();
    });

    observer.observe(nav, {
      attributeFilter: ['aria-current', 'hidden'],
      childList: true,
      subtree: true,
    });

    const remember = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement) || !event.target.hasAttribute(STOP)) return;

      stopRef.current = event.target;
      sync();
    };

    nav.addEventListener('focusin', remember);

    return () => {
      observer.disconnect();
      nav.removeEventListener('focusin', remember);
    };
  }, [rail]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const nav = navRef.current;

    if (!nav || !(event.target instanceof HTMLElement) || !event.target.hasAttribute(STOP)) return;

    const stops = focusStops(nav);
    const index = stops.indexOf(event.target);

    const target =
      event.key === 'ArrowDown'
        ? stops[Math.min(index + 1, stops.length - 1)]
        : event.key === 'ArrowUp'
          ? stops[Math.max(index - 1, 0)]
          : event.key === 'Home'
            ? stops[0]
            : event.key === 'End'
              ? stops[stops.length - 1]
              : undefined;

    if (!target) return;

    event.preventDefault();
    target.focus();
  };

  return (
    <nav
      ref={navRef}
      aria-label={label}
      className="lg-sidebar-nav"
      id={id}
      onKeyDown={handleKeyDown}
    >
      <GlassTooltipProvider delayDuration={300}>{children}</GlassTooltipProvider>
    </nav>
  );
}

function MenuGlyph() {
  return (
    <svg aria-hidden className="lg-sidebar-glyph" viewBox="0 0 20 20">
      <path
        d="M3.5 6h13M3.5 10h13M3.5 14h13"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function RailGlyph() {
  return (
    <svg aria-hidden className="lg-sidebar-glyph" viewBox="0 0 20 20">
      <rect
        fill="none"
        height="13"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.5"
        width="15"
        x="2.5"
        y="3.5"
      />
      <path
        d="M7.5 3.75v12.5M13.25 8 11.25 10l2 2"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function Chevron() {
  return (
    <svg aria-hidden className="lg-sidebar-chevron" viewBox="0 0 20 20">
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

export type GlassSidebarProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** `GlassSidebarGroup`s of `GlassSidebarItem`s. */
  children: ReactNode;
  /** A brand, workspace switcher or search at the top. It also heads the mobile sheet. */
  header?: ReactNode;
  /** An account menu, settings or a plan note at the bottom. */
  footer?: ReactNode;
  /** Names the navigation landmark and the mobile sheet. Defaults to 'Main'. */
  label?: string;
  /** Icon-only rail. Give every item an icon; labels show as tooltips. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Shows a button that switches between the full sidebar and the rail. */
  collapsible?: boolean;
  collapseLabel?: string;
  expandLabel?: string;
  /**
   * Below this viewport width the sidebar becomes a bar with the header and a menu button that
   * opens the navigation in a sheet. Defaults to 'md'; false keeps the sidebar at every width.
   */
  mobileBelow?: GlassSidebarBreakpoint | false;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  /** Names the menu button. Defaults to 'Open navigation'. */
  menuLabel?: string;
  /** Added to the mobile sheet, which renders in a portal outside the sidebar. */
  sheetClassName?: string;
  /** Chromium edge lens. On by default. */
  lens?: boolean;
};

/**
 * A glass navigation sidebar for app shells and docs: a header, groups of items with icons,
 * badges and the current page, a footer, an icon-only rail and a sheet on phones.
 */
export const GlassSidebar = forwardRef<HTMLDivElement, GlassSidebarProps>(
  (
    {
      children,
      className,
      collapseLabel = 'Collapse sidebar',
      collapsed: collapsedProp,
      collapsible = false,
      defaultCollapsed = false,
      expandLabel = 'Expand sidebar',
      footer,
      header,
      label = 'Main',
      lens = true,
      menuLabel = 'Open navigation',
      mobileBelow = 'md',
      mobileOpen,
      onCollapsedChange,
      onMobileOpenChange,
      sheetClassName,
      ...props
    },
    forwardedRef,
  ) => {
    const navId = useId();
    const [ownCollapsed, setOwnCollapsed] = useState(defaultCollapsed);
    const [ownOpen, setOwnOpen] = useState(false);
    const rail = collapsedProp ?? ownCollapsed;
    const sheetOpen = mobileOpen ?? ownOpen;

    const setSheetOpen = useCallback(
      (open: boolean) => {
        if (mobileOpen === undefined) setOwnOpen(open);

        onMobileOpenChange?.(open);
      },
      [mobileOpen, onMobileOpenChange],
    );

    const toggleRail = () => {
      if (collapsedProp === undefined) setOwnCollapsed(!rail);

      onCollapsedChange?.(!rail);
    };

    const panelContext = useMemo(() => ({ rail, navigate: () => undefined }), [rail]);

    const sheetContext = useMemo(
      () => ({ rail: false, navigate: () => setSheetOpen(false) }),
      [setSheetOpen],
    );

    return (
      <GlassPanel
        {...props}
        ref={forwardedRef}
        className={clsx('lg-sidebar', className)}
        data-mobile-below={mobileBelow || undefined}
        data-rail={rail ? '' : undefined}
        lens={lens}
        variant="panel"
      >
        {header ? <div className="lg-sidebar-header">{header}</div> : null}
        <SidebarContext.Provider value={panelContext}>
          <SidebarNav id={navId} label={label}>
            {children}
          </SidebarNav>
        </SidebarContext.Provider>
        {collapsible ? (
          <button
            aria-controls={navId}
            aria-label={rail ? expandLabel : collapseLabel}
            className="lg-sidebar-toggle"
            onClick={toggleRail}
            type="button"
          >
            <RailGlyph />
          </button>
        ) : null}
        {footer ? <div className="lg-sidebar-footer">{footer}</div> : null}
        {mobileBelow ? (
          <GlassSheet onOpenChange={setSheetOpen} open={sheetOpen}>
            <GlassSheetTrigger {...radixSlotProps}>
              <GlassButton
                aria-label={menuLabel}
                className="lg-sidebar-menu-button"
                size="sm"
                variant="ghost"
              >
                <MenuGlyph />
              </GlassButton>
            </GlassSheetTrigger>
            <GlassSheetContent
              aria-describedby={undefined}
              className={clsx('lg-sidebar-sheet', sheetClassName)}
              side="left"
            >
              <GlassSheetTitle className="lg-visually-hidden">{label}</GlassSheetTitle>
              {header ? <div className="lg-sidebar-header">{header}</div> : null}
              <SidebarContext.Provider value={sheetContext}>
                <SidebarNav label={label}>{children}</SidebarNav>
              </SidebarContext.Provider>
              {footer ? <div className="lg-sidebar-footer">{footer}</div> : null}
            </GlassSheetContent>
          </GlassSheet>
        ) : null}
      </GlassPanel>
    );
  },
);

GlassSidebar.displayName = 'GlassSidebar';

export type GlassSidebarGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** `GlassSidebarItem`s. */
  children: ReactNode;
  /** The group's heading. Leave it out for an unlabelled run of items. */
  label?: ReactNode;
  /** Lets the heading open and close the group. Needs a label. */
  collapsible?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** A section of items under a heading, which can open and close. The rail always shows its items. */
export const GlassSidebarGroup = forwardRef<HTMLDivElement, GlassSidebarGroupProps>(
  (
    {
      children,
      className,
      collapsible = false,
      defaultOpen = true,
      label,
      onOpenChange,
      open: openProp,
      ...props
    },
    forwardedRef,
  ) => {
    const { rail } = useContext(SidebarContext);
    const id = useId();
    const [ownOpen, setOwnOpen] = useState(defaultOpen);
    const labelled = label != null;
    const toggles = collapsible && labelled;
    const open = !toggles || (openProp ?? ownOpen);
    const headingId = `${id}-heading`;
    const listId = `${id}-list`;

    const toggle = () => {
      if (openProp === undefined) setOwnOpen(!open);

      onOpenChange?.(!open);
    };

    return (
      <div
        {...props}
        ref={forwardedRef}
        className={clsx('lg-sidebar-group', className)}
        data-state={toggles ? (open ? 'open' : 'closed') : undefined}
      >
        {labelled ? (
          toggles ? (
            <button
              {...{ [STOP]: '' }}
              aria-controls={listId}
              aria-expanded={open}
              className="lg-sidebar-heading"
              id={headingId}
              onClick={toggle}
              type="button"
            >
              <span className="lg-sidebar-heading-label">{label}</span>
              <Chevron />
            </button>
          ) : (
            <div className="lg-sidebar-heading" id={headingId}>
              <span className="lg-sidebar-heading-label">{label}</span>
            </div>
          )
        ) : null}
        <ul
          aria-labelledby={labelled ? headingId : undefined}
          className="lg-sidebar-list"
          hidden={!open && !rail}
          id={listId}
        >
          {children}
        </ul>
      </div>
    );
  },
);

GlassSidebarGroup.displayName = 'GlassSidebarGroup';

export type GlassSidebarItemProps = Omit<HTMLAttributes<HTMLElement>, 'children'> &
  Pick<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    'download' | 'href' | 'hrefLang' | 'rel' | 'target'
  > & {
    /** The label. With `asChild`, one link element whose children are the label. */
    children: ReactNode;
    icon?: ReactNode;
    /** A count or a short word at the end of the item. */
    badge?: ReactNode;
    badgeTone?: GlassBadgeTone;
    /** Replaces what the badge says for assistive technology, such as "3 unread". */
    badgeLabel?: string;
    /** The current page. Sets `aria-current="page"`. */
    active?: boolean;
    /** Renders your own link, such as a router's, with the item's look and behaviour. */
    asChild?: boolean;
  };

/** One destination: a link with `href`, your own link with `asChild`, or else a button. */
export const GlassSidebarItem = forwardRef<HTMLElement, GlassSidebarItemProps>(
  (
    {
      active = false,
      asChild = false,
      badge,
      badgeLabel,
      badgeTone = 'neutral',
      children,
      className,
      href,
      icon,
      onClick,
      ...props
    },
    forwardedRef,
  ) => {
    const { rail, navigate } = useContext(SidebarContext);

    const ref = useCallback(
      (node: HTMLElement | null) => mergeRefs<HTMLElement | null>(forwardedRef)(node),
      [forwardedRef],
    );

    const slotted = asChild && isLazyNode(children) ? use(children._payload) : children;
    const slot = asChild && isValidElement<{ children?: ReactNode }>(slotted) ? slotted : null;
    const label = slot ? slot.props.children : slotted;

    const handleClick = (event: MouseEvent<HTMLElement>) => {
      onClick?.(event);

      if (!event.defaultPrevented) navigate();
    };

    const content = (
      <>
        {icon ? (
          <span aria-hidden className="lg-sidebar-icon">
            {icon}
          </span>
        ) : null}
        <span className="lg-sidebar-label">{label}</span>
        {badge != null ? (
          <GlassBadge
            aria-hidden={badgeLabel ? true : undefined}
            className="lg-sidebar-badge"
            tone={badgeTone}
          >
            {badge}
          </GlassBadge>
        ) : null}
        {badgeLabel ? <span className="lg-visually-hidden">, {badgeLabel}</span> : null}
      </>
    );

    const shared = {
      ...props,
      [STOP]: '',
      'aria-current': active ? ('page' as const) : props['aria-current'],
      className: clsx('lg-sidebar-item', className),
      onClick: handleClick,
      ref,
    };

    const element = slot ? (
      <Slot {...shared}>{cloneElement(slot, undefined, content)}</Slot>
    ) : href !== undefined ? (
      <a {...shared} href={href}>
        {content}
      </a>
    ) : (
      <button {...shared} type="button">
        {content}
      </button>
    );

    return (
      <li className="lg-sidebar-entry">
        {rail ? (
          <GlassTooltip>
            <GlassTooltipTrigger {...radixSlotProps}>{element}</GlassTooltipTrigger>
            <GlassTooltipContent side="right">{label}</GlassTooltipContent>
          </GlassTooltip>
        ) : (
          element
        )}
      </li>
    );
  },
);

GlassSidebarItem.displayName = 'GlassSidebarItem';
