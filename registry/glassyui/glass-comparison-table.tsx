'use client';

import './styles/liquid.css';

import clsx from 'clsx';
import { forwardRef, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { GlassButton } from './glass-button';
import { useInView } from './lib/use-in-view';
import { GlassPanel } from './glass-panel';
import { GlassSegmentedControl, GlassSegmentedControlItem } from './glass-segmented-control';
import './styles/comparison-table.css';

export type GlassComparisonColumn = {
  id: string;
  label: ReactNode;
  sub?: ReactNode;
  /** Extra header content, such as a price. */
  head?: ReactNode;
  /** Footer content, such as a call to action. */
  foot?: ReactNode;
};

export type GlassComparisonGroup = {
  label?: ReactNode;
  rows: { label: ReactNode; values: Record<string, ReactNode | boolean> }[];
};

export type GlassComparisonTableProps = HTMLAttributes<HTMLTableElement> & {
  caption: string;
  columns: GlassComparisonColumn[];
  groups: GlassComparisonGroup[];
  /** The column under the glass pane. Named as on GlassPricingTable. */
  featured?: string;
  /** A tag or stamp on the featured column. */
  featuredLabel?: ReactNode;
  /** Groups shown before the "Show all rows" button. */
  initialGroups?: number;
  /** Below 760 px: one column with a picker, or a scrolling table. */
  mobile?: 'picker' | 'scroll';
  stickyTop?: number;
  /** Spoken text for true and false cells. */
  booleanLabels?: [included: string, excluded: string];
  /** The header over the row labels. Defaults to a hidden "Feature". */
  cornerLabel?: ReactNode;
  /** Names the mobile picker. Defaults to "Plan to compare". */
  pickerLabel?: string;
  /** Defaults to "Show all N rows". */
  showAllLabel?: ReactNode;
  /** Defaults to "Show fewer rows". */
  showFewerLabel?: ReactNode;
};

const BOOLEAN_LABELS: [included: string, excluded: string] = ['Included', 'Not included'];

function isFlag(value: ReactNode | boolean): value is boolean {
  return value === true || value === false;
}

function Cell({ labels, value }: { labels: [string, string]; value: ReactNode | boolean }) {
  if (!isFlag(value)) return value;

  return value ? (
    <>
      <svg aria-hidden="true" className="lg-compare-tick" fill="none" viewBox="0 0 16 16">
        <path
          d="M3.5 8.5 6.5 11.5 12.5 4.5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
        />
      </svg>
      <span className="lg-visually-hidden">{labels[0]}</span>
    </>
  ) : (
    <>
      <span aria-hidden="true" className="lg-compare-dash">
        —
      </span>
      <span className="lg-visually-hidden">{labels[1]}</span>
    </>
  );
}

/**
 * A plans-by-features table with grouped rows, a glass pane under the featured column, groups
 * that fold behind a button, and one plan at a time on phones.
 */
export const GlassComparisonTable = forwardRef<HTMLTableElement, GlassComparisonTableProps>(
  (
    {
      booleanLabels = BOOLEAN_LABELS,
      caption,
      className,
      columns,
      cornerLabel,
      featured,
      featuredLabel,
      groups,
      id,
      initialGroups,
      mobile = 'picker',
      pickerLabel = 'Plan to compare',
      showAllLabel,
      showFewerLabel = 'Show fewer rows',
      stickyTop,
      ...props
    },
    forwardedRef,
  ) => {
    const generatedId = useId();
    const tableId = id ?? `lg-compare-${generatedId}`;
    const featuredIndex = columns.findIndex((column) => column.id === featured);
    const [picked, setPicked] = useState<string | undefined>(undefined);

    const shown =
      columns.find((column) => column.id === picked)?.id ??
      (featuredIndex >= 0 ? featured : columns[0]?.id);

    const [expanded, setExpanded] = useState(false);
    const moreRef = useRef<HTMLDivElement>(null);
    // The top of the button's row when it was pressed to fold the rows away.
    const foldedFrom = useRef<number | null>(null);
    const folds = initialGroups !== undefined && initialGroups < groups.length;
    const rowCount = groups.reduce((total, group) => total + group.rows.length, 0);
    const hasFoot = columns.some((column) => column.foot !== undefined && column.foot !== null);
    const tagged = featuredLabel !== undefined && featuredLabel !== null && featuredIndex >= 0;
    const sticky = stickyTop !== undefined;

    // The edge of the frame passes under the sticky header once the header sticks.
    const {
      ref: edgeRef,
      arrived: edgeSeen,
      inView: edgeShown,
    } = useInView<HTMLSpanElement>({ rootMargin: `-${stickyTop ?? 0}px 0px 0px 0px` });

    const stuck = sticky && edgeSeen && !edgeShown;

    // Folding the rows away pulls the button up past the top of the window, so the page follows
    // it and the button stays where it was pressed.
    useLayoutEffect(() => {
      const top = foldedFrom.current;
      const more = moreRef.current;

      foldedFrom.current = null;

      if (top === null || !more) return;

      window.scrollBy({ top: more.getBoundingClientRect().top - top, behavior: 'instant' });
    }, [expanded]);

    const cellProps = (columnId: string) => ({
      'data-col': columnId,
      'data-featured': columnId === featured ? 'true' : undefined,
      'data-shown': columnId === shown ? 'true' : undefined,
    });

    return (
      <div
        className="lg-compare"
        data-mobile={mobile}
        data-showing-featured={shown === featured ? 'true' : 'false'}
        data-sticky={sticky ? 'true' : undefined}
        data-stuck={stuck ? 'true' : undefined}
        style={
          // SAFETY: CSSProperties has no custom-property index; these add number and string properties.
          {
            '--lg-compare-count': columns.length,
            '--lg-compare-index': Math.max(featuredIndex, 0),
            ...(sticky ? { '--lg-compare-sticky-top': `${stickyTop}px` } : null),
          } as CSSProperties
        }
      >
        {mobile === 'picker' && columns.length > 1 ? (
          <div className="lg-compare-picker">
            <GlassSegmentedControl aria-label={pickerLabel} value={shown} onValueChange={setPicked}>
              {columns.map((column) => (
                <GlassSegmentedControlItem key={column.id} value={column.id}>
                  {column.label}
                </GlassSegmentedControlItem>
              ))}
            </GlassSegmentedControl>
          </div>
        ) : null}
        <div className="lg-compare-frame">
          <div className="lg-compare-track" data-tagged={tagged ? 'true' : undefined}>
            {sticky ? <span ref={edgeRef} aria-hidden="true" className="lg-compare-edge" /> : null}
            {featuredIndex >= 0 ? (
              // The marker carries the pane and its tag between columns by transform.
              <div aria-hidden="true" className="lg-compare-marker">
                <GlassPanel className="lg-compare-pane" elevation="raised" lens />
                {tagged ? <div className="lg-compare-tag">{featuredLabel}</div> : null}
              </div>
            ) : null}
            <table
              {...props}
              ref={forwardedRef}
              id={tableId}
              className={clsx('lg-compare-table', className)}
              data-expanded={expanded ? 'true' : 'false'}
            >
              <caption className="lg-visually-hidden">{caption}</caption>
              <colgroup>
                <col className="lg-compare-label-col" />
              </colgroup>
              <thead>
                <tr>
                  <th className="lg-compare-corner" scope="col">
                    {cornerLabel ?? <span className="lg-visually-hidden">Feature</span>}
                  </th>
                  {columns.map((column) => (
                    <th key={column.id} scope="col" {...cellProps(column.id)}>
                      <span className="lg-compare-column-label">{column.label}</span>
                      {column.id === featured && tagged ? (
                        <span className="lg-visually-hidden">{featuredLabel}</span>
                      ) : null}
                      {column.sub ? <span className="lg-compare-sub">{column.sub}</span> : null}
                      {column.head ? <div className="lg-compare-head">{column.head}</div> : null}
                    </th>
                  ))}
                </tr>
              </thead>
              {groups.map((group, groupIndex) => {
                const extra = folds && groupIndex >= (initialGroups ?? 0);

                return (
                  <tbody
                    key={groupIndex}
                    data-extra={extra ? 'true' : undefined}
                    hidden={extra && !expanded}
                  >
                    {group.label ? (
                      // One cell per column rather than a span, so hiding columns on phones
                      // leaves no empty columns behind.
                      <tr className="lg-compare-group">
                        <th scope="rowgroup">{group.label}</th>
                        {columns.map((column) => (
                          <td key={column.id} {...cellProps(column.id)} />
                        ))}
                      </tr>
                    ) : null}
                    {group.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        <th scope="row">{row.label}</th>
                        {columns.map((column) => (
                          <td key={column.id} {...cellProps(column.id)}>
                            <Cell labels={booleanLabels} value={row.values[column.id]} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                );
              })}
              {hasFoot ? (
                <tfoot>
                  <tr>
                    <td />
                    {columns.map((column) => (
                      <td key={column.id} {...cellProps(column.id)}>
                        {column.foot}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        </div>
        {folds ? (
          <div ref={moreRef} className="lg-compare-more">
            <GlassButton
              aria-controls={tableId}
              aria-expanded={expanded}
              onClick={() => {
                if (expanded) {
                  foldedFrom.current = moreRef.current?.getBoundingClientRect().top ?? null;
                }

                setExpanded(!expanded);
              }}
            >
              {expanded ? showFewerLabel : (showAllLabel ?? `Show all ${rowCount} rows`)}
              <svg
                aria-hidden="true"
                className="lg-compare-chevron"
                fill="none"
                viewBox="0 0 16 16"
              >
                <path
                  d="M4 6.5 8 10.5 12 6.5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                />
              </svg>
            </GlassButton>
          </div>
        ) : null}
      </div>
    );
  },
);

GlassComparisonTable.displayName = 'GlassComparisonTable';
