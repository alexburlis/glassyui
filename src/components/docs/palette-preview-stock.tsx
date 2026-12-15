'use client';

import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import * as SliderPrimitive from '@radix-ui/react-slider';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { useId } from 'react';
import type { Ref } from 'react';

/*
  The stock shadcn/ui components inside the shadcn-theme guide's palette preview, drawn in its
  frame by public/guides/shadcn-theme/palette-preview.css. Each class string is the one the CLI's
  new-york file renders (fixtures/shadcn-theme-consumer/new-york/components/ui), with its data-slot
  and variant attributes, because the theme reads exactly those. The switch, checkbox, radio group,
  slider and tabs use the same Radix primitives as the stock files. The select trigger and the open
  menu are drawn as their stock markup, since their Radix content would open on the guide's page.

  scripts/build-palette-preview.mjs compiles the stylesheet from this file's classes: rebuild it
  after changing any class here.
*/

const BUTTON =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const BUTTON_VARIANTS = {
  default: 'bg-primary text-primary-foreground hover:bg-primary/90',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
  outline:
    'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
  ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
  destructive:
    'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40',
};

const BUTTON_SIZE = 'h-9 px-4 py-2 has-[>svg]:px-3';

const BADGE =
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3';

// The stock file merges classes, so its outline badge drops the base's transparent border colour.
const BADGE_VARIANTS = {
  default: 'border-transparent bg-primary text-primary-foreground [a&]:hover:bg-primary/90',
  secondary: 'border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90',
  outline: 'border-border text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
  destructive:
    'border-transparent bg-destructive text-white focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40 [a&]:hover:bg-destructive/90',
};

const CARD = 'flex flex-col gap-6 rounded-xl border bg-card py-6 text-card-foreground shadow-sm';

const CARD_HEADER =
  '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6';

const INPUT =
  'h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40';

const SELECT_TRIGGER =
  "flex w-fit items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground";

const SWITCH =
  'peer group/switch inline-flex shrink-0 items-center rounded-full border border-transparent shadow-xs transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-[1.15rem] data-[size=default]:w-8 data-[size=sm]:h-3.5 data-[size=sm]:w-6 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input dark:data-[state=unchecked]:bg-input/80';

const SWITCH_THUMB =
  'pointer-events-none block rounded-full bg-background ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0 dark:data-[state=checked]:bg-primary-foreground dark:data-[state=unchecked]:bg-foreground';

const CHECKBOX =
  'peer size-4 shrink-0 rounded-[4px] border border-input shadow-xs transition-shadow outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:bg-input/30 dark:aria-invalid:ring-destructive/40 dark:data-[state=checked]:bg-primary';

const RADIO_ITEM =
  'aspect-square size-4 shrink-0 rounded-full border border-input text-primary shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:ring-destructive/40';

const SLIDER =
  'relative flex w-full touch-none items-center select-none data-[disabled]:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col';

const SLIDER_TRACK =
  'relative grow overflow-hidden rounded-full bg-muted data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5';

const SLIDER_RANGE =
  'absolute bg-primary data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full';

const SLIDER_THUMB =
  'block size-4 shrink-0 rounded-full border border-primary bg-white shadow-sm ring-ring/50 transition-[color,box-shadow] hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50';

const TABS_LIST =
  'group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-9 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none bg-muted';

const TABS_TRIGGER = [
  "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 group-data-[variant=default]/tabs-list:data-[state=active]:shadow-sm group-data-[variant=line]/tabs-list:data-[state=active]:shadow-none dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  'group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent',
  'data-[state=active]:bg-background data-[state=active]:text-foreground dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 dark:data-[state=active]:text-foreground',
  'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100',
].join(' ');

const ALERT =
  'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current';

const ALERT_VARIANTS = {
  default: 'bg-card text-card-foreground',
  destructive: 'bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90',
};

const ALERT_TITLE = 'col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight';

const ALERT_DESCRIPTION =
  'col-start-2 grid justify-items-start gap-1 text-sm text-muted-foreground [&_p]:leading-relaxed';

const MENU_CONTENT =
  'z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-[8rem] origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95';

const MENU_ITEM =
  "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[inset]:pl-8 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground data-[variant=destructive]:*:[svg]:text-destructive!";

const KBD =
  "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm bg-muted px-1 font-sans text-xs font-medium text-muted-foreground select-none [&_svg:not([class*='size-'])]:size-3 [[data-slot=tooltip-content]_&]:bg-background/20 [[data-slot=tooltip-content]_&]:text-background dark:[[data-slot=tooltip-content]_&]:bg-background/10";

const LABEL = 'text-sm leading-none font-medium select-none';

type ButtonVariant = keyof typeof BUTTON_VARIANTS;

type BadgeVariant = keyof typeof BADGE_VARIANTS;

function Button({ children, variant }: { children: string; variant: ButtonVariant }) {
  return (
    <button
      type="button"
      data-slot="button"
      data-variant={variant}
      data-size="default"
      className={`${BUTTON} ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZE}`}
    >
      {children}
    </button>
  );
}

