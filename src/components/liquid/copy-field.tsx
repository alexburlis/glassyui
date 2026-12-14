'use client';

import clsx from 'clsx';
import { forwardRef, useEffect, useId, useRef } from 'react';
import type { HTMLAttributes, MouseEvent, ReactNode, RefObject } from 'react';
import { GlassButton } from './button';
import type { ButtonProps, ButtonSize, ButtonVariant } from './button';
import { useAnnounce } from './internal/announcer';
import { useCopy } from './internal/use-copy';
import type { CopyState } from './internal/use-copy';
import './styles/copy-field.css';

/**
 * Copies through the clipboard and says how it went: the copied message, or the keys that copy
 * the text the failure selected.
 */
function useCopyFeedback(copiedMessage: string) {
  const { state, copy } = useCopy();
  const announce = useAnnounce();

  // Each copy sets a new state object, so copying twice announces twice.
  useEffect(() => {
    if (state.status === 'copied') {
      announce(copiedMessage);
    } else if (state.status === 'failed') {
      announce(`Press ${state.shortcut.label} to copy`);
    }
  }, [announce, copiedMessage, state]);

  return { state, copy };
}

type CopyActionProps = Omit<ButtonProps, 'asChild' | 'children'> & {
  copiedLabel: string;
  copyLabel: string;
  iconOnly: boolean;
  status: CopyState['status'];
};

// Both labels share one grid cell, so the button keeps its width when Copy becomes Copied.
const CopyAction = forwardRef<HTMLButtonElement, CopyActionProps>(
  ({ className, copiedLabel, copyLabel, iconOnly, status, ...props }, forwardedRef) => (
    <GlassButton
      {...props}
      ref={forwardedRef}
      className={clsx('lg-copy-button', className)}
      data-icon-only={iconOnly ? '' : undefined}
      data-state={status}
    >
      <span aria-hidden className="lg-copy-glyph">
        <svg className="lg-copy-icon" data-icon="copy" viewBox="0 0 20 20">
          <rect height="9.5" rx="2.2" width="9.5" x="7.75" y="7.75" />
          <path d="M12.25 5.4V5A2.2 2.2 0 0 0 10.05 2.8H5A2.2 2.2 0 0 0 2.8 5v5.05A2.2 2.2 0 0 0 5 12.25h.4" />
        </svg>
        <svg className="lg-copy-icon" data-icon="copied" viewBox="0 0 20 20">
          <path d="M4.6 10.4l3.6 3.6 7.2-8" />
        </svg>
      </span>
      {iconOnly ? null : (
        <span className="lg-copy-labels">
          <span data-label="copy">{copyLabel}</span>
          <span data-label="copied">{copiedLabel}</span>
        </span>
      )}
    </GlassButton>
  ),
);

CopyAction.displayName = 'CopyAction';

export type GlassCopyButtonProps = Omit<ButtonProps, 'asChild' | 'children' | 'value'> & {
  /** The text to copy. */
  value: string;
  /** Selected when the browser refuses, so the text can be copied by hand. */
  selectOnFailure?: RefObject<Element | null>;
  /** Shows the icon alone; the button is then named by aria-label, or copyLabel. */
  iconOnly?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  onCopied?: () => void;
  onCopyFailed?: () => void;
};

/** A slab that copies text, confirms in place with a check and announces the result. */
export const GlassCopyButton = forwardRef<HTMLButtonElement, GlassCopyButtonProps>(
  (
    {
      'aria-label': ariaLabel,
      copiedLabel = 'Copied',
      copyLabel = 'Copy',
      iconOnly = false,
      onClick,
      onCopied,
      onCopyFailed,
      selectOnFailure,
      size = 'sm',
      value,
      ...props
    },
    forwardedRef,
  ) => {
    const { state, copy } = useCopyFeedback(copiedLabel);

    const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);

      if (event.defaultPrevented) return;

      const copied = await copy(value, selectOnFailure?.current);

      (copied ? onCopied : onCopyFailed)?.();
    };

    return (
      <CopyAction
        {...props}
        ref={forwardedRef}
        aria-label={ariaLabel ?? (iconOnly ? copyLabel : undefined)}
        copiedLabel={copiedLabel}
        copyLabel={copyLabel}
        iconOnly={iconOnly}
        onClick={(event) => void handleClick(event)}
        size={size}
        status={state.status}
      />
    );
  },
);

GlassCopyButton.displayName = 'GlassCopyButton';

export type GlassCopyFieldLayout = 'inset' | 'split';

