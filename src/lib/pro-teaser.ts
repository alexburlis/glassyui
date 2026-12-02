interface ProOffer {
  readonly earlyBirdCap: number;
  /** Stripe rejected the early-bird code on 2 December 2026, so checkout charges the regular price. */
  readonly earlyBirdOpen: boolean;
  readonly earlyBirdPrice: number;
  /** The first release's estimated month, or null while no date is set (cards say "Coming soon"). */
  readonly firstRelease: { readonly month: string; readonly year: number } | null;
  readonly refundDays: number;
  readonly regularPrice: number;
}

/** Public advertising only. Keep the offer and the templates in sync with the private Pro site. */
export const PRO_OFFER: ProOffer = {
  earlyBirdCap: 100,
  earlyBirdOpen: false,
  earlyBirdPrice: 99,
  firstRelease: null,
  refundDays: 14,
  regularPrice: 199,
};

export interface ProTemplateTeaser {
  kind: string;
  name: string;
  slug: string;
  status: 'first-release' | 'planned';
}

export const PRO_TEMPLATE_TEASERS: readonly ProTemplateTeaser[] = [
  {
    kind: 'Launch template · product site',
    name: 'Northstar',
    slug: 'northstar',
    status: 'first-release',
  },
  {
    kind: 'App template · landing page for a habit app',
    name: 'Tempo',
    slug: 'tempo',
    status: 'first-release',
  },
  { kind: 'Landing page for a developer API', name: 'Relay', slug: 'relay', status: 'planned' },
  { kind: 'Landing page for AI writing', name: 'Quill', slug: 'quill', status: 'planned' },
  { kind: 'Landing page for a budget app', name: 'Penny', slug: 'penny', status: 'planned' },
  { kind: 'Landing page for a team workspace', name: 'Orbit', slug: 'orbit', status: 'planned' },
  {
    kind: 'Landing page for uptime monitoring',
    name: 'Beacon',
    slug: 'beacon',
    status: 'planned',
  },
  { kind: 'Landing page for invoicing', name: 'Tally', slug: 'tally', status: 'planned' },
  {
    kind: 'Landing page for a creator platform',
    name: 'Cohort',
    slug: 'cohort',
    status: 'planned',
  },
  { kind: 'Landing page for a Mac app', name: 'Hush', slug: 'hush', status: 'planned' },
];
