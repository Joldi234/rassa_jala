import * as React from "react";
import clsx from "clsx";

interface SeparatorProps extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: "horizontal" | "vertical";
  className?: string;
  decorative?: boolean;
}

export const Separator = React.forwardRef<HTMLHRElement, SeparatorProps>(
  ({ className, orientation = "horizontal", decorative = false }, ref) => {
    return (
      <hr
        className={clsx(
          "shrink-0 border-border bg-border",
          orientation === "horizontal" ? "h-[1px] w-full" : "w-[1px] h-full",
          className,
        )}
        ref={ref}
        aria-orientation={orientation}
        aria-disabled={decorative ? true : undefined}
      />
    );
  }
);
Separator.displayName = "Separator";