'use client';

import Link from 'next/link';
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
  GlassAlert,
  GlassAnimatedNumber,
  GlassAppWindow,
  GlassAvatar,
  GlassAvatarGroup,
  GlassBadge,
  GlassBentoGrid,
  GlassBentoTile,
  GlassBreadcrumb,
  GlassBreadcrumbEllipsis,
  GlassBreadcrumbItem,
  GlassBreadcrumbLink,
  GlassBreadcrumbPage,
  GlassButton,
  GlassCheckbox,
  GlassCodeWindow,
  GlassCommand,
  GlassCommandDialog,
  GlassCommandEmpty,
  GlassCommandGroup,
  GlassCommandInput,
  GlassCommandItem,
  GlassCommandList,
  GlassCommandSeparator,
  GlassCommandShortcut,
  GlassComparisonTable,
  GlassCopyField,
  GlassDataTable,
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogTitle,
  GlassDialogTrigger,
  GlassInput,
  GlassHeader,
  GlassKbd,
  GlassKbdGroup,
  GlassLineChart,
  GlassMarquee,
  GlassMenu,
  GlassMenuCheckboxItem,
  GlassMenuContent,
  GlassMenuItem,
  GlassMenuLabel,
  GlassMenuRadioGroup,
  GlassMenuRadioItem,
  GlassMenuSeparator,
  GlassMenuShortcut,
  GlassMenuTrigger,
  GlassPagination,
  GlassPanel,
  GlassPhone,
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTrigger,
  GlassPricingTable,
  GlassProgress,
  GlassQuote,
  GlassRadioGroup,
  GlassRadioGroupItem,
  GlassScrollArea,
  GlassSegmentedControl,
  GlassSegmentedControlItem,
  GlassSelect,
  GlassSelectContent,
  GlassSelectGroup,
  GlassSelectItem,
  GlassSelectLabel,
  GlassSelectSeparator,
  GlassSelectTrigger,
  GlassSelectValue,
  GlassSheet,
  GlassSheetContent,
  GlassSheetDescription,
  GlassSheetTitle,
  GlassSheetTrigger,
  GlassSidebar,
  GlassSidebarGroup,
  GlassSidebarItem,
  GlassSkeleton,
  GlassSlider,
  GlassSparkline,
  GlassSpinner,
  GlassStoreButton,
  GlassSurface,
  GlassSwitch,
  GlassTableAction,
  GlassTabs,
  GlassTabsContent,
  GlassTabsList,
  GlassTabsTrigger,
  GlassTextarea,
  GlassTimeline,
  GlassToast,
  GlassToastClose,
  GlassToastDescription,
  GlassToastProvider,
  GlassToastTitle,
  GlassToastViewport,
  GlassTooltip,
  GlassTooltipContent,
  GlassTooltipProvider,
  GlassTooltipTrigger,
  GlassUptimeBar,
  usePreferences,
  type GlassBadgeDot,
  type GlassBadgeTone,
  type GlassCodeFile,
  type GlassComparisonColumn,
  type GlassComparisonGroup,
  type GlassDataTableColumn,
  type GlassPricingPlan,
  type GlassStorePlatform,
  type GlassTimelineItem,
  type GlassUptimeDay,
} from '@/components/liquid';
import { DockExample } from '@/components/examples/dock-example';
import { LensExample } from '@/components/examples/lens-example';
import { SceneExample } from '@/components/examples/scene-example';
import { SpeakerGlyph } from '@/components/site/glyphs';
import { LaptopShowcase } from '@/components/site/laptop-showcase';
import { LogoRevealShowcase } from '@/components/site/logo-reveal-showcase';
import { PhoneDuoShowcase } from '@/components/site/phone-duo-showcase';

type ReleaseFeedbackContextValue = {
  announce: (message: string) => void;
};

const ReleaseFeedbackContext = createContext<ReleaseFeedbackContextValue | null>(null);

/**
 * A demo in a gallery card is a picture of the component, not something that just happened to the
 * page. Inside one, messages that would interrupt a screen reader are notes instead.
 */
export const QuietDemos = createContext(false);

const ignoreFeedback = () => {};

export function ReleaseFeedbackProvider({ children }: { children: ReactNode }) {
  const [feedback, setFeedback] = useState({
    message: 'Demos ready.',
    sequence: 0,
  });

  const announce = useCallback((message: string) => {
    setFeedback((current) => ({
      message,
      sequence: current.sequence + 1,
    }));
  }, []);

  return (
    <ReleaseFeedbackContext.Provider value={{ announce }}>
      {children}
      <p
        className="docs-release-feedback"
        role="status"
        aria-live="polite"
        aria-label="Release feedback"
      >
        {feedback.sequence > 0 ? `${feedback.message} Update ${feedback.sequence}.` : null}
      </p>
    </ReleaseFeedbackContext.Provider>
  );
}

function useReleaseFeedback() {
  return useContext(ReleaseFeedbackContext)?.announce ?? ignoreFeedback;
}

function ProviderDemo() {
  const { setPreferences } = usePreferences();
  const announce = useReleaseFeedback();

  const toggleTheme = () => {
    const currentTheme =
      document.documentElement.getAttribute('data-lg-theme') === 'light' ? 'light' : 'dark';

    const nextTheme = currentTheme === 'light' ? 'dark' : 'light';

    setPreferences({ theme: nextTheme });
    announce(`Theme changed to ${nextTheme}.`);
  };

  return <GlassButton onClick={toggleTheme}>Toggle theme</GlassButton>;
}

function SurfaceDemo() {
  const [emphasized, setEmphasized] = useState(false);
  const announce = useReleaseFeedback();

  const toggleEmphasis = () => {
    const next = !emphasized;

    setEmphasized(next);
    announce(`Surface emphasis ${next ? 'enabled' : 'disabled'}.`);
  };

  return (
    <GlassSurface
      className="cpreview-surface"
      interactive
      preset={emphasized ? 'showcase' : 'standard'}
      refraction={emphasized ? 'strong' : 'soft'}
      refractionBackground={<span className="cpreview-refraction-backdrop" />}
    >
      <GlassButton
        aria-label="Toggle surface emphasis"
        aria-pressed={emphasized}
        onClick={toggleEmphasis}
        size="sm"
        variant="soft"
      >
        Toggle emphasis
      </GlassButton>
    </GlassSurface>
  );
}

function HeaderDemo() {
  return (
    <GlassHeader
      brand={<Link href="/">Acme</Link>}
      navigationLabel="Example navigation"
      position="static"
      actions={
        <GlassButton asChild size="sm" variant="prominent">
          <Link href="/docs">Start</Link>
        </GlassButton>
      }
    >
      <Link href="/components">Components</Link>
      <Link href="/docs">Docs</Link>
      <Link href="/guides">Guides</Link>
    </GlassHeader>
  );
}

function ButtonDemo() {
  const announce = useReleaseFeedback();

  return (
    <div className="cpreview-row">
      <GlassButton onClick={() => announce('Not now pressed.')}>Not now</GlassButton>
      <GlassButton onClick={() => announce('Continue pressed.')} variant="prominent">
        Continue
      </GlassButton>
    </div>
  );
}

