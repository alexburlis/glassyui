'use client';

import clsx from 'clsx';
import { forwardRef, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, MouseEvent, ReactNode } from 'react';
import { GlassAnimatedNumber } from './glass-animated-number';
import { GlassBadge } from './glass-badge';
import type { GlassBadgeTone } from './glass-badge';
import { GlassButton } from './glass-button';
import { motionReduced } from './lib/liquid-motion';
import { GlassPanel } from './glass-panel';
import { GlassSegmentedControl, GlassSegmentedControlItem } from './glass-segmented-control';
import './styles/pricing-table.css';

export type GlassBillingPeriod = 'monthly' | 'yearly';

export type GlassPricingPlan = {
  id: string;
  name: string;
  description?: ReactNode;
  /** One price, or one per period. */
  price: number | Record<GlassBillingPeriod, number>;
  /** The line under the price, per period: "Billed $468 a year". */
  billing?: Partial<Record<GlassBillingPeriod, ReactNode>>;
  /** Under the billing line, such as a cost at the visitor's own volume. */
  note?: ReactNode;
  features: ReactNode[];
  /** Replaces the table's `per` for this plan; null drops it, as on a free plan. */
  per?: ReactNode;
  /**
   * The table draws it as a GlassButton: prominent on the featured plan, primary elsewhere.
   * onClick gets the click, whose currentTarget is the button or link, for returning focus to it.
   * disabled applies to a button, not a link.
   */
  cta: {
    label: ReactNode;
    href?: string;
    onClick?: (event: MouseEvent<HTMLElement>) => void;
    disabled?: boolean;
  };
};

export type GlassPricingTableProps = HTMLAttributes<HTMLDivElement> & {
  plans: GlassPricingPlan[];
  period?: GlassBillingPeriod;
  defaultPeriod?: GlassBillingPeriod;
  onPeriodChange?: (period: GlassBillingPeriod) => void;
  /** Names the period control for assistive technology. Defaults to "Billing period". */
  periodLabel?: string;
  /** The period control's options. Default to "Monthly" and "Yearly". */
  periodNames?: Record<GlassBillingPeriod, ReactNode>;
  /** Beside the period control: "2 months free". */
  saving?: ReactNode;
  /** More controls beside the period control, such as a currency switch or a usage GlassSlider. The page turns their values into prices and notes. */
  controls?: ReactNode;
  /** Passed to AnimatedNumber. Defaults to US dollars, with cents only when a price has them. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** "per month". */
  per?: ReactNode;
  featured?: string;
  /** A tag that springs to the featured plan when it changes. */
  featuredLabel?: ReactNode;
  /** The tag's tone. Defaults to blue. */
  featuredTone?: GlassBadgeTone;
};

const PERIODS: readonly GlassBillingPeriod[] = ['monthly', 'yearly'];

const PERIOD_NAMES: Record<GlassBillingPeriod, ReactNode> = {
  monthly: 'Monthly',
  yearly: 'Yearly',
};

const DOLLARS: Intl.NumberFormatOptions = {
  style: 'currency',
  currency: 'USD',
  trailingZeroDisplay: 'stripIfInteger',
};

// One price is a number; prices per period come as an object.
function isFlatPrice(price: GlassPricingPlan['price']): price is number {
  return !(price instanceof Object);
}

function isPeriod(value: string): value is GlassBillingPeriod {
  return value === 'monthly' || value === 'yearly';
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" className="lg-pricing-check" fill="none" viewBox="0 0 16 16">
      <path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
      />
    </svg>
  );
}

/** Where a plan's top edge is centred, in the grid's own layout, unaffected by transforms. */
function topCentre(plan: HTMLElement) {
  return { x: plan.offsetLeft + plan.offsetWidth / 2, y: plan.offsetTop };
}

/**
 * Plan cards with a billing-period switch, one featured plan whose tag springs to it, prices
 * that roll on change and a billing line per period.
 */
