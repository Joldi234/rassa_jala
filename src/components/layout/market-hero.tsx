import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type MarketHeroProps = {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
  meta?: ReactNode;
  className?: string;
};

export function MarketHero({
  eyebrow,
  title,
  description,
  action,
  meta,
  className,
}: MarketHeroProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-2xl bg-primary px-6 py-8 text-primary-foreground sm:px-8 sm:py-9",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary-2/50"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-clay/25"
      />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-soft">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl">{title}</h1>
          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-primary-soft">
              {description}
            </p>
          )}
          {meta && <div className="mt-4 flex flex-wrap items-center gap-2">{meta}</div>}
        </div>
        {action && <div className="flex flex-wrap gap-2">{action}</div>}
      </div>
    </section>
  );
}