function Badge({ children, variant }: { children: string; variant: BadgeVariant }) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      className={`${BADGE} ${BADGE_VARIANTS[variant]}`}
    >
      {children}
    </span>
  );
}

function Icon({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <svg
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  );
}

function Alert({
  children,
  title,
  variant,
}: {
  children: string;
  title: string;
  variant: keyof typeof ALERT_VARIANTS;
}) {
  // The stock alert is role="alert"; a preview of one should not interrupt a screen reader.
  return (
    <div data-slot="alert" className={`${ALERT} ${ALERT_VARIANTS[variant]}`}>
      <Icon className="size-4">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4M12 16h.01" />
      </Icon>
      <div data-slot="alert-title" className={ALERT_TITLE}>
        {title}
      </div>
      <div data-slot="alert-description" className={ALERT_DESCRIPTION}>
        {children}
      </div>
    </div>
  );
}

/** One set of stock components, as a page of a shadcn/ui app would show them. */
function StockKitchen() {
  const id = useId();

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="grid content-start gap-6">
        <div data-slot="card" className={CARD}>
          <div data-slot="card-header" className={CARD_HEADER}>
            <div data-slot="card-title" className="leading-none font-semibold">
              New workspace
            </div>
            <div data-slot="card-description" className="text-sm text-muted-foreground">
              Name it and choose who can see it.
            </div>
          </div>
          <div data-slot="card-content" className="grid gap-4 px-6">
            <div className="grid gap-2">
              <label className={LABEL} htmlFor={`${id}-name`}>
                Name
              </label>
              <input data-slot="input" className={INPUT} id={`${id}-name`} placeholder="Studio" />
            </div>
            <div className="grid gap-2">
              <span className={LABEL}>Visibility</span>
              <button
                type="button"
                role="combobox"
                aria-controls={`${id}-visibility`}
                aria-expanded="false"
                data-slot="select-trigger"
                data-size="default"
                data-state="closed"
                className={SELECT_TRIGGER}
              >
                <span data-slot="select-value" className="pointer-events-none">
                  Members only
                </span>
                <Icon className="size-4 opacity-50">
                  <path d="m6 9 6 6 6-6" />
                </Icon>
              </button>
            </div>
          </div>
          <div
            data-slot="card-footer"
            className="flex items-center justify-end gap-2 px-6 [.border-t]:pt-6"
          >
            <Button variant="outline">Cancel</Button>
            <Button variant="default">Create</Button>
          </div>
        </div>
        <Alert title="Update ready" variant="default">
          Restart to finish installing it.
        </Alert>
        <Alert title="Payment failed" variant="destructive">
          Check the card on file and try again.
        </Alert>
      </div>
      <div className="grid content-start gap-6">
        <div className="flex flex-wrap gap-2">
          <Button variant="default">Save</Button>
          <Button variant="secondary">Draft</Button>
          <Button variant="outline">Share</Button>
          <Button variant="ghost">Skip</Button>
          <Button variant="destructive">Delete</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="default">New</Badge>
          <Badge variant="secondary">Beta</Badge>
          <Badge variant="outline">Draft</Badge>
          <Badge variant="destructive">Overdue</Badge>
        </div>
        <TabsPrimitive.Root
          data-slot="tabs"
          data-orientation="horizontal"
          defaultValue="week"
          orientation="horizontal"
          className="group/tabs flex gap-2 data-[orientation=horizontal]:flex-col"
        >
          <TabsPrimitive.List data-slot="tabs-list" data-variant="default" className={TABS_LIST}>
            <TabsPrimitive.Trigger data-slot="tabs-trigger" value="week" className={TABS_TRIGGER}>
              Week
            </TabsPrimitive.Trigger>
            <TabsPrimitive.Trigger data-slot="tabs-trigger" value="month" className={TABS_TRIGGER}>
              Month
            </TabsPrimitive.Trigger>
            <TabsPrimitive.Trigger data-slot="tabs-trigger" value="year" className={TABS_TRIGGER}>
              Year
            </TabsPrimitive.Trigger>
          </TabsPrimitive.List>
          {['week', 'month', 'year'].map((value) => (
            <TabsPrimitive.Content
              data-slot="tabs-content"
              key={value}
              value={value}
              className="flex-1 text-sm text-muted-foreground outline-none"
            >
              Search the {value} with{' '}
              <kbd data-slot="kbd" className={KBD}>
                ⌘K
              </kbd>
            </TabsPrimitive.Content>
          ))}
        </TabsPrimitive.Root>
        <div className="grid gap-4">
          <div className="flex items-center gap-3">
            <SwitchPrimitive.Root
              data-slot="switch"
              data-size="default"
              defaultChecked
              id={`${id}-alerts`}
              className={SWITCH}
            >
              <SwitchPrimitive.Thumb data-slot="switch-thumb" className={SWITCH_THUMB} />
            </SwitchPrimitive.Root>
            <label className={LABEL} htmlFor={`${id}-alerts`}>
              Alerts
            </label>
          </div>
          <div className="flex items-center gap-3">
            <SwitchPrimitive.Root
              data-slot="switch"
              data-size="default"
              id={`${id}-digest`}
              className={SWITCH}
            >
              <SwitchPrimitive.Thumb data-slot="switch-thumb" className={SWITCH_THUMB} />
            </SwitchPrimitive.Root>
            <label className={LABEL} htmlFor={`${id}-digest`}>
              Weekly digest
            </label>
          </div>
          <div className="flex items-center gap-3">
            <CheckboxPrimitive.Root
              data-slot="checkbox"
              defaultChecked
              id={`${id}-terms`}
              className={CHECKBOX}
            >
              <CheckboxPrimitive.Indicator
                data-slot="checkbox-indicator"
                className="grid place-content-center text-current transition-none"
              >
                <Icon className="size-3.5">
                  <path d="M20 6 9 17l-5-5" />
                </Icon>
              </CheckboxPrimitive.Indicator>
            </CheckboxPrimitive.Root>
            <label className={LABEL} htmlFor={`${id}-terms`}>
              Share usage reports
            </label>
          </div>
          <RadioGroupPrimitive.Root
            aria-label="Density"
            data-slot="radio-group"
            defaultValue="comfortable"
            className="grid gap-3"
          >
            {['comfortable', 'compact'].map((value) => (
              <div className="flex items-center gap-3" key={value}>
                <RadioGroupPrimitive.Item
                  data-slot="radio-group-item"
                  id={`${id}-${value}`}
                  value={value}
                  className={RADIO_ITEM}
                >
                  <RadioGroupPrimitive.Indicator
                    data-slot="radio-group-indicator"
                    className="relative flex items-center justify-center"
                  >
                    <svg
                      aria-hidden
                      className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 fill-primary"
                      viewBox="0 0 24 24"
                    >
                      <circle cx="12" cy="12" r="10" />
                    </svg>
                  </RadioGroupPrimitive.Indicator>
                </RadioGroupPrimitive.Item>
                <label className={`${LABEL} capitalize`} htmlFor={`${id}-${value}`}>
                  {value}
                </label>
              </div>
            ))}
          </RadioGroupPrimitive.Root>
          <SliderPrimitive.Root
            data-slot="slider"
            defaultValue={[60]}
            max={100}
            min={0}
            className={SLIDER}
          >
            <SliderPrimitive.Track data-slot="slider-track" className={SLIDER_TRACK}>
              <SliderPrimitive.Range data-slot="slider-range" className={SLIDER_RANGE} />
            </SliderPrimitive.Track>
            <SliderPrimitive.Thumb
              aria-label="Volume"
              data-slot="slider-thumb"
              className={SLIDER_THUMB}
            />
          </SliderPrimitive.Root>
        </div>
        <div
          aria-label="Account"
          aria-orientation="vertical"
          data-side="bottom"
          data-slot="dropdown-menu-content"
          data-state="open"
          role="menu"
          className={`${MENU_CONTENT} w-56`}
        >
          <div data-slot="dropdown-menu-label" className="px-2 py-1.5 text-sm font-medium">
            Account
          </div>
          <div
            role="separator"
            data-slot="dropdown-menu-separator"
            className="-mx-1 my-1 h-px bg-border"
          />
          {['Profile', 'Billing', 'Settings'].map((item) => (
            <div
              data-slot="dropdown-menu-item"
              data-variant="default"
              key={item}
              role="menuitem"
              tabIndex={-1}
              className={MENU_ITEM}
            >
              {item}
            </div>
          ))}
          <div
            data-slot="dropdown-menu-item"
            data-variant="destructive"
            role="menuitem"
            tabIndex={-1}
            className={MENU_ITEM}
          >
            Sign out
          </div>
        </div>
      </div>
    </div>
  );
}

