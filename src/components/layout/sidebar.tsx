"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingCart, ClipboardList, Truck, DollarSign, Wallet, Users, List, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "Publicaciones", href: "/agricultor/publicar", icon: ShoppingCart },
  { name: "Productos", href: "/dashboard/productos", icon: ClipboardList },
  { name: "Pedidos", href: "/dashboard/pedidos", icon: ShoppingCart },
  { name: "Recolecciones", href: "/dashboard/recoleccion", icon: Truck },
  { name: "Mermas", href: "/dashboard/mermas", icon: ClipboardList },
  { name: "Liquidaciones", href: "/dashboard/liquidaciones", icon: DollarSign },
  { name: "Corte de caja", href: "/dashboard/cortes", icon: Wallet },
  { name: "Usuarios", href: "/dashboard/usuarios", icon: Users },
  { name: "Familias", href: "/dashboard/familias", icon: Users },
  { name: "Reportes", href: "/dashboard/reportes", icon: List },
  { name: "Configuración", href: "/dashboard/configuracion", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full flex-col w-64 border-r border-border bg-surface">
      <div className="flex h-16 items-center justify-center border-b border-border bg-surface p-4">
        <span className="text-xl font-bold tracking-tight text-primary">RASSA JALA</span>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex flex-row items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}