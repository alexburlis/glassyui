import { componentCategories, componentDocs } from '@/components/docs/component-docs-data';
import { guides } from '@/components/docs/guide-data';
import { getBlogPosts } from '@/lib/blog';
import { getNativeComponentDoc, nativeComponentDocs } from '@/lib/native-component-docs';
import { GITHUB, PRO_ORIGIN, SITE_URL } from '@/lib/site-links';
import { installCommand } from '@/lib/install-command';
import { FREE_TEMPLATES, freeTemplatePath } from '@/lib/templates';

export const dynamic = 'force-static';

// Blog posts publish on a schedule, so the map refreshes with the sitemap.
export const revalidate = 900;

/**
 * A map of the site for language models, in the llms.txt layout: a title, a summary and links
 * with a line each. `/llms-full.txt` carries every component page in full.
 */
export async function GET() {
  const link = (title: string, path: string, note: string) =>
    `- [${title}](${SITE_URL}${path}): ${note}`;

  const lines = [
    '# Glassy UI',
    '',
    `> Glassy UI components for React. ${componentDocs.length} accessible glass components, installed with the shadcn CLI as source you own. Free and MIT licensed. Every browser draws the same frost, rim and highlights; over live content, Chromium also bends what sits behind them.`,
    '',
    'Glassy UI ships as source through a shadcn-compatible registry. React components need React 19+, Tailwind CSS 4 and a project initialised with shadcn. Glassy UI is in the shadcn registry directory, so @glassyui and @glassyui-native resolve with no registry mapping. Each item includes its shared files and packages.',
    '',
    '```bash',
    installCommand(['glass-button'], 'react'),
    '```',
    '',
    'Component pages offer npm, pnpm, modern Yarn and bun commands, plus Manual installation with every required source file. React Native commands also match package versions to the Expo SDK.',
    '',
    '## Docs',
    '',
    link('Getting started', '/docs', 'Set up your app and install a component'),
    link('All components', '/components', 'Every component with a live demo'),
    link(
      'Templates',
      '/templates',
      'Whole pages built from Glassy UI components: free ones install with one command, the rest come with Glassy UI Pro',
    ),
    link('React Native', '/mobile', 'The same components for React Native and Expo apps'),
    ...guides.map((guide) => link(guide.title, `/guides/${guide.slug}`, guide.description)),
    ...FREE_TEMPLATES.flatMap((template) =>
      template.status === 'available'
        ? [link(`${template.name} template`, freeTemplatePath(template.slug), template.summary)]
        : [],
    ),
    '',
  ];

  for (const category of componentCategories) {
    const inCategory = componentDocs.filter((component) => component.category === category);

    if (inCategory.length === 0) continue;

    lines.push(`## ${category}`, '');

    for (const component of inCategory) {
      lines.push(link(component.name, component.route ?? '/components', component.description));
    }

    lines.push('');
  }

  lines.push(
    '## React Native only',
    '',
    ...nativeComponentDocs.flatMap(({ id }) => {
      const doc = getNativeComponentDoc(id);

      return doc ? [link(doc.item.title, `/components/${id}`, doc.item.description)] : [];
    }),
    '',
    '## Blog',
    '',
    ...(await getBlogPosts()).map((post) =>
      link(post.title, `/blog/${post.slug}`, post.description),
    ),
    '',
    '## Glassy UI Pro',
    '',
    `- [Glassy UI Pro](${PRO_ORIGIN}/): Paid website templates built from Glassy UI, available to pre-order; separate from the free library`,
    '',
  );

  lines.push(
    '## Optional',
    '',
    link(
      'Full documentation as one file',
      '/llms-full.txt',
      'Every component with install, usage and API',
    ),
    link(
      'Registry index',
      '/r/registry.json',
      'The machine-readable list of everything installable',
    ),
    `- [Source on GitHub](${GITHUB.repository}): The repository`,
    `- [Changelog](${GITHUB.changelog}): What changed, release by release`,
    '',
  );

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
