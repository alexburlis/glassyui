# Registry components

The registry exposes 54 source-copy component items and free page templates. The
shadcn registry directory maps `@glassyui`, so an item installs by name with no
mapping:

```bash
npx shadcn@4.14.1 add @glassyui/<item-name>
```

The file lists below are each item's direct files from `registry.json`. The
authoring graph keeps namespaced dependencies; published payloads include their
full source and package closure. `liquid-filters` and the shared CSS ship
through `glass-provider`; neither is a standalone component item.

## Foundation

### `glass-provider`

Files:

- `registry/glassyui/glass-provider.tsx`
- `registry/glassyui/liquid-filters.tsx`
- `registry/glassyui/lib/preferences.ts`
- `registry/glassyui/lib/announcer.tsx`
- `registry/glassyui/styles/liquid.css`

Package dependencies: none.

Registry dependencies: none.

Purpose: app-level material preferences, reduced-motion/transparency attributes,
legacy shared SVG filter definitions, automatic shared CSS activation for
registry installs, and the one polite live region that `useAnnounce` writes to.

### `glass-surface`

Files:

- `registry/glassyui/glass-surface.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/refraction-map.ts`
- `registry/glassyui/lib/slab-optics.ts`
- `registry/glassyui/lib/use-refraction-filter.tsx`
- `registry/glassyui/lib/scene-context.ts`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: low-level glass surface with a hover state, a Chromium edge lens, and
opt-in refraction of a supplied decorative background layer. The layer can use
local surface coordinates or stay aligned to viewport coordinates while the
surface scrolls. Inside a `GlassScene` the scene draws it.

### `glass-panel`

Files:

- `registry/glassyui/glass-panel.tsx`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-surface`.

Purpose: composed panel/card/pill surface for app layouts.

## Controls

### `glass-button`

Files:

- `registry/glassyui/glass-button.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/refraction-map.ts`
- `registry/glassyui/lib/slab-optics.ts`
- `registry/glassyui/lib/use-refraction-filter.tsx`
- `registry/glassyui/lib/scene-context.ts`

Package dependencies: `@radix-ui/react-slot`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: practical action primitive with press state, keyboard state, local
light, glass layers, the Chromium edge lens, four variants, and `asChild` for
links. Inside a `GlassScene` the scene draws it.

### `glass-input`

Files:

- `registry/glassyui/glass-input.tsx`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: text input with label and hint affordances.

### `glass-tabs`

Files:

- `registry/glassyui/glass-tabs.tsx`
- `registry/glassyui/lib/liquid-motion.ts`

Package dependencies: `@radix-ui/react-tabs`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: tabbed navigation and content panels, with a glass indicator that
stretches toward the next tab.

### `glass-switch`

Files:

- `registry/glassyui/glass-switch.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/lib/refraction-map.ts`
- `registry/glassyui/lib/slab-optics.ts`
- `registry/glassyui/lib/use-refraction-filter.tsx`

Package dependencies: `@radix-ui/react-switch`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: on/off switch whose thumb swells into a lens of clear glass while it is
pressed and while it travels: it shows the track and the colour behind it a
little smaller, bends them at a rim in the track's colour and splits them into
colour there, in every engine.

### `glass-slider`

Files:

- `registry/glassyui/glass-slider.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/liquid-motion.ts`

Package dependencies: `@radix-ui/react-slider`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: single-value or range slider with glass thumbs that stretch with drag
speed, and per-thumb names.

### `glass-segmented-control`

Files:

- `registry/glassyui/glass-segmented-control.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/liquid-motion.ts`

Package dependencies: `@radix-ui/react-radio-group`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`, `@glassyui/glass-panel`.

Purpose: single choice among two to six options, with a CSS-positioned glass
indicator that is correct from the first server render, stretches toward the
next option and can be dragged.

### `glass-checkbox`

Files:

- `registry/glassyui/glass-checkbox.tsx`

Package dependencies: `@radix-ui/react-checkbox`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: checkbox whose mark draws itself in and out, with an indeterminate
state, an optional label and a description.

### `glass-radio-group`

Files:

- `registry/glassyui/glass-radio-group.tsx`

Package dependencies: `@radix-ui/react-radio-group`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: options where exactly one is chosen; the dot springs in and shrinks
straight out.

