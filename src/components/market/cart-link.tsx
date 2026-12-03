"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cartCount, readCart, subscribeCart } from "@/lib/orders/cart";

const getServerCount = () => 0;

export function CartLink() {
  const count = useSyncExternalStore(
    subscribeCart,
    () => cartCount(readCart()),
    getServerCount,
  );

  return (
    <Button asChild variant="secondary" size="sm">
      <Link href="/market/carrito">
        <ShoppingCart className="h-4 w-4" aria-hidden="true" />
        Carrito{count > 0 ? ` (${count})` : ""}
      </Link>
    </Button>
  );
}
