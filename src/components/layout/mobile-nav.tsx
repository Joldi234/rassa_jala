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
    <nav className="fixed bottom-0 left-0 right-0 h-16 border-t border-border bg-surface">
      <div className="flex items-center justify-around py-2">
        {navigation.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/market" && pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 w-12 py-2",
                isActive ? "text-primary" : "text-muted hover:text-accent-foreground",
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px]">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}