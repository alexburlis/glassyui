import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { componentDocs, getComponentDoc } from '@/components/docs/component-docs-data';
import { getGuide, guides } from '@/components/docs/guide-data';
import { ShareCard, ShareStage, type ShareCardProps } from '@/components/share/share-studio';
import { getNativeUsage } from '@/lib/native-usage-source';
import { getBlogPostForStudio } from '@/lib/blog';
import { freeTemplatePath, getAvailableTemplate, type FreeTemplateSlug } from '@/lib/templates';
import '@/styles/share-studio.css';

export const metadata: Metadata = {
  title: 'Share studio',
  robots: { follow: false, index: false },
};

// The demo each guide's card shows: the component the guide is about, or the phone for Expo.
const GUIDE_STAGES: Record<(typeof guides)[number]['slug'], string> = {
  shadcn: 'glass-button',
  'shadcn-theme': 'glass-button',
  expo: 'phone',
  'laptop-mockup': 'glass-laptop',
  'glass-accessibility': 'glass-switch',
};

// How much each demo is magnified in its card. Most demos are a control or two in the middle of
// a wide stage, so they double; demos that fill the stage keep closer to their own size.
const STAGE_ZOOM = new Map([
  ['glass-accordion', 1.5],
  ['glass-alert', 1.45],
  ['glass-animated-number', 1.6],
  ['glass-app-window', 1.1],
  ['glass-badge', 2.3],
  ['glass-bento-grid', 0.9],
  ['glass-code-window', 1.05],
  ['glass-command', 1.15],
  ['glass-comparison-table', 0.7],
  ['glass-copy-field', 1.4],
  ['glass-data-table', 0.9],
  ['glass-dialog', 1.3],
  ['glass-dock', 2],
  ['glass-header', 1.6],
  ['glass-laptop', 1.05],
  ['glass-lens', 1.45],
  ['glass-line-chart', 1.1],
  ['glass-logo-reveal', 1.1],
  ['glass-marquee', 1.4],
  ['glass-menu', 1.5],
  ['glass-phone', 1],
  ['glass-phone-duo', 1.15],
  ['glass-popover', 1.5],
  ['glass-pricing-table', 0.68],
  ['glass-quote', 1.5],
  ['glass-scene', 1.35],
  ['glass-select', 1.5],
  ['glass-sheet', 1.15],
  ['glass-sidebar', 0.8],
  ['glass-spinner', 2.8],
  ['glass-store-button', 1.5],
  ['glass-tabs', 1.6],
  ['glass-textarea', 1.5],
  ['glass-timeline', 1.15],
  ['glass-toast', 1.4],
  ['glass-uptime-bar', 1.1],
  ['install', 1.15],
  ['phone', 1],
]);

const DEFAULT_ZOOM = 1.9;

const stage = (id: string) => ({ id, zoom: STAGE_ZOOM.get(id) ?? DEFAULT_ZOOM });

// The catalogue card's tiles: one control from each family, in the gallery's materials.
const MOSAIC = ['glass-button', 'glass-switch', 'glass-slider', 'glass-segmented-control'].map(
  (id) => ({ id, zoom: 1.3 }),
);

// A template's card shows its live preview at a desktop width, scaled down. The photograph leaves
// out what would go stale in a picture: its sample dates and counts.
const TEMPLATE_STAGES: Partial<Record<FreeTemplateSlug, { zoom: number; hide: string }>> = {
  halcyon: { zoom: 0.6, hide: '.halcyon-hero-chip, .halcyon-avatars-text' },
  fieldnotes: {
    zoom: 0.6,
    hide: '.fieldnotes-mast-issue, .fieldnotes-dateline > :not(.fieldnotes-dateline-mid), .fieldnotes-cover-card-meta, .fieldnotes-cover-card-sub, .fieldnotes-cover-note',
  },
  still: { zoom: 0.6, hide: '' },
};

/** What a card says and shows, from its address: /share-studio/card/<kind>/<name>. */
async function cardFor(kind: string, name: string | undefined): Promise<ShareCardProps | null> {
  if (kind === 'blog') {
    return { eyebrow: 'Blog', title: 'Build with glass.', stage: stage('glass-scene') };
  }

  if (kind === 'post' && name) {
    const post = await getBlogPostForStudio(name);

    if (!post) return null;

    const cards = new Map<string, ShareCardProps>(
      Object.entries({
        'liquid-glass-android': {
          eyebrow: 'React Native',
          title: 'Liquid glass.',
          second: 'On Android.',
          stage: stage('glass-switch'),
        },
        'liquid-glass-react-native-expo': {
          eyebrow: 'React Native',
          title: 'System glass.',
          second: 'In Expo.',
          stage: stage('glass-segmented-control'),
        },
        'liquid-glass-css-react': {
          eyebrow: 'CSS and React',
          title: 'Liquid glass.',
          second: 'On the web.',
          stage: stage('glass-scene'),
        },
      }),
    );

    return (
      cards.get(name) ?? { eyebrow: 'Blog', title: post.metadata.title, stage: stage('glass-lens') }
    );
  }

  if (kind === 'component' && name) {
    const component = getComponentDoc(name);

    if (!component) return null;

    return {
      title: component.name,
      detail: getNativeUsage(component.registryItem) ? 'React and React Native' : 'React',
      stage: stage(component.id),
    };
  }

  if (kind === 'guide' && name) {
    const guide = getGuide(name);

    if (!guide) return null;

    return { eyebrow: 'Guide', title: guide.title, stage: stage(GUIDE_STAGES[guide.slug]) };
  }

  if (kind === 'template' && name) {
    const template = getAvailableTemplate(name);
    const templateStage = template ? TEMPLATE_STAGES[template.slug] : undefined;

    if (!template || !templateStage) return null;

    return {
      eyebrow: 'Free template',
      title: template.name,
      detail: template.kind,
      stage: {
        id: `template-${template.slug}`,
        src: `${freeTemplatePath(template.slug)}/preview`,
        ...templateStage,
      },
    };
  }

  if (kind === 'components') {
    return { title: 'Components', second: 'One glass.', mosaic: MOSAIC };
  }

  // The templates page's card shows the first free template live.
  if (kind === 'templates') {
    const halcyon = TEMPLATE_STAGES.halcyon;

    if (!halcyon) return null;

    return {
      title: 'Templates',
      second: 'Whole pages.',
      stage: { id: 'template-halcyon', src: `${freeTemplatePath('halcyon')}/preview`, ...halcyon },
    };
  }

  if (kind === 'docs')
    return { title: 'Get started.', second: 'With shadcn.', stage: stage('install') };

  if (kind === 'guides')
    return { title: 'Guides', second: 'React and Expo.', stage: stage('glass-lens') };

  return null;
}

/** The cards and demo stages scripts/capture-share-cards.mjs photographs. Development only. */
export default async function ShareStudioPage({ params }: { params: Promise<{ card: string[] }> }) {
  if (process.env.NODE_ENV === 'production') notFound();

  const [mode, kind, name] = (await params).card;

  if (mode === 'stage' && kind) {
    if (
      kind !== 'install' &&
      kind !== 'phone' &&
      !componentDocs.some((component) => component.id === kind)
    ) {
      notFound();
    }

    return <ShareStage id={kind} />;
  }

  const card = mode === 'card' && kind ? await cardFor(kind, name) : null;

  if (!card) notFound();

  return <ShareCard {...card} />;
}