### `glass-textarea`

Files:

- `registry/glassyui/glass-textarea.tsx`
- `registry/glassyui/lib/merge-refs.ts`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: recessed glass field for longer text, with a label, a hint and an
`autoResize` mode that grows up to `maxRows`.

### `glass-select`

Files:

- `registry/glassyui/glass-select.tsx`

Package dependencies: `@radix-ui/react-select`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: recessed trigger that opens a slab of glass, with groups, labels and
separators.

### `glass-copy-field`

Files:

- `registry/glassyui/glass-copy-field.tsx`
- `registry/glassyui/lib/use-copy.ts`
- `registry/glassyui/lib/announcer.tsx`
- `registry/glassyui/styles/copy-field.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-button`.

Purpose: a read-only line with a copy button that confirms in place, for install
commands, keys, links and codes. The button keeps its width as Copy becomes
Copied, the result is announced, and when the browser refuses it selects the
text and names the keys that copy it.

### `glass-store-button`

Files:

- `registry/glassyui/glass-store-button.tsx`
- `registry/glassyui/styles/store-button.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-button`.

Purpose: a two-line app download link on the glass slab, with original phone
glyphs rather than store badges. A pair leads with the visitor's own platform
after hydration, and on a computer `onDesktop` can hand off to a QR code
instead.

## Overlays

### `glass-dialog`

Files:

- `registry/glassyui/glass-dialog.tsx`

Package dependencies: `@radix-ui/react-dialog`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: modal dialog content using raised glass panels.

### `glass-popover`

Files:

- `registry/glassyui/glass-popover.tsx`

Package dependencies: `@radix-ui/react-popover`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: anchored floating content.

### `glass-tooltip`

Files:

- `registry/glassyui/glass-tooltip.tsx`

Package dependencies: `@radix-ui/react-tooltip`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: compact contextual help.

### `glass-sheet`

Files:

- `registry/glassyui/glass-sheet.tsx`

Package dependencies: `@radix-ui/react-dialog`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: modal glass panel that slides in from an edge; bottom sheets drag down
to dismiss.

### `glass-menu`

Files:

- `registry/glassyui/glass-menu.tsx`

Package dependencies: `@radix-ui/react-dropdown-menu`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: dropdown menu, non-modal by default, with shortcuts, checkbox and radio
items, and submenus.

### `glass-command`

Files:

- `registry/glassyui/glass-command.tsx`

Package dependencies: `@radix-ui/react-dialog`, `clsx`, `cmdk`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: searchable command list that filters as you type, alone or in a
launcher dialog near the top of the page.

## Feedback and disclosure

### `glass-toast`

Files:

- `registry/glassyui/glass-toast.tsx`

Package dependencies: `@radix-ui/react-toast`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: transient notification surface with a dismiss button, an action pill
and swipe to dismiss.

### `glass-accordion`

Files:

- `registry/glassyui/glass-accordion.tsx`

Package dependencies: `@radix-ui/react-accordion`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: collapsible content sections.

### `glass-badge`

Files:

- `registry/glassyui/glass-badge.tsx`
- `registry/glassyui/styles/badge.css`

Package dependencies: `@radix-ui/react-slot`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: tinted glass label for status, counts and categories, with text held to
4.5:1 contrast in every tone. It can carry a haloed or pulsing status dot, a
shorter label for narrow screens, and render as a link through `asChild`.

### `glass-progress`

Files:

- `registry/glassyui/glass-progress.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/use-in-view.ts`
- `registry/glassyui/styles/progress.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-badge`.

Purpose: glass track with a fill that slides to its value, or holds a short fill
when the length is unknown. `variant="ring"` draws a ring with its value or
children in the middle, tones colour the fill, `completeTone` marks a finished
value, and the fill can wait to start until it scrolls into view.

### `glass-spinner`

Files:

- `registry/glassyui/glass-spinner.tsx`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: ring with a fading tail for short waits; it takes the surrounding text
colour.

### `glass-skeleton`

Files:

- `registry/glassyui/glass-skeleton.tsx`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: quiet glass placeholder with a slow sheen, as a block, a circle or a
stack of text lines.

### `glass-alert`

Files:

