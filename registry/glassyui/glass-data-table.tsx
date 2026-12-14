'use client';

import clsx from 'clsx';
import { forwardRef, useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  MouseEvent,
  ReactElement,
  ReactNode,
  Ref,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';
import { GlassCheckbox } from './glass-checkbox';
import { useAnnounce } from './lib/announcer';
import { GlassPagination } from './glass-pagination';
import { GlassPanel } from './glass-panel';
import './styles/data-table.css';

/** Container widths: sm is 40rem, md 48rem and lg 64rem. */
export type GlassTableBreakpoint = 'sm' | 'md' | 'lg';

export type GlassTableAlign = 'start' | 'center' | 'end';

/**
 * Where a cell goes when rows stack into cards: 'leading' and 'trailing' flank the 'title'
 * on the first line, and each 'field' is a labelled line below.
 */
export type GlassTableStackAs = 'leading' | 'title' | 'trailing' | 'field';

export type GlassTableProps = TableHTMLAttributes<HTMLTableElement> & {
  /** Below this container width the rows become stacked cards. Defaults to 'md'; false keeps the table. */
  stackBelow?: GlassTableBreakpoint | false;
};

/**
 * A real table with explicit table roles, so it keeps its semantics when it stacks into cards.
 * It scrolls sideways when its columns are wider than the space it has.
 */
export const GlassTable = forwardRef<HTMLTableElement, GlassTableProps>(
  ({ className, stackBelow = 'md', ...props }, forwardedRef) => {
    const scrollerRef = useRef<HTMLDivElement>(null);

    // The scroller joins the tab order only while it scrolls, so a keyboard can reach
    // columns that do not fit.
    useLayoutEffect(() => {
      const scroller = scrollerRef.current;

      if (!scroller) return;

      const update = () => {
        if (scroller.scrollWidth > scroller.clientWidth + 1) {
          scroller.tabIndex = 0;
        } else {
          scroller.removeAttribute('tabindex');
        }
      };

      update();

      const observer = new ResizeObserver(update);

      observer.observe(scroller);

      if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);

      return () => observer.disconnect();
    }, []);

    return (
      <div
        ref={scrollerRef}
        className="lg-table-scroller"
        data-stack-below={stackBelow === false ? undefined : stackBelow}
      >
        <table {...props} ref={forwardedRef} className={clsx('lg-table', className)} role="table" />
      </div>
    );
  },
);

GlassTable.displayName = 'GlassTable';

export const GlassTableHeader = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, forwardedRef) => (
  <thead
    {...props}
    ref={forwardedRef}
    className={clsx('lg-table-header', className)}
    role="rowgroup"
  />
));

GlassTableHeader.displayName = 'GlassTableHeader';

export const GlassTableBody = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, forwardedRef) => (
  <tbody
    {...props}
    ref={forwardedRef}
    className={clsx('lg-table-body', className)}
    role="rowgroup"
  />
));

GlassTableBody.displayName = 'GlassTableBody';

export type GlassTableRowProps = HTMLAttributes<HTMLTableRowElement> & {
  /** Tints the row as chosen. Pair it with a checked checkbox in the row. */
  selected?: boolean;
};

export const GlassTableRow = forwardRef<HTMLTableRowElement, GlassTableRowProps>(
  ({ className, selected = false, ...props }, forwardedRef) => (
    <tr
      {...props}
      ref={forwardedRef}
      className={clsx('lg-table-row', className)}
      data-selected={selected ? '' : undefined}
      role="row"
    />
  ),
);

GlassTableRow.displayName = 'GlassTableRow';

export type GlassTableCellProps = Omit<
  ThHTMLAttributes<HTMLTableCellElement> & TdHTMLAttributes<HTMLTableCellElement>,
  'align'
> & {
  /** A column header (`th` with `scope="col"`) instead of a data cell. */
  header?: boolean;
  align?: GlassTableAlign;
  /** Monospaced, tabular figures for ids, numbers and times. */
  mono?: boolean;
  /** Hides the cell while the table is narrower than this. */
  hideBelow?: GlassTableBreakpoint;
  /** The label beside the value when rows stack into cards. */
  label?: string;
  stackAs?: GlassTableStackAs;
};

