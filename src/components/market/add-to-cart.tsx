"use client";

import Link from "next/link";
import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mxnFormatter } from "@/lib/format";
import {
  readCart,
  upsertCartItem,
  writeCart,
  type CartItem,
} from "@/lib/orders/cart";

type AddToCartProps = {
  item: Omit<CartItem, "cantidad">;
};

export function AddToCart({ item }: AddToCartProps) {
  const [cantidad, setCantidad] = useState("1");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleAdd() {
    const quantity = Number(cantidad);
    if (!Number.isInteger(quantity) || quantity < 1) {
      setMessage(null);
      setError("La cantidad debe ser un entero mayor a cero.");
      return;
    }
    const saved = writeCart(
      upsertCartItem(readCart(), { ...item, cantidad: quantity }),
    );
    if (!saved) {
      setMessage(null);
      setError("No se pudo guardar el carrito en este navegador.");
      return;
    }
    setError(null);
    setMessage(`${item.nombre} agregado al carrito.`);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex w-full flex-col gap-2 sm:max-w-40">
          <Label htmlFor="cantidad">Cantidad (máx. {item.stock})</Label>
          <Input
            id="cantidad"
            type="number"
            min={1}
            max={item.stock}
            value={cantidad}
            onChange={(event) => setCantidad(event.target.value)}
          />
        </div>
        <Button type="button" onClick={handleAdd} disabled={item.stock <= 0}>
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          Agregar al carrito
        </Button>
        <Button asChild variant="secondary">
          <Link href="/market/carrito">Ver carrito</Link>
        </Button>
      </div>
      {message && <p className="text-xs font-medium text-primary">{message}</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
      <p className="text-xs text-muted">
        {mxnFormatter.format(item.precio)} por {item.unidad}. El precio y el IVA
        se recalculan en servidor al confirmar el pedido.
      </p>
    </div>
  );
}
