import * as React from "react";
import clsx from "clsx";

export const Table = React.forwardRef<
  HTMLTableElement,
  React.TableHTMLAttributes<HTMLTableElement>
>(({ className, ...props }, ref) => (
  <table
    className={clsx("w-full text-left text-sm", className)}
    ref={ref}
    {...props}
  />
));
Table.displayName = "Table";

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead className={clsx("bg-surface/50", className)} ref={ref} {...props} />
));
TableHeader.displayName = "TableHeader";

export const TableHeaderCell = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    className={clsx(
      "px-4 py-3 text-xs font-medium text-muted",
      className,
    )}
    ref={ref}
    {...props}
  />
));
TableHeaderCell.displayName = "TableHeaderCell";

export const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody className={clsx("divide-y divide-border", className)} ref={ref} {...props} />
));
TableBody.displayName = "TableBody";

export const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr className={clsx("border-b border-border", className)} ref={ref} {...props} />
));
TableRow.displayName = "TableRow";

export const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td className={clsx("px-4 py-3 text-sm", className)} ref={ref} {...props} />
));
TableCell.displayName = "TableCell";

export const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption className={clsx("mt-4 text-sm text-muted", className)} ref={ref} {...props} />
));
TableCaption.displayName = "TableCaption";
