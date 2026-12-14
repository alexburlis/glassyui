'use client';

import * as AccordionPrimitive from '@radix-ui/react-accordion';
import clsx from 'clsx';
import { GlassPanel } from './glass-panel';

const radixSlotProps = { asChild: true };

export const GlassAccordion = AccordionPrimitive.Root;

export const GlassAccordionItem = AccordionPrimitive.Item;

export type GlassAccordionTriggerProps = React.ComponentPropsWithoutRef<
  typeof AccordionPrimitive.Trigger
> & {
  /** The level of the heading around the trigger, to fit the page's outline. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
};

export function GlassAccordionTrigger(props: GlassAccordionTriggerProps) {
  const { className, children, headingLevel = 3, ...rest } = props;
  const Heading = `h${headingLevel}` as const;

  return (
    <AccordionPrimitive.Header {...radixSlotProps}>
      <Heading>
        <AccordionPrimitive.Trigger
          {...rest}
          className={clsx('lg-button lg-accordion-trigger', className)}
        >
          <span>{children}</span>
          <svg viewBox="0 0 20 20" className="lg-accordion-chevron" aria-hidden>
            <path
              d="M5 7.5l5 5 5-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </AccordionPrimitive.Trigger>
      </Heading>
    </AccordionPrimitive.Header>
  );
}

export function GlassAccordionContent(
  props: React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>,
) {
  const { className, children, ...rest } = props;

  return (
    <AccordionPrimitive.Content {...rest} {...radixSlotProps}>
      <GlassPanel
        variant="card"
        elevation="base"
        refraction="soft"
        className={clsx('lg-accordion-content', className)}
      >
        {children}
      </GlassPanel>
    </AccordionPrimitive.Content>
  );
}
