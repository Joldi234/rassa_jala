import * as React from "react";
import clsx from "clsx";

export const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => {
    return (
      <div className={clsx("w-full text-sm text-left", className)} ref={ref} {...props}>
        <table />
      </div>
    );
  }
);
Table.displayName = "Table";

export const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => {
    return (
      <thead className={clsx("bg-surface/50", className)} ref={ref} {...props} />
    );
  }
);
TableHeader.displayName = "TableHeader";

export const TableHeaderCell = React.forwardRef<HTMLTableCellElement, React.HTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => {
    return (
      <th className={clsx("px-4 py-3 text-left text-xs font-medium text-muted", className)} ref={ref} {...props} />
    );
  }
);
TableHeaderCell.displayName = "TableHeaderCell";

export const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => {
    return (
      <tbody className={clsx("divide-y", className)} ref={ref} {...props} />
    );
  }
);
TableBody.displayName = "TableBody";

export const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => {
    return (
      <tr className={clsx("border-b", className)} ref={ref} {...props} />
    );
  }
);
TableRow.displayName = "TableRow";

export const TableCell = React.forwardRef<HTMLTableCellElement, React.HTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => {
    return (
      <td className={clsx("px-4 py-3 text-sm", className)} ref={ref} {...props} />
    );
  }
);
TableCell.displayName = "TableCell";

export const TableCaption = React.forwardRef<HTMLTableCaptionElement, React.HTMLAttributes<HTMLTableCaptionElement>>(
  ({ className, ...props }, ref) => {
    return (
      <caption className={clsx("mt-4 text-sm text-muted", className)} ref={ref} {...props} />
    );
  }
);
TableCaption.displayName = "TableCaption";