function PanelDemo() {
  const [emphasized, setEmphasized] = useState(false);
  const announce = useReleaseFeedback();

  const toggleEmphasis = () => {
    const next = !emphasized;

    setEmphasized(next);
    announce(`Panel emphasis ${next ? 'enabled' : 'disabled'}.`);
  };

  return (
    <GlassPanel
      className="cpreview-panel"
      elevation={emphasized ? 'raised' : 'base'}
      preset={emphasized ? 'prominent' : 'standard'}
      variant="card"
    >
      <GlassButton
        aria-label="Toggle panel emphasis"
        aria-pressed={emphasized}
        onClick={toggleEmphasis}
        size="sm"
        variant="soft"
      >
        Toggle emphasis
      </GlassButton>
    </GlassPanel>
  );
}

function InputDemo() {
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);
  const announce = useReleaseFeedback();

  const save = () => {
    const name = value.trim();

    setInvalid(name.length === 0);
    announce(name.length === 0 ? 'Enter a name to save.' : `Saved ${name}.`);
  };

  return (
    <form
      className="cpreview-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <GlassInput
        aria-invalid={invalid || undefined}
        label="Name"
        placeholder="Ada Lovelace"
        value={value}
        onChange={(event) => {
          setValue(event.currentTarget.value);

          if (invalid) setInvalid(false);
        }}
      />
      <GlassButton type="submit" variant="prominent">
        Save
      </GlassButton>
    </form>
  );
}

function SwitchDemo() {
  const id = useId();
  const [notifications, setNotifications] = useState(true);
  const [autosave, setAutosave] = useState(false);
  const announce = useReleaseFeedback();

  return (
    <GlassPanel className="cpreview-list" variant="card">
      <div className="cpreview-list-row">
        <label htmlFor={`${id}notifications`}>Notifications</label>
        <GlassSwitch
          checked={notifications}
          id={`${id}notifications`}
          onCheckedChange={(checked) => {
            setNotifications(checked);
            announce(`Notifications turned ${checked ? 'on' : 'off'}.`);
          }}
        />
      </div>
      <div className="cpreview-list-row">
        <label htmlFor={`${id}autosave`}>Autosave</label>
        <GlassSwitch
          checked={autosave}
          id={`${id}autosave`}
          onCheckedChange={(checked) => {
            setAutosave(checked);
            announce(`Autosave turned ${checked ? 'on' : 'off'}.`);
          }}
        />
      </div>
    </GlassPanel>
  );
}

function SliderDemo() {
  const [volume, setVolume] = useState([60]);
  const announce = useReleaseFeedback();

  return (
    <div className="cpreview-slider">
      <SpeakerGlyph className="site-glyph site-glyph--small" loud={false} />
      <GlassSlider
        aria-label="Volume"
        className="cpreview-slider-control"
        max={100}
        onValueChange={setVolume}
        onValueCommit={([value]) => announce(`Volume ${value}%.`)}
        value={volume}
      />
      <SpeakerGlyph className="site-glyph" loud />
    </div>
  );
}

const VIEWS = ['Day', 'Week', 'Month'];

function SegmentedControlDemo() {
  const [view, setView] = useState('Week');
  const announce = useReleaseFeedback();

  return (
    <GlassSegmentedControl
      aria-label="View"
      className="cpreview-segmented"
      onValueChange={(next) => {
        setView(next);
        announce(`${next} view selected.`);
      }}
      value={view}
    >
      {VIEWS.map((option) => (
        <GlassSegmentedControlItem key={option} value={option}>
          {option}
        </GlassSegmentedControlItem>
      ))}
    </GlassSegmentedControl>
  );
}

const BADGES: Array<{ dot: GlassBadgeDot; label: string; tone: GlassBadgeTone }> = [
  { dot: 'halo', label: 'Live', tone: 'green' },
  { dot: false, label: 'New', tone: 'blue' },
  { dot: false, label: 'Beta', tone: 'orange' },
  { dot: true, label: 'Paused', tone: 'orange' },
  { dot: true, label: 'Failed', tone: 'red' },
  { dot: false, label: 'Draft', tone: 'neutral' },
];

function BadgeDemo() {
  return (
    <div className="cpreview-badges">
      {BADGES.map((badge) => (
        <GlassBadge key={badge.label} dot={badge.dot} tone={badge.tone}>
          {badge.label}
        </GlassBadge>
      ))}
    </div>
  );
}

function DockDemo() {
  const announce = useReleaseFeedback();

  return <DockExample onAction={announce} />;
}

function TabsDemo() {
  const [value, setValue] = useState('overview');
  const announce = useReleaseFeedback();

  return (
    <GlassTabs
      className="docs-glass-tabs"
      value={value}
      onValueChange={(nextValue) => {
        setValue(nextValue);
        announce(`${nextValue === 'overview' ? 'Overview' : 'Details'} tab selected.`);
      }}
    >
      <GlassTabsList className="docs-glass-tab-list" aria-label="Sections">
        <GlassTabsTrigger value="overview">Overview</GlassTabsTrigger>
        <GlassTabsTrigger value="details">Details</GlassTabsTrigger>
      </GlassTabsList>
      <GlassTabsContent className="docs-glass-tab-panel" value="overview">
        A glass lozenge slides to the selected tab.
      </GlassTabsContent>
      <GlassTabsContent className="docs-glass-tab-panel" value="details">
        The arrow keys move between tabs.
      </GlassTabsContent>
    </GlassTabs>
  );
}

function DialogDemo() {
  const [open, setOpen] = useState(false);
  const announce = useReleaseFeedback();
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <GlassDialog
      modal={false}
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);

        if (!nextOpen) triggerRef.current?.focus();

        announce(`Dialog ${nextOpen ? 'opened' : 'closed'}.`);
      }}
    >
      <GlassDialogTrigger asChild>
        <GlassButton ref={triggerRef}>Open dialog</GlassButton>
      </GlassDialogTrigger>
      <GlassDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}
      >
        <GlassDialogTitle>Glass dialog</GlassDialogTitle>
        <GlassDialogDescription>
          Press Escape or the close button to dismiss it.
        </GlassDialogDescription>
      </GlassDialogContent>
    </GlassDialog>
  );
}

function PopoverDemo() {
  const [open, setOpen] = useState(false);
  const announce = useReleaseFeedback();

  return (
    <GlassPopover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        announce(`Popover ${nextOpen ? 'opened' : 'closed'}.`);
      }}
    >
      <GlassPopoverTrigger asChild>
        <GlassButton>Open popover</GlassButton>
      </GlassPopoverTrigger>
      <GlassPopoverContent aria-label="Glass popover">
        Anchored to its trigger. Press Escape to close.
      </GlassPopoverContent>
    </GlassPopover>
  );
}

function SheetDemo() {
  const [open, setOpen] = useState(false);
  const announce = useReleaseFeedback();

  return (
    <GlassSheet
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        announce(`Sheet ${nextOpen ? 'opened' : 'closed'}.`);
      }}
    >
      <GlassSheetTrigger asChild>
        <GlassButton>Open sheet</GlassButton>
      </GlassSheetTrigger>
      <GlassSheetContent className="cpreview-sheet">
        <GlassSheetTitle className="cpreview-sheet-title">Glass sheet</GlassSheetTitle>
        <GlassSheetDescription className="cpreview-sheet-description">
          Drag the handle down or press Escape to close.
        </GlassSheetDescription>
      </GlassSheetContent>
    </GlassSheet>
  );
}