export type GlassCopyFieldProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'onCopy' | 'prefix'
> & {
  value: string;
  /** What is copied, when it differs from what is shown, such as a full URL behind a short one. */
  copyValue?: string;
  /** Names the field: "Your invite link". It also describes the button. */
  label: string;
  /** A prompt such as "$", or an icon. Decorative. */
  prefix?: ReactNode;
  size?: ButtonSize;
  /** 'label' shows Copy beside the icon; 'icon' shows the icon alone. */
  button?: 'label' | 'icon';
  /** The button's accessible name, such as "Copy install command". Defaults to copyLabel. */
  buttonLabel?: string;
  copyLabel?: string;
  copiedLabel?: string;
  /** The copy button's GlassButton variant. Use 'prominent' when copying is the view's main action. */
  buttonVariant?: ButtonVariant;
  /** 'inset' sets the button inside the field's capsule; 'split' sets it beside the field and wraps below it when space runs out. */
  layout?: GlassCopyFieldLayout;
  mono?: boolean;
  /**
   * Shows the whole value, wrapping between words onto more lines, instead of one line that ends
   * in an ellipsis. Use it for commands, URLs and keys a reader should check before copying.
   */
  wrap?: boolean;
  onCopied?: () => void;
  onCopyFailed?: () => void;
};

// An inset button sits inside the capsule, so it is a size smaller than the field.
const BUTTON_SIZE: Record<GlassCopyFieldLayout, Record<ButtonSize, ButtonSize>> = {
  inset: { sm: 'sm', md: 'sm', lg: 'md' },
  split: { sm: 'sm', md: 'md', lg: 'lg' },
};

/**
 * A read-only line with a copy button, for install commands, keys, invite links and codes. The
 * button confirms in place; when the browser refuses, the field selects its text and the
 * announcer names the keys that copy it.
 */
export const GlassCopyField = forwardRef<HTMLDivElement, GlassCopyFieldProps>(
  (
    {
      button = 'label',
      buttonLabel,
      buttonVariant = 'primary',
      className,
      copiedLabel = 'Copied',
      copyLabel = 'Copy',
      copyValue,
      label,
      layout = 'inset',
      mono = false,
      onCopied,
      onCopyFailed,
      prefix,
      size = 'md',
      value,
      wrap = false,
      ...props
    },
    forwardedRef,
  ) => {
    const id = useId();
    const inputId = `lg-copy-field-${id}`;
    const labelId = `${inputId}-label`;
    const inputRef = useRef<HTMLInputElement | null>(null);
    const textRef = useRef<HTMLElement | null>(null);
    const { state, copy } = useCopyFeedback(copiedLabel);
    const iconOnly = button === 'icon';

    const handleCopy = async () => {
      const copied = await copy(copyValue ?? value, wrap ? textRef.current : inputRef.current);

      (copied ? onCopied : onCopyFailed)?.();
    };

    const action = (
      <CopyAction
        aria-describedby={buttonLabel ? undefined : labelId}
        aria-label={buttonLabel ?? (iconOnly ? copyLabel : undefined)}
        copiedLabel={copiedLabel}
        copyLabel={copyLabel}
        iconOnly={iconOnly}
        onClick={() => void handleCopy()}
        size={BUTTON_SIZE[layout][size]}
        status={state.status}
        variant={buttonVariant}
      />
    );

    return (
      <div
        {...props}
        ref={forwardedRef}
        className={clsx('lg-copy-field', className)}
        data-layout={layout}
        data-mono={mono ? '' : undefined}
        data-size={size}
        data-state={state.status}
        data-wrap={wrap ? '' : undefined}
      >
        <div className="lg-copy-field-box">
          <span aria-hidden className="lg-input lg-copy-field-well" />
          {prefix ? (
            <span aria-hidden className="lg-copy-field-prefix">
              {prefix}
            </span>
          ) : null}
          {wrap ? (
            // Wrapped text is read in order after its name; only the button takes focus.
            <>
              <span className="lg-visually-hidden" id={labelId}>
                {label}
              </span>
              <code ref={textRef} className="lg-copy-field-value">
                {value}
              </code>
            </>
          ) : (
            // Firefox ends no field's text in an ellipsis, so the line is drawn over the field
            // until the field takes focus and shows its own text to select.
            <>
              <label className="lg-visually-hidden" htmlFor={inputId} id={labelId}>
                {label}
              </label>
              <span className="lg-copy-field-value lg-copy-field-line">
                <input
                  ref={inputRef}
                  autoComplete="off"
                  className="lg-copy-field-input"
                  id={inputId}
                  readOnly
                  spellCheck={false}
                  type="text"
                  value={value}
                />
                <span aria-hidden className="lg-copy-field-text">
                  {value}
                </span>
              </span>
            </>
          )}
          {layout === 'inset' ? action : null}
        </div>
        {layout === 'split' ? action : null}
      </div>
    );
  },
);

GlassCopyField.displayName = 'GlassCopyField';