export const GlassTableCell = forwardRef<HTMLTableCellElement, GlassTableCellProps>(
  (
    {
      align = 'start',
      className,
      header = false,
      hideBelow,
      label,
      mono = false,
      stackAs = 'field',
      ...props
    },
    forwardedRef,
  ) => {
    const shared = {
      className: clsx('lg-table-cell', className),
      'data-align': align,
      'data-hide-below': hideBelow,
      'data-label': label,
      'data-mono': mono ? '' : undefined,
      'data-stack': stackAs,
    };

    return header ? (
      <th scope="col" {...props} {...shared} ref={forwardedRef} role="columnheader" />
    ) : (
      <td {...props} {...shared} ref={forwardedRef} role="cell" />
    );
  },
);

GlassTableCell.displayName = 'GlassTableCell';

export type GlassTableActionProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Spins the icon and ignores presses while the action runs. */
  busy?: boolean;
  icon?: ReactNode;
};

/** A compact row action, such as Replay or Retry, whose icon spins while it is busy. */
export const GlassTableAction = forwardRef<HTMLButtonElement, GlassTableActionProps>(
  (
    { busy = false, children, className, icon, onClick, type = 'button', ...props },
    forwardedRef,
  ) => {
    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      if (busy) {
        event.preventDefault();

        return;
      }

      onClick?.(event);
    };

    return (
      <button
        {...props}
        ref={forwardedRef}
        aria-busy={busy || undefined}
        aria-disabled={busy || props['aria-disabled'] || undefined}
        className={clsx('lg-table-action', className)}
        onClick={handleClick}
        type={type}
      >
        {icon ? (
          <span aria-hidden className="lg-table-action-icon">
            {icon}
          </span>
        ) : null}
        {children}
      </button>
    );
  },
);

GlassTableAction.displayName = 'GlassTableAction';

export type GlassDataTableSortDirection = 'ascending' | 'descending';

export type GlassDataTableSort = { key: string; direction: GlassDataTableSortDirection };

/** A value a column sorts by. Numbers and dates sort by value; text sorts in the reader's locale. */
export type GlassDataTableSortValue = string | number | Date | null | undefined;

export type GlassDataTableColumn<Row> = {
  /** Unique among the columns; a sort names its column by this key. */
  key: string;
  header: ReactNode;
  render: (row: Row) => ReactNode;
  /** Names the column beside each value when rows stack. Defaults to the header's text. */
  label?: string;
  align?: GlassTableAlign;
  mono?: boolean;
  hideBelow?: GlassTableBreakpoint;
  /** Makes the column sortable by this value. */
  sortValue?: (row: Row) => GlassDataTableSortValue;
  /** Where the cell goes when rows stack. The first column defaults to 'title', the rest to 'field'. */
  stackAs?: Exclude<GlassTableStackAs, 'leading' | 'trailing'>;
  /** A CSS width for the column, such as '8rem' or '20%'. */
  width?: string;
  /** Added to the column's header cell and every cell in it. */
  className?: string;
};

export type GlassDataTableSelection<Row> = {
  keys: readonly string[];
  rows: readonly Row[];
  clear: () => void;
};

