import * as React from "react";
import clsx from "clsx";

export const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    return (
      <div
        className={clsx("rounded-xl border border-border bg-surface text-foreground", className)}
        ref={ref}
        {...props}
      />
    );
  }
);
Card.displayName = "Card";

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    return (
      <div className={clsx("flex flex-col space-y-1.5 p-6", className)} ref={ref} {...props} />
    );
  }
);
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => {
    return (
      <h3 className={clsx("text-2xl font-semibold leading-none tracking-tight", className)} ref={ref} {...props} />
    );
  }
);
CardTitle.displayName = "CardTitle";

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    return (
      <div className={clsx("mt-2 flex-1 gap-2 rounded-md border border-border p-6", className)} ref={ref} {...props} />
    );
  }
);
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    return (
      <div className={clsx("mt-2 flex items-center rounded-bottom border-t border-border px-6 py-3", className)} ref={ref} {...props} />
    );
  }
);
CardFooter.displayName = "CardFooter";