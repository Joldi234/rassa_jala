"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Home, MessageCircle, ReceiptText, User } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Inicio", href: "/market", icon: Home },
  { name: "Pedidos", href: "/market/pedidos", icon: ClipboardList },
  { name: "Chat", href: "/market/chat", icon: MessageCircle },
  { name: "Recibos", href: "/market/recibos", icon: ReceiptText },
  { name: "Perfil", href: "/market/perfil", icon: User },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border/80 bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85"
    >
      <div className="mx-auto flex h-20 max-w-3xl items-center justify-around px-2 pb-[env(safe-area-inset-bottom)]">
        {navigation.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/market" && pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.name}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-muted transition-colors",
                isActive
                  ? "bg-primary-soft text-primary"
                  : "hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <item.icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-medium">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}