const SORT_ORDERS = ['Name', 'Date', 'Size'];

function MenuDemo() {
  const [sidebar, setSidebar] = useState(true);
  const [sort, setSort] = useState('Name');
  const announce = useReleaseFeedback();

  return (
    <GlassMenu>
      <GlassMenuTrigger asChild>
        <GlassButton>Options</GlassButton>
      </GlassMenuTrigger>
      <GlassMenuContent>
        <GlassMenuItem inset onSelect={() => announce('New window chosen.')}>
          New window
          <GlassMenuShortcut>⌘N</GlassMenuShortcut>
        </GlassMenuItem>
        <GlassMenuItem inset onSelect={() => announce('Duplicate chosen.')}>
          Duplicate
          <GlassMenuShortcut>⌘D</GlassMenuShortcut>
        </GlassMenuItem>
        <GlassMenuSeparator />
        <GlassMenuCheckboxItem
          checked={sidebar}
          onCheckedChange={(checked) => {
            setSidebar(checked);
            announce(`Sidebar ${checked ? 'shown' : 'hidden'}.`);
          }}
        >
          Show sidebar
        </GlassMenuCheckboxItem>
        <GlassMenuSeparator />
        <GlassMenuLabel>Sort by</GlassMenuLabel>
        <GlassMenuRadioGroup
          onValueChange={(next) => {
            setSort(next);
            announce(`Sorted by ${next.toLowerCase()}.`);
          }}
          value={sort}
        >
          {SORT_ORDERS.map((order) => (
            <GlassMenuRadioItem key={order} value={order}>
              {order}
            </GlassMenuRadioItem>
          ))}
        </GlassMenuRadioGroup>
        <GlassMenuSeparator />
        <GlassMenuItem inset onSelect={() => announce('Deleted.')} tone="destructive">
          Delete
        </GlassMenuItem>
      </GlassMenuContent>
    </GlassMenu>
  );
}

function TooltipDemo() {
  const announce = useReleaseFeedback();

  return (
    <GlassTooltipProvider delayDuration={0} skipDelayDuration={0}>
      <GlassTooltip onOpenChange={(open) => announce(`Tooltip ${open ? 'shown' : 'hidden'}.`)}>
        <GlassTooltipTrigger asChild>
          <GlassButton>Show tooltip</GlassButton>
        </GlassTooltipTrigger>
        <GlassTooltipContent>Opens on hover and on keyboard focus.</GlassTooltipContent>
      </GlassTooltip>
    </GlassTooltipProvider>
  );
}

function ToastDemo() {
  const [open, setOpen] = useState(false);
  const announce = useReleaseFeedback();

  return (
    <GlassToastProvider duration={Infinity}>
      <GlassButton
        onClick={() => {
          setOpen(true);
          announce('Toast shown.');
        }}
      >
        Show toast
      </GlassButton>
      <GlassToast
        aria-label="Glass toast"
        duration={Infinity}
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);

          if (!nextOpen) announce('Toast dismissed.');
        }}
      >
        <GlassToastTitle>Glass toast</GlassToastTitle>
        <GlassToastDescription>It stays until you dismiss it.</GlassToastDescription>
        <GlassToastClose />
      </GlassToast>
      <GlassToastViewport className="top-20" />
    </GlassToastProvider>
  );
}

function AccordionDemo() {
  const [value, setValue] = useState('');
  const announce = useReleaseFeedback();

  return (
    <GlassAccordion
      className="docs-glass-accordion"
      collapsible
      type="single"
      value={value}
      onValueChange={(nextValue) => {
        setValue(nextValue);
        announce(`Answer ${nextValue ? 'expanded' : 'collapsed'}.`);
      }}
    >
      <GlassAccordionItem value="glass">
        <GlassAccordionTrigger>What makes it glass?</GlassAccordionTrigger>
        <GlassAccordionContent>
          Frost, a specular rim and, in Chromium, an edge that bends the light behind it.
        </GlassAccordionContent>
      </GlassAccordionItem>
    </GlassAccordion>
  );
}

const CHANNELS = ['Email', 'Push', 'Text message'];

function CheckboxDemo() {
  const [selected, setSelected] = useState(['Email']);
  const announce = useReleaseFeedback();

  const overall =
    selected.length === CHANNELS.length ? true : selected.length === 0 ? false : 'indeterminate';

  return (
    <GlassPanel className="cpreview-choices" variant="card">
      <GlassCheckbox
        checked={overall}
        label="All channels"
        onCheckedChange={(checked) => {
          setSelected(checked === true ? CHANNELS : []);
          announce(checked === true ? 'All channels selected.' : 'All channels cleared.');
        }}
      />
      <div className="cpreview-choices-nested">
        {CHANNELS.map((channel) => (
          <GlassCheckbox
            checked={selected.includes(channel)}
            key={channel}
            label={channel}
            onCheckedChange={(checked) => {
              setSelected((current) =>
                checked === true
                  ? [...current, channel]
                  : current.filter((item) => item !== channel),
              );
              announce(`${channel} ${checked === true ? 'selected' : 'cleared'}.`);
            }}
            size="sm"
          />
        ))}
      </div>
    </GlassPanel>
  );
}

const PLANS = [
  { description: 'For trying things out.', label: 'Starter', value: 'starter' },
  { description: 'For teams shipping weekly.', label: 'Pro', value: 'pro' },
  { description: 'For everything else.', label: 'Scale', value: 'scale' },
];

function RadioGroupDemo() {
  const [plan, setPlan] = useState('pro');
  const announce = useReleaseFeedback();

  return (
    <GlassPanel className="cpreview-choices" variant="card">
      <GlassRadioGroup
        aria-label="Plan"
        onValueChange={(next) => {
          setPlan(next);
          announce(`${PLANS.find((item) => item.value === next)?.label} plan selected.`);
        }}
        value={plan}
      >
        {PLANS.map((item) => (
          <GlassRadioGroupItem
            description={item.description}
            key={item.value}
            label={item.label}
            value={item.value}
          />
        ))}
      </GlassRadioGroup>
    </GlassPanel>
  );
}

function TextareaDemo() {
  const [value, setValue] = useState('');
  const announce = useReleaseFeedback();

  return (
    <form
      className="cpreview-stack"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        announce(
          value.trim() ? `Sent ${value.trim().length} characters.` : 'Write a message first.',
        );
      }}
    >
      <GlassTextarea
        autoResize
        hint="Grows as you type, up to five rows."
        label="Message"
        maxRows={5}
        onChange={(event) => setValue(event.currentTarget.value)}
        placeholder="Say hello…"
        value={value}
      />
      <GlassButton type="submit" variant="prominent">
        Send
      </GlassButton>
    </form>
  );
}

