import registry from '../../../registry.json';
import { installCommand } from '@/lib/install-command';

type ComponentStatus = 'ready' | 'experimental' | 'planned';

type ComponentCategory =
  | 'Core'
  | 'Surfaces'
  | 'Controls'
  | 'Overlays'
  | 'Navigation'
  | 'Feedback'
  | 'Data'
  | 'Marketing'
  | 'Effects'
  | 'Mockups';

/** One prop in a component's API table. `default` is shown as written; '—' means none. */
export type ComponentProp = {
  name: string;
  type: string;
  default: string;
  description: string;
  required?: boolean;
};

/** One exported part of a component, with the props Glassy UI adds or changes. */
export type ComponentApiPart = {
  name: string;
  description?: string;
  /** What else the part accepts, such as "HTML button attributes". */
  extends?: string;
  props: ComponentProp[];
};

export type ComponentDoc = {
  /** A line that tells a developer what to do to keep the component accessible. */
  accessibility?: string;
  api: ComponentApiPart[];
  category: ComponentCategory;
  dependencies: string[];
  description: string;
  directFiles: string[];
  /**
   * `live` shows the example running above its code. The painted backdrop runs
   * src/components/examples/painted-scene-example.tsx and shows that file.
   */
  examples: Array<
    { title: string } & ({ code: string; live?: 'fixed-wallpaper' } | { live: 'painted-backdrop' })
  >;
  /** A guide that walks through the component, linked from its page. */
  guide?: string;
  id: string;
  install: string;
  /** Shown with a "New" badge until the next release. */
  isNew?: boolean;
  installedDependencies: string[];
  installedFiles: string[];
  localFiles: string[];
  name: string;
  pageToc: Array<{ href: string; title: string }>;
  registryDependencies: string[];
  registryItem: string;
  /** A hard requirement, such as WebGL2, shown under the description. */
  requires?: string;
  route?: string;
  /** The page title in search results, when the name alone says too little. */
  searchTitle?: string;
  status: ComponentStatus;
  /** Exported types a developer imports alongside the component. */
  types?: string[];
  usage?: string;
};

type ComponentDocContent = Omit<
  ComponentDoc,
  | 'dependencies'
  | 'directFiles'
  | 'install'
  | 'installedDependencies'
  | 'installedFiles'
  | 'localFiles'
  | 'registryDependencies'
  | 'registryItem'
>;

type RegistryItem = {
  dependencies?: string[];
  files: Array<{
    path: string;
    target: string;
    type: string;
  }>;
  name: string;
  registryDependencies?: string[];
};

const standardToc = [
  { href: '#preview', title: 'Preview' },
  { href: '#installation', title: 'Installation' },
  { href: '#usage', title: 'Usage' },
  { href: '#examples', title: 'Examples' },
  { href: '#api', title: 'API reference' },
];

// SAFETY: check-registry requires every item's name and files, and each file's path, target and type.
const registryItems = registry.items as RegistryItem[];

const registryItemsByName = new Map(registryItems.map((item) => [item.name, item]));

const registryNamespace = '@glassyui/';

function getRegistryItem(name: string) {
  const item = registryItemsByName.get(name);

  if (!item) {
    throw new Error(`Missing registry item for component docs: ${name}`);
  }

  return item;
}

function getRegistryDependencyName(dependency: string) {
  if (!dependency.startsWith(registryNamespace)) {
    throw new Error(`Registry dependency must use the @glassyui namespace: ${dependency}`);
  }

  return dependency.slice(registryNamespace.length);
}

function getRegistryClosure(name: string) {
  const items: RegistryItem[] = [];
  const visited = new Set<string>();

  function visit(itemName: string) {
    if (visited.has(itemName)) return;

    const item = getRegistryItem(itemName);
    visited.add(itemName);
    items.push(item);

    for (const dependency of item.registryDependencies ?? []) {
      visit(getRegistryDependencyName(dependency));
    }
  }

  visit(name);

  return items;
}

function unique(values: string[]) {
  return [...new Set(values)];
}