export type GlassDataTableProps<Row> = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  columns: readonly GlassDataTableColumn<Row>[];
  rows: readonly Row[];
  /** A stable, unique key for each row. */
  rowKey: (row: Row) => string;
  /** Names the table. Hidden unless `showCaption` is set. */
  caption: ReactNode;
  showCaption?: boolean;
  /** Filters, search and other controls above the table. */
  toolbar?: ReactNode;
  /** Controls at the end of the toolbar that act on the chosen rows, such as a bulk action. */
  selectionActions?: (selection: GlassDataTableSelection<Row>) => ReactNode;
  /** An action at the end of each row. */
  rowAction?: (row: Row) => ReactNode;
  /** Attributes for a row's element, such as a className or data attributes. */
  rowProps?: (row: Row) => HTMLAttributes<HTMLTableRowElement>;
  /** Names the action column for assistive technology. Defaults to 'Actions'. */
  actionLabel?: string;
  /** Shown in place of the rows when there are none. */
  empty?: ReactNode;
  /** Text at the start of the footer, such as a count or a note. */
  footer?: ReactNode;
  stackBelow?: GlassTableBreakpoint | false;

  sort?: GlassDataTableSort | null;
  defaultSort?: GlassDataTableSort | null;
  onSortChange?: (sort: GlassDataTableSort | null) => void;

  /** Adds a checkbox to each row and one in the header for the rows on the page. */
  selectable?: boolean;
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onSelectedChange?: (keys: string[]) => void;
  /** Names a row's checkbox, as "Select <label>". Defaults to the row's position. */
  rowLabel?: (row: Row) => string;

  /** Rows per page. Leave it out to show every row. */
  pageSize?: number;
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;

  /** Chromium edge lens on the pane. On by default. */
  lens?: boolean;
};