function SelectDemo() {
  const [value, setValue] = useState('');
  const announce = useReleaseFeedback();

  return (
    <div className="cpreview-stack">
      <GlassSelect
        onValueChange={(next) => {
          setValue(next);
          announce(`${next} selected.`);
        }}
        value={value}
      >
        <GlassSelectTrigger aria-label="Framework">
          <GlassSelectValue placeholder="Choose a framework" />
        </GlassSelectTrigger>
        <GlassSelectContent>
          <GlassSelectGroup>
            <GlassSelectLabel>React</GlassSelectLabel>
            <GlassSelectItem value="Next.js">Next.js</GlassSelectItem>
            <GlassSelectItem value="Remix">Remix</GlassSelectItem>
          </GlassSelectGroup>
          <GlassSelectSeparator />
          <GlassSelectGroup>
            <GlassSelectLabel>Other</GlassSelectLabel>
            <GlassSelectItem value="Astro">Astro</GlassSelectItem>
            <GlassSelectItem value="SvelteKit">SvelteKit</GlassSelectItem>
          </GlassSelectGroup>
        </GlassSelectContent>
      </GlassSelect>
    </div>
  );
}

function ProgressDemo() {
  const [value, setValue] = useState(35);
  const announce = useReleaseFeedback();

  return (
    <div className="cpreview-stack">
      <GlassProgress label="Uploading" showValue value={value} />
      <GlassProgress aria-label="Working" size="sm" value={null} />
      <div className="cpreview-row cpreview-row--center">
        <GlassProgress
          completeTone="green"
          label="Synced"
          showValue
          size="sm"
          value={value}
          variant="ring"
        />
        <GlassButton
          onClick={() => {
            const next = value >= 100 ? 0 : Math.min(100, value + 25);

            setValue(next);
            announce(`Progress ${next}%.`);
          }}
          size="sm"
          variant="soft"
        >
          {value >= 100 ? 'Restart' : 'Advance'}
        </GlassButton>
      </div>
    </div>
  );
}

function SpinnerDemo() {
  return (
    <div className="cpreview-row cpreview-row--center">
      <GlassSpinner label="Loading small" size="sm" />
      <GlassSpinner label="Loading" />
      <GlassSpinner label="Loading large" size="lg" />
    </div>
  );
}

function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  const announce = useReleaseFeedback();

  return (
    <div className="cpreview-stack">
      <GlassPanel aria-busy={loading} className="cpreview-card" variant="card">
        {loading ? (
          <div className="cpreview-profile">
            <GlassSkeleton variant="circle" />
            <div className="cpreview-profile-text">
              <GlassSkeleton style={{ height: '0.875rem', width: '55%' }} />
              <GlassSkeleton variant="text" lines={2} />
            </div>
          </div>
        ) : (
          <div className="cpreview-profile">
            <GlassAvatar name="Ada Lovelace" />
            <div className="cpreview-profile-text">
              <strong>Ada Lovelace</strong>
              <span>Wrote the first program, before there were computers to run it.</span>
            </div>
          </div>
        )}
      </GlassPanel>
      <div className="cpreview-row">
        <GlassButton
          onClick={() => {
            setLoading(!loading);
            announce(loading ? 'Content loaded.' : 'Loading again.');
          }}
          size="sm"
          variant="soft"
        >
          {loading ? 'Load content' : 'Load again'}
        </GlassButton>
      </div>
    </div>
  );
}

function AlertDemo() {
  const [dismissed, setDismissed] = useState(false);
  const announce = useReleaseFeedback();
  const role = useContext(QuietDemos) ? 'note' : undefined;

  return (
    <div className="cpreview-stack cpreview-stack--alerts cpreview-stack--wide">
      <GlassAlert role={role} title="Heads up">
        Your trial ends in three days.
      </GlassAlert>
      <GlassAlert role={role} title="Saved" tone="success">
        Every change is in.
      </GlassAlert>
      <GlassAlert role={role} title="Almost full" tone="warning">
        You have used 92% of your storage.
      </GlassAlert>
      {dismissed ? null : (
        <GlassAlert
          onDismiss={() => {
            setDismissed(true);
            announce('Alert dismissed.');
          }}
          role={role}
          title="Payment failed"
          tone="danger"
        >
          Update your card to keep your plan.
        </GlassAlert>
      )}
    </div>
  );
}

const PEOPLE = [
  'Ada Lovelace',
  'Grace Hopper',
  'Alan Turing',
  'Katherine Johnson',
  'Linus Torvalds',
];

function AvatarDemo() {
  return (
    <div className="cpreview-stack cpreview-stack--center">
      <div className="cpreview-row cpreview-row--center">
        <GlassAvatar name="Ada Lovelace" size="sm" />
        <GlassAvatar name="Grace Hopper" status="online" />
        <GlassAvatar name="Alan Turing" size="lg" status="away" />
        <GlassAvatar name="Katherine Johnson" size="xl" status="busy" />
      </div>
      <GlassAvatarGroup aria-label="Team" max={4} spread>
        {PEOPLE.map((person) => (
          <GlassAvatar key={person} name={person} />
        ))}
      </GlassAvatarGroup>
    </div>
  );
}

function KbdDemo() {
  return (
    <GlassPanel className="cpreview-list" variant="card">
      <div className="cpreview-list-row">
        <span>Search</span>
        <GlassKbdGroup>
          <GlassKbd>⌘</GlassKbd>
          <GlassKbd>K</GlassKbd>
        </GlassKbdGroup>
      </div>
      <div className="cpreview-list-row">
        <span>Undo</span>
        <GlassKbdGroup>
          <GlassKbd>⌘</GlassKbd>
          <GlassKbd>Z</GlassKbd>
        </GlassKbdGroup>
      </div>
      <div className="cpreview-list-row">
        <span>Close</span>
        <GlassKbd>esc</GlassKbd>
      </div>
    </GlassPanel>
  );
}

const RELEASE_NOTES = [
  { title: 'Version 2.6', detail: 'Search finds files by their contents.' },
  { title: 'Version 2.5', detail: 'Shared folders sync in the background.' },
  { title: 'Version 2.4', detail: 'Pin a project to keep it at the top.' },
  { title: 'Version 2.3', detail: 'Undo now reaches back a whole day.' },
  { title: 'Version 2.2', detail: 'Export a board as a single image.' },
  { title: 'Version 2.1', detail: 'Comments show who has read them.' },
];

// The notes overflow the card, so the bar shows whenever the area can scroll ("auto") and the
// preview and its share card both show the glass thumb; the component's own default is "hover".
function ScrollAreaDemo() {
  return (
    <GlassPanel className="cpreview-scroll" variant="card">
      <GlassScrollArea
        className="cpreview-scroll-area"
        type="auto"
        viewportProps={{ 'aria-label': 'Release notes', role: 'region', tabIndex: 0 }}
      >
        <ul className="cpreview-scroll-list" role="list">
          {RELEASE_NOTES.map((note) => (
            <li key={note.title}>
              <strong>{note.title}</strong>
              <span>{note.detail}</span>
            </li>
          ))}
        </ul>
      </GlassScrollArea>
    </GlassPanel>
  );
}