const componentDocContent: ComponentDocContent[] = [
  {
    id: 'glass-provider',
    name: 'Glass Provider',
    category: 'Core',
    status: 'ready',
    route: '/components/glass-provider',
    description:
      'Sets the theme and accessibility preferences that every Glassy UI component follows.',
    usage: `import { GlassProvider } from "@/components/glassyui/glass-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <GlassProvider>{children}</GlassProvider>;
}`,
    examples: [
      {
        title: 'Choose the default theme',
        code: `<GlassProvider defaultTheme="light">{children}</GlassProvider>`,
      },
      {
        title: 'Legacy SVG filters',
        code: `<GlassProvider>
  <LiquidFilters />
  {children}
</GlassProvider>`,
      },
    ],
    api: [
      {
        name: 'GlassProvider',
        description:
          'Holds the preferences and writes them to data-lg-* attributes on the html element.',
        props: [
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description: 'The app, or the part of it that uses glass components.',
            required: true,
          },
          {
            name: 'defaultTheme',
            type: "'light' | 'dark'",
            default: 'system setting',
            description:
              'Theme a visitor sees until they choose one; without it the provider follows prefers-color-scheme. A saved choice always wins.',
          },
        ],
      },
      {
        name: 'usePreferences',
        description:
          'Hook that returns { preferences, setPreferences }. Throws outside GlassProvider.',
        props: [
          {
            name: 'preferences.theme',
            type: "'light' | 'dark'",
            default: 'defaultTheme, else system',
            description: 'Active colour theme.',
          },
          {
            name: 'preferences.mode',
            type: "'clear' | 'tinted'",
            default: "'clear'",
            description: 'Glass appearance mode.',
          },
          {
            name: 'preferences.quality',
            type: "'low' | 'medium' | 'high'",
            default: 'detected',
            description:
              'Rendering quality: low with reduced transparency or 4 GB of device memory or less, medium on touch or with reduced motion, otherwise high.',
          },
          {
            name: 'preferences.reduceMotion',
            type: 'boolean',
            default: 'prefers-reduced-motion',
            description: 'Stops glass motion.',
          },
          {
            name: 'preferences.reduceTransparency',
            type: 'boolean',
            default: 'prefers-reduced-transparency',
            description: 'Makes glass opaque and turns off the lens and refraction.',
          },
          {
            name: 'preferences.thickness',
            type: 'number',
            default: '1',
            description: 'Glass thickness as a multiple of regular; applied between 0.25 and 2.',
          },
          {
            name: 'setPreferences',
            type: '(prefs: Partial<GlassyUiPreferences>) => void',
            default: '—',
            description:
              'Merges and applies the given preferences, and saves them to localStorage under glassy-ui-preferences.',
          },
        ],
      },
      {
        name: 'useOptionalPreferences',
        description:
          'Same shape as usePreferences, but safe outside GlassProvider: it then returns the defaults, follows the system reduced-transparency setting, and setPreferences does nothing.',
        props: [],
      },
      {
        name: 'PreferencesProvider',
        description: 'Alias of GlassProvider, kept for compatibility.',
        extends: 'GlassProvider props',
        props: [],
      },
      {
        name: 'LiquidFilters',
        description:
          'Hidden SVG filter definitions (#lg-liquid-refraction and others) for your own CSS. No Glassy UI component needs it. Import it from liquid-filters.',
        props: [],
      },
      {
        name: 'useAnnounce',
        description:
          "Hook that returns a function speaking a short message through the provider's one polite live region, without moving focus; the same message twice is spoken twice. Copy fields, data tables, timelines and animated numbers speak through it. Import it from lib/announcer. Outside GlassProvider it warns once and says nothing.",
        props: [],
      },
    ],
    types: ['GlassyUiPreferences', 'GlassyUiTheme', 'GlassyUiMode', 'GlassyUiQuality', 'Announce'],
    pageToc: standardToc,
  },
  {
    id: 'glass-surface',
    name: 'Glass Surface',
    category: 'Surfaces',
    status: 'ready',
    route: '/components/glass-surface',
    description: 'The glass material as a plain div, for building your own glass components.',
    usage: `import { GlassSurface } from "@/components/glassyui/glass-surface";

export function SurfaceDemo() {
  return (
    <GlassSurface
      preset="prominent"
      refraction="soft"
      refractionBackground={<div className="absolute inset-0 bg-[linear-gradient(135deg,#f5f5f7_58%,#ff754c_63%,#f04a28_70%,#e5e5e7_75%)]" />}
      refractionBackgroundSpace="viewport"
      className="p-6"
    >
      Refractive surface
    </GlassSurface>
  );
}`,
    examples: [
      {
        title: 'Glass over a fixed wallpaper',
        live: 'fixed-wallpaper',
        code: `<div className="fixed inset-0 -z-10 bg-[url(/wallpaper.jpg)] bg-cover" />
<GlassSurface
  preset="showcase"
  refraction="strong"
  refractionBackground={<div className="absolute inset-0 bg-[url(/wallpaper.jpg)] bg-cover" />}
  refractionBackgroundSpace="viewport"
  className="p-10"
>
  Bends light
</GlassSurface>`,
      },
      {
        title: 'Static surface',
        code: `<GlassSurface interactive={false} preset="subtle">
  Static glass
</GlassSurface>`,
      },
    ],
    api: [
      {
        name: 'GlassSurface',
        extends: 'HTML div attributes',
        props: [
          {
            name: 'preset',
            type: "'subtle' | 'standard' | 'prominent' | 'control' | 'showcase'",
            default: "'standard'",
            description:
              'Material strength. control and showcase also turn the lens on by default.',
          },
          {
            name: 'lens',
            type: 'boolean',
            default: 'true for control and showcase',
            description:
              'Chromium-only rim lens that bends and splits the page behind it. Off with reduced transparency, while generated refraction runs, or above 720,000 px² of area.',
          },
          {
            name: 'thickness',
            type: 'number',
            default: 'thickness preference',
            description:
              'Glass thickness as a multiple of regular (1); thicker glass widens the rim and bends further.',
          },
          {
            name: 'refraction',
            type: "'none' | 'soft' | 'strong'",
            default: "'strong' for showcase, else 'none'",
            description:
              'Generated refraction of refractionBackground. Needs refractionBackground and is off under reduced motion or reduced transparency.',
          },
          {
            name: 'refractionBackground',
            type: 'ReactNode',
            default: '—',
            description:
              'Decorative layer bent inside the surface; not for interactive or semantic content. Needs a uniform border radius.',
          },
          {
            name: 'refractionBackgroundSpace',
            type: "'local' | 'viewport'",
            default: "'local'",
            description:
              'Aligns refractionBackground to the surface or to the viewport; use viewport for a fixed wallpaper.',
          },
          {
            name: 'refractionDisplacement',
            type: 'number',
            default: '72 soft, 112 strong',
            description: 'Bend strength of generated refraction.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'false',
            description: 'Brightens the surface slightly on hover.',
          },
        ],
      },
    ],
    types: ['GlassSurfaceProps', 'SurfacePreset', 'SurfaceRefraction', 'RefractionBackgroundSpace'],
    pageToc: standardToc,
  },
  {
    id: 'glass-panel',
    name: 'Glass Panel',
    category: 'Surfaces',
    status: 'ready',
    route: '/components/glass-panel',
    description: 'A glass container in a panel, card or pill shape.',
    usage: `import { GlassPanel } from "@/components/glassyui/glass-panel";

export function PanelDemo() {
  return (
    <GlassPanel variant="card" elevation="raised">
      Panel content
    </GlassPanel>
  );
}`,
    examples: [
      {
        title: 'Pill panel',
        code: `<GlassPanel variant="pill" preset="control">
  Syncing
</GlassPanel>`,
      },
    ],
    api: [
      {
        name: 'GlassPanel',
        description: 'A GlassSurface with shape, spacing and elevation.',
        extends: 'HTML div attributes',
        props: [
          {
            name: 'variant',
            type: "'panel' | 'card' | 'pill'",
            default: "'panel'",
            description: 'Shape and spacing.',
          },
          {
            name: 'elevation',
            type: "'base' | 'raised'",
            default: "'base'",
            description: 'Shadow and border level.',
          },
          {
            name: 'preset',
            type: "'subtle' | 'standard' | 'prominent' | 'control' | 'showcase'",
            default: "'control' for pill, else 'standard'",
            description: 'Material strength, as on GlassSurface.',
          },
          {
            name: 'lens',
            type: 'boolean',
            default: 'true for control and showcase',
            description: 'Chromium-only rim lens, as on GlassSurface; pills get it by default.',
          },
          {
            name: 'thickness',
            type: 'number',
            default: 'thickness preference',
            description: 'Glass thickness as a multiple of regular (1).',
          },
          {
            name: 'refraction',
            type: "'none' | 'soft' | 'strong'",
            default: "'strong' for showcase, else 'none'",
            description: 'Generated refraction; needs refractionBackground.',
          },
          {
            name: 'refractionBackground',
            type: 'ReactNode',
            default: '—',
            description: 'Decorative layer bent inside the panel.',
          },
          {
            name: 'refractionBackgroundSpace',
            type: "'local' | 'viewport'",
            default: "'local'",
            description: 'Aligns refractionBackground to the panel or to the viewport.',
          },
          {
            name: 'refractionDisplacement',
            type: 'number',
            default: '72 soft, 112 strong',
            description: 'Bend strength of generated refraction.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'false',
            description: 'Brightens the panel slightly on hover.',
          },
        ],
      },
    ],
    types: ['GlassPanelProps'],
    pageToc: standardToc,
  },
  {
    id: 'glass-header',
    name: 'Glass Header',
    category: 'Navigation',
    status: 'ready',
    isNew: true,
    route: '/components/glass-header',
    description:
      'A floating glass header with a brand, navigation links, actions and a compact menu.',
    usage: `import { GlassHeader } from "@/components/glassyui/glass-header";
import { GlassButton } from "@/components/glassyui/glass-button";

export function Header() {
  return (
    <GlassHeader
      brand={<a href="/">Acme</a>}
      actions={
        <GlassButton asChild size="sm" variant="prominent">
          <a href="/start">Get started</a>
        </GlassButton>
      }
    >
      <a href="/features">Features</a>
      <a href="/pricing">Pricing</a>
      <a href="/docs">Docs</a>
    </GlassHeader>
  );
}`,
    examples: [
      {
        title: 'Inside a layout',
        code: `<GlassHeader brand={<a href="/">Acme</a>} position="static">
  <a href="/features">Features</a>
  <a href="/pricing" aria-current="page">Pricing</a>
</GlassHeader>`,
      },
    ],
    api: [
      {
        name: 'GlassHeader',
        description: 'A header element with a nav for its links.',
        extends: 'HTML header attributes',
        props: [
          {
            name: 'brand',
            type: 'ReactNode',
            default: '—',
            description: 'Logo or wordmark, usually linked to the home page.',
            required: true,
          },
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description:
              'Navigation links. They render twice, in the inline nav and in the Menu used below 780px of header width, so avoid ids inside them.',
          },
          {
            name: 'actions',
            type: 'ReactNode',
            default: '—',
            description: 'Buttons or links at the end, shown at every width.',
          },
          {
            name: 'position',
            type: "'fixed' | 'static'",
            default: "'fixed'",
            description:
              'fixed floats 14px from the top (8px on narrow screens) and needs about 84px of room above your content; static stays in the layout.',
          },
          {
            name: 'condenseOnScroll',
            type: 'boolean',
            default: 'false',
            description:
              'Starts as a full-width bar without glass and condenses into the capsule after 8px of scroll. Fixed headers only.',
          },
          {
            name: 'navigationLabel',
            type: 'string',
            default: "'Primary'",
            description: 'Accessible name for both navs.',
          },
          {
            name: 'menu',
            type: 'boolean',
            default: 'true',
            description:
              'The built-in Menu that holds the links on narrow headers. Pass false when the page brings its own menu; the links then hide on narrow headers.',
          },
        ],
      },
    ],
    types: ['GlassHeaderProps'],
    accessibility: 'Give each header a unique navigationLabel when a page has more than one.',
    pageToc: standardToc,
  },
  {
    id: 'glass-button',
    name: 'Glass Button',
    category: 'Controls',
    status: 'ready',
    route: '/components/glass-button',
    description: 'A glass button with four variants, three sizes and an asChild mode for links.',
    usage: `import { GlassButton } from "@/components/glassyui/glass-button";

export function ButtonDemo() {
  return <GlassButton>Save changes</GlassButton>;
}`,
    examples: [
      {
        title: 'Variants',
        code: `<div className="flex gap-3">
  <GlassButton variant="prominent">Prominent</GlassButton>
  <GlassButton variant="primary">Primary</GlassButton>
  <GlassButton variant="soft">Soft</GlassButton>
  <GlassButton variant="ghost">Ghost</GlassButton>
</div>`,
      },
      {
        title: 'As a link',
        code: `<GlassButton asChild variant="prominent">
  <a href="/pricing">See pricing</a>
</GlassButton>`,
      },
    ],
    api: [
      {
        name: 'GlassButton',
        extends: 'HTML button attributes',
        props: [
          {
            name: 'variant',
            type: "'primary' | 'prominent' | 'soft' | 'ghost'",
            default: "'primary'",
            description:
              'Visual style. prominent is blue glass for the main action; ghost has no glass.',
          },
          {
            name: 'size',
            type: "'sm' | 'md' | 'lg'",
            default: "'md'",
            description: 'Control size.',
          },
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description:
              "Renders the single child, such as a link, with the button's material. disabled has no effect then.",
          },
          {
            name: 'type',
            type: "'button' | 'submit' | 'reset'",
            default: "'button'",
            description: "Native button type. Set 'submit' to submit a form.",
          },
          {
            name: 'preset',
            type: "'control' | 'showcase'",
            default: "'control'",
            description: 'Material preset; showcase allows a stronger backdrop blur.',
          },
          {
            name: 'lens',
            type: 'boolean',
            default: 'true except ghost',
            description:
              'Chromium-only rim lens that bends the page behind it. Off while disabled or with reduced transparency.',
          },
        ],
      },
    ],
    types: ['ButtonProps', 'ButtonVariant', 'ButtonSize'],
    pageToc: standardToc,
  },
  {
    id: 'glass-input',
    name: 'Glass Input',
    category: 'Controls',
    status: 'ready',
    route: '/components/glass-input',
    description: 'A recessed glass text field with an optional label and hint.',
    usage: `import { GlassInput } from "@/components/glassyui/glass-input";

export function InputDemo() {
  return <GlassInput label="Project" placeholder="Glassy UI" hint="Visible over glass." />;
}`,
    examples: [
      {
        title: 'Email input',
        code: `<GlassInput
  type="email"
  label="Email"
  placeholder="alex@example.com"
  hint="Used for registry updates."
/>`,
      },
    ],
    api: [
      {
        name: 'GlassInput',
        description:
          'An input in a wrapper with its label and hint. className and ref go to the input.',
        extends: 'HTML input attributes',
        props: [
          {
            name: 'label',
            type: 'string',
            default: '—',
            description: 'Visible label above the field, linked with htmlFor.',
          },
          {
            name: 'hint',
            type: 'string',
            default: '—',
            description: 'Helper text below the field, linked with aria-describedby.',
          },
          {
            name: 'type',
            type: 'string',
            default: "'text'",
            description: 'Native input type.',
          },
        ],
      },
    ],
    types: ['GlassInputProps'],
    accessibility: 'Without a label, name the field with aria-label.',
    pageToc: standardToc,
  },
  {
    id: 'glass-checkbox',
    name: 'Glass Checkbox',
    category: 'Controls',
    isNew: true,
    status: 'ready',
    route: '/components/glass-checkbox',
    description: 'A glass checkbox with an optional label, description and indeterminate state.',
    usage: `import { GlassCheckbox } from "@/components/glassyui/glass-checkbox";

export function CheckboxDemo() {
  return <GlassCheckbox defaultChecked label="Email me updates" description="One a month, at most." />;
}`,
    examples: [
      {
        title: 'A parent of several choices',
        code: `<GlassCheckbox
  checked={all ? true : none ? false : "indeterminate"}
  label="All channels"
  onCheckedChange={(checked) => setChannels(checked === true ? CHANNELS : [])}
/>`,
      },
      {
        title: 'Without a visible label',
        code: `<GlassCheckbox aria-label="Select row" size="sm" />`,
      },
    ],
    api: [
      {
        name: 'GlassCheckbox',
        description: 'With a label, className goes to the wrapper; without one, to the box.',
        extends: 'Radix Checkbox.Root props, except children',
        props: [
          {
            name: 'checked / defaultChecked',
            type: "boolean | 'indeterminate'",
            default: '—',
            description:
              "Checked state; 'indeterminate' shows a dash for a parent of several choices.",
          },
          {
            name: 'onCheckedChange',
            type: "(checked: boolean | 'indeterminate') => void",
            default: '—',
            description: 'Called when the user toggles the box.',
          },
          {
            name: 'label',
            type: 'ReactNode',
            default: '—',
            description: 'Text beside the box; clicking it toggles the box.',
          },
          {
            name: 'description',
            type: 'ReactNode',
            default: '—',
            description:
              'Muted line under the label, linked with aria-describedby. Shown only with a label.',
          },
          {
            name: 'size',
            type: "'sm' | 'md'",
            default: "'md'",
            description: 'Box size: 16px or 20px.',
          },
        ],
      },
    ],
    types: ['GlassCheckboxProps', 'GlassCheckboxSize'],
    accessibility: 'Without a label, name the box with aria-label.',
    pageToc: standardToc,
  },
  {
    id: 'glass-radio-group',
    name: 'Glass Radio Group',
    category: 'Controls',
    isNew: true,
    status: 'ready',
    route: '/components/glass-radio-group',
    description: 'A group of glass radio buttons where exactly one option is chosen.',
    usage: `import { GlassRadioGroup, GlassRadioGroupItem } from "@/components/glassyui/glass-radio-group";

export function PlanDemo() {
  return (
    <GlassRadioGroup aria-label="Plan" defaultValue="pro">
      <GlassRadioGroupItem value="starter" label="Starter" />
      <GlassRadioGroupItem value="pro" label="Pro" description="For teams shipping weekly." />
    </GlassRadioGroup>
  );
}`,
    examples: [
      {
        title: 'Controlled',
        code: `<GlassRadioGroup aria-label="Plan" value={plan} onValueChange={setPlan}>
  {PLANS.map((item) => (
    <GlassRadioGroupItem key={item.value} value={item.value} label={item.label} />
  ))}
</GlassRadioGroup>`,
      },
    ],
    api: [
      {
        name: 'GlassRadioGroup',
        extends: 'Radix RadioGroup.Root props',
        props: [
          {
            name: 'value / defaultValue',
            type: 'string',
            default: '—',
            description: "The chosen option's value.",
          },
          {
            name: 'onValueChange',
            type: '(value: string) => void',
            default: '—',
            description: 'Called when the user chooses an option.',
          },
        ],
      },
      {
        name: 'GlassRadioGroupItem',
        description:
          'One option. With a label, className goes to the wrapper; without one, to the button.',
        extends: 'Radix RadioGroup.Item props, except children',
        props: [
          {
            name: 'value',
            type: 'string',
            default: '—',
            description: 'The value this option sets.',
            required: true,
          },
          {
            name: 'label',
            type: 'ReactNode',
            default: '—',
            description: 'Text beside the button; clicking it chooses the option.',
          },
          {
            name: 'description',
            type: 'ReactNode',
            default: '—',
            description:
              'Muted line under the label, linked with aria-describedby. Shown only with a label.',
          },
        ],
      },
    ],
    types: ['GlassRadioGroupProps', 'GlassRadioGroupItemProps'],
    accessibility:
      'Name the group with aria-label or aria-labelledby, and name any item without a label with aria-label.',
    pageToc: standardToc,
  },
  {
    id: 'glass-textarea',
    name: 'Glass Textarea',
    category: 'Controls',
    isNew: true,
    status: 'ready',
    route: '/components/glass-textarea',
    description: 'A recessed glass text area that can grow with its text.',
    usage: `import { GlassTextarea } from "@/components/glassyui/glass-textarea";

export function MessageDemo() {
  return <GlassTextarea autoResize label="Message" hint="Grows as you type." placeholder="Say hello…" />;
}`,
    examples: [
      {
        title: 'Limit the growth',
        code: `<GlassTextarea autoResize maxRows={5} label="Notes" />`,
      },
      {
        title: 'Fixed height with a resize handle',
        code: `<GlassTextarea rows={6} label="Bio" />`,
      },
    ],
    api: [
      {
        name: 'GlassTextarea',
        description:
          'A textarea in a wrapper with its label and hint. className and ref go to the textarea.',
        extends: 'HTML textarea attributes',
        props: [
          {
            name: 'label',
            type: 'string',
            default: '—',
            description: 'Visible label above the field, linked with htmlFor.',
          },
          {
            name: 'hint',
            type: 'string',
            default: '—',
            description: 'Helper text below the field, linked with aria-describedby.',
          },
          {
            name: 'rows',
            type: 'number',
            default: '3',
            description:
              'Starting height in rows. Without autoResize the field has a vertical resize handle.',
          },
          {
            name: 'autoResize',
            type: 'boolean',
            default: 'false',
            description:
              'Grows with its text, refitting when the width changes, then scrolls past maxRows.',
          },
          {
            name: 'maxRows',
            type: 'number',
            default: '8',
            description: 'The most rows an auto-resizing field grows to.',
          },
        ],
      },
    ],
    types: ['GlassTextareaProps'],
    accessibility: 'Without a label, name the field with aria-label.',
    pageToc: standardToc,
  },
  {
    id: 'glass-select',
    name: 'Glass Select',
    category: 'Controls',
    isNew: true,
    status: 'ready',
    route: '/components/glass-select',
    description: 'A select field whose options open on a raised glass panel.',
    usage: `import {
  GlassSelect,
  GlassSelectContent,
  GlassSelectItem,
  GlassSelectTrigger,
  GlassSelectValue,
} from "@/components/glassyui/glass-select";

export function FrameworkDemo() {
  return (
    <GlassSelect>
      <GlassSelectTrigger aria-label="Framework">
        <GlassSelectValue placeholder="Choose a framework" />
      </GlassSelectTrigger>
      <GlassSelectContent>
        <GlassSelectItem value="next">Next.js</GlassSelectItem>
        <GlassSelectItem value="remix">Remix</GlassSelectItem>
      </GlassSelectContent>
    </GlassSelect>
  );
}`,
    examples: [
      {
        title: 'Groups and separators',
        code: `<GlassSelectContent>
  <GlassSelectGroup>
    <GlassSelectLabel>React</GlassSelectLabel>
    <GlassSelectItem value="next">Next.js</GlassSelectItem>
  </GlassSelectGroup>
  <GlassSelectSeparator />
  <GlassSelectGroup>
    <GlassSelectLabel>Other</GlassSelectLabel>
    <GlassSelectItem value="astro">Astro</GlassSelectItem>
  </GlassSelectGroup>
</GlassSelectContent>`,
      },
    ],
    api: [
      {
        name: 'GlassSelect',
        extends: 'Radix Select.Root props',
        props: [
          {
            name: 'value / defaultValue',
            type: 'string',
            default: '—',
            description: 'Controlled or uncontrolled selected value.',
          },
          {
            name: 'onValueChange',
            type: '(value: string) => void',
            default: '—',
            description: 'Called with the value of the chosen item.',
          },
          {
            name: 'open / onOpenChange',
            type: 'boolean / (open: boolean) => void',
            default: '—',
            description: 'Controls whether the list is open.',
          },
          {
            name: 'name',
            type: 'string',
            default: '—',
            description:
              'Submits the value with a native form, and a form reset restores the initial value.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Stops the select from opening.',
          },
        ],
      },
      {
        name: 'GlassSelectTrigger',
        description: 'The closed field, with a chevron.',
        extends: 'Radix Select.Trigger props',
        props: [],
      },
      {
        name: 'GlassSelectValue',
        description: "Shows the chosen item's text inside the trigger.",
        extends: 'Radix Select.Value props',
        props: [
          {
            name: 'placeholder',
            type: 'ReactNode',
            default: '—',
            description: 'Shown while no value is chosen.',
          },
        ],
      },
      {
        name: 'GlassSelectContent',
        description: 'The open list on a glass panel, at least as wide as the trigger.',
        extends: 'Radix Select.Content props',
        props: [
          {
            name: 'position',
            type: "'popper' | 'item-aligned'",
            default: "'popper'",
            description:
              'popper places the list below the trigger; item-aligned lays it over the trigger at the chosen item.',
          },
          {
            name: 'sideOffset',
            type: 'number',
            default: '8',
            description: 'Gap between the trigger and the list, in pixels.',
          },
          {
            name: 'className',
            type: 'string',
            default: '—',
            description: 'Applies to the glass panel.',
          },
        ],
      },
      {
        name: 'GlassSelectItem',
        description: 'One option, with a check mark when chosen.',
        extends: 'Radix Select.Item props',
        props: [
          {
            name: 'value',
            type: 'string',
            default: '—',
            description:
              "The option's value. Cannot be an empty string; an empty value shows the placeholder.",
            required: true,
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Makes the option unselectable.',
          },
        ],
      },
      {
        name: 'GlassSelectGroup / GlassSelectLabel / GlassSelectSeparator',
        description: 'Group options under a heading and divide groups with a line.',
        extends: 'Radix Select.Group, Select.Label and Select.Separator props',
        props: [],
      },
    ],
    types: ['GlassSelectTriggerProps', 'GlassSelectContentProps', 'GlassSelectItemProps'],
    accessibility:
      'Name the trigger with aria-label or a label element; it shows only the chosen value.',
    pageToc: standardToc,
  },
  {
    id: 'glass-tabs',
    name: 'Glass Tabs',
    category: 'Navigation',
    status: 'ready',
    route: '/components/glass-tabs',
    description: 'Tabs on a glass pill, with one indicator that moves to the selected tab.',
    usage: `import { GlassTabs, GlassTabsContent, GlassTabsList, GlassTabsTrigger } from "@/components/glassyui/glass-tabs";

export function TabsDemo() {
  return (
    <GlassTabs defaultValue="preview">
      <GlassTabsList>
        <GlassTabsTrigger value="preview">Preview</GlassTabsTrigger>
        <GlassTabsTrigger value="code">Code</GlassTabsTrigger>
      </GlassTabsList>
      <GlassTabsContent value="preview">Glass preview</GlassTabsContent>
      <GlassTabsContent value="code">Copy-ready code</GlassTabsContent>
    </GlassTabs>
  );
}`,
    examples: [{ title: 'Default tab', code: `<GlassTabs defaultValue="preview">...</GlassTabs>` }],
    api: [
      {
        name: 'GlassTabs',
        extends: 'Radix Tabs.Root props',
        props: [
          {
            name: 'value / defaultValue',
            type: 'string',
            default: '—',
            description: "Controlled or uncontrolled selected tab, matching a trigger's value.",
          },
          {
            name: 'onValueChange',
            type: '(value: string) => void',
            default: '—',
            description: "Called with the newly selected tab's value.",
          },
          {
            name: 'orientation',
            type: "'horizontal' | 'vertical'",
            default: "'horizontal'",
            description: 'Sets which arrow keys move between triggers.',
          },
        ],
      },
      {
        name: 'GlassTabsList',
        description: 'The glass pill that holds the triggers and the moving indicator.',
        extends: 'Radix Tabs.List props',
        props: [
          {
            name: 'className',
            type: 'string',
            default: '—',
            description: 'Applies to the glass pill.',
          },
        ],
      },
      {
        name: 'GlassTabsTrigger',
        extends: 'Radix Tabs.Trigger props',
        props: [
          {
            name: 'value',
            type: 'string',
            default: '—',
            description: 'Ties the trigger to the GlassTabsContent with the same value.',
            required: true,
          },
        ],
      },
      {
        name: 'GlassTabsContent',
        description: "The tab's panel, on a glass card.",
        extends: 'Radix Tabs.Content props',
        props: [
          {
            name: 'value',
            type: 'string',
            default: '—',
            description: 'Shown when the trigger with the same value is selected.',
            required: true,
          },
          {
            name: 'className',
            type: 'string',
            default: '—',
            description: 'Applies to the glass card.',
          },
        ],
      },
    ],
    pageToc: standardToc,
  },
  {
    id: 'glass-dialog',
    name: 'Glass Dialog',
    category: 'Overlays',
    status: 'ready',
    route: '/components/glass-dialog',
    description: 'A modal glass dialog with an overlay, a focus trap and a close button.',
    usage: `import { GlassDialog, GlassDialogContent, GlassDialogTitle, GlassDialogTrigger } from "@/components/glassyui/glass-dialog";

export function DialogDemo() {
  return (
    <GlassDialog>
      <GlassDialogTrigger>Open</GlassDialogTrigger>
      <GlassDialogContent>
        <GlassDialogTitle>Glass dialog</GlassDialogTitle>
      </GlassDialogContent>
    </GlassDialog>
  );
}`,
    examples: [
      { title: 'Modal content', code: `<GlassDialogContent>Modal content</GlassDialogContent>` },
    ],
    api: [
      {
        name: 'GlassDialog',
        extends: 'Radix Dialog.Root props',
        props: [
          {
            name: 'open / defaultOpen',
            type: 'boolean',
            default: 'false',
            description: 'Controlled or uncontrolled open state.',
          },
          {
            name: 'onOpenChange',
            type: '(open: boolean) => void',
            default: '—',
            description: 'Called when the dialog opens or closes.',
          },
          {
            name: 'modal',
            type: 'boolean',
            default: 'true',
            description: 'Traps focus and makes the page behind inert.',
          },
        ],
      },
      {
        name: 'GlassDialogTrigger',
        description: 'Opens the dialog.',
        extends: 'Radix Dialog.Trigger props',
        props: [
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: 'Renders your own element, such as a GlassButton, as the trigger.',
          },
        ],
      },
      {
        name: 'GlassDialogContent',
        description: 'Renders the portal, overlay, glass panel and a close button in the corner.',
        extends: 'Radix Dialog.Content props',
        props: [
          {
            name: 'closeLabel',
            type: 'string',
            default: "'Close dialog'",
            description: 'Accessible name of the built-in close button.',
          },
          {
            name: 'thickness',
            type: 'number',
            default: 'thickness preference',
            description:
              'Glass thickness as a multiple of regular (1); thicker glass bends the backdrop further at the rim.',
          },
          {
            name: 'className',
            type: 'string',
            default: '—',
            description: 'Applies to the glass panel.',
          },
        ],
      },
      {
        name: 'GlassDialogTitle',
        description: "The dialog's heading and accessible name.",
        extends: 'Radix Dialog.Title props',
        props: [],
      },
      {
        name: 'GlassDialogDescription',
        description: 'Supporting text, linked to the dialog with aria-describedby.',
        extends: 'Radix Dialog.Description props',
        props: [],
      },
      {
        name: 'GlassDialogPortal / GlassDialogOverlay',
        description:
          'The portal and the dimmed overlay. GlassDialogContent already renders both; use them only to build your own content.',
        extends: 'Radix Dialog.Portal and Dialog.Overlay props',
        props: [],
      },
    ],
    types: ['GlassDialogContentProps'],
    accessibility:
      'Put a GlassDialogTitle in every dialog; the dialog takes its accessible name from it.',
    pageToc: standardToc,
  },
  {
    id: 'glass-popover',
    name: 'Glass Popover',
    category: 'Overlays',
    status: 'ready',
    route: '/components/glass-popover',
    description: 'A glass popover anchored to the control that opens it.',
    usage: `import { GlassPopover, GlassPopoverContent, GlassPopoverTrigger } from "@/components/glassyui/glass-popover";

export function PopoverDemo() {
  return (
    <GlassPopover>
      <GlassPopoverTrigger>Open</GlassPopoverTrigger>
      <GlassPopoverContent>Glass popover</GlassPopoverContent>
    </GlassPopover>
  );
}`,
    examples: [
      {
        title: 'Side offset',
        code: `<GlassPopoverContent sideOffset={16}>Content</GlassPopoverContent>`,
      },
    ],
    api: [
      {
        name: 'GlassPopover',
        extends: 'Radix Popover.Root props',
        props: [
          {
            name: 'open / defaultOpen',
            type: 'boolean',
            default: 'false',
            description: 'Controlled or uncontrolled open state.',
          },
          {
            name: 'onOpenChange',
            type: '(open: boolean) => void',
            default: '—',
            description: 'Called when the popover opens or closes.',
          },
        ],
      },
      {
        name: 'GlassPopoverTrigger',
        description: 'Toggles the popover.',
        extends: 'Radix Popover.Trigger props',
        props: [
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: 'Renders your own element, such as a GlassButton, as the trigger.',
          },
        ],
      },
      {
        name: 'GlassPopoverAnchor',
        description: 'Positions the popover against an element other than the trigger.',
        extends: 'Radix Popover.Anchor props',
        props: [],
      },
      {
        name: 'GlassPopoverContent',
        description: 'The floating glass panel, rendered in a portal.',
        extends: 'Radix Popover.Content props',
        props: [
          {
            name: 'sideOffset',
            type: 'number',
            default: '12',
            description: 'Gap between the trigger and the panel, in pixels.',
          },
          {
            name: 'side / align',
            type: "'top' | 'right' | 'bottom' | 'left' / 'start' | 'center' | 'end'",
            default: "'bottom' / 'center'",
            description: 'Preferred placement; it flips to stay on screen.',
          },
          {
            name: 'thickness',
            type: 'number',
            default: 'thickness preference',
            description:
              'Glass thickness as a multiple of regular (1); thicker glass bends the backdrop further at the rim.',
          },
          {
            name: 'className',
            type: 'string',
            default: '—',
            description: 'Applies to the glass panel.',
          },
        ],
      },
    ],
    types: ['GlassPopoverContentProps'],
    pageToc: standardToc,
  },
  {
    id: 'glass-tooltip',
    name: 'Glass Tooltip',
    category: 'Feedback',
    status: 'ready',
    route: '/components/glass-tooltip',
    description: 'A small glass label that appears on hover and keyboard focus.',
    usage: `import { GlassTooltip, GlassTooltipContent, GlassTooltipProvider, GlassTooltipTrigger } from "@/components/glassyui/glass-tooltip";

export function TooltipDemo() {
  return (
    <GlassTooltipProvider>
      <GlassTooltip>
        <GlassTooltipTrigger>Hover</GlassTooltipTrigger>
        <GlassTooltipContent>Tooltip content</GlassTooltipContent>
      </GlassTooltip>
    </GlassTooltipProvider>
  );
}`,
    examples: [{ title: 'Short hint', code: `<GlassTooltipContent>Copied</GlassTooltipContent>` }],
    api: [
      {
        name: 'GlassTooltipProvider',
        description: 'Shares open delays between tooltips. Wrap your app or a section in one.',
        extends: 'Radix Tooltip.Provider props',
        props: [
          {
            name: 'delayDuration',
            type: 'number',
            default: '700',
            description: 'Milliseconds of hover before a tooltip opens.',
          },
        ],
      },
      {
        name: 'GlassTooltip',
        extends: 'Radix Tooltip.Root props',
        props: [
          {
            name: 'open / defaultOpen',
            type: 'boolean',
            default: 'false',
            description: 'Controlled or uncontrolled open state.',
          },
          {
            name: 'onOpenChange',
            type: '(open: boolean) => void',
            default: '—',
            description: 'Called when the tooltip opens or closes.',
          },
        ],
      },
      {
        name: 'GlassTooltipTrigger',
        description: 'The element the tooltip describes.',
        extends: 'Radix Tooltip.Trigger props',
        props: [
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: 'Renders your own focusable element as the trigger.',
          },
        ],
      },
      {
        name: 'GlassTooltipContent',
        description: 'The glass label, rendered in a portal.',
        extends: 'Radix Tooltip.Content props',
        props: [
          {
            name: 'sideOffset',
            type: 'number',
            default: '6',
            description: 'Gap between the trigger and the label, in pixels.',
          },
          {
            name: 'side',
            type: "'top' | 'right' | 'bottom' | 'left'",
            default: "'top'",
            description: 'Preferred side; it flips to stay on screen.',
          },
          {
            name: 'className',
            type: 'string',
            default: '—',
            description: 'Applies to the glass panel.',
          },
        ],
      },
    ],
    requires: 'a GlassTooltipProvider around every GlassTooltip.',
    pageToc: standardToc,
  },
  {
    id: 'glass-toast',
    name: 'Glass Toast',
    category: 'Feedback',
    status: 'ready',
    route: '/components/glass-toast',
    description: 'A glass notification for brief updates that screen readers announce.',
    usage: `import { GlassToast, GlassToastDescription, GlassToastProvider, GlassToastTitle, GlassToastViewport } from "@/components/glassyui/glass-toast";

export function ToastDemo() {
  return (
    <GlassToastProvider>
      <GlassToast open>
        <GlassToastTitle>Saved</GlassToastTitle>
        <GlassToastDescription>Your changes are stored.</GlassToastDescription>
      </GlassToast>
      <GlassToastViewport />
    </GlassToastProvider>
  );
}`,
    examples: [
      {
        title: 'A dismiss button',
        code: `<GlassToast>
  <GlassToastTitle>Saved</GlassToastTitle>
  <GlassToastDescription>Your changes are stored.</GlassToastDescription>
  <GlassToastClose />
</GlassToast>`,
      },
      {
        title: 'An action',
        code: `<GlassToast>
  <GlassToastTitle>Message deleted</GlassToastTitle>
  <GlassToastAction altText="Undo the delete" onClick={undo}>
    Undo
  </GlassToastAction>
</GlassToast>`,
      },
    ],
    api: [
      {
        name: 'GlassToastProvider',
        description:
          'Holds the toasts and their shared settings. Wrap your toasts and the viewport in it.',
        extends: 'Radix Toast.Provider props',
        props: [
          {
            name: 'duration',
            type: 'number',
            default: '5000',
            description: 'Milliseconds before a toast closes on its own.',
          },
          {
            name: 'swipeDirection',
            type: "'right' | 'left' | 'up' | 'down'",
            default: "'right'",
            description:
              'The way a swipe dismisses a toast; toasts also slide in from and out to this side.',
          },
          {
            name: 'label',
            type: 'string',
            default: "'Notification'",
            description: 'Prefix screen readers announce before each toast.',
          },
        ],
      },
      {
        name: 'GlassToast',
        description: 'One toast on a glass card.',
        extends: 'Radix Toast.Root props',
        props: [
          {
            name: 'open / defaultOpen',
            type: 'boolean',
            default: 'true',
            description:
              'Controlled or uncontrolled open state; an uncontrolled toast shows when it mounts.',
          },
          {
            name: 'onOpenChange',
            type: '(open: boolean) => void',
            default: '—',
            description: 'Called when the toast opens, times out or is dismissed.',
          },
          {
            name: 'duration',
            type: 'number',
            default: 'provider duration',
            description: "Overrides the provider's duration for this toast.",
          },
          {
            name: 'className',
            type: 'string',
            default: '—',
            description: 'Applies to the outer list item, not the glass card inside it.',
          },
        ],
      },
      {
        name: 'GlassToastTitle / GlassToastDescription',
        description: 'The heading and the message text.',
        extends: 'Radix Toast.Title and Toast.Description props',
        props: [],
      },
      {
        name: 'GlassToastAction',
        description: 'A pill button under the message, such as Undo.',
        extends: 'Radix Toast.Action props',
        props: [
          {
            name: 'altText',
            type: 'string',
            default: '—',
            description: 'Tells screen reader users how to do the action without the button.',
            required: true,
          },
        ],
      },
      {
        name: 'GlassToastClose',
        description: 'A round dismiss button that draws its own ×.',
        extends: 'Radix Toast.Close props',
        props: [
          {
            name: 'aria-label',
            type: 'string',
            default: "'Dismiss'",
            description:
              "The button's name. The default applies only without children; with children, their text names it.",
          },
          {
            name: 'children',
            type: 'ReactNode',
            default: '× icon',
            description: 'Replaces the × icon.',
          },
        ],
      },
      {
        name: 'GlassToastViewport',
        description:
          'The fixed list at the top right where toasts appear, portalled to document.body after hydration.',
        extends: 'Radix Toast.Viewport props',
        props: [
          {
            name: 'hotkey',
            type: 'string[]',
            default: "['F8']",
            description: 'Keys that move focus to the viewport.',
          },
        ],
      },
    ],
    requires: 'a GlassToastProvider around your toasts and one GlassToastViewport.',
    pageToc: standardToc,
  },
  {
    id: 'glass-accordion',
    name: 'Glass Accordion',
    category: 'Navigation',
    status: 'ready',
    route: '/components/glass-accordion',
    description: 'Collapsible glass sections that open one at a time or several at once.',
    usage: `import { GlassAccordion, GlassAccordionContent, GlassAccordionItem, GlassAccordionTrigger } from "@/components/glassyui/glass-accordion";

export function AccordionDemo() {
  return (
    <GlassAccordion type="single" collapsible>
      <GlassAccordionItem value="item-1">
        <GlassAccordionTrigger>Can I customize it?</GlassAccordionTrigger>
        <GlassAccordionContent>Yes. It is source-copy code.</GlassAccordionContent>
      </GlassAccordionItem>
    </GlassAccordion>
  );
}`,
    examples: [
      {
        title: 'Single item',
        code: `<GlassAccordion type="single" collapsible>...</GlassAccordion>`,
      },
    ],
    api: [
      {
        name: 'GlassAccordion',
        extends: 'Radix Accordion.Root props',
        props: [
          {
            name: 'type',
            type: "'single' | 'multiple'",
            default: '—',
            description: 'Whether one item or several can be open at once.',
            required: true,
          },
          {
            name: 'value / defaultValue',
            type: 'string (single) | string[] (multiple)',
            default: '—',
            description: 'Controlled or uncontrolled open item or items.',
          },
          {
            name: 'onValueChange',
            type: '(value: string) => void | (value: string[]) => void',
            default: '—',
            description: 'Called with the open item or items.',
          },
          {
            name: 'collapsible',
            type: 'boolean',
            default: 'false',
            description: 'With type single, lets the open item close again.',
          },
        ],
      },
      {
        name: 'GlassAccordionItem',
        extends: 'Radix Accordion.Item props',
        props: [
          {
            name: 'value',
            type: 'string',
            default: '—',
            description: 'Identifies the item in value and defaultValue.',
            required: true,
          },
        ],
      },
      {
        name: 'GlassAccordionTrigger',
        description: 'A glass button with a chevron, wrapped in an h3.',
        extends: 'Radix Accordion.Trigger props',
        props: [],
      },
      {
        name: 'GlassAccordionContent',
        description: "The item's panel on a glass card.",
        extends: 'Radix Accordion.Content props',
        props: [
          {
            name: 'className',
            type: 'string',
            default: '—',
            description: 'Applies to the glass card.',
          },
        ],
      },
    ],
    accessibility:
      'Each trigger sits inside an h3 that you cannot change, so place the accordion where an h3 fits the page outline.',
    pageToc: standardToc,
  },
  {
    id: 'glass-switch',
    name: 'Glass Switch',
    category: 'Controls',
    status: 'ready',
    route: '/components/glass-switch',
    description: 'A glass on/off switch in two sizes.',
    usage: `import { GlassSwitch } from "@/components/glassyui/glass-switch";

export function SwitchDemo() {
  return <GlassSwitch aria-label="Notifications" defaultChecked />;
}`,
    examples: [
      {
        title: 'With a visible label',
        code: `<label className="flex items-center justify-between gap-4 select-none">
  Autosave
  <GlassSwitch />
</label>`,
      },
      { title: 'Small', code: `<GlassSwitch aria-label="Mute" size="sm" />` },
    ],
    api: [
      {
        name: 'GlassSwitch',
        description: 'A button with role switch and a glass knob.',
        extends: 'Radix Switch.Root props',
        props: [
          {
            name: 'size',
            type: "'sm' | 'md'",
            default: "'md'",
            description: 'Track size.',
          },
          {
            name: 'checked / defaultChecked',
            type: 'boolean',
            default: 'false',
            description: 'Controlled or uncontrolled on state.',
          },
          {
            name: 'onCheckedChange',
            type: '(checked: boolean) => void',
            default: '—',
            description: 'Called with the next checked value.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Stops the switch from toggling.',
          },
          {
            name: 'name / value',
            type: 'string',
            default: "— / 'on'",
            description: 'Submits the switch with a native form when checked.',
          },
        ],
      },
    ],
    types: ['GlassSwitchProps'],
    accessibility: 'Name the switch with aria-label or wrap it in a visible label element.',
    pageToc: standardToc,
  },
  {
    id: 'glass-slider',
    name: 'Glass Slider',
    category: 'Controls',
    status: 'ready',
    route: '/components/glass-slider',
    description: 'A glass slider for one value or a range, with one named thumb per value.',
    usage: `import { GlassSlider } from "@/components/glassyui/glass-slider";

export function SliderDemo() {
  return <GlassSlider aria-label="Volume" defaultValue={[60]} max={100} step={1} />;
}`,
    examples: [
      {
        title: 'Range',
        code: `<GlassSlider
  aria-label="Price"
  defaultValue={[20, 80]}
  thumbLabels={["Minimum price", "Maximum price"]}
/>`,
      },
    ],
    api: [
      {
        name: 'GlassSlider',
        description: 'Renders the track, the filled range and one thumb per value.',
        extends: 'Radix Slider.Root props',
        props: [
          {
            name: 'value / defaultValue',
            type: 'number[]',
            default: '[min]',
            description:
              'Controlled or uncontrolled values; the array length sets the number of thumbs.',
          },
          {
            name: 'onValueChange',
            type: '(value: number[]) => void',
            default: '—',
            description: 'Called on every change while dragging or stepping.',
          },
          {
            name: 'onValueCommit',
            type: '(value: number[]) => void',
            default: '—',
            description: 'Called when a drag ends or a key changes the value.',
          },
          {
            name: 'min / max / step',
            type: 'number',
            default: '0 / 100 / 1',
            description: 'Range and increment of the values.',
          },
          {
            name: 'aria-label',
            type: 'string',
            default: '—',
            description:
              "Moved to the thumbs: a single thumb takes it as is; range thumbs get it with ', minimum', ', maximum' or ', 2 of 3' added.",
          },
          {
            name: 'thumbLabels',
            type: 'string[]',
            default: '—',
            description:
              'Names each thumb in value order, replacing the names built from aria-label.',
          },
          {
            name: 'getAriaValueText',
            type: '(value: number, index: number) => string',
            default: '—',
            description:
              "What a screen reader says for a thumb's value, such as '$84.60' or '30 monitors', in place of the raw number.",
          },
        ],
      },
    ],
    types: ['GlassSliderProps'],
    accessibility:
      'Each thumb is its own slider; name range sliders with aria-label or thumbLabels, because aria-labelledby is copied to every thumb and gives them all the same name.',
    pageToc: standardToc,
  },
  {
    id: 'glass-segmented-control',
    name: 'Glass Segmented Control',
    category: 'Controls',
    status: 'ready',
    route: '/components/glass-segmented-control',
    description:
      'A single-choice glass control for two to six options, with a draggable selection.',
    usage: `import { GlassSegmentedControl, GlassSegmentedControlItem } from "@/components/glassyui/glass-segmented-control";

export function SegmentedDemo() {
  return (
    <GlassSegmentedControl aria-label="View" defaultValue="week">
      <GlassSegmentedControlItem value="day">Day</GlassSegmentedControlItem>
      <GlassSegmentedControlItem value="week">Week</GlassSegmentedControlItem>
      <GlassSegmentedControlItem value="month">Month</GlassSegmentedControlItem>
    </GlassSegmentedControl>
  );
}`,
    examples: [
      {
        title: 'Controlled',
        code: `const [view, setView] = useState("list");

<GlassSegmentedControl aria-label="Layout" value={view} onValueChange={setView}>
  <GlassSegmentedControlItem value="list">List</GlassSegmentedControlItem>
  <GlassSegmentedControlItem value="grid">Grid</GlassSegmentedControlItem>
</GlassSegmentedControl>`,
      },
    ],
    api: [
      {
        name: 'GlassSegmentedControl',
        description: 'A Radix RadioGroup root rendered as a glass pill.',
        extends: 'Radix RadioGroup.Root props',
        props: [
          {
            name: 'value / defaultValue',
            type: 'string',
            default: '—',
            description: 'The selected option, controlled or uncontrolled.',
          },
          {
            name: 'onValueChange',
            type: '(value: string) => void',
            default: '—',
            description: 'Called with the value of the newly selected option.',
          },
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description:
              'Two to six GlassSegmentedControlItem elements placed directly inside the control, which CSS counts to place the selection before scripts run.',
          },
        ],
      },
      {
        name: 'GlassSegmentedControlItem',
        description: 'One option; options share the width equally.',
        extends: 'Radix RadioGroup.Item props',
        props: [
          {
            name: 'value',
            type: 'string',
            default: '—',
            description: 'The value this option selects.',
            required: true,
          },
        ],
      },
    ],
    types: ['GlassSegmentedControlProps'],
    accessibility:
      'Name the group with aria-label or aria-labelledby; arrow keys move the selection, as in any radio group.',
    pageToc: standardToc,
  },
  {
    id: 'glass-copy-field',
    name: 'Glass Copy Field',
    category: 'Controls',
    isNew: true,
    status: 'ready',
    route: '/components/glass-copy-field',
    searchTitle: 'Glass Copy Field: a copy-to-clipboard field for React',
    description:
      'A read-only line with a copy button that confirms in place, for install commands, API keys, links and codes.',
    usage: `import { GlassCopyField } from "@/components/glassyui/glass-copy-field";

export function InstallCommand() {
  return (
    <GlassCopyField
      label="Install command"
      buttonLabel="Copy install command"
      prefix="$"
      mono
      value="npm install @acme/sdk"
    />
  );
}`,
    examples: [
      {
        title: 'Copy more than it shows',
        code: `<GlassCopyField
  label="Your invite link"
  layout="split"
  size="lg"
  buttonVariant="prominent"
  copyLabel="Copy link"
  value="example.com/invite/maya"
  copyValue="https://example.com/invite/maya"
/>`,
      },
      {
        title: 'Icon button',
        code: `<GlassCopyField
  label="API key"
  button="icon"
  buttonLabel="Copy API key"
  mono
  value="gk_live_4f9a2c81d7e3"
/>`,
      },
      {
        title: 'A copy button on its own',
        code: `import { GlassCopyButton } from "@/components/glassyui/glass-copy-field";

<GlassCopyButton copyLabel="Copy order number" value={orderNumber} />`,
      },
    ],
    api: [
      {
        name: 'GlassCopyField',
        description:
          'A recessed read-only input with a copy slab inside its capsule or beside it. Copy turns into Copied in place and back after two seconds, so the button keeps its width; data-state on the root is idle, copied or failed.',
        extends: 'HTML div attributes, except children, onCopy and prefix',
        props: [
          {
            name: 'value',
            type: 'string',
            default: '—',
            description: 'The text shown in the field, and copied unless copyValue is set.',
            required: true,
          },
          {
            name: 'label',
            type: 'string',
            default: '—',
            description: "The field's hidden label. It also describes the button.",
            required: true,
          },
          {
            name: 'copyValue',
            type: 'string',
            default: 'value',
            description: 'What is copied when it differs from what is shown, such as a full URL.',
          },
          {
            name: 'prefix',
            type: 'ReactNode',
            default: '—',
            description: 'A prompt such as $, or an icon, before the value. Decorative.',
          },
          {
            name: 'size',
            type: "'sm' | 'md' | 'lg'",
            default: "'md'",
            description: 'Field height: 40, 48 or 56 px. The inset button is a size smaller.',
          },
          {
            name: 'layout',
            type: "'inset' | 'split'",
            default: "'inset'",
            description:
              'inset sets the button inside the capsule; split sets it beside the field and wraps it below at full width when space runs out.',
          },
          {
            name: 'button',
            type: "'label' | 'icon'",
            default: "'label'",
            description: 'Shows Copy beside the glyph, or the glyph alone.',
          },
          {
            name: 'buttonLabel',
            type: 'string',
            default: 'copyLabel',
            description: "The button's accessible name, such as Copy install command.",
          },
          {
            name: 'copyLabel / copiedLabel',
            type: 'string',
            default: "'Copy' / 'Copied'",
            description: "The button's text before and after a copy.",
          },
          {
            name: 'buttonVariant',
            type: "'primary' | 'prominent' | 'ghost' | 'soft'",
            default: "'primary'",
            description: "Use prominent when copying is the view's main action.",
          },
          {
            name: 'mono',
            type: 'boolean',
            default: 'false',
            description:
              "Sets the value in the monospaced face, for commands and keys: the page's --font-mono, or --lg-copy-field-mono.",
          },
          {
            name: 'wrap',
            type: 'boolean',
            default: 'false',
            description:
              'Shows the whole value on as many lines as it needs instead of one line that ends in an ellipsis, so a reader can check a long command before copying it. Only the button takes focus.',
          },
          {
            name: 'onCopied / onCopyFailed',
            type: '() => void',
            default: '—',
            description: 'Called after the clipboard takes the text, or refuses it.',
          },
        ],
      },
      {
        name: 'GlassCopyButton',
        description: 'The same copy slab on its own, for copy actions outside a field.',
        extends: 'GlassButton props, except asChild, children and value',
        props: [
          {
            name: 'value',
            type: 'string',
            default: '—',
            description: 'The text to copy.',
            required: true,
          },
          {
            name: 'selectOnFailure',
            type: 'RefObject<Element | null>',
            default: '—',
            description: 'Selected when the browser refuses, so the text can be copied by hand.',
          },
          {
            name: 'iconOnly',
            type: 'boolean',
            default: 'false',
            description:
              'Shows the glyph alone; the button is then named by aria-label, or copyLabel.',
          },
          {
            name: 'size',
            type: "'sm' | 'md' | 'lg'",
            default: "'sm'",
            description: 'As on GlassButton.',
          },
        ],
      },
    ],
    types: ['GlassCopyFieldProps', 'GlassCopyFieldLayout', 'GlassCopyButtonProps'],
    accessibility:
      "The value is a read-only input a visitor can select, named by label. GlassProvider's live region says Copied, or, when the browser refuses the clipboard, selects the text and says which keys copy it (Command-C or Ctrl+C). Without a provider the copy still works but nothing is announced.",
    pageToc: standardToc,
  },
  {
    id: 'glass-store-button',
    name: 'Glass Store Button',
    category: 'Controls',
    isNew: true,
    status: 'ready',
    route: '/components/glass-store-button',
    searchTitle: 'Glass Store Button: app download buttons for React',
    description:
      "A two-line app download link on the glass slab, with original phone glyphs, the visitor's own platform leading and a handoff on computers.",
    usage: `import { GlassStoreButton } from "@/components/glassyui/glass-store-button";

export function GetTheApp() {
  return (
    <div className="flex flex-wrap gap-3">
      <GlassStoreButton platform="ios" href="https://example.com/get?platform=ios" />
      <GlassStoreButton platform="android" href="https://example.com/get?platform=android" />
    </div>
  );
}`,
    examples: [
      {
        title: 'Hand off to a QR code on a computer',
        code: `const qrRef = useRef<HTMLElement>(null);
const [phone, setPhone] = useState("your phone");

const handOff = (platform: "ios" | "android") => {
  setPhone(platform === "ios" ? "your iPhone" : "your Android phone");
  qrRef.current?.focus();
};

return (
  <>
    <GlassStoreButton platform="ios" href={iosUrl} onDesktop={handOff} />
    <GlassStoreButton platform="android" href={androidUrl} onDesktop={handOff} />
    <figure ref={qrRef} tabIndex={-1}>
      <QrCode value={downloadUrl} />
      <figcaption>Scan with {phone}'s camera</figcaption>
    </figure>
  </>
);`,
      },
      {
        title: 'Your own lines',
        code: `<GlassStoreButton
  platform="ios"
  href={iosUrl}
  eyebrow="Available for"
  label="iPhone and iPad"
  variant="primary"
/>`,
      },
    ],
    api: [
      {
        name: 'GlassStoreButton',
        description:
          'GlassButton as a link, with a phone glyph and two lines: "Download for / iPhone" or "Get it on / Android". It uses original glyphs, never store badge artwork.',
        extends: 'HTML anchor attributes, except children',
        props: [
          {
            name: 'platform',
            type: "'ios' | 'android'",
            default: '—',
            description: 'Picks the glyph and the default lines.',
            required: true,
          },
          {
            name: 'href',
            type: 'string',
            default: '—',
            description: 'The store page.',
            required: true,
          },
          {
            name: 'eyebrow',
            type: 'string',
            default: "'Download for' or 'Get it on'",
            description: 'The small first line.',
          },
          {
            name: 'label',
            type: 'string',
            default: "'iPhone' or 'Android'",
            description: 'The large second line.',
          },
          {
            name: 'variant',
            type: "'auto' | 'primary' | 'prominent' | 'ghost' | 'soft'",
            default: "'auto'",
            description:
              "auto makes the visitor's own platform prominent and the other primary; on a computer both are primary. Detection never hides a platform.",
          },
          {
            name: 'size',
            type: "'sm' | 'md' | 'lg'",
            default: "'lg'",
            description: 'As on GlassButton.',
          },
          {
            name: 'lens',
            type: 'boolean',
            default: 'true',
            description: 'Chromium-only rim lens, as on GlassButton.',
          },
          {
            name: 'onDesktop',
            type: "(platform: 'ios' | 'android') => void",
            default: '—',
            description:
              'Called on a computer in place of opening the store, such as to show a QR code. Clicks with Command, Ctrl, Shift or Alt still open the link.',
          },
        ],
      },
      {
        name: 'useVisitorPlatform',
        description:
          "Hook that returns 'ios', 'android', 'desktop' or 'unknown'. It is 'unknown' on the server and while the page hydrates, so both render the same markup.",
        props: [],
      },
    ],
    types: ['GlassStoreButtonProps', 'GlassStorePlatform', 'GlassVisitorPlatform'],
    accessibility:
      'The link is named by both lines, such as Download for iPhone, and the glyph is hidden. A handoff on a computer should move focus to the QR code and say which phone to scan it with.',
    pageToc: standardToc,
  },
  {
    id: 'glass-badge',
    name: 'Glass Badge',
    category: 'Feedback',
    status: 'ready',
    route: '/components/glass-badge',
    description:
      'A small tinted glass label for status, counts and categories, with a status dot that can halo or pulse.',
    usage: `import { GlassBadge } from "@/components/glassyui/glass-badge";

export function BadgeDemo() {
  return <GlassBadge tone="green" dot>Live</GlassBadge>;
}`,
    examples: [
      {
        title: 'Tones',
        code: `<GlassBadge>Draft</GlassBadge>
<GlassBadge tone="blue">New</GlassBadge>
<GlassBadge tone="orange">Beta</GlassBadge>
<GlassBadge tone="red">3 failed</GlassBadge>
<GlassBadge tone="blue">Pro</GlassBadge>`,
      },
      {
        title: 'A status link that pings when it changes',
        code: `import Link from "next/link";

<GlassBadge
  asChild
  dot="pulse"
  tone={ok ? "green" : "orange"}
  shortLabel={ok ? "Operational" : "Degraded"}
>
  <Link href="/status">{ok ? "All systems operational" : "Partial outage"}</Link>
</GlassBadge>`,
      },
    ],
    api: [
      {
        name: 'GlassBadge',
        description:
          'A span, or with asChild its one child. It is a client component for the slot and the pulse, and renders from Server Components like any other.',
        extends: 'HTML span attributes',
        props: [
          {
            name: 'tone',
            type: "'neutral' | 'blue' | 'green' | 'orange' | 'red' | 'purple'",
            default: "'neutral'",
            description: 'Tint and text colour. The dot eases to a new tone over 400 ms.',
          },
          {
            name: 'dot',
            type: "boolean | 'halo' | 'pulse'",
            default: 'false',
            description:
              'Adds a leading dot in the tone colour. halo rings it softly; pulse also pings once each time the tone changes, never on arrival and never in a loop.',
          },
          {
            name: 'dotTone',
            type: 'GlassBadgeTone',
            default: 'tone',
            description: 'Colours the dot alone, such as a green dot on a neutral badge.',
          },
          {
            name: 'shortLabel',
            type: 'ReactNode',
            default: '—',
            description:
              'Replaces the label on screens up to 560 px wide. The full label stays the accessible name.',
          },
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: "Renders its one child, such as a link, with the badge's material.",
          },
        ],
      },
    ],
    types: ['GlassBadgeProps', 'GlassBadgeTone', 'GlassBadgeDot'],
    accessibility:
      "Let the words carry the status, never the colour alone. A badge link gets the keyboard focus ring; reduced motion changes the dot's colour without the ping.",
    pageToc: standardToc,
  },
  {
    id: 'glass-progress',
    name: 'Glass Progress',
    category: 'Feedback',
    isNew: true,
    status: 'ready',
    route: '/components/glass-progress',
    description:
      'A glass progress bar or ring for known values, with a sweeping or turning state for unknown lengths.',
    usage: `import { GlassProgress } from "@/components/glassyui/glass-progress";

export function UploadDemo() {
  return <GlassProgress label="Uploading" showValue value={62} />;
}`,
    examples: [
      {
        title: 'Unknown length',
        code: `<GlassProgress aria-label="Working" value={null} />`,
      },
      {
        title: 'Sizes',
        code: `<GlassProgress size="sm" value={30} aria-label="Small" />
<GlassProgress size="lg" value={70} aria-label="Large" />`,
      },
      {
        title: 'A ring that fills when it scrolls into view',
        code: `<GlassProgress
  variant="ring"
  size="lg"
  value={64}
  showValue
  label="Launch v2 onboarding"
  completeTone="green"
  start="in-view"
/>`,
      },
      {
        title: 'A countdown ring',
        code: `<GlassProgress
  variant="ring"
  value={secondsLeft}
  max={60}
  aria-hidden
  style={{ "--lg-progress-duration": "1s", "--lg-progress-easing": "linear" } as React.CSSProperties}
>
  <span role="timer" aria-live="off">{secondsLeft}s</span>
</GlassProgress>`,
      },
    ],
    api: [
      {
        name: 'GlassProgress',
        description:
          'A progressbar track with an optional label row above it, or a ring with its label underneath. Reaching max changes the tone and settles the ring with one small spring.',
        extends: 'HTML div attributes, except children',
        props: [
          {
            name: 'variant',
            type: "'bar' | 'ring'",
            default: "'bar'",
            description:
              'A ring fills clockwise from the top with round caps; without a value its arc turns.',
          },
          {
            name: 'value',
            type: 'number | null',
            default: '—',
            description:
              'Progress toward max, clamped to 0–max; omit it or pass null when the length is unknown.',
          },
          {
            name: 'max',
            type: 'number',
            default: '100',
            description: 'The value that means complete.',
          },
          {
            name: 'label',
            type: 'ReactNode',
            default: '—',
            description: 'Text above the bar that also names it.',
          },
          {
            name: 'showValue',
            type: 'boolean',
            default: 'false',
            description: 'Shows the rounded percentage beside the label while the value is known.',
          },
          {
            name: 'size',
            type: "'sm' | 'md' | 'lg'",
            default: "'md'",
            description:
              'Track height: 0.25rem, 0.5rem or 0.75rem. A ring is 48, 96 or 136 px across.',
          },
          {
            name: 'diameter',
            type: 'number',
            default: 'by size',
            description: 'Ring only: the width across in pixels.',
          },
          {
            name: 'strokeWidth',
            type: 'number',
            default: 'diameter / 11, at least 3',
            description: "Ring only: the stroke's width in pixels.",
          },
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description:
              'Ring only: the centre, such as a timer. Without it, showValue puts the percentage there.',
          },
          {
            name: 'tone',
            type: "'neutral' | 'blue' | 'green' | 'orange' | 'red' | 'purple'",
            default: 'accent blue',
            description: "The fill's colour, from GlassBadge's tones.",
          },
          {
            name: 'completeTone',
            type: "'neutral' | 'blue' | 'green' | 'orange' | 'red' | 'purple'",
            default: '—',
            description: 'The tone once the value reaches max.',
          },
          {
            name: 'start',
            type: "'mount' | 'in-view' | 'change'",
            default: "'change'",
            description:
              'mount and in-view fill from empty on arrival, in-view once it is first on screen; change animates only later values.',
          },
          {
            name: 'aria-label / aria-labelledby',
            type: 'string',
            default: '—',
            description:
              'Names the bar when there is no visible label; applied to the progressbar track, not the outer div.',
          },
        ],
      },
    ],
    types: [
      'GlassProgressProps',
      'GlassProgressSize',
      'GlassProgressVariant',
      'GlassProgressStart',
    ],
    accessibility:
      "Give the bar a label, aria-label or aria-labelledby; an unknown length leaves out aria-valuenow. A ring's own percentage is hidden because it repeats the value. On a timer ring, aria-hidden lands on the progressbar alone, so the centre's timer speaks by itself.",
    pageToc: standardToc,
  },
  {
    id: 'glass-spinner',
    name: 'Glass Spinner',
    category: 'Feedback',
    isNew: true,
    status: 'ready',
    route: '/components/glass-spinner',
    description: 'A small spinning ring that tells screen readers something is loading.',
    usage: `import { GlassSpinner } from "@/components/glassyui/glass-spinner";

export function SavingDemo() {
  return <GlassSpinner label="Saving" />;
}`,
    examples: [
      {
        title: 'Inside a button',
        code: `<GlassButton disabled>
  <GlassSpinner size="sm" label="Saving" />
  Saving…
</GlassButton>`,
      },
    ],
    api: [
      {
        name: 'GlassSpinner',
        description:
          "A span with role status; the ring is drawn in the theme's foreground colour, so set color to change it.",
        extends: 'HTML span attributes, except children',
        props: [
          {
            name: 'label',
            type: 'string',
            default: "'Loading'",
            description: 'Visually hidden text that screen readers announce.',
          },
          {
            name: 'size',
            type: "'sm' | 'md' | 'lg'",
            default: "'md'",
            description: 'Diameter: 1rem, 1.5rem or 2.25rem.',
          },
          {
            name: 'role',
            type: 'string',
            default: "'status'",
            description:
              'Live-region role; override it when the spinner sits inside another live region.',
          },
        ],
      },
    ],
    types: ['GlassSpinnerProps', 'GlassSpinnerSize'],
    pageToc: standardToc,
  },
  {
    id: 'glass-skeleton',
    name: 'Glass Skeleton',
    category: 'Feedback',
    isNew: true,
    status: 'ready',
    route: '/components/glass-skeleton',
    description:
      'A glass placeholder block, circle or set of text lines shown while content loads.',
    usage: `import { GlassSkeleton } from "@/components/glassyui/glass-skeleton";

export function LoadingProfile() {
  return (
    <div aria-busy="true">
      <GlassSkeleton variant="circle" />
      <GlassSkeleton variant="text" lines={2} />
    </div>
  );
}`,
    examples: [
      {
        title: 'Size a block with CSS',
        code: `<GlassSkeleton style={{ height: 120, borderRadius: 20 }} />`,
      },
    ],
    api: [
      {
        name: 'GlassSkeleton',
        description: 'A div hidden from assistive technology with aria-hidden.',
        extends: 'HTML div attributes, except children',
        props: [
          {
            name: 'variant',
            type: "'block' | 'circle' | 'text'",
            default: "'block'",
            description:
              'block is sized with CSS, circle is a 2.5rem circle you can resize with width, and text is a stack of lines.',
          },
          {
            name: 'lines',
            type: 'number',
            default: '3',
            description:
              'Line count for the text variant, at least 1; the last of several lines is shorter.',
          },
        ],
      },
    ],
    types: ['GlassSkeletonProps', 'GlassSkeletonVariant'],
    accessibility: 'Skeletons are aria-hidden, so set aria-busy on the region that is loading.',
    pageToc: standardToc,
  },
  {
    id: 'glass-alert',
    name: 'Glass Alert',
    category: 'Feedback',
    isNew: true,
    status: 'ready',
    route: '/components/glass-alert',
    description: 'A tinted glass message with four tones, an icon and an optional dismiss button.',
    usage: `import { GlassAlert } from "@/components/glassyui/glass-alert";

export function TrialAlert() {
  return <GlassAlert title="Heads up">Your trial ends in three days.</GlassAlert>;
}`,
    examples: [
      {
        title: 'Tones',
        code: `<GlassAlert tone="success" title="Saved">Every change is in.</GlassAlert>
<GlassAlert tone="warning" title="Almost full">92% of your storage is used.</GlassAlert>
<GlassAlert tone="danger" title="Payment failed">Update your card.</GlassAlert>`,
      },
      {
        title: 'Dismissible',
        code: `<GlassAlert title="New version" onDismiss={() => setShown(false)}>
  Reload to get it.
</GlassAlert>`,
      },
    ],
    api: [
      {
        name: 'GlassAlert',
        description:
          'className, ref and other props reach the inner alert. Space stacked dismissible alerts with margin, not a parent gap, so the space folds away with them.',
        extends: 'HTML div attributes, with title replaced',
        props: [
          {
            name: 'tone',
            type: "'info' | 'success' | 'warning' | 'danger'",
            default: "'info'",
            description: 'Colour, icon and announcement role.',
          },
          {
            name: 'title',
            type: 'ReactNode',
            default: '—',
            description: 'A bold line above the message.',
          },
          {
            name: 'icon',
            type: 'ReactNode | false',
            default: 'tone icon',
            description: "Replaces the tone's decorative icon; false shows none.",
          },
          {
            name: 'onDismiss',
            type: '() => void',
            default: '—',
            description:
              'Shows a close button and runs after the alert folds away; remove the alert here and give each alert a stable key.',
          },
          {
            name: 'dismissLabel',
            type: 'string',
            default: "'Dismiss'",
            description: 'Accessible name of the close button.',
          },
          {
            name: 'role',
            type: 'string',
            default: "'alert' for warning and danger, else 'status'",
            description: 'Overrides the announcement role.',
          },
        ],
      },
    ],
    types: ['GlassAlertProps', 'GlassAlertTone'],
    accessibility:
      'warning and danger use role alert and interrupt screen readers, while info and success use role status; pass role to change that.',
    pageToc: standardToc,
  },
  {
    id: 'glass-avatar',
    name: 'Glass Avatar',
    category: 'Surfaces',
    isNew: true,
    status: 'ready',
    route: '/components/glass-avatar',
    description:
      'A round photo that falls back to initials, with a presence dot and stacked groups that can carry one spoken summary.',
    usage: `import { GlassAvatar } from "@/components/glassyui/glass-avatar";

export function PersonDemo() {
  return <GlassAvatar name="Ada Lovelace" src="/ada.jpg" status="online" />;
}`,
    examples: [
      {
        title: 'A stacked group',
        code: `<GlassAvatarGroup max={4} aria-label="Team">
  {people.map((person) => (
    <GlassAvatar key={person} name={person} />
  ))}
</GlassAvatarGroup>`,
      },
      {
        title: 'A group with a summary',
        code: `<GlassAvatarGroup
  size="sm"
  stack="first"
  spread
  summary={<><strong>1,204</strong> joined this week</>}
>
  <GlassAvatar name="Mara Ortiz" />
  <GlassAvatar name="Jun Watanabe" />
  <GlassAvatar name="Ari Kim" />
</GlassAvatarGroup>`,
      },
    ],
    api: [
      {
        name: 'GlassAvatar',
        description:
          'A span with role img, named by alt or name plus its status; the photo uses Radix Avatar inside it.',
        extends: 'HTML span attributes, except children',
        props: [
          {
            name: 'name',
            type: 'string',
            default: '—',
            description: "The person's name; supplies the initials and a stable initials colour.",
          },
          {
            name: 'src',
            type: 'string',
            default: '—',
            description: 'Image URL; the initials show until it loads, or if it fails.',
          },
          {
            name: 'alt',
            type: 'string',
            default: 'name',
            description: 'Accessible name of the avatar.',
          },
          {
            name: 'fallback',
            type: 'ReactNode',
            default: 'initials of name',
            description: 'Replaces the initials.',
          },
          {
            name: 'size',
            type: "'xs' | 'sm' | 'md' | 'lg' | 'xl'",
            default: "'md'",
            description: 'Diameter; ignored inside a GlassAvatarGroup, which sizes its avatars.',
          },
          {
            name: 'status',
            type: "'online' | 'away' | 'busy' | 'offline'",
            default: '—',
            description: 'A presence dot on the corner, also added to the accessible name.',
          },
        ],
      },
      {
        name: 'GlassAvatarGroup',
        description: 'A div with role group that overlaps its avatars.',
        extends: 'HTML div attributes',
        props: [
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description: 'GlassAvatar elements, placed directly inside the group.',
          },
          {
            name: 'max',
            type: 'number',
            default: '—',
            description: 'Shows this many avatars, then a +N avatar for the rest.',
          },
          {
            name: 'size',
            type: "'xs' | 'sm' | 'md' | 'lg' | 'xl'",
            default: "'md'",
            description: "Sizes every avatar in the group, overriding each avatar's own size.",
          },
          {
            name: 'summary',
            type: 'ReactNode',
            default: '—',
            description:
              'Text beside the stack, such as 1,204 joined this week, that also names the group; the avatars are then hidden from assistive technology. Wrap it in lg-visually-hidden for a summary only screen readers hear.',
          },
          {
            name: 'stack',
            type: "'first' | 'last'",
            default: "'last'",
            description: 'Which avatar is on top where two overlap.',
          },
          {
            name: 'spread',
            type: 'boolean',
            default: 'false',
            description:
              'Fans the avatars a few pixels apart on hover with a spring. Reduced motion keeps them still.',
          },
        ],
      },
    ],
    types: ['GlassAvatarProps', 'GlassAvatarSize', 'GlassAvatarStatus', 'GlassAvatarGroupProps'],
    accessibility:
      'Name each GlassAvatarGroup with aria-label, or give it a summary that says who is there in one sentence; the avatar announces its name and status.',
    pageToc: standardToc,
  },
  {
    id: 'glass-kbd',
    name: 'Glass Kbd',
    category: 'Surfaces',
    isNew: true,
    status: 'ready',
    route: '/components/glass-kbd',
    description: 'A keycap for showing keyboard shortcuts in menus, hints and docs.',
    usage: `import { GlassKbd, GlassKbdGroup } from "@/components/glassyui/glass-kbd";

export function SearchHint() {
  return (
    <GlassKbdGroup>
      <GlassKbd>⌘</GlassKbd>
      <GlassKbd>K</GlassKbd>
    </GlassKbdGroup>
  );
}`,
    examples: [
      {
        title: 'A single key',
        code: `<GlassKbd>esc</GlassKbd>`,
      },
    ],
    api: [
      {
        name: 'GlassKbd',
        description: 'A kbd element for one key or symbol, with no client JavaScript.',
        extends: 'HTML element attributes',
        props: [],
      },
      {
        name: 'GlassKbdGroup',
        description: "A span that sets a shortcut's keys side by side.",
        extends: 'HTML span attributes',
        props: [],
      },
    ],
    pageToc: standardToc,
  },
  {
    id: 'glass-scroll-area',
    name: 'Glass Scroll Area',
    category: 'Surfaces',
    isNew: true,
    status: 'ready',
    route: '/components/glass-scroll-area',
    description:
      'A scroll container with a thin glass scrollbar that shows on hover and while scrolling.',
    accessibility:
      'When the content holds no links or controls, pass tabIndex={0}, role="region" and an aria-label in viewportProps so keyboard users can scroll it.',
    usage: `import { GlassScrollArea } from "@/components/glassyui/glass-scroll-area";

export function ReleaseNotes({ notes }: { notes: string[] }) {
  return (
    <GlassScrollArea
      className="h-64"
      viewportProps={{ "aria-label": "Release notes", role: "region", tabIndex: 0 }}
    >
      <ul className="space-y-3 p-4">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </GlassScrollArea>
  );
}`,
    examples: [
      {
        title: 'Grow to a maximum height',
        code: `<GlassScrollArea className="max-h-80">{children}</GlassScrollArea>`,
      },
      {
        title: 'Scroll sideways',
        code: `<GlassScrollArea scrollbars="horizontal">
  <div className="flex w-max gap-3">{cards}</div>
</GlassScrollArea>`,
      },
      {
        title: 'Show the scrollbar whenever the content overflows',
        code: `<GlassScrollArea type="auto" className="h-64">{children}</GlassScrollArea>`,
      },
    ],
    api: [
      {
        name: 'GlassScrollArea',
        description:
          "A div whose viewport scrolls natively, with glass scrollbars in place of the system's.",
        extends: 'HTML div attributes',
        props: [
          {
            name: 'scrollbars',
            type: "'vertical' | 'horizontal' | 'both'",
            default: "'vertical'",
            description: 'Which scrollbars to draw.',
          },
          {
            name: 'type',
            type: "'hover' | 'scroll' | 'auto' | 'always'",
            default: "'hover'",
            description:
              'When a scrollbar shows: on hover and while scrolling, only while scrolling, whenever the content overflows, or always.',
          },
          {
            name: 'scrollHideDelay',
            type: 'number',
            default: '600',
            description:
              'Milliseconds a scrollbar stays after the pointer leaves or scrolling stops.',
          },
          {
            name: 'viewportProps',
            type: 'ScrollAreaViewportProps',
            default: '—',
            description: 'Props for the element that scrolls, such as a ref, role or aria-label.',
          },
        ],
      },
    ],
    types: ['GlassScrollAreaProps'],
    pageToc: standardToc,
  },
  {
    id: 'glass-dock',
    name: 'Glass Dock',
    category: 'Navigation',
    status: 'ready',
    route: '/components/glass-dock',
    description: 'A row of app icons on a glass shelf, with labels on hover and focus.',
    examples: [
      {
        title: 'Render the copied example',
        code: `import { DockExample } from "./dock-example";

export default function Page() {
  return <DockExample />;
}`,
      },
    ],
    api: [
      {
        name: 'GlassDock',
        description: 'The row; a glass shelf is drawn behind its items.',
        extends: 'HTML div attributes',
        props: [],
      },
      {
        name: 'GlassDockItem',
        description: 'An icon button with a hover label and a running dot.',
        extends: 'HTML button attributes',
        props: [
          {
            name: 'label',
            type: 'string',
            default: '—',
            description:
              'Accessible name and the label shown above the icon on hover or keyboard focus.',
            required: true,
          },
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description: 'The icon; it fills the item unless you size it.',
          },
          {
            name: 'active',
            type: 'boolean',
            default: 'false',
            description: 'Shows the running dot under the icon.',
          },
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: 'Renders the single child, such as a link, as the item.',
          },
          {
            name: 'type',
            type: "'button' | 'submit' | 'reset'",
            default: "'button'",
            description: 'Native button type; not set when asChild is true.',
          },
        ],
      },
      {
        name: 'GlassDockSeparator',
        description: 'A vertical separator between groups of items.',
        extends: 'HTML div attributes',
        props: [],
      },
    ],
    types: ['GlassDockProps', 'GlassDockItemProps'],
    accessibility:
      'GlassDock adds no landmark or name, so wrap it in a nav or give it aria-label when it is navigation.',
    pageToc: standardToc,
  },
  {
    id: 'glass-breadcrumb',
    name: 'Glass Breadcrumb',
    category: 'Navigation',
    isNew: true,
    status: 'ready',
    route: '/components/glass-breadcrumb',
    description: 'A breadcrumb trail to the current page, with an ellipsis for folded steps.',
    usage: `import {
  GlassBreadcrumb,
  GlassBreadcrumbItem,
  GlassBreadcrumbLink,
  GlassBreadcrumbPage,
} from "@/components/glassyui/glass-breadcrumb";

export function Trail() {
  return (
    <GlassBreadcrumb>
      <GlassBreadcrumbItem>
        <GlassBreadcrumbLink href="/">Home</GlassBreadcrumbLink>
      </GlassBreadcrumbItem>
      <GlassBreadcrumbItem>
        <GlassBreadcrumbPage>Components</GlassBreadcrumbPage>
      </GlassBreadcrumbItem>
    </GlassBreadcrumb>
  );
}`,
    examples: [
      {
        title: 'With a router link',
        code: `<GlassBreadcrumbLink asChild>
  <Link href="/docs">Docs</Link>
</GlassBreadcrumbLink>`,
      },
      {
        title: 'Fold steps into a menu',
        code: `<GlassBreadcrumbItem>
  <GlassMenu>
    <GlassMenuTrigger asChild>
      <GlassBreadcrumbEllipsis />
    </GlassMenuTrigger>
    <GlassMenuContent align="start">
      <GlassMenuItem>Docs</GlassMenuItem>
    </GlassMenuContent>
  </GlassMenu>
</GlassBreadcrumbItem>`,
      },
    ],
    api: [
      {
        name: 'GlassBreadcrumb',
        description:
          'A nav landmark labelled Breadcrumb around an ordered list. Works in Server Components.',
        extends: 'HTML nav attributes',
        props: [
          {
            name: 'aria-label',
            type: 'string',
            default: "'Breadcrumb'",
            description: 'Accessible name of the landmark.',
          },
        ],
      },
      {
        name: 'GlassBreadcrumbItem',
        description: 'One step. It draws a chevron after itself, except on the last step.',
        extends: 'HTML li attributes',
        props: [],
      },
      {
        name: 'GlassBreadcrumbLink',
        description: 'A link step.',
        extends: 'HTML anchor attributes',
        props: [
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: "Renders your own link, such as a router's, with the link styles.",
          },
        ],
      },
      {
        name: 'GlassBreadcrumbPage',
        description: 'The current page, as text with aria-current="page".',
        extends: 'HTML span attributes',
        props: [],
      },
      {
        name: 'GlassBreadcrumbEllipsis',
        description:
          'A button that stands in for folded steps, so it can trigger a GlassMenu of them.',
        extends: 'HTML button attributes',
        props: [
          {
            name: 'aria-label',
            type: 'string',
            default: "'Show hidden pages'",
            description: 'Accessible name of the button.',
          },
        ],
      },
    ],
    types: ['GlassBreadcrumbLinkProps'],
    pageToc: standardToc,
  },
  {
    id: 'glass-pagination',
    name: 'Glass Pagination',
    category: 'Navigation',
    isNew: true,
    status: 'ready',
    route: '/components/glass-pagination',
    description:
      'Numbered page buttons with previous and next, folding long runs into an ellipsis.',
    usage: `import { GlassPagination } from "@/components/glassyui/glass-pagination";

export function Pages() {
  const [page, setPage] = useState(1);

  return <GlassPagination page={page} pageCount={12} onPageChange={setPage} />;
}`,
    examples: [
      {
        title: 'Show more neighbours',
        code: `<GlassPagination page={page} pageCount={40} siblingCount={2} onPageChange={setPage} />`,
      },
    ],
    api: [
      {
        name: 'GlassPagination',
        description: 'A nav landmark labelled Pagination, with a button for each shown page.',
        extends: 'HTML nav attributes (except onChange)',
        props: [
          {
            name: 'page',
            type: 'number',
            default: '—',
            description:
              'The current page, counting from 1. Values outside 1 to pageCount are clamped.',
            required: true,
          },
          {
            name: 'pageCount',
            type: 'number',
            default: '—',
            description: 'How many pages there are.',
            required: true,
          },
          {
            name: 'onPageChange',
            type: '(page: number) => void',
            default: '—',
            description: 'Called with the page to show. Store it and pass it back as page.',
            required: true,
          },
          {
            name: 'siblingCount',
            type: 'number',
            default: '1',
            description: 'Pages shown on each side of the current page.',
          },
          {
            name: 'boundaryCount',
            type: 'number',
            default: '1',
            description: 'Pages always shown at each end.',
          },
          {
            name: 'previousLabel',
            type: 'string',
            default: "'Previous page'",
            description: 'Accessible name of the previous button.',
          },
          {
            name: 'nextLabel',
            type: 'string',
            default: "'Next page'",
            description: 'Accessible name of the next button.',
          },
        ],
      },
    ],
    types: ['GlassPaginationProps'],
    accessibility: 'Page buttons are named Page N and the current one has aria-current="page".',
    pageToc: standardToc,
  },
  {
    id: 'glass-sidebar',
    name: 'Glass Sidebar',
    category: 'Navigation',
    isNew: true,
    status: 'ready',
    route: '/components/glass-sidebar',
    searchTitle: 'Glass Sidebar: a collapsible navigation sidebar for React',
    description:
      'A glass navigation column for app shells and docs, with groups, badges, an icon-only rail and a sheet on phones.',
    usage: `import Link from "next/link";
import {
  GlassSidebar,
  GlassSidebarGroup,
  GlassSidebarItem,
} from "@/components/glassyui/glass-sidebar";

export function AppNavigation() {
  return (
    <GlassSidebar
      className="md:sticky md:top-4 md:h-[calc(100dvh-2rem)]"
      collapsible
      header={<Logo />}
      label="Dashboard"
    >
      <GlassSidebarGroup>
        <GlassSidebarItem asChild active icon={<HomeIcon />}>
          <Link href="/">Overview</Link>
        </GlassSidebarItem>
        <GlassSidebarItem asChild icon={<InboxIcon />} badge="12" badgeLabel="12 new">
          <Link href="/inbox">Inbox</Link>
        </GlassSidebarItem>
      </GlassSidebarGroup>
      <GlassSidebarGroup label="Workspace" collapsible>
        <GlassSidebarItem href="/projects" icon={<FolderIcon />}>Projects</GlassSidebarItem>
        <GlassSidebarItem href="/settings" icon={<GearIcon />}>Settings</GlassSidebarItem>
      </GlassSidebarGroup>
    </GlassSidebar>
  );
}`,
    examples: [
      {
        title: 'Start as a rail',
        code: `const [collapsed, setCollapsed] = useState(true);

<GlassSidebar collapsed={collapsed} onCollapsedChange={setCollapsed} collapsible>
  {groups}
</GlassSidebar>`,
      },
      {
        title: 'Open the phone sheet from your own button',
        code: `const [open, setOpen] = useState(false);

<GlassSidebar mobileOpen={open} onMobileOpenChange={setOpen} mobileBelow="lg">
  {groups}
</GlassSidebar>`,
      },
    ],
    api: [
      {
        name: 'GlassSidebar',
        description:
          'One glass pane with a header, a nav landmark of groups, an optional rail toggle and a footer. Below mobileBelow it becomes a bar whose menu button opens the same content in a left GlassSheet. Give it its height from the layout, above the mobile breakpoint only.',
        extends: 'HTML div attributes, except children',
        props: [
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description: 'GlassSidebarGroup elements.',
            required: true,
          },
          {
            name: 'header / footer',
            type: 'ReactNode',
            default: '—',
            description: 'A logo or workspace switcher at the top; an account menu at the bottom.',
          },
          {
            name: 'label',
            type: 'string',
            default: "'Main'",
            description: 'Names the nav landmark.',
          },
          {
            name: 'collapsible',
            type: 'boolean',
            default: 'false',
            description: 'Adds the button that switches between the full column and the rail.',
          },
          {
            name: 'collapsed / defaultCollapsed / onCollapsedChange',
            type: 'boolean / boolean / (collapsed: boolean) => void',
            default: '— / false / —',
            description:
              'The icon-only rail, controlled or not. The rail changes width at once rather than animating it.',
          },
          {
            name: 'collapseLabel / expandLabel',
            type: 'string',
            default: "'Collapse sidebar' / 'Expand sidebar'",
            description: "The rail toggle's names.",
          },
          {
            name: 'mobileBelow',
            type: "'sm' | 'md' | 'lg' | false",
            default: "'md'",
            description:
              'The viewport width (40, 48 or 64rem) below which it becomes a bar and a sheet.',
          },
          {
            name: 'mobileOpen / onMobileOpenChange',
            type: 'boolean / (open: boolean) => void',
            default: '—',
            description: 'Controls the phone sheet. Choosing an item closes it.',
          },
          {
            name: 'menuLabel',
            type: 'string',
            default: "'Open navigation'",
            description: "The phone bar's menu button name.",
          },
          {
            name: 'sheetClassName',
            type: 'string',
            default: '—',
            description: 'Added to the phone sheet, which renders in a portal outside the sidebar.',
          },
          {
            name: 'lens',
            type: 'boolean',
            default: 'true',
            description: 'Chromium-only rim lens on the pane.',
          },
        ],
      },
      {
        name: 'GlassSidebarGroup',
        description:
          'A section of items with an optional heading; in the rail, headings become rules.',
        extends: 'HTML div attributes, except children',
        props: [
          {
            name: 'label',
            type: 'ReactNode',
            default: '—',
            description: "The group's heading.",
          },
          {
            name: 'collapsible',
            type: 'boolean',
            default: 'false',
            description: 'Makes the heading a disclosure button whose chevron turns on a spring.',
          },
          {
            name: 'open / defaultOpen / onOpenChange',
            type: 'boolean / boolean / (open: boolean) => void',
            default: '— / true / —',
            description: 'Whether a collapsible group is open, controlled or not.',
          },
        ],
      },
      {
        name: 'GlassSidebarItem',
        description:
          'A link with href, your own router link with asChild, or else a button. Active items get a quiet painted highlight, never a second layer of glass.',
        extends: 'HTML element attributes, plus href, target, rel, download and hrefLang',
        props: [
          {
            name: 'icon',
            type: 'ReactNode',
            default: '—',
            description:
              'The glyph before the label. Give every item one if the sidebar can collapse.',
          },
          {
            name: 'active',
            type: 'boolean',
            default: 'false',
            description: 'Marks the current page with aria-current="page".',
          },
          {
            name: 'badge',
            type: 'ReactNode',
            default: '—',
            description: 'A GlassBadge at the end of the item; in the rail, a dot on the icon.',
          },
          {
            name: 'badgeTone',
            type: "'neutral' | 'blue' | 'green' | 'orange' | 'red' | 'purple'",
            default: "'neutral'",
            description: "The badge's tone.",
          },
          {
            name: 'badgeLabel',
            type: 'string',
            default: '—',
            description: "The badge's spoken name, such as 12 new.",
          },
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: 'Renders its one child, such as a router link, as the item.',
          },
        ],
      },
    ],
    types: [
      'GlassSidebarProps',
      'GlassSidebarGroupProps',
      'GlassSidebarItemProps',
      'GlassSidebarBreakpoint',
    ],
    accessibility:
      'Navigation is roving: one item rests in the tab order on the current page, and the arrow keys, Home and End move between items and group toggles. In the rail, labels show as tooltips and stay the accessible names.',
    pageToc: standardToc,
  },
  {
    id: 'glass-sheet',
    name: 'Glass Sheet',
    category: 'Overlays',
    status: 'ready',
    route: '/components/glass-sheet',
    description:
      'A modal glass panel that slides in from a screen edge; bottom sheets drag down to close.',
    usage: `import { GlassSheet, GlassSheetContent, GlassSheetDescription, GlassSheetTitle, GlassSheetTrigger } from "@/components/glassyui/glass-sheet";

export function SheetDemo() {
  return (
    <GlassSheet>
      <GlassSheetTrigger>Share</GlassSheetTrigger>
      <GlassSheetContent>
        <GlassSheetTitle>Share photo</GlassSheetTitle>
        <GlassSheetDescription>Send it to a nearby device.</GlassSheetDescription>
      </GlassSheetContent>
    </GlassSheet>
  );
}`,
    examples: [
      {
        title: 'Side sheet',
        code: `<GlassSheetContent side="right">Inspector</GlassSheetContent>`,
      },
      {
        title: 'Opened from a menu',
        code: `const menuRef = useRef<HTMLButtonElement>(null);

<GlassMenu>
  <GlassMenuTrigger ref={menuRef}>File</GlassMenuTrigger>
  <GlassMenuContent>
    <GlassMenuItem onSelect={() => setOpen(true)}>Share…</GlassMenuItem>
  </GlassMenuContent>
</GlassMenu>
<GlassSheet open={open} onOpenChange={setOpen}>
  <GlassSheetContent
    onCloseAutoFocus={(event) => {
      event.preventDefault();
      menuRef.current?.focus();
    }}
  >
    <GlassSheetTitle>Share photo</GlassSheetTitle>
  </GlassSheetContent>
</GlassSheet>`,
      },
    ],
    api: [
      {
        name: 'GlassSheet',
        extends: 'Radix Dialog.Root props',
        props: [
          {
            name: 'open / defaultOpen',
            type: 'boolean',
            default: '—',
            description: 'Controlled or initial open state.',
          },
          {
            name: 'onOpenChange',
            type: '(open: boolean) => void',
            default: '—',
            description: 'Called when the sheet opens or closes.',
          },
        ],
      },
      {
        name: 'GlassSheetTrigger',
        extends: 'Radix Dialog.Trigger props',
        props: [
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: 'Uses your own element, such as a GlassButton, as the trigger.',
          },
        ],
      },
      {
        name: 'GlassSheetContent',
        description: 'Portal, overlay, glass panel and a close button in the top corner.',
        extends: 'Radix Dialog.Content props',
        props: [
          {
            name: 'side',
            type: "'top' | 'right' | 'bottom' | 'left'",
            default: "'bottom'",
            description:
              'Edge the sheet slides in from. Only bottom sheets get a drag handle that dismisses them.',
          },
          {
            name: 'closeLabel',
            type: 'string',
            default: "'Close sheet'",
            description: 'Accessible name of the close button.',
          },
          {
            name: 'thickness',
            type: 'number',
            default: 'thickness preference',
            description: 'Glass thickness as a multiple of regular.',
          },
          {
            name: 'onCloseAutoFocus',
            type: '(event: Event) => void',
            default: '—',
            description:
              'Radix focus hook; use it to send focus back when the sheet has no trigger.',
          },
        ],
      },
      {
        name: 'GlassSheetTitle',
        extends: 'Radix Dialog.Title props',
        props: [],
      },
      {
        name: 'GlassSheetDescription',
        extends: 'Radix Dialog.Description props',
        props: [],
      },
      {
        name: 'GlassSheetClose',
        extends: 'Radix Dialog.Close props',
        props: [
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: 'Uses your own element as an extra close control.',
          },
        ],
      },
    ],
    types: ['GlassSheetContentProps', 'GlassSheetSide'],
    accessibility:
      'Render a GlassSheetTitle in every sheet, and when a sheet opens from a menu item rather than a trigger, return focus to the menu button in onCloseAutoFocus.',
    pageToc: standardToc,
  },
  {
    id: 'glass-menu',
    name: 'Glass Menu',
    category: 'Overlays',
    status: 'ready',
    route: '/components/glass-menu',
    description: 'A glass dropdown menu with shortcuts, checkbox and radio items, and submenus.',
    usage: `import { GlassMenu, GlassMenuContent, GlassMenuItem, GlassMenuShortcut, GlassMenuTrigger } from "@/components/glassyui/glass-menu";

export function MenuDemo() {
  return (
    <GlassMenu>
      <GlassMenuTrigger>Edit</GlassMenuTrigger>
      <GlassMenuContent>
        <GlassMenuItem>
          Undo <GlassMenuShortcut>⌘Z</GlassMenuShortcut>
        </GlassMenuItem>
        <GlassMenuItem tone="destructive">Delete</GlassMenuItem>
      </GlassMenuContent>
    </GlassMenu>
  );
}`,
    examples: [
      {
        title: 'Options and submenus',
        code: `<GlassMenuContent>
  <GlassMenuLabel>View</GlassMenuLabel>
  <GlassMenuCheckboxItem checked={showGrid} onCheckedChange={setShowGrid}>
    Show grid
  </GlassMenuCheckboxItem>
  <GlassMenuSeparator />
  <GlassMenuSub>
    <GlassMenuSubTrigger>Sort by</GlassMenuSubTrigger>
    <GlassMenuSubContent>
      <GlassMenuRadioGroup value={sort} onValueChange={setSort}>
        <GlassMenuRadioItem value="name">Name</GlassMenuRadioItem>
        <GlassMenuRadioItem value="date">Date</GlassMenuRadioItem>
      </GlassMenuRadioGroup>
    </GlassMenuSubContent>
  </GlassMenuSub>
</GlassMenuContent>`,
      },
    ],
    api: [
      {
        name: 'GlassMenu',
        extends: 'Radix DropdownMenu.Root props',
        props: [
          {
            name: 'modal',
            type: 'boolean',
            default: 'false',
            description:
              'Locks page scroll and hides the page from assistive technology while open. Off by default, so the page keeps its scroll.',
          },
          {
            name: 'open / defaultOpen',
            type: 'boolean',
            default: '—',
            description: 'Controlled or initial open state.',
          },
          {
            name: 'onOpenChange',
            type: '(open: boolean) => void',
            default: '—',
            description: 'Called when the menu opens or closes.',
          },
        ],
      },
      {
        name: 'GlassMenuTrigger',
        extends: 'Radix DropdownMenu.Trigger props',
        props: [
          {
            name: 'asChild',
            type: 'boolean',
            default: 'false',
            description: 'Uses your own element, such as a GlassButton, as the trigger.',
          },
        ],
      },
      {
        name: 'GlassMenuContent',
        description: 'The glass panel, rendered in a portal.',
        extends: 'Radix DropdownMenu.Content props',
        props: [
          {
            name: 'sideOffset',
            type: 'number',
            default: '8',
            description: 'Gap in pixels between the trigger and the menu.',
          },
          {
            name: 'thickness',
            type: 'number',
            default: 'thickness preference',
            description: 'Glass thickness as a multiple of regular.',
          },
        ],
      },
      {
        name: 'GlassMenuItem',
        extends: 'Radix DropdownMenu.Item props',
        props: [
          {
            name: 'tone',
            type: "'default' | 'destructive'",
            default: "'default'",
            description: 'destructive colours the item for actions such as Delete.',
          },
          {
            name: 'inset',
            type: 'boolean',
            default: 'false',
            description: 'Indents the label to line up with checkbox and radio items.',
          },
          {
            name: 'onSelect',
            type: '(event: Event) => void',
            default: '—',
            description: 'Called when the item is chosen by click or keyboard.',
          },
        ],
      },
      {
        name: 'GlassMenuCheckboxItem',
        description: 'An item with a check mark.',
        extends: 'Radix DropdownMenu.CheckboxItem props',
        props: [
          {
            name: 'checked',
            type: "boolean | 'indeterminate'",
            default: '—',
            description: 'Whether the check shows.',
          },
          {
            name: 'onCheckedChange',
            type: '(checked: boolean) => void',
            default: '—',
            description: 'Called when the item is toggled.',
          },
        ],
      },
      {
        name: 'GlassMenuRadioGroup',
        extends: 'Radix DropdownMenu.RadioGroup props',
        props: [
          {
            name: 'value / onValueChange',
            type: 'string / (value: string) => void',
            default: '—',
            description: "The selected item's value, and the handler that changes it.",
          },
        ],
      },
      {
        name: 'GlassMenuRadioItem',
        description: 'An item with a dot when selected.',
        extends: 'Radix DropdownMenu.RadioItem props',
        props: [
          {
            name: 'value',
            type: 'string',
            default: '—',
            description: 'The value this item selects in its GlassMenuRadioGroup.',
            required: true,
          },
        ],
      },
      {
        name: 'GlassMenuGroup',
        extends: 'Radix DropdownMenu.Group props',
        props: [],
      },
      {
        name: 'GlassMenuLabel / GlassMenuSeparator',
        description: 'A section label and a hairline divider.',
        extends: 'Radix DropdownMenu.Label / Separator props',
        props: [],
      },
      {
        name: 'GlassMenuShortcut',
        description: 'A keyboard shortcut hint pushed to the end of an item.',
        extends: 'HTML span attributes',
        props: [],
      },
      {
        name: 'GlassMenuSub',
        extends: 'Radix DropdownMenu.Sub props',
        props: [],
      },
      {
        name: 'GlassMenuSubTrigger',
        description: 'The item that opens a submenu, with a chevron.',
        extends: 'Radix DropdownMenu.SubTrigger props',
        props: [
          {
            name: 'inset',
            type: 'boolean',
            default: 'false',
            description: 'Indents the label to line up with checkbox and radio items.',
          },
        ],
      },
      {
        name: 'GlassMenuSubContent',
        description: "The submenu's glass panel, rendered in a portal.",
        extends: 'Radix DropdownMenu.SubContent props',
        props: [
          {
            name: 'sideOffset',
            type: 'number',
            default: '6',
            description: 'Gap in pixels between the submenu and its trigger.',
          },
          {
            name: 'alignOffset',
            type: 'number',
            default: '-6',
            description: 'Shifts the submenu along its trigger so the first item lines up.',
          },
        ],
      },
    ],
    types: ['GlassMenuContentProps', 'GlassMenuItemProps'],
    pageToc: standardToc,
  },
  {
    id: 'glass-command',
    name: 'Glass Command',
    category: 'Overlays',
    isNew: true,
    status: 'ready',
    route: '/components/glass-command',
    description: 'A searchable command list that filters as you type, alone or in a dialog.',
    usage: `import {
  GlassCommand,
  GlassCommandDialog,
  GlassCommandEmpty,
  GlassCommandGroup,
  GlassCommandInput,
  GlassCommandItem,
  GlassCommandList,
} from "@/components/glassyui/glass-command";

export function Launcher({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <GlassCommandDialog open={open} onOpenChange={onOpenChange}>
      <GlassCommand label="Commands">
        <GlassCommandInput placeholder="Type a command or search…" />
        <GlassCommandList>
          <GlassCommandEmpty>No results found.</GlassCommandEmpty>
          <GlassCommandGroup heading="Suggestions">
            <GlassCommandItem onSelect={() => onOpenChange(false)}>New file</GlassCommandItem>
          </GlassCommandGroup>
        </GlassCommandList>
      </GlassCommand>
    </GlassCommandDialog>
  );
}`,
    examples: [
      {
        title: 'Open with ⌘K',
        code: `useEffect(() => {
  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      setOpen((current) => !current);
    }
  };

  document.addEventListener("keydown", onKeyDown);

  return () => document.removeEventListener("keydown", onKeyDown);
}, []);`,
      },
      {
        title: 'Shortcuts and keywords',
        code: `<GlassCommandItem keywords={["dark", "light"]} onSelect={toggleTheme}>
  Switch theme
  <GlassCommandShortcut>
    <GlassKbdGroup><GlassKbd>⌘</GlassKbd><GlassKbd>T</GlassKbd></GlassKbdGroup>
  </GlassCommandShortcut>
</GlassCommandItem>`,
      },
    ],
    api: [
      {
        name: 'GlassCommand',
        description:
          'The searchable list, with no glass of its own. Place it in GlassCommandDialog, a GlassPanel or a GlassPopover.',
        extends: 'cmdk Command props',
        props: [
          {
            name: 'label',
            type: 'string',
            default: '—',
            description: 'Accessible name of the list. Not shown.',
          },
          {
            name: 'value / onValueChange',
            type: 'string / (value: string) => void',
            default: '—',
            description: "The highlighted item's value, and the handler that changes it.",
          },
          {
            name: 'shouldFilter',
            type: 'boolean',
            default: 'true',
            description: 'Set to false to filter the items yourself.',
          },
          {
            name: 'filter',
            type: '(value: string, search: string, keywords?: string[]) => number',
            default: "cmdk's fuzzy score",
            description: 'Scores each item from 0 (hidden) to 1 (best match).',
          },
          {
            name: 'loop',
            type: 'boolean',
            default: 'false',
            description: 'Wraps the arrow keys from the last item to the first.',
          },
        ],
      },
      {
        name: 'GlassCommandDialog',
        description: 'A glass dialog near the top of the page that holds a GlassCommand.',
        extends: 'Radix Dialog.Root props',
        props: [
          {
            name: 'open / onOpenChange',
            type: 'boolean / (open: boolean) => void',
            default: '—',
            description: 'Controlled open state and its handler.',
          },
          {
            name: 'title',
            type: 'string',
            default: "'Command menu'",
            description: 'Accessible name of the dialog. Not shown.',
          },
          {
            name: 'className',
            type: 'string',
            default: '—',
            description: 'Classes for the glass panel.',
          },
        ],
      },
      {
        name: 'GlassCommandInput',
        description: 'The search field, with a magnifier icon.',
        extends: 'cmdk Command.Input props',
        props: [
          {
            name: 'value / onValueChange',
            type: 'string / (search: string) => void',
            default: '—',
            description: 'Controlled search text and its handler.',
          },
        ],
      },
      {
        name: 'GlassCommandList',
        description:
          'The scrolling results. Its height follows the results, up to 22rem or 60% of the viewport.',
        extends: 'cmdk Command.List props',
        props: [],
      },
      {
        name: 'GlassCommandEmpty',
        description: 'Shown only when the search matches nothing.',
        extends: 'cmdk Command.Empty props',
        props: [],
      },
      {
        name: 'GlassCommandGroup',
        extends: 'cmdk Command.Group props',
        props: [
          {
            name: 'heading',
            type: 'ReactNode',
            default: '—',
            description: "The group's heading. Without one, pass a unique value.",
          },
        ],
      },
      {
        name: 'GlassCommandItem',
        extends: 'cmdk Command.Item props',
        props: [
          {
            name: 'onSelect',
            type: '(value: string) => void',
            default: '—',
            description: 'Runs on Enter or click.',
          },
          {
            name: 'value',
            type: 'string',
            default: "the item's text",
            description:
              'Unique value used for search and selection. Pass one if the text changes.',
          },
          {
            name: 'keywords',
            type: 'string[]',
            default: '—',
            description: 'Extra words the search matches.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Skips the item in navigation and selection.',
          },
        ],
      },
      {
        name: 'GlassCommandSeparator',
        description: 'A decorative divider between groups, hidden from assistive technology.',
        extends: 'HTML div attributes',
        props: [
          {
            name: 'alwaysRender',
            type: 'boolean',
            default: 'false',
            description: 'Keeps the divider while a search is typed; by default it hides.',
          },
        ],
      },
      {
        name: 'GlassCommandShortcut',
        description: 'A shortcut hint pushed to the end of an item. Put GlassKbd keys inside.',
        extends: 'HTML span attributes',
        props: [],
      },
    ],
    types: ['GlassCommandDialogProps', 'GlassCommandSeparatorProps'],
    accessibility:
      'GlassCommandDialog returns focus to the element that had it when the dialog opened, unless the chosen command has moved focus elsewhere.',
    pageToc: standardToc,
  },
  {
    id: 'glass-animated-number',
    name: 'Glass Animated Number',
    category: 'Data',
    isNew: true,
    status: 'ready',
    route: '/components/glass-animated-number',
    searchTitle: 'Glass Animated Number: a rolling number counter for React',
    description:
      'A figure that rolls digit by digit, or counts, to a new value, for prices, totals and stats.',
    usage: `import { GlassAnimatedNumber } from "@/components/glassyui/glass-animated-number";

export function YearlyTotal() {
  return (
    <GlassAnimatedNumber
      value={8294.4}
      from={0}
      start="in-view"
      format={{ style: "currency", currency: "USD" }}
      suffix=" a year"
    />
  );
}`,
    examples: [
      {
        title: 'Count instead of roll',
        code: `<GlassAnimatedNumber mode="count" value={signups} from={0} start="mount" />`,
      },
      {
        title: 'Announce a live total',
        code: `<GlassAnimatedNumber value={raised} format={{ style: "currency", currency: "EUR" }} locale="de-DE" announce />`,
      },
      {
        title: 'Smaller cents',
        code: `.price [data-part="fraction"],
.price [data-part="decimal"] {
  font-size: 0.6em;
}`,
      },
    ],
    api: [
      {
        name: 'GlassAnimatedNumber',
        description:
          'A span of reels, one per digit, that move by transform on --lg-spring and stagger from the last digit. Hidden ghost digits hold each width, so neighbours never jump. It renders its final value on the server and until scripts run; start="mount" rolls in from first paint with CSS alone.',
        extends: 'HTML span attributes, except children',
        props: [
          {
            name: 'value',
            type: 'number',
            default: '—',
            description: 'The value to show. Later changes always animate.',
            required: true,
          },
          {
            name: 'format',
            type: 'Intl.NumberFormatOptions',
            default: '—',
            description: "For example { style: 'currency', currency: 'USD' }.",
          },
          {
            name: 'locale',
            type: 'string',
            default: "'en-US'",
            description:
              "Fixed so the server and the browser format the same text; pass the visitor's locale yourself.",
          },
          {
            name: 'mode',
            type: "'roll' | 'count'",
            default: "'roll'",
            description: 'roll turns each digit on its own reel; count eases the whole figure.',
          },
          {
            name: 'from',
            type: 'number',
            default: "0, or value when start is 'change'",
            description: 'Where the first animation starts.',
          },
          {
            name: 'start',
            type: "'mount' | 'in-view' | 'change'",
            default: "'change'",
            description:
              'mount rolls from from at once; in-view holds from until the figure scrolls into view; change animates only later values.',
          },
          {
            name: 'duration',
            type: 'number',
            default: '760 roll, 1100 count',
            description: 'Milliseconds.',
          },
          {
            name: 'stagger',
            type: 'number',
            default: '22',
            description: 'Milliseconds between neighbouring reels, from the last digit.',
          },
          {
            name: 'prefix / suffix',
            type: 'ReactNode',
            default: '—',
            description: 'Text around the figure, read with it and kept off the reels.',
          },
          {
            name: 'announce',
            type: 'boolean',
            default: 'false',
            description:
              "Speaks the prefix, value and suffix through GlassProvider's live region once a change settles. The first roll on mount or arrival is not announced.",
          },
        ],
      },
    ],
    types: ['GlassAnimatedNumberProps', 'GlassAnimatedNumberMode', 'GlassAnimatedNumberStart'],
    accessibility:
      'The reels are hidden from assistive technology and a visually hidden copy holds the formatted value. Every reel and symbol carries data-part, its Intl part (integer, group, decimal, fraction, currency), for styling. Reduced motion shows the end value at once.',
    pageToc: standardToc,
  },
  {
    id: 'glass-line-chart',
    name: 'Glass Line Chart',
    category: 'Data',
    isNew: true,
    status: 'ready',
    route: '/components/glass-line-chart',
    searchTitle: 'Glass Line Chart: an accessible SVG line chart for React',
    description:
      'An SVG area chart with a crosshair and a glass readout that scrubs from the keyboard, or a live sparkline.',
    usage: `"use client";

import { GlassLineChart } from "@/components/glassyui/glass-line-chart";
import { GlassPanel } from "@/components/glassyui/glass-panel";

const users = [4012, 4188, 4301, 4250, 4480, 4620, 4812];
const days = ["23 Oct", "24 Oct", "25 Oct", "26 Oct", "27 Oct", "28 Oct", "29 Oct"];

export function ActiveUsers() {
  return (
    <GlassPanel className="p-5">
      <GlassLineChart
        data={users}
        formatIndex={(index) => days[index]}
        formatValue={(value) => value.toLocaleString("en-US")}
        label="Daily active users"
        valueLabel="active users"
        xTicks={[{ index: 0, label: "23 Oct" }, { index: 6, label: "29 Oct" }]}
      />
    </GlassPanel>
  );
}`,
    examples: [
      {
        title: 'Compare with the previous period',
        code: `<GlassLineChart
  data={thisWeek}
  compare={lastWeek}
  compareLabel="last week"
  formatValue={formatCount}
  label="Sign-ups"
/>`,
      },
      {
        title: 'A live sparkline against a threshold',
        code: `import { GlassSparkline } from "@/components/glassyui/glass-line-chart";

<GlassSparkline
  data={latency}
  live
  yDomain={[0, 400]}
  threshold={{ value: 250, label: "Slow" }}
  tone="auto"
  formatValue={(ms) => \`\${Math.round(ms)} ms\`}
  label="API latency, last minute"
/>`,
      },
    ],
    api: [
      {
        name: 'GlassLineChart',
        description:
          'An area line drawn in SVG, which draws itself in the first time it comes on screen and morphs on a spring when its data change. The plot is not glass; set it on a GlassPanel. formatValue and formatIndex are functions, so render it from a client component.',
        extends: 'HTML div attributes, except children',
        props: [
          {
            name: 'data',
            type: 'number[]',
            default: '—',
            description: 'The values, oldest first.',
            required: true,
          },
          {
            name: 'formatValue',
            type: '(value: number) => string',
            default: '—',
            description: 'Formats the axis labels, the readout and the value text.',
            required: true,
          },
          {
            name: 'label',
            type: 'string',
            default: '—',
            description: 'Names the chart.',
            required: true,
          },
          {
            name: 'compare / compareLabel',
            type: 'number[] / string',
            default: "— / 'previous period'",
            description:
              'A quieter second series that fades in and out, and its name in the readout.',
          },
          {
            name: 'valueLabel',
            type: 'string',
            default: '—',
            description: 'Follows the value in the readout and value text, such as active users.',
          },
          {
            name: 'variant',
            type: "'full' | 'spark'",
            default: "'full'",
            description: 'spark is a compact line with a head dot, as GlassSparkline.',
          },
          {
            name: 'yDomain',
            type: '[number, number]',
            default: 'rounded bounds of the data',
            description: 'The value range; give live charts a fixed one.',
          },
          {
            name: 'scale',
            type: "'linear' | 'sqrt'",
            default: "'linear'",
            description: 'The y scale.',
          },
          {
            name: 'xTicks',
            type: '{ index: number; label: string; minor?: boolean }[]',
            default: '—',
            description: 'Axis labels; minor ones hide when the chart is narrower than 30rem.',
          },
          {
            name: 'threshold',
            type: '{ value: number; label?: string }',
            default: '—',
            description: 'A dashed orange line with an optional label.',
          },
          {
            name: 'tone',
            type: "'neutral' | 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'auto'",
            default: "'blue'",
            description: 'auto turns orange while the latest value is above the threshold.',
          },
          {
            name: 'formatIndex',
            type: '(index: number) => string',
            default: '—',
            description: 'Names a point, such as 29 Oct, in the readout and value text.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true for full, false for spark',
            description: 'Makes the chart a slider with a crosshair and readout.',
          },
          {
            name: 'drawIn',
            type: 'boolean',
            default: 'true unless live',
            description: 'Draws the line in the first time it comes on screen.',
          },
          {
            name: 'live',
            type: 'boolean',
            default: 'false',
            description: 'An append that drops the oldest value slides the line left.',
          },
          {
            name: 'index / defaultIndex / onIndexChange',
            type: "number / number | 'last' / (index: number) => void",
            default: "— / 'last' / —",
            description: 'The inspected point, controlled or not.',
          },
          {
            name: 'renderReadout',
            type: '(index: number) => ReactNode',
            default: '—',
            description: "Replaces the readout's content.",
          },
        ],
      },
      {
        name: 'GlassSparkline',
        description: 'GlassLineChart with variant="spark".',
        extends: 'GlassLineChart props, except variant',
        props: [],
      },
    ],
    types: [
      'GlassLineChartProps',
      'GlassSparklineProps',
      'GlassLineChartVariant',
      'GlassLineChartTick',
      'GlassLineChartThreshold',
    ],
    accessibility:
      'An interactive chart is a slider whose value text reads, for example, 29 Oct: 4,812 active users, previous period 4,201. Arrow keys move one point, Page Up and Page Down seven, Home and End to either end, and Escape hides the readout. On a touch screen a tap reads one point and a sideways drag scrubs; the readout stays until the chart loses focus. A chart that is not interactive is an image named by label. Reduced motion drops the draw-in, the morph and the live slide.',
    pageToc: standardToc,
  },
  {
    id: 'glass-uptime-bar',
    name: 'Glass Uptime Bar',
    category: 'Data',
    isNew: true,
    status: 'ready',
    route: '/components/glass-uptime-bar',
    searchTitle: 'Glass Uptime Bar: a status page uptime history for React',
    description:
      'Days of availability as a row of bars, inspected by pointer, touch or keyboard with a glass tooltip for each day.',
    usage: `import { GlassUptimeBar } from "@/components/glassyui/glass-uptime-bar";

const days = Array.from({ length: 90 }, (_, index) => ({
  date: new Date(Date.UTC(2026, 8, 1 + index)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }),
  uptime: index === 52 ? 99.31 : 100,
  incidents: index === 52 ? 1 : 0,
}));

export function ApiUptime() {
  return <GlassUptimeBar days={days} label="API uptime, last 90 days" />;
}`,
    examples: [
      {
        title: 'Your own thresholds and tooltip',
        code: `<GlassUptimeBar
  days={days}
  label="Checkout uptime, last 30 days"
  thresholds={{ ok: 99.9, warn: 99 }}
  renderTooltip={(day) => (
    <>
      <strong>{day.date}</strong>
      <span>{day.uptime === null ? "No data" : \`\${day.uptime}%\`}</span>
    </>
  )}
/>`,
      },
    ],
    api: [
      {
        name: 'GlassUptimeBar',
        description:
          'A row of bars, ok, degraded, down or no data, that grow from their baseline a few milliseconds apart on arrival. While a visitor scrubs, the other bars dim. The tooltip draws inside the component, so an ancestor that clips overflow clips it.',
        extends: 'HTML div attributes, except children',
        props: [
          {
            name: 'days',
            type: '{ date: string; uptime: number | null; incidents?: number; note?: string }[]',
            default: '—',
            description:
              'Oldest first. date is display text; uptime null means no data; note replaces the incident count in the tooltip.',
            required: true,
          },
          {
            name: 'label',
            type: 'string',
            default: '—',
            description: 'Names the slider, such as API uptime, last 90 days.',
            required: true,
          },
          {
            name: 'thresholds',
            type: '{ ok: number; warn: number }',
            default: '{ ok: 99.5, warn: 98 }',
            description: 'At or above ok is ok, at or above warn is degraded, below is down.',
          },
          {
            name: 'renderTooltip',
            type: "(day, index, level: 'ok' | 'warn' | 'down' | 'none') => ReactNode",
            default: '—',
            description: "Replaces the tooltip's content.",
          },
          {
            name: 'onIndexChange',
            type: '(index: number) => void',
            default: '—',
            description: 'Called as the inspected day changes.',
          },
        ],
      },
    ],
    types: ['GlassUptimeBarProps', 'GlassUptimeDay', 'GlassUptimeLevel', 'GlassUptimeThresholds'],
    accessibility:
      'It is a slider whose value text reads, for example, 12 Oct: 99.2% uptime, one incident. Arrow keys, Page Up, Page Down, Home and End move between days, and Escape hides the tooltip. Colour is never the only signal: the tooltip and value text give the uptime in words.',
    pageToc: standardToc,
  },
  {
    id: 'glass-data-table',
    name: 'Glass Data Table',
    category: 'Data',
    isNew: true,
    status: 'ready',
    route: '/components/glass-data-table',
    searchTitle: 'Glass Data Table: a sortable, selectable table for React',
    description:
      'A glass table pane with sorting, row selection, pages, a toolbar and row actions, which stacks into cards on narrow screens.',
    usage: `import { GlassBadge } from "@/components/glassyui/glass-badge";
import { GlassDataTable } from "@/components/glassyui/glass-data-table";

export function RecentEvents({ events }: { events: Event[] }) {
  return (
    <GlassDataTable
      caption="Recent events"
      columns={[
        { key: "id", header: "Event", render: (event) => event.id, mono: true, sortValue: (event) => event.id },
        {
          key: "status",
          header: "Status",
          render: (event) => <GlassBadge dot tone={event.tone}>{event.status}</GlassBadge>,
          sortValue: (event) => event.status,
        },
        {
          key: "latency",
          header: "Latency",
          render: (event) => \`\${event.latency} ms\`,
          align: "end",
          mono: true,
          hideBelow: "md",
          sortValue: (event) => event.latency,
        },
      ]}
      rows={events}
      rowKey={(event) => event.id}
      rowLabel={(event) => event.id}
      selectable
      pageSize={8}
      defaultSort={{ key: "id", direction: "descending" }}
    />
  );
}`,
    examples: [
      {
        title: 'Search, bulk and row actions',
        code: `import { GlassDataTable, GlassTableAction } from "@/components/glassyui/glass-data-table";

<GlassDataTable
  caption="Recent events"
  columns={columns}
  rows={events.filter((event) => event.id.includes(query))}
  rowKey={(event) => event.id}
  selectable
  toolbar={<GlassInput aria-label="Search events" value={query} onChange={(event) => setQuery(event.target.value)} />}
  selectionActions={(selection) => (
    <GlassTableAction disabled={selection.keys.length === 0} onClick={selection.clear}>
      Replay selected
    </GlassTableAction>
  )}
  rowAction={(event) => (
    <GlassTableAction busy={busy === event.id} icon={<ReplayIcon />} onClick={() => replay(event.id)}>
      Replay
    </GlassTableAction>
  )}
/>`,
      },
      {
        title: 'Build your own from the parts',
        code: `import {
  GlassTable,
  GlassTableBody,
  GlassTableCell,
  GlassTableHeader,
  GlassTableRow,
} from "@/components/glassyui/glass-data-table";

<GlassTable stackBelow="sm">
  <GlassTableHeader>
    <GlassTableRow>
      <GlassTableCell header>Invoice</GlassTableCell>
      <GlassTableCell header align="end">Amount</GlassTableCell>
    </GlassTableRow>
  </GlassTableHeader>
  <GlassTableBody>
    <GlassTableRow>
      <GlassTableCell stackAs="title">INV-2041</GlassTableCell>
      <GlassTableCell align="end" label="Amount" mono>$1,240.00</GlassTableCell>
    </GlassTableRow>
  </GlassTableBody>
</GlassTable>`,
      },
    ],
    api: [
      {
        name: 'GlassDataTable',
        description:
          'One glass pane with the large lens holding a toolbar, a real table whose rows sit on a legibility tint, and a footer. It sorts and pages the rows you pass but does not filter them. Sort, selection and page are each controlled or not, and rows that join after the first render flash once.',
        extends: 'HTML div attributes, except children',
        props: [
          {
            name: 'columns',
            type: 'GlassDataTableColumn<Row>[]',
            default: '—',
            description:
              'key, header and render, plus label, align, mono, hideBelow, sortValue, stackAs and width.',
            required: true,
          },
          {
            name: 'rows / rowKey',
            type: 'Row[] / (row: Row) => string',
            default: '—',
            description: 'The rows, and a stable unique key for each.',
            required: true,
          },
          {
            name: 'caption',
            type: 'ReactNode',
            default: '—',
            description: 'Names the table. Hidden unless showCaption is set.',
            required: true,
          },
          {
            name: 'toolbar',
            type: 'ReactNode',
            default: '—',
            description: 'Search and filters above the table.',
          },
          {
            name: 'selectionActions',
            type: '(selection: { keys, rows, clear }) => ReactNode',
            default: '—',
            description: 'Bulk actions at the end of the toolbar.',
          },
          {
            name: 'rowAction / actionLabel',
            type: '(row: Row) => ReactNode / string',
            default: "— / 'Actions'",
            description: 'An action at the end of each row, and the hidden name of its column.',
          },
          {
            name: 'empty / footer',
            type: 'ReactNode',
            default: '—',
            description: 'Shown when there are no rows; text at the start of the footer.',
          },
          {
            name: 'stackBelow',
            type: "'sm' | 'md' | 'lg' | false",
            default: "'md'",
            description:
              'The container width (40, 48 or 64rem) below which rows become cards: the title column leads, the rest become labelled lines.',
          },
          {
            name: 'sort / defaultSort / onSortChange',
            type: "{ key: string; direction: 'ascending' | 'descending' } | null",
            default: '—',
            description:
              "Columns with sortValue get a sort button. Numbers and dates sort by value, text in the reader's locale, and empty values go last.",
          },
          {
            name: 'selectable / selected / defaultSelected / onSelectedChange',
            type: 'boolean / string[] / string[] / (keys: string[]) => void',
            default: 'false / — / — / —',
            description:
              'A GlassCheckbox on each row; the header box selects the rows on the page.',
          },
          {
            name: 'rowLabel',
            type: '(row: Row) => string',
            default: "the row's position",
            description: "Names a row's checkbox: Select <label>.",
          },
          {
            name: 'pageSize / page / defaultPage / onPageChange',
            type: 'number',
            default: '—',
            description: 'Rows per page, which turns on GlassPagination in the footer.',
          },
          {
            name: 'lens',
            type: 'boolean',
            default: 'true',
            description: 'Chromium-only rim lens on the pane.',
          },
        ],
      },
      {
        name: 'GlassTableAction',
        description:
          'A compact row action. Its icon spins while busy is set, and presses are ignored until it clears.',
        extends: 'HTML button attributes',
        props: [
          {
            name: 'busy',
            type: 'boolean',
            default: 'false',
            description: 'Spins the icon and ignores presses.',
          },
          {
            name: 'icon',
            type: 'ReactNode',
            default: '—',
            description: 'The glyph before the label.',
          },
        ],
      },
      {
        name: 'GlassTable, GlassTableHeader, GlassTableBody, GlassTableRow, GlassTableCell',
        description:
          'The parts the table is built from. GlassTable takes stackBelow; GlassTableRow takes selected; GlassTableCell takes header, align, mono, hideBelow, label and stackAs.',
        props: [],
      },
    ],
    types: [
      'GlassDataTableProps',
      'GlassDataTableColumn',
      'GlassDataTableSort',
      'GlassDataTableSelection',
      'GlassTableBreakpoint',
      'GlassTableAlign',
    ],
    accessibility:
      'Sort buttons set aria-sort and announce the new order through GlassProvider, checkboxes are named Select <rowLabel>, and the table keeps its table, row and cell roles while rows stack. The scroller joins the tab order only while the table is wider than its pane. Give each row action a name that includes its row.',
    pageToc: standardToc,
  },
  {
    id: 'glass-timeline',
    name: 'Glass Timeline',
    category: 'Data',
    isNew: true,
    status: 'ready',
    route: '/components/glass-timeline',
    searchTitle: 'Glass Timeline: a changelog and activity feed for React',
    description:
      'A vertical rail of dated entries with toned dots: a changelog with tags and details, or a compact live feed.',
    usage: `import { GlassTimeline } from "@/components/glassyui/glass-timeline";

export function Changelog() {
  return (
    <GlassTimeline
      items={[
        {
          id: "replay",
          time: "Oct 28, 2026",
          dateTime: "2026-10-28",
          tone: "green",
          tag: "New",
          title: "Replay by time range",
          details: <p>Replay up to 30 days of events to any endpoint.</p>,
          defaultOpen: true,
        },
        {
          id: "limits",
          time: "Sep 30, 2026",
          dateTime: "2026-09-30",
          tone: "blue",
          tag: "Improved",
          title: "Rate limits per endpoint",
        },
      ]}
    />
  );
}`,
    examples: [
      {
        title: 'A live feed',
        code: `<GlassTimeline variant="feed" live maxVisible={5} items={incidents} />`,
      },
    ],
    api: [
      {
        name: 'GlassTimeline',
        description:
          'An ordered list of time elements. The changelog has a date column, a rail and a latest dot filled in its tone, with older dots as rings; details open through native details and summary, and below a 40rem container the date moves above its entry. The feed keeps maxVisible entries, newest first, and fades the oldest; new entries come into focus with a rise.',
        extends: 'HTML ol attributes, except children',
        props: [
          {
            name: 'items',
            type: '{ id, time, dateTime?, tone?, tag?, title, details?, defaultOpen? }[]',
            default: '—',
            description: "Newest first. tag is drawn as a GlassBadge in the entry's tone.",
            required: true,
          },
          {
            name: 'variant',
            type: "'changelog' | 'feed'",
            default: "'changelog'",
            description: 'A changelog with dates and details, or a compact live feed.',
          },
          {
            name: 'maxVisible',
            type: 'number',
            default: '6',
            description: 'Feed only: the entries kept. The last one fades once there are more.',
          },
          {
            name: 'live',
            type: 'boolean',
            default: 'false',
            description:
              "Feed only: speaks entries that arrive after the first render through GlassProvider's live region.",
          },
          {
            name: 'headingLevel',
            type: '2 | 3 | 4 | 5 | 6',
            default: '3',
            description: "Changelog only: the entries' heading level.",
          },
        ],
      },
    ],
    types: ['GlassTimelineProps', 'GlassTimelineItem', 'GlassTimelineVariant'],
    accessibility:
      "Set --lg-timeline-surface to the colour behind the list: it fills hollow dots and the feed's fade. Reduced motion drops the arrivals and the chevron spring.",
    pageToc: standardToc,
  },
  {
    id: 'glass-pricing-table',
    name: 'Glass Pricing Table',
    category: 'Marketing',
    isNew: true,
    status: 'ready',
    route: '/components/glass-pricing-table',
    searchTitle: 'Glass Pricing Table: pricing plans with a billing switch for React',
    description:
      'Glass plan cards with a billing-period switch, rolling prices and a tag that springs to the featured plan.',
    usage: `import { GlassPricingTable } from "@/components/glassyui/glass-pricing-table";

export function Pricing() {
  return (
    <GlassPricingTable
      defaultPeriod="yearly"
      saving="2 months free"
      per="per month"
      featured="growth"
      featuredLabel="Most teams pick this"
      plans={[
        {
          id: "starter",
          name: "Starter",
          description: "For your first thousand users.",
          price: 0,
          billing: { monthly: "Free for as long as you like", yearly: "Free for as long as you like" },
          features: ["1M events a month", "3 seats"],
          cta: { label: "Start free", href: "/signup" },
        },
        {
          id: "growth",
          name: "Growth",
          description: "For teams finding their fit.",
          price: { monthly: 49, yearly: 39 },
          billing: { monthly: "Billed monthly", yearly: "Billed $468 a year" },
          features: ["10M events a month", "Unlimited seats"],
          cta: { label: "Start a trial", href: "/signup?plan=growth" },
        },
      ]}
    />
  );
}`,
    examples: [
      {
        title: 'A usage slider beside the period switch',
        code: `const [events, setEvents] = useState(10);

<GlassPricingTable
  plans={plansFor(events)}
  controls={
    <GlassSlider
      aria-label="Events a month, in millions"
      min={1}
      max={50}
      value={[events]}
      onValueChange={([next]) => setEvents(next)}
    />
  }
/>`,
      },
      {
        title: 'Another currency',
        code: `<GlassPricingTable
  plans={plans}
  format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
  locale="de-DE"
/>`,
      },
    ],
    api: [
      {
        name: 'GlassPricingTable',
        description:
          "Each plan is an article named by its heading, drawn as a pane with the large lens. The featured plan is raised and its call to action is the only prominent button. Prices roll through GlassAnimatedNumber, every period's billing line shares one grid cell so the card keeps its height, and below a 760px container the plans stack in one column. Set it over artwork, so the glass has something to bend.",
        extends: 'HTML div attributes',
        props: [
          {
            name: 'plans',
            type: 'GlassPricingPlan[]',
            default: '—',
            description:
              'id, name, description, price (a number, or one per period), billing, note, features and cta ({ label, href?, onClick? }).',
            required: true,
          },
          {
            name: 'period / defaultPeriod / onPeriodChange',
            type: "'monthly' | 'yearly'",
            default: "— / 'monthly' / —",
            description:
              'The billing period, controlled or not. The switch shows only when a plan has a price per period.',
          },
          {
            name: 'periodLabel',
            type: 'string',
            default: "'Billing period'",
            description: "The switch's accessible name.",
          },
          {
            name: 'periodNames',
            type: "Record<'monthly' | 'yearly', ReactNode>",
            default: 'Monthly, Yearly',
            description: "The switch's option labels.",
          },
          {
            name: 'saving',
            type: 'ReactNode',
            default: '—',
            description: 'A blue GlassBadge beside the switch, such as 2 months free.',
          },
          {
            name: 'controls',
            type: 'ReactNode',
            default: '—',
            description:
              'More controls beside the switch, such as a currency switch or a usage slider; turn their values into price and note yourself.',
          },
          {
            name: 'format / locale',
            type: 'Intl.NumberFormatOptions / string',
            default: 'US dollars / en-US',
            description: 'Passed to GlassAnimatedNumber; cents show only when a price has them.',
          },
          {
            name: 'per',
            type: 'ReactNode',
            default: '—',
            description:
              "After the price, such as per month. A plan's own per replaces it; null drops it.",
          },
          {
            name: 'featured / featuredLabel',
            type: 'string / ReactNode',
            default: '—',
            description:
              "The featured plan's id, and a decorative tag on its top edge that springs to a new plan when featured changes. The label is also read inside the plan.",
          },
          {
            name: 'featuredTone',
            type: 'GlassBadgeTone',
            default: "'blue'",
            description: "The tag's tone.",
          },
        ],
      },
    ],
    types: ['GlassPricingTableProps', 'GlassPricingPlan', 'GlassBillingPeriod'],
    accessibility:
      'Each plan is an article labelled by its name. The period switch is a labelled GlassSegmentedControl, and the tag is read as hidden text inside the featured plan. Reduced motion swaps prices, the tag and the billing lines at once.',
    pageToc: standardToc,
  },
  {
    id: 'glass-comparison-table',
    name: 'Glass Comparison Table',
    category: 'Marketing',
    isNew: true,
    status: 'ready',
    route: '/components/glass-comparison-table',
    searchTitle: 'Glass Comparison Table: a plan comparison table for React',
    description:
      'A plans-by-features table with a glass pane under the featured column, folding groups and one plan at a time on phones.',
    usage: `import { GlassComparisonTable } from "@/components/glassyui/glass-comparison-table";

export function ComparePlans() {
  return (
    <GlassComparisonTable
      caption="Plan comparison: fees and features for Solo, Studio and Practice"
      cornerLabel="What you get"
      featured="studio"
      initialGroups={1}
      stickyTop={80}
      columns={[
        { id: "solo", label: "Solo", sub: "Free" },
        { id: "studio", label: "Studio", sub: "$12 a month" },
        { id: "practice", label: "Practice", sub: "$29 a month" },
      ]}
      groups={[
        {
          label: "Fees",
          rows: [
            { label: "Card payments", values: { solo: "1.4% + 20¢", studio: "1.1% + 20¢", practice: "0.9% + 20¢" } },
          ],
        },
        {
          label: "Getting paid",
          rows: [
            { label: "Clients cover card fees", values: { solo: true, studio: true, practice: true } },
          ],
        },
      ]}
    />
  );
}`,
    examples: [
      {
        title: 'Scroll sideways on phones',
        code: `<GlassComparisonTable caption="Plan comparison" columns={columns} groups={groups} mobile="scroll" />`,
      },
    ],
    api: [
      {
        name: 'GlassComparisonTable',
        description:
          'Real table elements: a hidden caption, scope on every header, a tbody per group and a tfoot when a column has a foot. Rows sit on a tint that turns opaque under reduced transparency. One GlassPanel sits under the featured column, placed by CSS from the first render, and springs to a new column by transform. className and other attributes go to the table.',
        extends: 'HTML table attributes',
        props: [
          {
            name: 'caption',
            type: 'string',
            default: '—',
            description: 'The spoken name of the table.',
            required: true,
          },
          {
            name: 'columns',
            type: '{ id; label; sub?; head?; foot? }[]',
            default: '—',
            description:
              'The plans, with a line under each name and optional header and footer content.',
            required: true,
          },
          {
            name: 'groups',
            type: '{ label?; rows: { label; values: Record<string, ReactNode | boolean> }[] }[]',
            default: '—',
            description:
              'Rows in groups. true draws a tick and false a dash, each with hidden text.',
            required: true,
          },
          {
            name: 'featured / featuredLabel',
            type: 'string / ReactNode',
            default: '—',
            description:
              "The featured column's id, and a decorative tag on the pane's top edge, also read in the featured header.",
          },
          {
            name: 'initialGroups',
            type: 'number',
            default: 'all',
            description:
              'Groups shown at first; the rest fold behind a Show all rows button and rise in when it opens. Folded groups open only with JavaScript.',
          },
          {
            name: 'mobile',
            type: "'picker' | 'scroll'",
            default: "'picker'",
            description:
              'Below a 760px container: one plan at a time, chosen with a GlassSegmentedControl, or the whole table scrolling sideways.',
          },
          {
            name: 'stickyTop',
            type: 'number',
            default: '—',
            description:
              'Turns on a sticky header at this offset in pixels; its cells turn opaque only once it sticks.',
          },
          {
            name: 'booleanLabels',
            type: '[included: string, excluded: string]',
            default: "['Included', 'Not included']",
            description: 'The hidden text for ticks and dashes.',
          },
          {
            name: 'cornerLabel',
            type: 'ReactNode',
            default: 'hidden Feature',
            description: 'The visible header over the row labels.',
          },
          {
            name: 'pickerLabel',
            type: 'string',
            default: "'Plan to compare'",
            description: "The phone picker's accessible name.",
          },
          {
            name: 'showAllLabel / showFewerLabel',
            type: 'ReactNode',
            default: "'Show all N rows' / 'Show fewer rows'",
            description: "The fold button's text.",
          },
        ],
      },
    ],
    types: ['GlassComparisonTableProps', 'GlassComparisonColumn', 'GlassComparisonGroup'],
    accessibility:
      'The fold button sets aria-expanded and aria-controls, and every header cell has its scope. Reduced motion drops the spring and the rise.',
    pageToc: standardToc,
  },
  {
    id: 'glass-bento-grid',
    name: 'Glass Bento Grid',
    category: 'Marketing',
    isNew: true,
    status: 'ready',
    route: '/components/glass-bento-grid',
    searchTitle: 'Glass Bento Grid: a feature grid for React',
    description:
      'A grid of glass feature tiles in mixed spans or widget sizes, with a tile header and a staggered rise into place.',
    usage: `import { GlassBentoGrid, GlassBentoTile } from "@/components/glassyui/glass-bento-grid";

export function Workspace() {
  return (
    <GlassBentoGrid>
      <GlassBentoTile span={7} minHeight={456} icon={<DocIcon />} title="Docs" description="Write together and watch it happen.">
        <DocsDemo />
      </GlassBentoTile>
      <GlassBentoTile span={5} minHeight={456} interactive icon={<TaskIcon />} title="Tasks" description="Everything due this week.">
        <TasksDemo />
      </GlassBentoTile>
      <GlassBentoTile span={12} title="Calendar" meta="Next 14 days">
        <CalendarDemo />
      </GlassBentoTile>
    </GlassBentoGrid>
  );
}`,
    examples: [
      {
        title: 'Widget sizes',
        code: `<GlassBentoGrid>
  <GlassBentoTile size="lg" title="Focus" />
  <GlassBentoTile size="sm" title="Streak" />
  <GlassBentoTile size="sm" title="Mood" />
  <GlassBentoTile size="wide" title="This week" />
</GlassBentoGrid>`,
      },
      {
        title: 'Spans per width',
        code: `<GlassBentoTile span={{ base: 12, sm: 6, lg: 4 }} title="Reports" />`,
      },
    ],
    api: [
      {
        name: 'GlassBentoGrid',
        description:
          'A grid whose breakpoints follow its own width, so a grid in a narrow column collapses as on a phone, in source order. Tiles still below the fold when the page loads rise into place as it scrolls into view; tiles already on screen stay put, and content shows without JavaScript.',
        extends: 'HTML div attributes',
        props: [
          {
            name: 'columns',
            type: 'number',
            default: '12',
            description: 'Columns at full width.',
          },
          {
            name: 'gap',
            type: 'number',
            default: '16',
            description: 'Pixels between tiles.',
          },
          {
            name: 'rise',
            type: 'boolean',
            default: 'true',
            description:
              'Tiles below the fold wait 40 pixels low and rise in turn on --lg-ease-out.',
          },
          {
            name: 'stagger',
            type: 'number',
            default: '85',
            description: "Milliseconds between one tile's rise and the next.",
          },
        ],
      },
      {
        name: 'GlassBentoTile',
        description:
          'A glass pane with an optional header. Tiles half the grid or wider take the lens and the standard preset, quieter ones the subtle preset, which keeps a six-tile grid and a hero within 12 lens surfaces. Keep tiles direct children of the grid.',
        extends: 'GlassPanel props, except title',
        props: [
          {
            name: 'span',
            type: 'number | { base: number; sm?: number; md?: number; lg?: number }',
            default: 'from size',
            description:
              "Columns at the grid's width: sm from 640px, md from 768px, lg from 1024px. A number applies from md up and is full width below.",
          },
          {
            name: 'size',
            type: "'sm' | 'md' | 'lg' | 'wide'",
            default: '—',
            description:
              'Widget sizes: a quarter of the row (half below md), half, half and two rows tall, or a full-width strip.',
          },
          {
            name: 'icon / title / description / meta',
            type: 'ReactNode',
            default: '—',
            description:
              'The header. A titled tile is a region named by its heading; meta sits at the end, such as Next 14 days.',
          },
          {
            name: 'headingLevel',
            type: '2 | 3 | 4 | 5 | 6',
            default: '3',
            description: "The title's heading level.",
          },
          {
            name: 'minHeight',
            type: 'number',
            default: '—',
            description: 'The least height in pixels.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'false',
            description: 'From GlassPanel: a 4px hover lift that never scales.',
          },
        ],
      },
    ],
    types: ['GlassBentoGridProps', 'GlassBentoTileProps', 'GlassBentoSpan', 'GlassBentoTileSize'],
    accessibility:
      'Spans collapse to full width below 768px without reordering, so the reading order matches what a visitor sees. Reduced motion drops the rise and the lift.',
    pageToc: standardToc,
  },
  {
    id: 'glass-marquee',
    name: 'Glass Marquee',
    category: 'Marketing',
    isNew: true,
    status: 'ready',
    route: '/components/glass-marquee',
    searchTitle: 'Glass Marquee: an accessible logo strip and testimonial wall for React',
    description:
      'A strip of logos or a wall of cards in drifting columns that eases to a stop on hover and focus.',
    usage: `import { GlassMarquee } from "@/components/glassyui/glass-marquee";

export function Customers({ logos }: { logos: { name: string; src: string }[] }) {
  return (
    <GlassMarquee label="Customers">
      {logos.map((logo) => (
        <img key={logo.name} alt={logo.name} height={28} src={logo.src} />
      ))}
    </GlassMarquee>
  );
}`,
    examples: [
      {
        title: 'A wall of quotes with a pause button',
        code: `<GlassMarquee
  label="Creator stories"
  direction="vertical"
  pauseControl
  collapsed={{ height: 720, expandLabel: "Show all 18 stories", collapseLabel: "Show fewer stories" }}
  style={{ "--lg-marquee-fade-color": "var(--bg)" } as React.CSSProperties}
>
  {stories.map((story) => (
    <GlassQuote key={story.name} author={{ name: story.name, role: story.course }}>
      {story.text}
    </GlassQuote>
  ))}
</GlassMarquee>`,
      },
    ],
    api: [
      {
        name: 'GlassMarquee',
        description:
          'The page\'s one ambient loop. It eases to a stop over about 220 ms under the pointer or with focus inside, pauses off screen and in a hidden tab, and stands still as a wrapped row or a masonry wall under reduced motion and below staticBelow. A wall takes its moving or still height before its script runs, so the page below it does not shift. The strip is not glass, but its items can be: use fade="overlay" for glass cards, because a mask would hide the page the glass bends.',
        extends: 'HTML div attributes',
        props: [
          {
            name: 'label',
            type: 'string',
            default: '—',
            description: 'Names the region.',
            required: true,
          },
          {
            name: 'direction',
            type: "'horizontal' | 'vertical'",
            default: "'horizontal'",
            description: 'A strip, or a wall of columns.',
          },
          {
            name: 'speed',
            type: 'number | number[]',
            default: '26, or [15, 20, 17] for a wall',
            description: 'Pixels a second; a wall takes one per column.',
          },
          {
            name: 'gap',
            type: 'number',
            default: '88, or 20 for a wall',
            description: 'Pixels between items.',
          },
          {
            name: 'columns',
            type: 'number | { base; sm?; md?; lg? }',
            default: '{ base: 1, sm: 2, lg: 3 }',
            description: "Wall only: columns at the marquee's width (640, 768 and 1024px).",
          },
          {
            name: 'height',
            type: 'string',
            default: "'clamp(600px, 84vh, 720px)'",
            description: "Wall only: the window's height.",
          },
          {
            name: 'pauseOnHover / pauseOnFocus',
            type: 'boolean',
            default: 'true',
            description: 'Eases to a stop under the pointer, or with focus inside.',
          },
          {
            name: 'pauseControl',
            type: 'boolean',
            default: 'false',
            description: 'A Pause toggle with aria-pressed above the strip.',
          },
          {
            name: 'paused / onPausedChange',
            type: 'boolean / (paused: boolean) => void',
            default: '—',
            description: 'A controlled pause, for your own button.',
          },
          {
            name: 'fade',
            type: "'mask' | 'overlay' | 'none'",
            default: "'mask', or 'overlay' for a wall",
            description:
              'How the ends fade. overlay paints --lg-marquee-fade-color, so set it to the section background.',
          },
          {
            name: 'staticBelow',
            type: 'number',
            default: '720, or 0 for a wall',
            description: 'Below this width in pixels it stands still.',
          },
          {
            name: 'collapsed',
            type: '{ height: number; expandLabel: string; collapseLabel?: string }',
            default: '—',
            description: 'A still wall: shows this height with a button that opens the rest.',
          },
        ],
      },
    ],
    types: [
      'GlassMarqueeProps',
      'GlassMarqueeColumns',
      'GlassMarqueeDirection',
      'GlassMarqueeFade',
    ],
    accessibility:
      'The real items render once, in order, as a list inside a region named by label; the moving copies are inert and hidden. Focus inside pauses it and brings a drifted item back into view. Name logo images, and avoid id attributes inside items, which render twice.',
    pageToc: standardToc,
  },
  {
    id: 'glass-quote',
    name: 'Glass Quote',
    category: 'Marketing',
    isNew: true,
    status: 'ready',
    route: '/components/glass-quote',
    searchTitle: 'Glass Quote: a testimonial card for React',
    description:
      'A testimonial card in glass with an avatar, role and metric, or an editorial pull quote with a hanging mark.',
    usage: `import { GlassQuote } from "@/components/glassyui/glass-quote";

export function Testimonial() {
  return (
    <GlassQuote
      author={{ name: "Priya Raman", role: "Watercolour Foundations" }}
      metric={{ value: "$41.2k", label: "first cohort" }}
    >
      Our first cohort sold out in nine days.
    </GlassQuote>
  );
}`,
    examples: [
      {
        title: 'A pull quote',
        code: `<GlassQuote variant="pull" size="lg" author={{ name: "Priya Lindqvist", role: "Research lead" }}>
  I stopped writing readout decks.
</GlassQuote>`,
      },
      {
        title: 'One hero quote with the lens',
        code: `<GlassQuote lens size="lg" author={{ name: "Sam Okafor", role: "Founder", avatar: "/sam.jpg" }}>
  {quote}
</GlassQuote>`,
      },
    ],
    api: [
      {
        name: 'GlassQuote',
        description:
          'A figure holding a blockquote and a figcaption. The card is glass; the pull quote is display type on the page with a hanging mark and no glass.',
        extends: 'HTML figure attributes',
        props: [
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description: 'A string, wrapped in a paragraph, or paragraph elements.',
            required: true,
          },
          {
            name: 'variant',
            type: "'card' | 'pull'",
            default: "'card'",
            description: 'A glass testimonial card, or an editorial pull quote.',
          },
          {
            name: 'size',
            type: "'sm' | 'md' | 'lg'",
            default: "'md'",
            description:
              'Card: sm is compact with the metric beside the name, lg sets display text. Pull: the type size.',
          },
          {
            name: 'author',
            type: '{ name: string; role?: ReactNode; avatar?: string }',
            default: '—',
            description: 'The attribution, with an avatar that falls back to initials.',
          },
          {
            name: 'metric',
            type: '{ value: ReactNode; label: ReactNode }',
            default: '—',
            description: 'A result drawn as a GlassBadge, such as $41.2k first cohort.',
          },
          {
            name: 'lens',
            type: 'boolean',
            default: 'false',
            description: 'Card only: the Chromium rim lens. Give it to one hero quote only.',
          },
        ],
      },
    ],
    types: ['GlassQuoteProps', 'GlassQuoteAuthor', 'GlassQuoteVariant', 'GlassQuoteSize'],
    accessibility:
      'CSS draws the quotation marks with empty alternative text, so screen readers read the words once, and the avatar is hidden because the caption names the person. Set --lg-quote-font to a display face and --lg-quote-accent to colour the pull mark.',
    pageToc: standardToc,
  },
  {
    id: 'glass-lens',
    name: 'Glass Lens',
    category: 'Effects',
    status: 'ready',
    route: '/components/glass-lens',
    description: 'A draggable magnifier with a glass rim that bends the content beneath it.',
    examples: [
      {
        title: 'Render the copied example',
        code: `import { LensExample } from "./lens-example";

export default function Page() {
  return <LensExample />;
}`,
      },
    ],
    api: [
      {
        name: 'GlassLens',
        description: 'A stage that renders its children with a draggable lens over them.',
        extends: 'HTML div attributes',
        props: [
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description:
              'Content to magnify. It renders twice, so give it its own background and avoid ids.',
            required: true,
          },
          {
            name: 'size',
            type: 'number',
            default: '160',
            description: 'Lens diameter in pixels.',
          },
          {
            name: 'zoom',
            type: 'number',
            default: '1.6',
            description: 'Magnification inside the lens.',
          },
          {
            name: 'defaultPosition',
            type: '{ x: number; y: number }',
            default: '{ x: 0.5, y: 0.5 }',
            description: "Starting centre as fractions of the stage's width and height.",
          },
          {
            name: 'label',
            type: 'string',
            default: "'Magnifier'",
            description: 'Accessible name of the lens.',
          },
        ],
      },
    ],
    types: ['GlassLensProps'],
    accessibility: 'The lens is focusable: arrow keys move it 10px, or 50px with Shift.',
    pageToc: standardToc,
  },
  {
    id: 'glass-scene',
    name: 'Glass Scene',
    category: 'Effects',
    status: 'ready',
    route: '/components/glass-scene',
    description:
      'A WebGL2 canvas that refracts a backdrop image through the glass components inside it.',
    examples: [
      {
        title: 'Render the copied example',
        code: `import { SceneExample } from "./scene-example";

export default function Page() {
  return <SceneExample />;
}`,
      },
      { title: 'Paint a moving backdrop', live: 'painted-backdrop' },
    ],
    api: [
      {
        name: 'GlassScene',
        description:
          'Paints the backdrop and the glass inside it on one canvas. GlassSurface, GlassPanel, GlassButton (except ghost) and GlassDrop join it; portalled overlays and glass nested in other glass keep their CSS glass.',
        extends: 'HTML div attributes',
        props: [
          {
            name: 'backdrop',
            type: 'string | GlassSceneBackdropPainter',
            default: '—',
            description:
              'What the glass refracts: an image URL or a CSS url() or var() value, or a function that paints it on a canvas in CSS pixels. Without it, or --lg-scene-backdrop in CSS, the scene keeps its CSS glass.',
          },
          {
            name: 'backdropFps',
            type: 'number',
            default: '0',
            description:
              'Repaints a painted backdrop this many times a second while the scene is on screen and motion is allowed. 0 paints it only when it mounts or resizes and when the painter changes.',
          },
          {
            name: 'backdropSpace',
            type: "'local' | 'viewport'",
            default: "'local'",
            description:
              'local covers the scene with the backdrop; viewport pins it to the viewport, like background-attachment: fixed. A painted backdrop always covers the scene.',
          },
          {
            name: 'flow',
            type: 'boolean',
            default: 'false',
            description:
              'Lets GlassDrops ripple like liquid. Held still under reduced motion and low quality.',
          },
          {
            name: 'optics.ior',
            type: 'number',
            default: '1.5',
            description: 'Refractive index. Higher values bend the backdrop more.',
          },
          {
            name: 'optics.thickness',
            type: 'number',
            default: '40 × thickness preference',
            description: 'Slab height in CSS pixels. Thicker glass bends further.',
          },
          {
            name: 'optics.bevel',
            type: 'number',
            default: '28 × (0.6 + 0.4 × thickness preference)',
            description: 'Width of the curved rim in CSS pixels.',
          },
          {
            name: 'optics.dome',
            type: 'number',
            default: '0',
            description:
              'Curves each face like a lens, so it magnifies the backdrop and bows the lines behind it. The slope at the middle of its longer edges; 0 keeps it flat.',
          },
          {
            name: 'optics.viewer',
            type: 'number',
            default: '0',
            description:
              'How far the eye sits from the screen in CSS pixels, looking from the middle of the viewport, so the glass shows parallax and shifts as the page scrolls. 2688 is the CSS reference viewing distance; 0 looks straight down from infinitely far.',
          },
          {
            name: 'optics.dispersion',
            type: 'number',
            default: '0.15 × thickness preference',
            description: 'How far the rim splits light into colour. 0 turns it off.',
          },
          {
            name: 'optics.frost',
            type: 'number',
            default: '1',
            description: "Multiplier on every piece's frost.",
          },
          {
            name: 'optics.merge',
            type: 'number',
            default: '12',
            description: 'Distance in CSS pixels within which neighbouring pieces melt together.',
          },
          {
            name: 'optics.specular',
            type: 'number',
            default: '1',
            description: 'Strength of reflections and highlights.',
          },
        ],
      },
      {
        name: 'GlassDrop',
        description: 'A plain piece of glass for a scene. Size, round and place it with CSS.',
        extends: 'HTML div attributes',
        props: [
          {
            name: 'merge',
            type: 'number',
            default: "the scene's optics.merge",
            description: "This drop's merge distance in CSS pixels.",
          },
        ],
      },
      {
        name: 'data-lg-scene-well',
        description:
          'Lowers a rounded pocket into the glass around any element inside a pane, so the rim bends the backdrop like a groove cut into the block. The element keeps its own look; a scene draws up to eight.',
        extends: 'An attribute on any element inside a pane',
        props: [
          {
            name: '--lg-scene-well-depth',
            type: 'length',
            default: '10px',
            description: 'How far the pocket sinks into the glass.',
          },
          {
            name: '--lg-scene-well-bevel',
            type: 'length',
            default: '8px',
            description: 'Width of the rim just outside the element, where the glass bends.',
          },
        ],
      },
    ],
    types: ['GlassSceneProps', 'GlassSceneOptics', 'GlassSceneBackdropPainter', 'GlassDropProps'],
    requires:
      'WebGL2 and a backdrop: an image from your origin or served with CORS, or a painted one. Without them, every piece keeps its CSS glass.',
    accessibility:
      'Scene glass keeps text in its --lg-scene-ink colour at 4.5:1 contrast over any backdrop; set --lg-scene-ink to transparent on custom glass that carries no text.',
    pageToc: standardToc,
  },
  {
    id: 'glass-logo-reveal',
    name: 'Glass Logo Reveal',
    category: 'Effects',
    isNew: true,
    status: 'ready',
    route: '/components/glass-logo-reveal',
    searchTitle: 'Glass Logo Reveal: a WebGL logo animation for React',
    description:
      'A logo sting: a ball of thick glass swells around your mark, squares into a glass tile and clears, leaving the real mark.',
    usage: `import { GlassLogoReveal } from "@/components/glassyui/glass-logo-reveal";

export function Intro() {
  return (
    <GlassLogoReveal
      className="w-full max-w-3xl rounded-3xl"
      markSrc="/logo.svg"
      label="Acme"
    />
  );
}`,
    examples: [
      {
        title: 'Play it again',
        code: `const [run, setRun] = useState(0);

return (
  <>
    <GlassLogoReveal key={run} markSrc="/logo.svg" label="Acme" />
    <button type="button" onClick={() => setRun(run + 1)}>
      Replay
    </button>
  </>
);`,
      },
      {
        title: 'Scrub it with a slider',
        code: `const [moment, setMoment] = useState<number>();

return (
  <>
    <GlassLogoReveal markSrc="/logo.svg" label="Acme" progress={moment} />
    <input
      aria-label="Moment"
      max={100}
      min={0}
      type="range"
      onChange={(event) => setMoment(Number(event.target.value) / 100)}
    />
  </>
);`,
      },
      {
        title: 'Open a splash screen',
        code: `const [splash, setSplash] = useState(true);

return splash ? (
  <GlassLogoReveal
    className="fixed inset-0 aspect-auto"
    markSrc="/logo.svg"
    label="Acme"
    play="mount"
    onComplete={() => setTimeout(() => setSplash(false), 600)}
  />
) : (
  <App />
);`,
      },
      {
        title: 'Set the stage and the size',
        code: `<GlassLogoReveal
  className="aspect-[3/1] bg-black [--lg-logo-reveal-size:40cqmin]"
  markSrc="/logo-white.svg"
  label="Acme"
/>`,
      },
    ],
    api: [
      {
        name: 'GlassLogoReveal',
        description:
          "A figure with role img: the stage, drawn on a canvas, and the mark it lands on. Its background is the stage; --lg-logo-reveal-size sets the mark's height, nearly half the stage by default. The glass is ray-traced, so it bends the mark as real glass would and lands on it exactly.",
        extends: 'HTML figure attributes (no children)',
        props: [
          {
            name: 'markSrc',
            type: 'string',
            default: '—',
            description:
              'The mark, from your origin or served with CORS. An SVG stays sharp under the glass.',
            required: true,
          },
          {
            name: 'label',
            type: 'string',
            default: '—',
            description: "The mark's accessible name, such as your product's name.",
            required: true,
          },
          {
            name: 'play',
            type: "'visible' | 'mount'",
            default: "'visible'",
            description: 'Plays once: when half the figure is on screen, or as soon as it mounts.',
          },
          {
            name: 'progress',
            type: 'number',
            default: '—',
            description:
              'Holds one moment, from 0 (the empty stage) to 1 (the mark at rest), instead of playing. Clearing it plays on from there.',
          },
          {
            name: 'duration',
            type: 'number',
            default: '2600',
            description: 'Milliseconds from the empty stage to the mark at rest.',
          },
          {
            name: 'onComplete',
            type: '() => void',
            default: '—',
            description: 'Called once the mark has landed, or at once under reduced motion.',
          },
        ],
      },
    ],
    types: ['GlassLogoRevealProps', 'GlassLogoRevealPlay'],
    requires:
      'WebGL2 and a mark from your origin or served with CORS. Without WebGL2 the mark shows at once.',
    accessibility:
      'The figure is named by label. Reduced motion and reduced transparency show the mark at once.',
    pageToc: standardToc,
  },
  {
    id: 'glass-laptop',
    name: 'Glass Laptop',
    category: 'Mockups',
    status: 'ready',
    route: '/components/glass-laptop',
    searchTitle: 'Glass Laptop: a CSS 3D React laptop mockup',
    guide: '/guides/laptop-mockup',
    description: 'A CSS 3D laptop mockup whose screen shows your screenshot or React content.',
    usage: `import { GlassLaptop } from "@/components/glassyui/glass-laptop";

export function Showcase() {
  return (
    <GlassLaptop
      aria-label="The app on a laptop"
      className="w-full max-w-5xl"
    >
      <img alt="" className="size-full object-cover" src="/app.png" />
    </GlassLaptop>
  );
}`,
    examples: [
      {
        title: 'Open the lid when the page loads',
        code: `const [open, setOpen] = useState(false);

useEffect(() => {
  const frame = requestAnimationFrame(() => setOpen(true));

  return () => cancelAnimationFrame(frame);
}, []);

return (
  <GlassLaptop open={open} finish="silver">
    <YourScreen />
  </GlassLaptop>
);`,
      },
    ],
    api: [
      {
        name: 'GlassLaptop',
        description: 'A figure that draws the laptop. Its children fill the screen.',
        extends: 'HTML figure attributes',
        props: [
          {
            name: 'children',
            type: 'ReactNode',
            default: '—',
            description:
              'Screen content, laid out at resolution CSS pixels wide and scaled to fit. It mounts only while the lid is open and still.',
          },
          {
            name: 'open',
            type: 'boolean',
            default: 'true',
            description: 'Whether the lid is up. Changing it opens or closes the lid.',
          },
          {
            name: 'finish',
            type: "'black' | 'silver'",
            default: "'black'",
            description: 'Case colour.',
          },
          {
            name: 'resolution',
            type: 'number',
            default: '1728',
            description:
              'Width in CSS pixels the content is laid out at before it is scaled to the screen.',
          },
          {
            name: 'glare',
            type: 'boolean',
            default: 'true',
            description: 'A faint reflection across the screen. Turn it off for flat screenshots.',
          },
        ],
      },
    ],
    types: ['GlassLaptopProps', 'GlassLaptopFinish'],
    accessibility:
      'Give the figure an aria-label that says what the screen shows, and mark display-only screen content inert.',
    pageToc: standardToc,
  },
  {
    id: 'glass-phone-duo',
    name: 'Glass Phone Duo',
    category: 'Mockups',
    isNew: true,
    status: 'ready',
    route: '/components/glass-phone-duo',
    description: 'A WebGL2 folding phone mockup with your screenshots on both displays.',
    usage: `import { GlassPhoneDuo } from "@/components/glassyui/glass-phone-duo";

export function Showcase() {
  return (
    <GlassPhoneDuo
      className="w-full max-w-2xl"
      screenSrc="/app-landscape.png"
      screenAlt="The app on the unfolded display"
      coverSrc="/app-portrait.png"
      coverAlt="The app on the cover display"
    />
  );
}`,
    examples: [
      {
        title: 'Open and close',
        code: `const [open, setOpen] = useState(true);

return (
  <>
    <GlassPhoneDuo
      open={open}
      finish="star-white"
      screenSrc="/app-landscape.png"
      coverSrc="/app-portrait.png"
    />
    <button type="button" onClick={() => setOpen(!open)}>
      {open ? 'Close phone' : 'Open phone'}
    </button>
  </>
);`,
      },
      {
        title: 'Pose the hinge',
        code: `<GlassPhoneDuo
  angle={120}
  view="back"
  finish="night-sky"
  screenSrc="/app-landscape.png"
  coverSrc="/app-portrait.png"
/>`,
      },
      {
        title: 'Stand poses',
        code: `<GlassPhoneDuo
  pose="laptop"
  angle={90}
  finish="star-white"
  screenSrc="/app-landscape.png"
  coverSrc="/app-portrait.png"
/>

<GlassPhoneDuo
  pose="tent"
  angle={60}
  screenSrc="/app-landscape.png"
  coverSrc="/app-portrait.png"
/>`,
      },
    ],
    api: [
      {
        name: 'GlassPhoneDuo',
        description: 'A figure with role img that draws the phone on a canvas.',
        extends: 'HTML figure attributes (no children)',
        props: [
          {
            name: 'screenSrc',
            type: 'string',
            default: '—',
            description:
              'Landscape screenshot for the inner display, at a 2670:1878 ratio. Same origin or served with CORS.',
            required: true,
          },
          {
            name: 'coverSrc',
            type: 'string',
            default: '—',
            description:
              'Portrait screenshot for the outer display, at a 1398:2034 ratio. Same origin or served with CORS.',
            required: true,
          },
          {
            name: 'screenAlt',
            type: 'string',
            default: "'App on the unfolded phone display'",
            description: 'Accessible label while the front of the open phone shows.',
          },
          {
            name: 'coverAlt',
            type: 'string',
            default: "'App on the outer phone display'",
            description:
              'Accessible label while the closed phone shows, or the back of the open phone.',
          },
          {
            name: 'open',
            type: 'boolean',
            default: 'true',
            description: 'Opens or closes the hinge. Ignored when angle is set.',
          },
          {
            name: 'angle',
            type: 'number',
            default: '—',
            description:
              'Hinge angle from 0 (closed) to 180 (flat), clamped. Overrides open; while it is set, view and pose changes apply at once.',
          },
          {
            name: 'finish',
            type: "'night-sky' | 'star-white'",
            default: "'night-sky'",
            description: 'Frame colour.',
          },
          {
            name: 'view',
            type: "'front' | 'back'",
            default: "'front'",
            description: 'Which side faces you. back shows the rear cameras.',
          },
          {
            name: 'pose',
            type: "'upright' | 'book' | 'tent' | 'laptop' | 'side'",
            default: "'upright'",
            description:
              'Device orientation; angle still sets the hinge. tent and laptop show screenSrc on the outer display and coverSrc across the inner one.',
          },
          {
            name: 'glare',
            type: 'boolean',
            default: 'true',
            description: 'A faint reflection across the displays.',
          },
        ],
      },
    ],
    types: ['GlassPhoneDuoProps', 'GlassPhoneDuoFinish', 'GlassPhoneDuoPose'],
    requires: 'WebGL2 and screenshots from your origin or served with CORS.',
    pageToc: standardToc,
  },
  {
    id: 'glass-app-window',
    name: 'Glass App Window',
    category: 'Mockups',
    isNew: true,
    status: 'ready',
    route: '/components/glass-app-window',
    searchTitle: 'Glass App Window: a browser and app window frame for React',
    description:
      'A glass desktop window with an app title bar or a browser bar, for showing real product UI.',
    usage: `import { GlassAppWindow } from "@/components/glassyui/glass-app-window";

export function StatusPreview() {
  return (
    <GlassAppWindow
      variant="browser"
      url="status.example.com"
      label="Preview of the status page"
    >
      <StatusPage />
    </GlassAppWindow>
  );
}`,
    examples: [
      {
        title: 'An app window with a sidebar',
        code: `<GlassAppWindow
  title="Inbox"
  trailing={<GlassAvatarGroup size="xs" aria-label="Here now">{people}</GlassAvatarGroup>}
  sidebar={<MailboxList />}
  body="tinted"
  label="The inbox"
  role="region"
>
  <MessageList />
</GlassAppWindow>`,
      },
    ],
    api: [
      {
        name: 'GlassAppWindow',
        description:
          'A pane of glass with the large lens at a 24px radius around real product UI. The bar is a three-column grid, so the title stays centred while both ends fit; below a 520px bar the lights and arrows drop out. It has no motion of its own; reveal it with a transform. It renders on the server.',
        extends: 'HTML div attributes, except title',
        props: [
          {
            name: 'variant',
            type: "'app' | 'browser'",
            default: "'app'",
            description:
              'app has window lights and a centred title; browser has back and forward glyphs and an address capsule.',
          },
          {
            name: 'title',
            type: 'ReactNode',
            default: '—',
            description: 'App: the centred title, such as a name or tabs.',
          },
          {
            name: 'url',
            type: 'string',
            default: '—',
            description: 'Browser: the address, shown as text with a lock, not as a link.',
          },
          {
            name: 'navigation',
            type: 'boolean',
            default: 'true',
            description: 'Browser: the back and forward glyphs.',
          },
          {
            name: 'lights',
            type: 'boolean',
            default: 'true',
            description: 'The three neutral window lights.',
          },
          {
            name: 'leading / trailing',
            type: 'ReactNode',
            default: '—',
            description: 'Content at the start of the bar, after the lights, and at its end.',
          },
          {
            name: 'sidebar',
            type: 'ReactNode',
            default: '—',
            description: 'A column beside the body that sits on the glass.',
          },
          {
            name: 'body',
            type: "'opaque' | 'tinted' | 'glass'",
            default: "'opaque'",
            description:
              'A solid viewport inset 8px so the glass reads as a rim, a legibility tint, or the glass itself.',
          },
          {
            name: 'lens',
            type: 'boolean',
            default: 'true',
            description: 'Chromium-only rim lens.',
          },
          {
            name: 'label',
            type: 'string',
            default: '—',
            description: 'Names the window as a figure.',
          },
        ],
      },
    ],
    types: ['GlassAppWindowProps', 'GlassAppWindowVariant', 'GlassAppWindowBody'],
    accessibility:
      'Name the window with label, and pass role="region" when the content inside is live. The lights and arrows are hidden from assistive technology; mark purely decorative inner UI inert.',
    pageToc: standardToc,
  },
  {
    id: 'glass-code-window',
    name: 'Glass Code Window',
    category: 'Mockups',
    isNew: true,
    status: 'ready',
    route: '/components/glass-code-window',
    searchTitle: 'Glass Code Window: a code block with tabs and copy for React',
    description:
      'An editor window for code in one or more files, with tabs, line numbers, copy, colouring and a typed-in reveal.',
    usage: `import { GlassCodeWindow } from "@/components/glassyui/glass-code-window";

export function SendAnEvent() {
  return (
    <GlassCodeWindow
      label="Sending an event"
      filesLabel="SDK language"
      typeIn
      files={[
        { id: "node", label: "Node", filename: "send.ts", language: "ts", code: nodeSnippet },
        { id: "python", label: "Python", filename: "send.py", language: "python", code: pythonSnippet },
      ]}
    />
  );
}`,
    examples: [
      {
        title: 'Your own highlighter',
        code: `<GlassCodeWindow
  files={files}
  highlight={(code, language) => toTokenLines(code, language)}
/>`,
      },
      {
        title: 'Run output under the code',
        code: `<GlassCodeWindow files={files} footer={<DeliveryLog />} minLines={11} />`,
      },
    ],
    api: [
      {
        name: 'GlassCodeWindow',
        description:
          "A GlassAppWindow with a tinted body. Several files get GlassTabs in the bar; one file shows its filename. It reserves the longest file's height, so switching never resizes it, and it renders whole on the server and without scripts. Below a 480px body the gutter hides.",
        extends: 'HTML div attributes, except children and title',
        props: [
          {
            name: 'files',
            type: '{ id; label; filename?; code; language?; tokens? }[]',
            default: '—',
            description:
              'language picks the built-in colouring: js, ts, jsx, tsx, python, go, ruby, shell or json; anything else is plain. tokens wins over any highlighter.',
            required: true,
          },
          {
            name: 'file / defaultFile / onFileChange',
            type: 'string / string / (id: string) => void',
            default: '— / the first / —',
            description: 'The open file, controlled or not.',
          },
          {
            name: 'filesLabel',
            type: 'string',
            default: "'Files'",
            description: "The tab list's accessible name.",
          },
          {
            name: 'lineNumbers',
            type: 'boolean',
            default: 'true',
            description: 'The gutter of line numbers.',
          },
          {
            name: 'copy / copyLabel',
            type: 'boolean / string',
            default: "true / 'Copy code'",
            description: 'A copy button for the open file, which confirms with a popping check.',
          },
          {
            name: 'typeIn',
            type: 'boolean | { duration?: number; changeDuration?: number }',
            default: 'false',
            description:
              'Types the code in with a caret when 35% of the window is on screen, over at most 1150 ms, and over at most 720 ms on a file change.',
          },
          {
            name: 'minLines',
            type: 'number',
            default: "the longest file's lines",
            description: 'The height to reserve, in lines.',
          },
          {
            name: 'highlight',
            type: '(code: string, language: string) => GlassCodeLines',
            default: 'highlightCode',
            description: 'Your own tokenizer, returning one array of [kind, text] tokens per line.',
          },
          {
            name: 'footer',
            type: 'ReactNode',
            default: '—',
            description: 'Run output under the code, such as a log.',
          },
          {
            name: 'lights / lens / label',
            type: 'boolean / boolean / string',
            default: 'false / true / —',
            description: 'Window lights, the rim lens, and the name of the window as a figure.',
          },
        ],
      },
      {
        name: 'highlightCode',
        description:
          'The built-in tokenizer, (code, language?) => GlassCodeLines. Token kinds keyword, string, number, comment, function, type, property, variable and punctuation each take an --lg-code-* colour.',
        props: [],
      },
    ],
    types: [
      'GlassCodeWindowProps',
      'GlassCodeFile',
      'GlassCodeLines',
      'GlassCodeToken',
      'GlassCodeHighlighter',
    ],
    accessibility:
      "Files are tabs with a tab panel. While code types in, the visible code is hidden and a hidden copy holds the whole text. The copy button is named Copy code, and GlassProvider's live region says Copied, or which keys copy the selected code when the browser refuses. Reduced motion shows the code whole.",
    pageToc: standardToc,
  },
  {
    id: 'glass-phone',
    name: 'Glass Phone',
    category: 'Mockups',
    isNew: true,
    status: 'ready',
    route: '/components/glass-phone',
    searchTitle: 'Glass Phone: a phone mockup with live screens for React',
    description:
      'A phone frame with no brand marks whose screen shows live React screens, with a push between screens, a 3D tilt and a pointer lean.',
    usage: `import { useState } from "react";
import { GlassButton } from "@/components/glassyui/glass-button";
import { GlassPanel } from "@/components/glassyui/glass-panel";
import { GlassPhone } from "@/components/glassyui/glass-phone";

export function AppPreview() {
  const [screen, setScreen] = useState(0);

  return (
    <GlassPhone
      aria-label="The habit tracker's Today screen"
      activeScreen={screen}
      className="w-80"
      followPointer={6}
      tilt={{ x: 5, y: -15, z: 1.5 }}
      wallpaper={<img alt="" src="/wallpaper.jpg" />}
      screens={[
        <div key="today" className="grid gap-3 px-4 pt-20">
          <GlassPanel variant="card">Stretch for ten minutes</GlassPanel>
          <GlassButton variant="prominent" onClick={() => setScreen(1)}>
            See your week
          </GlassButton>
        </div>,
        <div key="week" className="grid gap-3 px-4 pt-20">
          <GlassPanel variant="card">Five of seven days</GlassPanel>
          <GlassButton onClick={() => setScreen(0)}>Back to today</GlassButton>
        </div>,
      ]}
    />
  );
}`,
    examples: [
      {
        title: 'A tab bar above every screen',
        code: `<GlassPhone screens={screens} activeScreen={tab} wallpaper={wallpaper}>
  <TabBar value={tab} onChange={setTab} />
</GlassPhone>`,
      },
      {
        title: 'Silver, with a punch-hole camera',
        code: `<GlassPhone finish="silver" camera="punch-hole" statusBar={{ time: "08:30" }}>
  <Screen />
</GlassPhone>`,
      },
    ],
    api: [
      {
        name: 'GlassPhone',
        description:
          "A figure with a metal band, a thin black border, side keys and a camera. Its screen lays content out at 402 CSS pixels wide, a 6.3-inch phone's points, and scales it to fit with CSS alone, so it renders on the server and without JavaScript. It fills its container's width. Glass on a screen bends that screen's wallpaper.",
        extends: 'HTML figure attributes',
        props: [
          {
            name: 'finish',
            type: "'black' | 'silver'",
            default: "'black'",
            description: 'The case colour.',
          },
          {
            name: 'resolution',
            type: 'number',
            default: '402',
            description:
              'The width in CSS pixels the screen lays content out at; the height follows 402:874.',
          },
          {
            name: 'camera',
            type: "'pill' | 'punch-hole'",
            default: "'pill'",
            description: 'The camera cut-out.',
          },
          {
            name: 'statusBar',
            type: '{ time?: string } | false',
            default: "{ time: '9:41' }",
            description: 'The time and signal glyphs, hidden from assistive technology.',
          },
          {
            name: 'wallpaper',
            type: 'ReactNode',
            default: '—',
            description:
              'Fills the screen behind every screen; images, video, SVG and canvas stretch to cover it.',
          },
          {
            name: 'screens / activeScreen',
            type: 'ReactNode[] / number',
            default: '— / 0',
            description:
              'Screens to switch between. Without them children fill the screen; with them children sit above every screen, such as a tab bar.',
          },
          {
            name: 'transition',
            type: "'push' | 'none'",
            default: "'push'",
            description:
              'A later screen pushes in from the right while the earlier one shifts back under a shade; going back reverses it.',
          },
          {
            name: 'tilt',
            type: '{ x: number; y: number; z?: number }',
            default: '—',
            description: 'A resting 3D rotation in degrees; the body shows its thickness.',
          },
          {
            name: 'followPointer',
            type: 'number | false',
            default: 'false',
            description:
              'Leans toward a mouse pointer anywhere in the window by up to this many degrees, and eases back when it leaves. Off for touch and reduced motion.',
          },
          {
            name: 'glare',
            type: 'boolean',
            default: 'true',
            description:
              'A faint reflection across the cover glass; reduced transparency removes it.',
          },
        ],
      },
    ],
    types: ['GlassPhoneProps', 'GlassPhoneFinish', 'GlassPhoneCamera', 'GlassPhoneTilt'],
    accessibility:
      'Give the figure an aria-label that says what the screen shows. Hidden screens are inert and hidden; the visible one takes input. Mark the figure inert when the phone is decorative. Reduced motion switches screens at once.',
    pageToc: standardToc,
  },
];

