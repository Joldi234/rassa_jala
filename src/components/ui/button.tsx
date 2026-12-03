import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import clsx from "clsx";

type ButtonProps = React.ComponentProps<"button"> & {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  asChild?: boolean;
};

function buttonVariants(props: {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}) {
  const { variant, size = "default", className } = props;
  return clsx(
    "inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
    variant === "default"
      ? "bg-primary text-primary-foreground hover:bg-primary/90"
      : variant === "destructive"
        ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
        : variant === "outline"
          ? "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
          : variant === "secondary"
            ? "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            : variant === "ghost"
              ? "hover:bg-accent hover:text-accent-foreground"
              : "text-primary underline-offset-4 hover:underline",
    size === "default"
      ? "h-10 px-4 py-2"
      : size === "sm"
        ? "h-9 px-3"
        : size === "lg"
          ? "h-11 px-8"
          : "h-10 w-10",
    className,
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={buttonVariants({ variant, size, className })}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";