const COMMAND_GROUPS = [
  {
    commands: [
      { keys: ['⌘', 'N'], label: 'New file' },
      { keys: ['⌘', 'O'], label: 'Open recent' },
      { keys: [], label: 'Copy link' },
    ],
    heading: 'Suggestions',
  },
  {
    commands: [
      { keys: ['⌘', ','], label: 'Preferences' },
      { keys: [], label: 'Switch theme' },
    ],
    heading: 'Settings',
  },
];

function CommandDemo() {
  const [open, setOpen] = useState(false);
  const announce = useReleaseFeedback();

  return (
    <>
      <GlassButton onClick={() => setOpen(true)}>Open command menu</GlassButton>
      <GlassCommandDialog onOpenChange={setOpen} open={open}>
        <GlassCommand label="Commands">
          <GlassCommandInput placeholder="Type a command or search…" />
          <GlassCommandList>
            <GlassCommandEmpty>No results found.</GlassCommandEmpty>
            {COMMAND_GROUPS.map((group, index) => (
              <div key={group.heading}>
                {index > 0 ? <GlassCommandSeparator /> : null}
                <GlassCommandGroup heading={group.heading}>
                  {group.commands.map((command) => (
                    <GlassCommandItem
                      key={command.label}
                      onSelect={() => {
                        setOpen(false);
                        announce(`${command.label} chosen.`);
                      }}
                    >
                      {command.label}
                      {command.keys.length ? (
                        <GlassCommandShortcut>
                          <GlassKbdGroup>
                            {command.keys.map((key) => (
                              <GlassKbd key={key}>{key}</GlassKbd>
                            ))}
                          </GlassKbdGroup>
                        </GlassCommandShortcut>
                      ) : null}
                    </GlassCommandItem>
                  ))}
                </GlassCommandGroup>
              </div>
            ))}
          </GlassCommandList>
        </GlassCommand>
      </GlassCommandDialog>
    </>
  );
}

function BreadcrumbDemo() {
  const announce = useReleaseFeedback();

  return (
    <GlassPanel className="cpreview-bar" variant="pill">
      <GlassBreadcrumb>
        <GlassBreadcrumbItem>
          <GlassBreadcrumbLink
            href="#home"
            onClick={(event) => {
              event.preventDefault();
              announce('Home chosen.');
            }}
          >
            Home
          </GlassBreadcrumbLink>
        </GlassBreadcrumbItem>
        <GlassBreadcrumbItem>
          <GlassMenu>
            <GlassMenuTrigger asChild>
              <GlassBreadcrumbEllipsis />
            </GlassMenuTrigger>
            <GlassMenuContent align="start">
              <GlassMenuItem onSelect={() => announce('Docs chosen.')}>Docs</GlassMenuItem>
              <GlassMenuItem onSelect={() => announce('Components chosen.')}>
                Components
              </GlassMenuItem>
            </GlassMenuContent>
          </GlassMenu>
        </GlassBreadcrumbItem>
        <GlassBreadcrumbItem>
          <GlassBreadcrumbPage>Breadcrumb</GlassBreadcrumbPage>
        </GlassBreadcrumbItem>
      </GlassBreadcrumb>
    </GlassPanel>
  );
}

function PaginationDemo() {
  const [page, setPage] = useState(5);
  const announce = useReleaseFeedback();

  return (
    <GlassPanel className="cpreview-bar" variant="pill">
      <GlassPagination
        onPageChange={(next) => {
          setPage(next);
          announce(`Page ${next}.`);
        }}
        page={page}
        pageCount={12}
        siblingCount={0}
      />
    </GlassPanel>
  );
}

function SceneDemo() {
  const announce = useReleaseFeedback();

  return <SceneExample onAction={announce} />;
}

// The homepage desk on the laptop's screen. A gallery tile shows it without the controls.
function LaptopDemo() {
  const quiet = useContext(QuietDemos);

  return <LaptopShowcase quiet={quiet} />;
}

function PhoneDuoDemo() {
  const quiet = useContext(QuietDemos);

  return <PhoneDuoShowcase quiet={quiet} />;
}

// The reveal plays once as it comes into view; a gallery tile shows it without its timeline.
function LogoRevealDemo() {
  const quiet = useContext(QuietDemos);

  return <LogoRevealShowcase quiet={quiet} />;
}

