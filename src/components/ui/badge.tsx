import * as React from "react";
import clsx from "clsx";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "success" | "warning";
  size?: "default" | "sm";
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <span
        className={clsx(
          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
          variant === "default"
            ? "bg-primary text-primary-foreground"
            : variant === "secondary"
              ? "bg-secondary text-secondary-foreground"
              : variant === "destructive"
                ? "bg-destructive text-destructive-foreground"
                : variant === "outline"
                  ? "border-input text-foreground"
                  : variant === "success"
                    ? "bg-green-100 text-green-700"
                    : "bg-orange-100 text-orange-700",
            size === "sm" ? "text-xs" : "text-xs",
            className,
          )}
        ref={ref}
        {...props}
      />
    );
  }
);
Badge.displayName = "Badge";