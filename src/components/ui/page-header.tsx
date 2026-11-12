import * as React from "react";
import clsx from "clsx";

interface PageHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export const PageHeader = React.forwardRef<HTMLDivElement, PageHeaderProps>(
  ({ className, title, description, action, ...props }, ref) => {
    return (
      <div
        className={clsx(
          "flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4",
          className,
        )}
        ref={ref}
        {...props}
      >
        <div className="flex flex-col gap-1">
          {title && (
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
          )}
          {description && (
            <p className="text-sm text-muted">{description}</p>
          )}
        </div>
        {action && <div className="ml-auto flex items-center gap-2">{action}</div>}
      </div>
    );
  }
);
PageHeader.displayName = "PageHeader";