// One stroked 24-point glyph, for the demos' nav items, tiles and row actions.
function LineIcon({ d }: { d: string }) {
  return (
    <svg
      aria-hidden
      fill="none"
      height="18"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width="18"
    >
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  calendar:
    'M5 6.5h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1ZM4 10.5h16M8.5 4v4M15.5 4v4',
  chart: 'M5 19v-7M12 19V5M19 19v-5',
  doc: 'M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5ZM9.5 12h5M9.5 15.5h5',
  folder:
    'M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5Z',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M6 18l1.8-1.8M16.2 7.8 18 6',
  home: 'M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4v-5.5H9V20H5a1 1 0 0 1-1-1Z',
  inbox: 'M4 13.5h4.5L10 16h4l1.5-2.5H20M5.5 6h13l1.5 7.5V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4.5Z',
  replay: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.7h3.7',
  tasks: 'M5 7.5 6.5 9 9 6.5M5 15.5 6.5 17 9 14.5M12 8h7M12 16h7',
};

const MONTHS = ['June', 'July', 'August', 'September'];

const MONTHLY_REVENUE = [8294.4, 12480.75, 9612.1, 15903.2];

function AnimatedNumberDemo() {
  const [month, setMonth] = useState(0);
  const announce = useReleaseFeedback();

  return (
    <GlassPanel className="cpreview-figure" variant="card">
      <span className="cpreview-figure-label">Revenue in {MONTHS[month]}</span>
      <GlassAnimatedNumber
        className="cpreview-figure-value"
        format={{ style: 'currency', currency: 'USD' }}
        from={0}
        start="in-view"
        value={MONTHLY_REVENUE[month]}
      />
      <GlassButton
        onClick={() => {
          const next = (month + 1) % MONTHS.length;

          setMonth(next);
          announce(`${MONTHS[next]} chosen.`);
        }}
        size="sm"
        variant="soft"
      >
        Next month
      </GlassButton>
    </GlassPanel>
  );
}

function CopyFieldDemo() {
  const quiet = useContext(QuietDemos);

  return (
    <div className="cpreview-stack cpreview-stack--wide">
      <GlassCopyField
        buttonLabel="Copy install command"
        label="Install command"
        mono
        prefix="$"
        value="npx shadcn@4.14.1 add @glassyui/glass-copy-field"
      />
      {quiet ? null : (
        <GlassCopyField
          buttonVariant="prominent"
          copyLabel="Copy link"
          copyValue="https://example.com/invite/maya"
          label="Your invite link"
          layout="split"
          value="example.com/invite/maya"
        />
      )}
    </div>
  );
}

function StoreButtonDemo() {
  const announce = useReleaseFeedback();

  const handOff = (platform: GlassStorePlatform) =>
    announce(`Scan the code with your ${platform === 'ios' ? 'iPhone' : 'Android phone'}.`);

  return (
    <div className="cpreview-row cpreview-row--center">
      <GlassStoreButton href="#ios" onDesktop={handOff} platform="ios" />
      <GlassStoreButton href="#android" onDesktop={handOff} platform="android" />
    </div>
  );
}

const SIDEBAR_PAGES = [
  { id: 'overview', label: 'Overview', icon: ICONS.home },
  { id: 'inbox', label: 'Inbox', icon: ICONS.inbox, badge: '12', badgeLabel: '12 new' },
  { id: 'reports', label: 'Reports', icon: ICONS.chart },
];

const SIDEBAR_WORKSPACE = [
  { id: 'projects', label: 'Projects', icon: ICONS.folder },
  { id: 'settings', label: 'Settings', icon: ICONS.gear },
];

function SidebarDemo() {
  const quiet = useContext(QuietDemos);
  const [current, setCurrent] = useState('overview');
  const announce = useReleaseFeedback();

  const item = (page: (typeof SIDEBAR_PAGES)[number]) => (
    <GlassSidebarItem
      active={current === page.id}
      badge={page.badge}
      badgeLabel={page.badgeLabel}
      icon={<LineIcon d={page.icon} />}
      key={page.id}
      onClick={() => {
        setCurrent(page.id);
        announce(`${page.label} chosen.`);
      }}
    >
      {page.label}
    </GlassSidebarItem>
  );

  return (
    <GlassSidebar
      className="cpreview-sidebar"
      collapsible={!quiet}
      header={<span className="cpreview-sidebar-brand">Larkmere</span>}
      label="Dashboard"
    >
      <GlassSidebarGroup>{SIDEBAR_PAGES.map(item)}</GlassSidebarGroup>
      {quiet ? null : (
        <GlassSidebarGroup collapsible label="Workspace">
          {SIDEBAR_WORKSPACE.map(item)}
        </GlassSidebarGroup>
      )}
    </GlassSidebar>
  );
}

const CHANGELOG: GlassTimelineItem[] = [
  {
    id: 'replay',
    time: 'Nov 28, 2026',
    dateTime: '2026-11-28',
    tone: 'green',
    tag: 'New',
    title: 'Replay events by time range',
    details: (
      <p>Send up to 30 days of events to any endpoint again, from the dashboard or the API.</p>
    ),
    defaultOpen: true,
  },
  {
    id: 'limits',
    time: 'Nov 12, 2026',
    dateTime: '2026-11-12',
    tone: 'blue',
    tag: 'Improved',
    title: 'Rate limits per endpoint',
  },
  {
    id: 'order',
    time: 'Oct 30, 2026',
    dateTime: '2026-10-30',
    tone: 'orange',
    tag: 'Fixed',
    title: 'Retries keep their original order',
  },
];

function TimelineDemo() {
  const quiet = useContext(QuietDemos);

  return (
    <GlassPanel className="cpreview-timeline" variant="card">
      <GlassTimeline items={quiet ? CHANGELOG.slice(0, 2) : CHANGELOG} />
    </GlassPanel>
  );
}

const CHART_DAYS = Array.from({ length: 14 }, (_, index) => `${16 + index} Nov`);

const CHART_TICKS = [
  { index: 0, label: '16 Nov' },
  { index: 7, label: '23 Nov' },
  { index: 13, label: '29 Nov' },
];

const CHART_SERIES = {
  users: {
    label: 'Daily active users',
    unit: 'active users',
    data: [4012, 4188, 4301, 4250, 4480, 4620, 4812, 4705, 4890, 5034, 4968, 5150, 5288, 5402],
    previous: [3820, 3901, 3975, 3940, 4102, 4215, 4300, 4260, 4390, 4455, 4410, 4560, 4630, 4701],
  },
  sessions: {
    label: 'Daily sessions',
    unit: 'sessions',
    data: [6120, 6380, 6295, 6540, 6810, 6702, 7015, 6930, 7240, 7390, 7310, 7580, 7702, 7864],
    previous: [5640, 5802, 5760, 5915, 6120, 6080, 6290, 6215, 6402, 6518, 6470, 6655, 6740, 6890],
  },
};

const formatCount = (value: number) => Math.round(value).toLocaleString('en-US');

function LineChartDemo() {
  const quiet = useContext(QuietDemos);
  const [metric, setMetric] = useState<keyof typeof CHART_SERIES>('users');
  const announce = useReleaseFeedback();
  const series = CHART_SERIES[metric];

  if (quiet) {
    return (
      <GlassPanel className="cpreview-spark" variant="card">
        <span className="cpreview-figure-label">Active users</span>
        <strong className="cpreview-spark-value">{formatCount(series.data.at(-1) ?? 0)}</strong>
        <GlassSparkline
          data={series.data}
          formatValue={formatCount}
          label="Daily active users, last 14 days"
        />
      </GlassPanel>
    );
  }

  return (
    <GlassPanel className="cpreview-chart" variant="card">
      <GlassSegmentedControl
        aria-label="Metric"
        onValueChange={(next) => {
          const key = next === 'sessions' ? 'sessions' : 'users';

          setMetric(key);
          announce(`${CHART_SERIES[key].label} shown.`);
        }}
        value={metric}
      >
        <GlassSegmentedControlItem value="users">Users</GlassSegmentedControlItem>
        <GlassSegmentedControlItem value="sessions">Sessions</GlassSegmentedControlItem>
      </GlassSegmentedControl>
      <GlassLineChart
        compare={series.previous}
        data={series.data}
        formatIndex={(index) => CHART_DAYS[index]}
        formatValue={formatCount}
        label={series.label}
        valueLabel={series.unit}
        xTicks={CHART_TICKS}
      />
    </GlassPanel>
  );
}

const UPTIME_INCIDENTS = new Map([
  [23, { uptime: 99.31 }],
  [52, { uptime: 97.4, note: 'Webhooks delayed for 37 minutes' }],
  [71, { uptime: 99.82 }],
]);

const UPTIME_DAYS: GlassUptimeDay[] = Array.from({ length: 90 }, (_, index) => {
  const incident = UPTIME_INCIDENTS.get(index);

  return {
    date: new Date(Date.UTC(2026, 8, 1 + index)).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
    uptime: incident?.uptime ?? 100,
    incidents: incident ? 1 : 0,
    note: incident && 'note' in incident ? incident.note : undefined,
  };
});

function UptimeBarDemo() {
  const quiet = useContext(QuietDemos);
  const days = quiet ? UPTIME_DAYS.slice(-45) : UPTIME_DAYS;

  return (
    <GlassPanel className="cpreview-uptime" variant="card">
      <div className="cpreview-uptime-head">
        <strong>API</strong>
        <span>99.96% uptime</span>
      </div>
      <GlassUptimeBar days={days} label={`API uptime, last ${days.length} days`} />
      <div aria-hidden className="cpreview-uptime-scale">
        <span>{days.length} days ago</span>
        <span>Today</span>
      </div>
    </GlassPanel>
  );
}

type EventRow = {
  endpoint: string;
  id: string;
  latency: number;
  status: 'Delivered' | 'Failed' | 'Retrying';
};

const EVENT_TONES: Record<EventRow['status'], GlassBadgeTone> = {
  Delivered: 'green',
  Failed: 'red',
  Retrying: 'orange',
};

const EVENTS: EventRow[] = [
  { id: 'evt_8f2a41', status: 'Delivered', endpoint: '/hooks/orders', latency: 182 },
  { id: 'evt_8f2a3c', status: 'Retrying', endpoint: '/hooks/billing', latency: 2410 },
  { id: 'evt_8f2a37', status: 'Delivered', endpoint: '/hooks/orders', latency: 96 },
  { id: 'evt_8f2a30', status: 'Failed', endpoint: '/hooks/crm', latency: 5000 },
  { id: 'evt_8f2a2b', status: 'Delivered', endpoint: '/hooks/billing', latency: 141 },
  { id: 'evt_8f2a26', status: 'Delivered', endpoint: '/hooks/orders', latency: 203 },
  { id: 'evt_8f2a1f', status: 'Delivered', endpoint: '/hooks/crm', latency: 318 },
];

const EVENT_COLUMNS: GlassDataTableColumn<EventRow>[] = [
  {
    key: 'id',
    header: 'Event',
    render: (row) => row.id,
    mono: true,
    sortValue: (row) => row.id,
    stackAs: 'title',
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => (
      <GlassBadge dot tone={EVENT_TONES[row.status]}>
        {row.status}
      </GlassBadge>
    ),
    sortValue: (row) => row.status,
  },
  {
    key: 'endpoint',
    header: 'Endpoint',
    render: (row) => row.endpoint,
    mono: true,
    hideBelow: 'sm',
  },
  {
    key: 'latency',
    header: 'Latency',
    render: (row) => `${row.latency.toLocaleString('en-US')} ms`,
    align: 'end',
    mono: true,
    sortValue: (row) => row.latency,
  },
];

function DataTableDemo() {
  const quiet = useContext(QuietDemos);
  const [busy, setBusy] = useState<string | null>(null);
  const announce = useReleaseFeedback();

  const replay = (id: string) => {
    setBusy(id);
    window.setTimeout(() => {
      setBusy(null);
      announce(`${id} sent again.`);
    }, 900);
  };

  return (
    <GlassDataTable
      caption="Recent events"
      className="cpreview-table"
      columns={EVENT_COLUMNS}
      defaultSort={{ key: 'id', direction: 'descending' }}
      pageSize={quiet ? 3 : 5}
      rowAction={(row) => (
        <GlassTableAction
          aria-label={`Replay ${row.id}`}
          busy={busy === row.id}
          icon={<LineIcon d={ICONS.replay} />}
          onClick={() => replay(row.id)}
        >
          Replay
        </GlassTableAction>
      )}
      rowKey={(row) => row.id}
      rowLabel={(row) => row.id}
      rows={EVENTS}
      selectable={!quiet}
      selectionActions={(selection) => (
        <GlassTableAction
          disabled={selection.keys.length === 0}
          onClick={() => {
            announce(`${selection.keys.length} events sent again.`);
            selection.clear();
          }}
        >
          Replay selected
        </GlassTableAction>
      )}
      stackBelow="sm"
    />
  );
}

function PricingTableDemo() {
  const quiet = useContext(QuietDemos);
  const announce = useReleaseFeedback();

  const plans: GlassPricingPlan[] = [
    {
      id: 'starter',
      name: 'Starter',
      description: 'For your first thousand users.',
      price: 0,
      billing: { monthly: 'Free for as long as you like', yearly: 'Free for as long as you like' },
      features: ['1M events a month', '3 seats', 'Community support'],
      cta: { label: 'Start free', onClick: () => announce('Starter chosen.') },
    },
    {
      id: 'growth',
      name: 'Growth',
      description: 'For teams finding their fit.',
      price: { monthly: 49, yearly: 39 },
      billing: { monthly: 'Billed monthly', yearly: 'Billed $468 a year' },
      features: ['10M events a month', 'Unlimited seats', 'Email support'],
      cta: { label: 'Start a trial', onClick: () => announce('Growth chosen.') },
    },
  ];

  return (
    <GlassPricingTable
      className="cpreview-pricing"
      defaultPeriod="yearly"
      featured="growth"
      featuredLabel="Most teams pick this"
      onPeriodChange={(period) =>
        announce(`${period === 'yearly' ? 'Yearly' : 'Monthly'} prices shown.`)
      }
      per="per month"
      plans={quiet ? plans.slice(1) : plans}
      saving="2 months free"
    />
  );
}

const COMPARE_COLUMNS: GlassComparisonColumn[] = [
  { id: 'solo', label: 'Solo', sub: 'Free' },
  { id: 'studio', label: 'Studio', sub: '$12 a month' },
  { id: 'practice', label: 'Practice', sub: '$29 a month' },
];

const COMPARE_GROUPS: GlassComparisonGroup[] = [
  {
    label: 'Fees',
    rows: [
      {
        label: 'Card payments',
        values: { solo: '1.4% + 20¢', studio: '1.1% + 20¢', practice: '0.9% + 20¢' },
      },
      { label: 'Bank transfers', values: { solo: '0.5%', studio: 'Free', practice: 'Free' } },
    ],
  },
  {
    label: 'Getting paid',
    rows: [
      { label: 'Clients cover card fees', values: { solo: true, studio: true, practice: true } },
      { label: 'Automatic reminders', values: { solo: false, studio: true, practice: true } },
      { label: 'Deposits and instalments', values: { solo: false, studio: false, practice: true } },
    ],
  },
];

function ComparisonTableDemo() {
  const quiet = useContext(QuietDemos);

  return (
    <GlassComparisonTable
      caption="Plan comparison: fees and features for Solo, Studio and Practice"
      columns={COMPARE_COLUMNS}
      cornerLabel="What you get"
      featured="studio"
      featuredLabel="Popular"
      groups={quiet ? COMPARE_GROUPS.slice(0, 1) : COMPARE_GROUPS}
      initialGroups={quiet ? undefined : 1}
    />
  );
}

function BentoGridDemo() {
  const quiet = useContext(QuietDemos);

  return (
    <GlassBentoGrid className="cpreview-bento" gap={12}>
      <GlassBentoTile
        description="Write together and watch it happen."
        icon={<LineIcon d={ICONS.doc} />}
        minHeight={quiet ? undefined : 180}
        span={{ base: 12, sm: 7 }}
        title="Docs"
      >
        <div aria-hidden className="cpreview-bento-lines">
          <span />
          <span />
          <span />
        </div>
      </GlassBentoTile>
      <GlassBentoTile
        description="Everything due this week."
        icon={<LineIcon d={ICONS.tasks} />}
        interactive
        meta="12 open"
        span={{ base: 12, sm: 5 }}
        title="Tasks"
      />
      {quiet ? null : (
        <GlassBentoTile
          description="Meetings and due dates on one line."
          icon={<LineIcon d={ICONS.calendar} />}
          meta="Next 14 days"
          span={12}
          title="Calendar"
        />
      )}
    </GlassBentoGrid>
  );
}

const CUSTOMERS = ['Bookwren', 'Larkmere', 'Fernhill', 'Tessel', 'Quillon', 'Moraine', 'Halden'];

function MarqueeDemo() {
  const quiet = useContext(QuietDemos);

  return (
    <GlassMarquee
      className="cpreview-marquee"
      gap={44}
      label="Customers"
      pauseControl={!quiet}
      staticBelow={0}
    >
      {CUSTOMERS.map((name) => (
        <span className="cpreview-wordmark" key={name}>
          {name}
        </span>
      ))}
    </GlassMarquee>
  );
}

function QuoteDemo() {
  const quiet = useContext(QuietDemos);

  return (
    <GlassQuote
      author={{ name: 'Priya Raman', role: 'Watercolour Foundations' }}
      className="cpreview-quote"
      metric={{ value: '$41.2k', label: 'first cohort' }}
      size={quiet ? 'sm' : 'md'}
    >
      Our first cohort sold out in nine days, and the second filled from the waitlist.
    </GlassQuote>
  );
}

const SERVICES = ['API', 'Dashboard', 'Webhooks'];

function AppWindowDemo() {
  const quiet = useContext(QuietDemos);

  return (
    <GlassAppWindow
      className="cpreview-window"
      label="Preview of a status page"
      url="status.example.com"
      variant="browser"
    >
      <div className="cpreview-status">
        <GlassBadge dot="halo" tone="green">
          All systems operational
        </GlassBadge>
        <ul>
          {(quiet ? SERVICES.slice(0, 2) : SERVICES).map((service) => (
            <li key={service}>
              <span>{service}</span>
              <span>Operational</span>
            </li>
          ))}
        </ul>
      </div>
    </GlassAppWindow>
  );
}

const CODE_FILES: GlassCodeFile[] = [
  {
    id: 'node',
    label: 'Node',
    filename: 'send.ts',
    language: 'ts',
    code: `import { Client } from './client';

const client = new Client(process.env.API_KEY);

await client.events.send({
  type: 'order.paid',
  data: { id: 'ord_4821', total: 8294 },
});`,
  },
  {
    id: 'python',
    label: 'Python',
    filename: 'send.py',
    language: 'python',
    code: `import os
from client import Client

client = Client(os.environ["API_KEY"])

client.events.send(
    type="order.paid",
    data={"id": "ord_4821", "total": 8294},
)`,
  },
  {
    id: 'shell',
    label: 'Shell',
    filename: 'send.sh',
    language: 'sh',
    code: `curl https://api.example.com/v1/events \\
  -H "Authorization: Bearer $API_KEY" \\
  -d type=order.paid \\
  -d "data[id]=ord_4821" \\
  -d "data[total]=8294"`,
  },
];

function CodeWindowDemo() {
  const quiet = useContext(QuietDemos);
  const announce = useReleaseFeedback();

  return (
    <GlassCodeWindow
      className="cpreview-code"
      files={quiet ? CODE_FILES.slice(0, 1) : CODE_FILES}
      filesLabel="SDK language"
      label="Sending an event"
      onFileChange={(id) =>
        announce(`${CODE_FILES.find((file) => file.id === id)?.label ?? id} shown.`)
      }
      typeIn
    />
  );
}

function PhoneDemo() {
  const quiet = useContext(QuietDemos);
  const [screen, setScreen] = useState(0);
  const announce = useReleaseFeedback();

  const show = (next: number, name: string) => {
    setScreen(next);
    announce(`${name} screen shown.`);
  };

  return (
    <GlassPhone
      activeScreen={screen}
      aria-label="A habit tracker's Today and Week screens"
      className="cpreview-phone"
      followPointer={quiet ? false : 6}
      screens={[
        <div className="cpreview-phone-screen" key="today">
          <p className="cpreview-phone-title">Today</p>
          <GlassPanel className="cpreview-phone-card" variant="card">
            Stretch for ten minutes
          </GlassPanel>
          <GlassPanel className="cpreview-phone-card" variant="card">
            Read twenty pages
          </GlassPanel>
          <GlassButton onClick={() => show(1, 'Week')} variant="prominent">
            See your week
          </GlassButton>
        </div>,
        <div className="cpreview-phone-screen" key="week">
          <p className="cpreview-phone-title">This week</p>
          <GlassPanel className="cpreview-phone-card" variant="card">
            Five of seven days
          </GlassPanel>
          <GlassButton onClick={() => show(0, 'Today')}>Back to today</GlassButton>
        </div>,
      ]}
      tilt={quiet ? undefined : { x: 5, y: -15, z: 1.5 }}
      wallpaper={<div className="cpreview-phone-wallpaper" />}
    />
  );
}

const DEMOS = {
  'glass-accordion': AccordionDemo,
  'glass-alert': AlertDemo,
  'glass-animated-number': AnimatedNumberDemo,
  'glass-app-window': AppWindowDemo,
  'glass-avatar': AvatarDemo,
  'glass-badge': BadgeDemo,
  'glass-bento-grid': BentoGridDemo,
  'glass-breadcrumb': BreadcrumbDemo,
  'glass-button': ButtonDemo,
  'glass-checkbox': CheckboxDemo,
  'glass-code-window': CodeWindowDemo,
  'glass-command': CommandDemo,
  'glass-comparison-table': ComparisonTableDemo,
  'glass-copy-field': CopyFieldDemo,
  'glass-data-table': DataTableDemo,
  'glass-dialog': DialogDemo,
  'glass-dock': DockDemo,
  'glass-header': HeaderDemo,
  'glass-input': InputDemo,
  'glass-kbd': KbdDemo,
  'glass-lens': LensExample,
  'glass-laptop': LaptopDemo,
  'glass-line-chart': LineChartDemo,
  'glass-logo-reveal': LogoRevealDemo,
  'glass-marquee': MarqueeDemo,
  'glass-menu': MenuDemo,
  'glass-pagination': PaginationDemo,
  'glass-panel': PanelDemo,
  'glass-phone-duo': PhoneDuoDemo,
  'glass-phone': PhoneDemo,
  'glass-popover': PopoverDemo,
  'glass-pricing-table': PricingTableDemo,
  'glass-progress': ProgressDemo,
  'glass-provider': ProviderDemo,
  'glass-quote': QuoteDemo,
  'glass-radio-group': RadioGroupDemo,
  'glass-scene': SceneDemo,
  'glass-scroll-area': ScrollAreaDemo,
  'glass-segmented-control': SegmentedControlDemo,
  'glass-select': SelectDemo,
  'glass-sheet': SheetDemo,
  'glass-sidebar': SidebarDemo,
  'glass-skeleton': SkeletonDemo,
  'glass-slider': SliderDemo,
  'glass-spinner': SpinnerDemo,
  'glass-store-button': StoreButtonDemo,
  'glass-surface': SurfaceDemo,
  'glass-switch': SwitchDemo,
  'glass-tabs': TabsDemo,
  'glass-textarea': TextareaDemo,
  'glass-timeline': TimelineDemo,
  'glass-toast': ToastDemo,
  'glass-tooltip': TooltipDemo,
  'glass-uptime-bar': UptimeBarDemo,
} satisfies Record<string, ComponentType>;

function isDemoId(id: string): id is keyof typeof DEMOS {
  return Object.hasOwn(DEMOS, id);
}

export function ComponentDemo({ id }: { id: string }) {
  if (!isDemoId(id)) throw new Error(`No demo exists for ${id}.`);

  const Demo = DEMOS[id];

  return (
    <div className="docs-release-demo" data-release-demo={id}>
      <Demo />
    </div>
  );
}
