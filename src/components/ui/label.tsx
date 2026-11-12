import * as React from "react";
import clsx from "clsx";

export const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => {
    return (
      <label
        className={clsx(
          "text-sm font-medium leading-none peer-disabled:cursor-not-allowed disabled:cursor-not-allowed disabled:opacity-70",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Label.displayName = "Label";