/** State a parent may own. Without a value the component keeps its own, starting at the default. */
function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void) {
  const [own, setOwn] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : own;

  const set = useCallback(
    (next: T) => {
      if (!controlled) setOwn(next);

      onChange?.(next);
    },
    [controlled, onChange],
  );

  return [current, set] as const;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Orders two sort values; empty values go last whichever way the column sorts. */
function compareValues(a: GlassDataTableSortValue, b: GlassDataTableSortValue) {
  const aNumber = a === '' || a == null ? Number.NaN : Number(a);
  const bNumber = b === '' || b == null ? Number.NaN : Number(b);

  if (!Number.isNaN(aNumber) && !Number.isNaN(bNumber)) return aNumber - bNumber;

  return collator.compare(String(a), String(b));
}

function isEmpty(value: GlassDataTableSortValue) {
  return value == null || value === '';
}

function columnLabel<Row>(column: GlassDataTableColumn<Row>) {
  if (column.label !== undefined) return column.label;

  return column.header instanceof Object || column.header == null
    ? undefined
    : String(column.header);
}

function SortGlyph({ direction }: { direction: GlassDataTableSortDirection | undefined }) {
  return (
    <svg aria-hidden className="lg-table-sort-glyph" data-direction={direction} viewBox="0 0 12 16">
      <path className="lg-table-sort-up" d="M3 6.25 6 3.25l3 3" />
      <path className="lg-table-sort-down" d="M3 9.75 6 12.75l3-3" />
    </svg>
  );
}

function DataTableRoot<Row>(
  {
    actionLabel = 'Actions',
    caption,
    className,
    columns,
    defaultPage = 1,
    defaultSelected = [],
    defaultSort = null,
    empty = 'No rows to show.',
    footer,
    lens = true,
    onPageChange,
    onSelectedChange,
    onSortChange,
    page: pageProp,
    pageSize,
    rowAction,
    rowKey,
    rowProps,
    rowLabel,
    rows,
    selectable = false,
    selected: selectedProp,
    selectionActions,
    showCaption = false,
    sort: sortProp,
    stackBelow = 'md',
    toolbar,
    ...props
  }: GlassDataTableProps<Row>,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const announce = useAnnounce();
  const captionId = useId();
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const knownRef = useRef<ReadonlySet<string> | null>(null);
  const [sort, setSort] = useControllable(sortProp, defaultSort, onSortChange);
  const [page, setPage] = useControllable(pageProp, defaultPage, onPageChange);

  const emitSelected = useCallback(
    (keys: readonly string[]) => onSelectedChange?.([...keys]),
    [onSelectedChange],
  );

  const [selected, setSelected] = useControllable(selectedProp, defaultSelected, emitSelected);

  const sortColumn = sort ? columns.find((column) => column.key === sort.key) : undefined;

  const sorted = useMemo(() => {
    const sortValue = sortColumn?.sortValue;

    if (!sort || !sortValue) return rows;

    const order = sort.direction === 'ascending' ? 1 : -1;

    return rows
      .map((row, index) => ({ index, row, value: sortValue(row) }))
      .sort((a, b) => {
        const aEmpty = isEmpty(a.value);
        const bEmpty = isEmpty(b.value);

        if (aEmpty || bEmpty) return aEmpty === bEmpty ? a.index - b.index : aEmpty ? 1 : -1;

        return compareValues(a.value, b.value) * order || a.index - b.index;
      })
      .map((entry) => entry.row);
  }, [rows, sort, sortColumn]);

  const paged = pageSize !== undefined && pageSize > 0;
  const pageCount = paged ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1;
  const currentPage = Math.min(Math.max(1, page), pageCount);

  const visible = useMemo(
    () => (paged ? sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize) : sorted),
    [currentPage, paged, pageSize, sorted],
  );

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const visibleKeys = visible.map(rowKey);
  const chosenOnPage = visibleKeys.filter((key) => selectedSet.has(key)).length;

  const pageCheck =
    visibleKeys.length > 0 && chosenOnPage === visibleKeys.length
      ? true
      : chosenOnPage > 0
        ? 'indeterminate'
        : false;

  const clearSelection = useCallback(() => setSelected([]), [setSelected]);

  const toggleRow = (key: string, checked: boolean) => {
    setSelected(checked ? [...selected, key] : selected.filter((each) => each !== key));
  };

  const togglePage = (checked: boolean) => {
    const others = selected.filter((key) => !visibleKeys.includes(key));

    setSelected(checked ? [...others, ...visibleKeys] : others);
  };

  const changeSort = (column: GlassDataTableColumn<Row>) => {
    const direction: GlassDataTableSortDirection =
      sort?.key === column.key && sort.direction === 'ascending' ? 'descending' : 'ascending';

    setSort({ key: column.key, direction });

    if (currentPage !== 1) setPage(1);

    const label = columnLabel(column);

    if (label) announce(`Sorted by ${label}, ${direction}`);
  };

  // Rows that join the data after the first render flash once. Every key seen is remembered,
  // so a row that comes back when a filter clears is not new.
  useLayoutEffect(() => {
    const body = bodyRef.current;
    const known = knownRef.current;

    knownRef.current = new Set([...(known ?? []), ...rows.map(rowKey)]);

    if (!body || !known) return;

    visible.forEach((row, index) => {
      const element = body.rows.item(index);

      if (known.has(rowKey(row)) || !element) return;

      element.setAttribute('data-new', '');

      const settle = (event: AnimationEvent) => {
        if (event.target !== element) return;

        element.removeAttribute('data-new');
        element.removeEventListener('animationend', settle);
      };

      element.addEventListener('animationend', settle);
    });
  }, [rowKey, rows, visible]);

  const firstTitle = columns.findIndex((column) => column.stackAs === 'title');
  const titleIndex = firstTitle === -1 ? 0 : firstTitle;
  const columnCount = columns.length + (selectable ? 1 : 0) + (rowAction ? 1 : 0);

  const selectedRows = useMemo(
    () => rows.filter((row) => selectedSet.has(rowKey(row))),
    [rowKey, rows, selectedSet],
  );

  return (
    <GlassPanel
      {...props}
      ref={forwardedRef}
      className={clsx('lg-data-table', className)}
      lens={lens}
      variant="panel"
    >
      {toolbar || selectionActions ? (
        <div className="lg-data-table-toolbar">
          {toolbar}
          {selectionActions ? (
            <div className="lg-data-table-selection-actions">
              {selectionActions({ keys: selected, rows: selectedRows, clear: clearSelection })}
            </div>
          ) : null}
        </div>
      ) : null}
      <GlassTable stackBelow={stackBelow}>
        <caption id={captionId} className={showCaption ? 'lg-table-caption' : 'lg-visually-hidden'}>
          {caption}
        </caption>
        {columns.some((column) => column.width) ? (
          <colgroup>
            {selectable ? <col className="lg-table-select-column" /> : null}
            {columns.map((column) => (
              <col key={column.key} style={column.width ? { width: column.width } : undefined} />
            ))}
            {rowAction ? <col /> : null}
          </colgroup>
        ) : null}
        <GlassTableHeader>
          <GlassTableRow>
            {selectable ? (
              <GlassTableCell header className="lg-table-select" stackAs="leading">
                <GlassCheckbox
                  aria-label="Select all rows on this page"
                  checked={pageCheck}
                  disabled={visibleKeys.length === 0}
                  onCheckedChange={(checked) => togglePage(checked === true)}
                  size="sm"
                />
              </GlassTableCell>
            ) : null}
            {columns.map((column, index) => {
              const direction = sort?.key === column.key ? sort.direction : undefined;

              return (
                <GlassTableCell
                  key={column.key}
                  align={column.align}
                  aria-sort={direction}
                  className={column.className}
                  data-sortable={column.sortValue ? '' : undefined}
                  header
                  hideBelow={column.hideBelow}
                  stackAs={column.stackAs ?? (index === titleIndex ? 'title' : 'field')}
                >
                  {column.sortValue ? (
                    <button
                      className="lg-table-sort"
                      data-active={direction ? '' : undefined}
                      onClick={() => changeSort(column)}
                      type="button"
                    >
                      {column.header}
                      <SortGlyph direction={direction} />
                    </button>
                  ) : (
                    column.header
                  )}
                </GlassTableCell>
              );
            })}
            {rowAction ? (
              <GlassTableCell header align="end" stackAs="trailing">
                <span className="lg-visually-hidden">{actionLabel}</span>
              </GlassTableCell>
            ) : null}
          </GlassTableRow>
        </GlassTableHeader>
        <GlassTableBody ref={bodyRef}>
          {visible.length === 0 ? (
            <GlassTableRow className="lg-table-empty-row">
              <GlassTableCell className="lg-table-empty" colSpan={columnCount}>
                {empty}
              </GlassTableCell>
            </GlassTableRow>
          ) : (
            visible.map((row, rowIndex) => {
              const key = visibleKeys[rowIndex];
              const checked = selectedSet.has(key);
              const position = (currentPage - 1) * (pageSize ?? 0) + rowIndex + 1;

              return (
                <GlassTableRow key={key} {...rowProps?.(row)} selected={selectable && checked}>
                  {selectable ? (
                    <GlassTableCell className="lg-table-select" stackAs="leading">
                      <GlassCheckbox
                        aria-label={`Select ${rowLabel ? rowLabel(row) : `row ${position}`}`}
                        checked={checked}
                        onCheckedChange={(next) => toggleRow(key, next === true)}
                        size="sm"
                      />
                    </GlassTableCell>
                  ) : null}
                  {columns.map((column, index) => (
                    <GlassTableCell
                      key={column.key}
                      align={column.align}
                      className={column.className}
                      hideBelow={column.hideBelow}
                      label={columnLabel(column)}
                      mono={column.mono}
                      stackAs={column.stackAs ?? (index === titleIndex ? 'title' : 'field')}
                    >
                      {column.render(row)}
                    </GlassTableCell>
                  ))}
                  {rowAction ? (
                    <GlassTableCell align="end" className="lg-table-row-action" stackAs="trailing">
                      {rowAction(row)}
                    </GlassTableCell>
                  ) : null}
                </GlassTableRow>
              );
            })
          )}
        </GlassTableBody>
      </GlassTable>
      {footer || pageCount > 1 ? (
        <div className="lg-data-table-footer">
          <div className="lg-data-table-footer-text">{footer}</div>
          {pageCount > 1 ? (
            <GlassPagination
              aria-labelledby={captionId}
              onPageChange={setPage}
              page={currentPage}
              pageCount={pageCount}
            />
          ) : null}
        </div>
      ) : null}
    </GlassPanel>
  );
}

/**
 * A glass pane holding a sortable, selectable, paginated table, with a toolbar above it and a
 * footer below. Rows become stacked cards on narrow screens. It sorts and pages the rows you
 * pass; filter them before passing them in.
 */
// SAFETY: forwardRef drops the Row type parameter; this restores the generic signature it wraps.
export const GlassDataTable = forwardRef(DataTableRoot) as (<Row>(
  props: GlassDataTableProps<Row> & { ref?: Ref<HTMLDivElement> },
) => ReactElement) & { displayName?: string };

GlassDataTable.displayName = 'GlassDataTable';