export type PreviewBackdrop = 'plain' | 'image';

const WALLPAPER = {
  light: 'url(/wallpapers/vermilion-light.svg) center / cover',
  dark: 'url(/wallpapers/vermilion-dark.svg) center / cover',
};

/**
 * The frame's whole page: the light preview reads the palette on the frame's root, as an app's
 * `:root` does, and the dark preview its own `.dark` section.
 */
export function PalettePreviewPage({
  backdrop,
  content,
  dark,
  showDark,
}: {
  backdrop: PreviewBackdrop;
  content: Ref<HTMLDivElement>;
  dark: Ref<HTMLElement>;
  showDark: boolean;
}) {
  return (
    <div ref={content}>
      <section
        aria-label="Light"
        className="bg-background p-4 text-foreground sm:p-6"
        style={backdrop === 'image' ? { background: WALLPAPER.light } : undefined}
      >
        <p className="mb-4 text-xs font-medium text-muted-foreground">Light · :root</p>
        <StockKitchen />
      </section>
      {showDark ? (
        <section
          aria-label="Dark"
          className="dark bg-background p-4 text-foreground sm:p-6"
          ref={dark}
          style={backdrop === 'image' ? { background: WALLPAPER.dark } : undefined}
        >
          <p className="mb-4 text-xs font-medium text-muted-foreground">Dark · .dark</p>
          <StockKitchen />
        </section>
      ) : null}
    </div>
  );
}