- `registry/glassyui/glass-alert.tsx`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: short message in tinted glass with four tones and an optional dismiss,
with text held to 4.5:1 contrast in every tone.

## Navigation and effects

### `glass-header`

Files:

- `registry/glassyui/glass-header.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/styles/header.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-surface`.

Purpose: a floating glass capsule with a brand, navigation links and actions.
The header is 56px tall and up to 920px wide, inset 14px from the top. Links
move into a keyboard-accessible Menu disclosure when the capsule is narrower
than 780px. Escape returns focus to Menu, and choosing a link closes the
disclosure. The capsule is lightly frosted glass that bends the page at its rim;
the `--lg-header-*` tokens tint and dim it so links keep 4.5:1 over any
backdrop. `position="static"` embeds the header in a layout or preview. Both
placements follow the shared theme, glass mode, thickness and reduced
transparency preferences. `condenseOnScroll` opens a fixed header out across the
top of the page without glass, up to 1200px wide, and springs it into the
capsule once the page scrolls 8px; back at the top it opens again. The glass
forms and thins on its own layers, the lens waits until the capsule settles, and
reduced motion switches shape without moving. Before hydration the scroll
position alone picks the shape where the browser has scroll-driven animations.

### `glass-dock`

Files:

- `registry/glassyui/glass-dock.tsx`

Package dependencies: `@radix-ui/react-slot`, `clsx`.

Registry dependencies: `@glassyui/glass-surface`.

Purpose: row of app icons on a glass shelf that name themselves on hover.

### `glass-avatar`

Files:

- `registry/glassyui/glass-avatar.tsx`
- `registry/glassyui/styles/avatar.css`

Package dependencies: `@radix-ui/react-avatar`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: round photo that falls back to coloured initials, with a presence dot
and stacked groups; initials keep 4.5:1 contrast on every colour. A group can
speak one summary instead of every name, choose which avatar sits on top and fan
apart on hover.

### `glass-kbd`

Files:

- `registry/glassyui/glass-kbd.tsx`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: keycap for shortcuts in menus, hints and docs.

### `glass-scroll-area`

Files:

- `registry/glassyui/glass-scroll-area.tsx`

Package dependencies: `@radix-ui/react-scroll-area`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: scroll container whose thin glass scrollbar shows on hover and while
scrolling.

### `glass-breadcrumb`

Files:

- `registry/glassyui/glass-breadcrumb.tsx`

Package dependencies: `@radix-ui/react-slot`, `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: the trail to the current page, with router-friendly links and an
ellipsis button that can open a menu of folded steps.

### `glass-pagination`

Files:

- `registry/glassyui/glass-pagination.tsx`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: numbered pages with previous and next, folding long runs into an
ellipsis.

### `glass-sidebar`

Files:

- `registry/glassyui/glass-sidebar.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/styles/sidebar.css`

Package dependencies: `@radix-ui/react-slot`, `clsx`.

Registry dependencies: `@glassyui/glass-panel`, `@glassyui/glass-sheet`,
`@glassyui/glass-tooltip`, `@glassyui/glass-badge`, `@glassyui/glass-button`.

Purpose: a glass navigation column for app shells and docs, with grouped items,
badges, collapsible groups, an icon-only rail with tooltips and roving arrow-key
focus. Below its `mobileBelow` breakpoint it becomes a bar that opens the same
items in a Glass Sheet.

### `glass-lens`

Files:

- `registry/glassyui/glass-lens.tsx`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-surface`.

Purpose: draggable, keyboard-movable magnifier whose rim bends the content
beneath it in every engine.

### `glass-scene`

Files:

