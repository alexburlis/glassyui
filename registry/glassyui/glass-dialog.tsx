'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import clsx from 'clsx';
import { GlassPanel } from './glass-panel';

const radixSlotProps = { asChild: true };

export const GlassDialog = DialogPrimitive.Root;

export const GlassDialogTrigger = DialogPrimitive.Trigger;

export const GlassDialogPortal = DialogPrimitive.Portal;

export function GlassDialogOverlay(
  props: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>,
) {
  const { className, ...rest } = props;

  return <DialogPrimitive.Overlay className={clsx('lg-dialog-overlay', className)} {...rest} />;
}

export type GlassDialogContentProps = React.ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> & {
  closeLabel?: string;
  /** How thick the glass is, as a multiple of regular. See GlassSurface. */
  thickness?: number;
};

export function GlassDialogContent({
  className,
  children,
  closeLabel = 'Close dialog',
  ...props
}: GlassDialogContentProps) {
  return (
    <GlassDialogPortal>
      <GlassDialogOverlay />
      <DialogPrimitive.Content {...props} {...radixSlotProps}>
        <GlassPanel
          lens
          preset="prominent"
          refraction="none"
          variant="panel"
          elevation="raised"
          className={clsx('lg-dialog-content', className)}
        >
          {children}
          <DialogPrimitive.Close aria-label={closeLabel} className="lg-overlay-close">
            <svg viewBox="0 0 20 20" aria-hidden>
              <path
                d="M5 5l10 10m0-10L5 15"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </DialogPrimitive.Close>
        </GlassPanel>
      </DialogPrimitive.Content>
    </GlassDialogPortal>
  );
}

export const GlassDialogTitle = DialogPrimitive.Title;

export const GlassDialogDescription = DialogPrimitive.Description;
