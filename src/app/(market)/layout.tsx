import { MobileNav } from "@/components/layout/mobile-nav";

export default function MobileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      {children}
      <MobileNav />
    </div>
  );
}