export const componentDocs: ComponentDoc[] = componentDocContent.map((content) => {
  const item = getRegistryItem(content.id);
  const closure = getRegistryClosure(item.name);

  return {
    ...content,
    dependencies: [...(item.dependencies ?? [])],
    directFiles: item.files.map((file) => file.target),
    install: installCommand([item.name], 'react'),
    installedDependencies: unique(closure.flatMap((closureItem) => closureItem.dependencies ?? [])),
    installedFiles: unique(
      closure.flatMap((closureItem) => closureItem.files.map((file) => file.target)),
    ),
    localFiles: item.files.map((file) => file.path),
    registryDependencies: [...(item.registryDependencies ?? [])],
    registryItem: item.name,
  };
});

export const initializeShadcn = 'npx shadcn@4.14.1 init';

export const glassThemeRoot = `<html lang="en" data-lg-theme="light">
  <body>{children}</body>
</html>`;

export const componentCategories: ComponentCategory[] = [
  'Core',
  'Surfaces',
  'Controls',
  'Overlays',
  'Navigation',
  'Feedback',
  'Data',
  'Marketing',
  'Effects',
  'Mockups',
];

export function getComponentDoc(slug: string) {
  return componentDocs.find((component) => component.id === slug);
}

export function getAdjacentComponents(slug: string) {
  const index = componentDocs.findIndex((component) => component.id === slug);

  return {
    next: index >= 0 ? componentDocs[index + 1] : undefined,
    previous: index > 0 ? componentDocs[index - 1] : undefined,
  };
}
