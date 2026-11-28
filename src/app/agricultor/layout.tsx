import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requirePanelUser } from "@/lib/auth/roles";

export default async function FarmerLayout({
  children,
}: {
  children: ReactNode;
}) {
  const context = await requirePanelUser();
  if (!context.roles.includes("Agricultor")) redirect("/market");
  return <>{children}</>;
}