- `registry/glassyui/glass-scene.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/scene-context.ts`
- `registry/glassyui/lib/scene-renderer.ts`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/lib/slab-optics.ts`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: draws the surfaces, panels, buttons and drops inside it as thick
bevelled glass that bends and splits a backdrop image and melts together, with
WebGL2. Without it, and under reduced transparency or increased contrast, every
piece keeps its CSS glass. The backdrop can also be a painter function: the
scene paints it on a canvas, which the CSS glass shows too, and `backdropFps`
repaints moving art while the scene is on screen and motion is allowed. A
painter that returns `false` keeps its last picture, and the glass does not
redraw. An element inside a pane with `data-lg-scene-well` becomes a well: a
pocket lowered into the glass around it, whose rim bends the backdrop like a
groove. `--lg-scene-well-depth` (10px) and `--lg-scene-well-bevel` (8px) set its
depth and rim width; a scene draws up to eight. `optics.dome` curves each pane's
face like a lens, so it magnifies the backdrop and bows the lines behind it; 0,
the default, keeps the face flat. `optics.viewer` places the eye that many CSS
pixels from the screen, looking from the middle of the viewport, so the glass
shows parallax and shifts as the page scrolls; 2688 is the CSS reference viewing
distance, and 0, the default, looks straight down from infinitely far.

### `glass-logo-reveal`

Files:

- `registry/glassyui/glass-logo-reveal.tsx`
- `registry/glassyui/lib/logo-reveal-renderer.ts`
- `registry/glassyui/styles/logo-reveal.css`

Package dependencies: `clsx`.

Registry dependencies: none.

Purpose: a logo sting drawn by one WebGL2 fragment shader. On a dark stage a
ball of thick glass swells out in front of the mark, magnifying it and glowing
with its light; the ball squares into a rounded glass tile that slowly comes
closer while the magnification relaxes and colour plays along its bevel. The
glass then clears, the tile fades to an outline and goes, and the reveal lands
exactly on the real mark, which the page lays out and keeps. The glass only ever
bends the mark as real glass does: each pixel's ray is traced in through the
glass, across it and out onto the mark behind it, each wavelength with its own
index, and Fresnel reflections show a studio of softboxes. The glass clears by
losing its refractive index, so it lands exactly on the mark. Refraction samples
seven wavelengths at high quality, five at medium and three at low, and the
glass thickness preference magnifies further and splits more.

`markSrc` is an image from your origin or served with CORS and `label` its
accessible name. The figure's background is the stage and
`--lg-logo-reveal-size` sets the mark's height. `play` starts it once on screen
or on mount, `progress` holds a moment, and a new `key` plays it again. Reduced
motion and reduced transparency show the mark at once; without WebGL2 the mark
shows without the glass.

## Data

### `glass-animated-number`

Files:

- `registry/glassyui/glass-animated-number.tsx`
- `registry/glassyui/lib/announcer.tsx`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/use-in-view.ts`
- `registry/glassyui/styles/animated-number.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: a figure that rolls digit by digit, or counts, to a new value, for
prices, totals and stats. It can start when it scrolls into view, a hidden copy
gives screen readers the settled value, and reduced motion shows the value at
once.

### `glass-line-chart`

Files:

- `registry/glassyui/glass-line-chart.tsx`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/use-in-view.ts`
- `registry/glassyui/styles/line-chart.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-panel`, `@glassyui/glass-badge`.

Purpose: an SVG area line chart with a crosshair and a glass readout. It scrubs
from the keyboard as a slider, draws itself in once, morphs between ranges, and
`GlassSparkline` draws the same line as a small live trend.

### `glass-uptime-bar`

Files:

- `registry/glassyui/glass-uptime-bar.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/use-in-view.ts`
- `registry/glassyui/styles/uptime-bar.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: days of availability as a row of bars, each inspected by pointer, touch
or keyboard with a glass tooltip that names the day, its uptime and any
incident.

### `glass-data-table`

Files:

- `registry/glassyui/glass-data-table.tsx`
- `registry/glassyui/lib/announcer.tsx`
- `registry/glassyui/styles/data-table.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-panel`, `@glassyui/glass-checkbox`,
`@glassyui/glass-pagination`.

Purpose: a glass table pane with sorting, row selection, pagination, a toolbar
and row actions, which stacks into cards below its `stackBelow` width. It also
exports the table parts it is built from, and a new sort is announced.

### `glass-timeline`

Files:

- `registry/glassyui/glass-timeline.tsx`
- `registry/glassyui/lib/announcer.tsx`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/styles/timeline.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-badge`.

Purpose: a vertical rail of dated entries with toned dots: a changelog with kind
tags and expandable details, or a compact live feed whose new entries are
announced.

## Marketing

### `glass-pricing-table`

Files:

