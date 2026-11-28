import type { ReactNode } from "react";
import { MobileNav } from "@/components/layout/mobile-nav";
import { requireMarketUser } from "@/lib/auth/roles";

export default async function MobileLayout({ children }: { children: ReactNode }) {
  await requireMarketUser();

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <div className="flex-1 overflow-y-auto pb-16">{children}</div>
      <MobileNav />
    </div>
  );
}
