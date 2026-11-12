import * as React from "react";
import clsx from "clsx";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        className={clsx("animate-pulse rounded-md bg-base-300", className)}
        ref={ref}
        {...props}
      />
    );
  }
);
Skeleton.displayName = "Skeleton";