export const GlassPricingTable = forwardRef<HTMLDivElement, GlassPricingTableProps>(
  (
    {
      className,
      controls,
      defaultPeriod = 'monthly',
      featured,
      featuredLabel,
      featuredTone = 'blue',
      format = DOLLARS,
      locale,
      onPeriodChange,
      per,
      period: periodProp,
      periodLabel = 'Billing period',
      periodNames = PERIOD_NAMES,
      plans,
      saving,
      style,
      ...props
    },
    forwardedRef,
  ) => {
    const [ownPeriod, setOwnPeriod] = useState(defaultPeriod);
    const period = periodProp ?? ownPeriod;
    const baseId = useId();
    const tagRef = useRef<HTMLSpanElement | null>(null);
    const planRefs = useRef(new Map<string, HTMLElement>());
    const placedFor = useRef(featured);
    const featuredIndex = plans.findIndex((plan) => plan.id === featured);
    const tagged = featuredLabel !== undefined && featuredLabel !== null && featuredIndex >= 0;
    const periodic = plans.some((plan) => !isFlatPrice(plan.price));

    // The tag sits in the featured plan's grid area, so the server places it. When the featured
    // plan changes, it starts from where the previous plan's top edge is now and springs over.
    useLayoutEffect(() => {
      const previous = placedFor.current;
      const tag = tagRef.current;

      placedFor.current = featured;

      if (!tag || previous === featured || previous === undefined || motionReduced()) return;

      const before = planRefs.current.get(previous);
      const after = featured === undefined ? undefined : planRefs.current.get(featured);

      if (!before || !after) return;

      const from = topCentre(before);
      const to = topCentre(after);

      tag.style.transition = 'none';
      tag.style.transform = `translate(${from.x - to.x}px, ${from.y - to.y}px)`;
      // Commit the starting offset before the transition takes over.
      tag.getBoundingClientRect();
      tag.style.transition = '';
      tag.style.transform = '';
    }, [featured]);

    const changePeriod = (next: string) => {
      if (!isPeriod(next)) return;

      if (periodProp === undefined) setOwnPeriod(next);

      onPeriodChange?.(next);
    };

    return (
      <div
        {...props}
        ref={forwardedRef}
        className={clsx('lg-pricing', className)}
        data-period={period}
        style={
          // SAFETY: CSSProperties has no custom-property index; these add number-valued properties.
          {
            ...style,
            '--lg-pricing-columns': plans.length,
            '--lg-pricing-featured-line': featuredIndex + 1,
          } as CSSProperties
        }
      >
        {periodic || saving || controls ? (
          <div className="lg-pricing-controls">
            {periodic ? (
              <GlassSegmentedControl
                aria-label={periodLabel}
                value={period}
                onValueChange={changePeriod}
              >
                {PERIODS.map((option) => (
                  <GlassSegmentedControlItem key={option} value={option}>
                    {periodNames[option]}
                  </GlassSegmentedControlItem>
                ))}
              </GlassSegmentedControl>
            ) : null}
            {saving ? (
              <GlassBadge className="lg-pricing-saving" tone="blue">
                {saving}
              </GlassBadge>
            ) : null}
            {controls}
          </div>
        ) : null}
        <div className="lg-pricing-grid" data-tagged={tagged ? '' : undefined}>
          {tagged ? (
            <GlassBadge
              ref={tagRef}
              aria-hidden="true"
              className="lg-pricing-tag"
              tone={featuredTone}
            >
              {/* One span, so words and inline elements in the label stay one run of text. */}
              <span>{featuredLabel}</span>
            </GlassBadge>
          ) : null}
          {plans.map((plan) => {
            const isFeatured = plan.id === featured;
            const headingId = `${baseId}-${plan.id}`;
            const price = isFlatPrice(plan.price) ? plan.price : plan.price[period];
            const planPer = plan.per === undefined ? per : plan.per;

            const billing = plan.billing
              ? PERIODS.flatMap((option) => (plan.billing?.[option] === undefined ? [] : [option]))
              : [];

            return (
              <article
                key={plan.id}
                ref={(node) => {
                  if (node) {
                    planRefs.current.set(plan.id, node);
                  } else {
                    planRefs.current.delete(plan.id);
                  }
                }}
                aria-labelledby={headingId}
                className="lg-pricing-plan"
                data-featured={isFeatured ? 'true' : 'false'}
              >
                <GlassPanel
                  className="lg-pricing-pane"
                  elevation={isFeatured ? 'raised' : 'base'}
                  lens
                >
                  <div className="lg-pricing-body">
                    <h3 className="lg-pricing-name" id={headingId}>
                      {plan.name}
                    </h3>
                    {isFeatured && tagged ? (
                      <span className="lg-visually-hidden">{featuredLabel}</span>
                    ) : null}
                    {plan.description ? (
                      <p className="lg-pricing-description">{plan.description}</p>
                    ) : null}
                    <p className="lg-pricing-price">
                      <GlassAnimatedNumber
                        className="lg-pricing-amount"
                        format={format}
                        locale={locale}
                        value={price}
                      />
                      {planPer ? <span className="lg-pricing-per">{planPer}</span> : null}
                    </p>
                    {billing.length ? (
                      // Every period's line takes the same cell, so the card keeps its height
                      // and the line swaps in place.
                      <p className="lg-pricing-billing">
                        {billing.map((option) => (
                          <span
                            key={option}
                            aria-hidden={option === period ? undefined : 'true'}
                            data-active={option === period ? 'true' : 'false'}
                          >
                            {plan.billing?.[option]}
                          </span>
                        ))}
                      </p>
                    ) : null}
                    {plan.note ? <div className="lg-pricing-note">{plan.note}</div> : null}
                    <GlassButton
                      asChild={plan.cta.href !== undefined}
                      className="lg-pricing-cta"
                      disabled={plan.cta.href === undefined ? plan.cta.disabled : undefined}
                      onClick={plan.cta.onClick}
                      size="lg"
                      variant={isFeatured ? 'prominent' : 'primary'}
                    >
                      {plan.cta.href === undefined ? (
                        plan.cta.label
                      ) : (
                        <a href={plan.cta.href}>{plan.cta.label}</a>
                      )}
                    </GlassButton>
                    {plan.features.length ? (
                      <ul className="lg-pricing-features">
                        {plan.features.map((feature, index) => (
                          <li key={index}>
                            <CheckIcon />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </GlassPanel>
              </article>
            );
          })}
        </div>
      </div>
    );
  },
);

GlassPricingTable.displayName = 'GlassPricingTable';
