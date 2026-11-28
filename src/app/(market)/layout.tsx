import type { ReactNode } from "react";
import { MobileNav } from "@/components/layout/mobile-nav";

export default function MobileLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <div className="flex-1 overflow-y-auto pb-16">{children}</div>
      <MobileNav />
    </div>
  );
}