- `registry/glassyui/glass-pricing-table.tsx`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/styles/pricing-table.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-animated-number`,
`@glassyui/glass-badge`, `@glassyui/glass-button`, `@glassyui/glass-panel`,
`@glassyui/glass-segmented-control`.

Purpose: glass plan cards with a billing-period switch, prices that roll between
periods and a tag that springs to the featured plan. The cards stack below a 760
px container.

### `glass-comparison-table`

Files:

- `registry/glassyui/glass-comparison-table.tsx`
- `registry/glassyui/lib/use-in-view.ts`
- `registry/glassyui/styles/comparison-table.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-button`, `@glassyui/glass-panel`,
`@glassyui/glass-segmented-control`.

Purpose: a plans-by-features table with a glass pane under the featured column
and folding groups. Below a 760 px container it shows one plan at a time behind
a segmented picker.

### `glass-bento-grid`

Files:

- `registry/glassyui/glass-bento-grid.tsx`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/use-in-view.ts`
- `registry/glassyui/styles/bento-grid.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: a grid of glass feature tiles in mixed spans or widget sizes, with
responsive spans, a tile header and a staggered rise into place that reduced
motion skips.

### `glass-marquee`

Files:

- `registry/glassyui/glass-marquee.tsx`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/use-in-view.ts`
- `registry/glassyui/styles/marquee.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-button`.

Purpose: a strip of logos or a wall of cards in drifting columns that eases to a
stop on hover and focus, offers a pause control, stops off screen and stands
still under reduced motion.

### `glass-quote`

Files:

- `registry/glassyui/glass-quote.tsx`
- `registry/glassyui/styles/quote.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-panel`, `@glassyui/glass-avatar`,
`@glassyui/glass-badge`.

Purpose: a testimonial card in glass with an avatar, role and metric, or an
editorial pull quote with a hanging mark, marked up as a figure with its
caption.

## Mockups

### `glass-laptop`

Files:

- `registry/glassyui/glass-laptop.tsx`
- `registry/glassyui/styles/laptop.css`

Package dependencies: `clsx`.

Registry dependencies: none.

Purpose: a laptop mockup in CSS 3D, with geometry expressed in millimetre units
and no images or WebGL, whose screen shows its children. The children are laid
out at a chosen resolution (1728 by default) and scaled to fit. Changing `open`
swings the lid and moves the view between the open machine facing you and the
closed case seen from above; the screen lights only once both have come to rest.
Reduced motion skips the movement and reduced transparency removes the
reflection.

### `glass-phone-duo`

Files:

- `registry/glassyui/glass-phone-duo.tsx`
- `registry/glassyui/lib/phone-duo-renderer.ts`
- `registry/glassyui/styles/phone-duo.css`

Package dependencies: `clsx`.

Registry dependencies: none.

Purpose: a dimensioned folding glass phone with one continuous inner OLED and an
outer display. `screenSrc` supplies a landscape screenshot (2670:1878),
`coverSrc` a portrait screenshot (1398:2034). `open` animates the hinge; `angle`
poses it directly from 0 to 180 degrees. `view="back"` reveals the horizontal
rear camera housing. The case comes in `night-sky` or `star-white`.

