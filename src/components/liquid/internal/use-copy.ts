'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** The keys that copy a selection on this device: `keys` to draw, `label` to read or announce. */
export type CopyShortcut = {
  keys: readonly [string, string];
  label: string;
};

export type CopyState =
  | { status: 'idle' }
  | { status: 'copied' }
  | { status: 'failed'; shortcut: CopyShortcut };

export type UseCopyOptions = {
  /** Milliseconds before a copied or failed state returns to idle. Defaults to 2000. */
  resetAfter?: number;
};

export type UseCopyResult = {
  state: CopyState;
  /**
   * Writes `text` to the clipboard and resolves whether it did. When the browser refuses, it
   * selects `selectOnFailure` so the text can be copied by hand, and `state` names the keys.
   */
  copy: (text: string, selectOnFailure?: Element | null) => Promise<boolean>;
};

const APPLE_SHORTCUT: CopyShortcut = { keys: ['⌘', 'C'], label: 'Command-C' };

const OTHER_SHORTCUT: CopyShortcut = { keys: ['Ctrl', 'C'], label: 'Ctrl+C' };

const IDLE: CopyState = { status: 'idle' };

// iPadOS reports itself as a Mac, which still has the Command key.
const readCopyShortcut = () =>
  /Mac|iPhone|iPad|iPod/.test(navigator.userAgent) ? APPLE_SHORTCUT : OTHER_SHORTCUT;

function selectForCopy(target: Element) {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    // A field's own selection is copied only while it has focus.
    target.focus({ preventScroll: true });
    target.select();

    return;
  }

  window.getSelection()?.selectAllChildren(target);
}

/** Copies text to the clipboard, and when the browser refuses, selects it and says which keys copy it. */
export function useCopy({ resetAfter = 2000 }: UseCopyOptions = {}): UseCopyResult {
  const [state, setState] = useState<CopyState>(IDLE);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(
    async (text: string, selectOnFailure?: Element | null) => {
      let next: CopyState;

      try {
        await navigator.clipboard.writeText(text);
        next = { status: 'copied' };
      } catch {
        if (selectOnFailure) {
          selectForCopy(selectOnFailure);
        }

        next = { status: 'failed', shortcut: readCopyShortcut() };
      }

      setState(next);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setState(IDLE), resetAfter);

      return next.status === 'copied';
    },
    [resetAfter],
  );

  return { state, copy };
}
