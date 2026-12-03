"use client";

import { useEffect } from "react";
import { clearCart } from "@/lib/orders/cart";

/** Vacía el carrito cuando el pedido ya se creó y se muestra su detalle. */
export function ClearCartOnMount() {
  useEffect(() => {
    clearCart();
  }, []);

  return null;
}
