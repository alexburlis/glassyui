interface ProOffer {
  readonly earlyBirdCap: number;
  /** Stripe rejected the early-bird code on 2 December 2026, so checkout charges the regular price. */
  readonly earlyBirdOpen: boolean;
  readonly earlyBirdPrice: number;
  readonly templateCount: number;
  readonly refundDays: number;
  readonly regularPrice: number;
}

/** Public advertising only. Keep the offer and the templates in sync with the private Pro site. */
export const PRO_OFFER: ProOffer = {
  earlyBirdCap: 100,
  earlyBirdOpen: false,
  earlyBirdPrice: 99,
  templateCount: 13,
  refundDays: 14,
  regularPrice: 199,
};

export interface ProTemplateTeaser {
  kind: string;
  name: string;
  slug: string;
}

export const PRO_TEMPLATE_TEASERS: readonly ProTemplateTeaser[] = [
  {
    kind: 'Launch template · product site',
    name: 'Northstar',
    slug: 'northstar',
  },
  {
    kind: 'App template · landing page for a habit app',
    name: 'Tempo',
    slug: 'tempo',
  },
  { kind: 'Landing page for a developer API', name: 'Relay', slug: 'relay' },
  { kind: 'Landing page for AI writing', name: 'Quill', slug: 'quill' },
  { kind: 'Landing page for a budget app', name: 'Penny', slug: 'penny' },
  { kind: 'Landing page for a team workspace', name: 'Orbit', slug: 'orbit' },
  {
    kind: 'Landing page for uptime monitoring',
    name: 'Beacon',
    slug: 'beacon',
  },
  { kind: 'Landing page for invoicing', name: 'Tally', slug: 'tally' },
  {
    kind: 'Landing page for a creator platform',
    name: 'Cohort',
    slug: 'cohort',
  },
  { kind: 'Landing page for a Mac app', name: 'Hush', slug: 'hush' },
  { kind: 'Landing page for a video editor', name: 'FluxEdit', slug: 'flux-edit' },
];
