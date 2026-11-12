import * as React from "react";
import clsx from "clsx";

interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ className, title, description, icon, action, ...props }, ref) => {
    return (
      <div
        className={clsx(
          "flex flex-col items-center justify-center p-8 text-center",
          className,
        )}
        ref={ref}
        {...props}
      >
        {icon && (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
            {icon}
          </div>
        )}
        {title && (
          <h3 className="text-lg font-medium text-foreground">{title}</h3>
        )}
        {description && (
          <p className="mt-2 text-sm text-muted">{description}</p>
        )}
        {action && <div className="mt-4">{action}</div>}
      </div>
    );
  }
);
EmptyState.displayName = "EmptyState";