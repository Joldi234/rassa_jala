import type { ReactNode } from "react";
import { PendingMessagesSync } from "@/components/chat/pending-messages-sync";
import { MobileNav } from "@/components/layout/mobile-nav";
import { requireMarketUser } from "@/lib/auth/roles";

export default async function MobileLayout({ children }: { children: ReactNode }) {
  await requireMarketUser();

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <PendingMessagesSync />
      <div className="flex-1 overflow-y-auto pb-16">{children}</div>
      <MobileNav />
    </div>
  );
}