Body dimensions follow
[Apple’s specifications](https://www.apple.com/iphone-duo/specs/): 164.6 × 117.8
× 5.2 mm open and 84.1 × 117.8 × 11.3 mm closed. Display rectangles are inferred
from the specified diagonals and pixel ratios. Corner radii and small hardware
details are approximated from its official renders.

Screen content stays on a flat plane while the pane lifts, blurs and dims,
matching the website intro. Only the top and bottom bezel contain hinge joints;
the screen has no crease. The smooth frame uses multisample antialiasing and
supersampling, with space around every pose.

Both displays share one accessible description. Reduced motion skips folding and
view rotation; reduced transparency removes screen reflections. WebGL 2 is
required. Supply same-origin or CORS-enabled images. The registry contains its
renderer, with no graphics package, device images or demo captures.

### `glass-app-window`

Files:

- `registry/glassyui/glass-app-window.tsx`
- `registry/glassyui/styles/app-window.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-panel`.

Purpose: a glass desktop window with an app title bar or a browser bar, for
framing real product UI. Its body is ordinary content, not a picture.

### `glass-code-window`

Files:

- `registry/glassyui/glass-code-window.tsx`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/use-in-view.ts`
- `registry/glassyui/styles/code-window.css`

Package dependencies: `@radix-ui/react-tabs`, `clsx`.

Registry dependencies: `@glassyui/glass-app-window`,
`@glassyui/glass-copy-field`, `@glassyui/glass-tabs`.

Purpose: an editor window for code in one or more files, with tabs, line
numbers, a copy button, built-in colouring and an optional typed-in reveal.
Rendered on the server or without scripts the code shows whole, and reduced
motion skips the typing.

### `glass-phone`

Files:

- `registry/glassyui/glass-phone.tsx`
- `registry/glassyui/lib/liquid-motion.ts`
- `registry/glassyui/lib/merge-refs.ts`
- `registry/glassyui/lib/use-in-view.ts`
- `registry/glassyui/styles/phone.css`

Package dependencies: `clsx`.

Registry dependencies: `@glassyui/glass-provider`.

Purpose: a phone frame with no brand marks whose screen shows live React
screens, with a push between screens, an optional 3D tilt and a pointer lean.
Reduced motion drops the push and the lean.

## Templates

### `template-halcyon`

Files, installed under `components/glassyui/templates/halcyon/`:

- `registry/glassyui/templates/halcyon/halcyon.tsx`
- `registry/glassyui/templates/halcyon/waitlist-form.tsx`
- `registry/glassyui/templates/halcyon/feature-tiles.tsx`
- `registry/glassyui/templates/halcyon/countdown.tsx`
- `registry/glassyui/templates/halcyon/stat-counter.tsx`
- `registry/glassyui/templates/halcyon/hero-art.tsx`
- `registry/glassyui/templates/halcyon/icons.tsx`
- `registry/glassyui/templates/halcyon/use-count-to.ts`
- `registry/glassyui/templates/halcyon/halcyon.css`

Package dependencies: none of its own; its components bring theirs.

Registry dependencies: `@glassyui/glass-accordion`, `@glassyui/glass-avatar`,
`@glassyui/glass-badge`, `@glassyui/glass-button`, `@glassyui/glass-header`,
`@glassyui/glass-input`, `@glassyui/glass-panel`, `@glassyui/glass-progress`,
`@glassyui/glass-scroll-area`, `@glassyui/glass-segmented-control`,
`@glassyui/glass-sheet`, `@glassyui/glass-spinner`, `@glassyui/glass-switch` and
`@glassyui/glass-toast`.

Purpose: a dark waitlist page, rendered by `<Halcyon />`. Its waitlist form
calls an `onJoin(email)` prop that you wire to your own endpoint; without it the
form shows success locally, says "Demo. Nothing was sent." and sends nothing.
The countdown, signup count, avatar stack, copy field and waitlist form live in
the template's folder, not the library. The page reads its accent and fonts from
`--halcyon-accent`, `--halcyon-accent-rotate`, `--halcyon-serif` and
`--halcyon-sans`, with system fonts until they are set, and expects
`data-lg-theme="dark"` on `<html>`. Its page at `/templates/halcyon` frames a
live preview of the same source.

### `template-fieldnotes`

Files, installed under `components/glassyui/templates/fieldnotes/`:

- `registry/glassyui/templates/fieldnotes/fieldnotes.tsx`
- `registry/glassyui/templates/fieldnotes/cover.tsx`
- `registry/glassyui/templates/fieldnotes/letter.tsx`
- `registry/glassyui/templates/fieldnotes/tag-a-moment.tsx`
- `registry/glassyui/templates/fieldnotes/chapters.tsx`
- `registry/glassyui/templates/fieldnotes/field.tsx`
- `registry/glassyui/templates/fieldnotes/rates.tsx`
- `registry/glassyui/templates/fieldnotes/letters.tsx`
- `registry/glassyui/templates/fieldnotes/sign-off.tsx`
- `registry/glassyui/templates/fieldnotes/parts.tsx`
- `registry/glassyui/templates/fieldnotes/icons.tsx`
- `registry/glassyui/templates/fieldnotes/use-reveals.ts`
- `registry/glassyui/templates/fieldnotes/fieldnotes.css`

Package dependencies: none of its own; its components bring theirs.

Registry dependencies: `@glassyui/glass-accordion`, `@glassyui/glass-avatar`,
`@glassyui/glass-badge`, `@glassyui/glass-button`, `@glassyui/glass-header`,
`@glassyui/glass-input`, `@glassyui/glass-kbd`, `@glassyui/glass-panel`,
`@glassyui/glass-progress`, `@glassyui/glass-scroll-area`,
`@glassyui/glass-segmented-control`, `@glassyui/glass-sheet`,
`@glassyui/glass-switch` and `@glassyui/glass-toast`.

Purpose: a founder letter on warm paper, rendered by `<Fieldnotes />`. Its
sign-up form calls an `onStart(email)` prop that you wire to your own endpoint;
without it the form confirms locally, says "Demo. Nothing was sent." and sends
nothing. The margin notes, pull quotes, taggable transcript with its selection
menu and insights board, and the pricing table live in the template's folder,
not the library. The page reads its accent and fonts from `--fieldnotes-accent`,
`--fieldnotes-accent-rotate`, `--fieldnotes-serif`, `--fieldnotes-sans` and, for
headlines, `--fieldnotes-display`, with system fonts until they are set, and
expects `data-lg-theme="light"` on `<html>`. Its page at `/templates/fieldnotes`
frames a live preview of the same source.

### `template-still`

Files, installed under `components/glassyui/templates/still/`:

- `registry/glassyui/templates/still/still.tsx`
- `registry/glassyui/templates/still/breath-guide.tsx`
- `registry/glassyui/templates/still/sky.tsx`
- `registry/glassyui/templates/still/sound-scenes.tsx`
- `registry/glassyui/templates/still/scene-art.tsx`
- `registry/glassyui/templates/still/story-carousel.tsx`
- `registry/glassyui/templates/still/story-art.tsx`
- `registry/glassyui/templates/still/evening-phone.tsx`
- `registry/glassyui/templates/still/pricing-plan.tsx`
- `registry/glassyui/templates/still/store-menu.tsx`
- `registry/glassyui/templates/still/icons.tsx`
- `registry/glassyui/templates/still/still.css`

Package dependencies: none of its own; its components bring theirs.

Registry dependencies: `@glassyui/glass-accordion`, `@glassyui/glass-avatar`,
`@glassyui/glass-badge`, `@glassyui/glass-button`, `@glassyui/glass-header`,
`@glassyui/glass-kbd`, `@glassyui/glass-menu`, `@glassyui/glass-panel`,
`@glassyui/glass-progress`, `@glassyui/glass-segmented-control`,
`@glassyui/glass-surface`, `@glassyui/glass-switch` and `@glassyui/glass-toast`.

Purpose: a dark landing page for a meditation app, rendered by `<Still />`. Its
download buttons open a menu of the two stores; pass
`storeLinks={{ iphone, android }}` with your store pages, and a store without a
link shows "Demo. No store was opened." and opens nothing. The breathing guide,
sound scenes, story carousel and phone screen live in the template's folder, not
the library. The page reads its accent and fonts from `--still-accent`,
`--still-accent-rotate`, `--still-accent-ink`, `--still-serif` and
`--still-sans`, with system fonts until they are set, and expects
`data-lg-theme="dark"` on `<html>`. Its page at `/templates/still` frames a live
preview of the same source.

## Expo-only interactions

These SDK 57 components ship from `registry/glassyui-native` through
`@glassyui-native`, with usage examples in `fixtures/expo-consumer/usage`:

- `glass-picker`: a labelled SwiftUI picker on iOS, Compose dropdown on Android
  and browser select on the web, set on a GlassSurface. It declares `@expo/ui`
  and ships the platform-specific picker implementations.
- `glass-swipe-row`: swipe to reveal explicit actions, with a labelled action
  button for keyboard access. It declares Gesture Handler, Reanimated, Worklets
  and Haptics, plus the shared selection-haptic helper.
- `glass-card-stack`: direct horizontal drag and velocity-aware spring settling,
  with controlled selection and Previous/Next buttons. It declares the same
  gesture packages and installs GlassButton too.

Gesture components need `GestureHandlerRootView`. Every component follows the
glass provider's appearance, Reduce Motion and Reduce Transparency preferences.

## Deferred

These are outside v0.1 and do not belong to the current registry:

- calendar, combobox, menu bar, navigation menu
- the site's desk and window demos and the development diagnostics tools
