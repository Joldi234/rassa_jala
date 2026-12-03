"use client";

import Link from "next/link";
import { useSyncExternalStore, useState } from "react";
import { useFormStatus } from "react-dom";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { mxnFormatter } from "@/lib/format";
import { createOrder } from "@/lib/orders/actions";
import {
  cartToOrderItems,
  readCart,
  removeCartItem,
  subscribeCart,
  updateCartQuantity,
  writeCart,
  type CartItem,
} from "@/lib/orders/cart";
import { computeOrderTotals } from "@/lib/orders/rules";

const SERVER_ITEMS: CartItem[] = [];

function ConfirmButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={disabled || pending}>
      {pending ? "Procesando pedido…" : "Confirmar pedido"}
    </Button>
  );
}

export function CartView({ ivaRate }: { ivaRate: number }) {
  const items = useSyncExternalStore(subscribeCart, readCart, () => SERVER_ITEMS);
  const [error, setError] = useState<string | null>(null);

  function save(next: CartItem[]) {
    if (!writeCart(next)) {
      setError("No se pudo actualizar el carrito en este navegador.");
      return;
    }
    setError(null);
  }

  if (items.length === 0) {
    return (
      <Card className="border-dashed border-border bg-surface/60">
        <EmptyState
          title="Tu carrito está vacío"
          description="Agrega productos desde el mercado para comenzar tu compra."
          icon={<ShoppingCart className="h-6 w-6" aria-hidden="true" />}
          action={
            <Button asChild>
              <Link href="/market">Explorar mercado</Link>
            </Button>
          }
        />
      </Card>
    );
  }

  const totals = computeOrderTotals(
    items.map((item) => ({ price: item.precio, quantity: item.cantidad })),
    ivaRate,
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">
          {items.reduce((total, item) => total + item.cantidad, 0)} productos
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={() => save([])}>
          Vaciar carrito
        </Button>
      </div>

      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <Card key={item.id_producto_semanal} className="border-border/70">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">{item.nombre}</p>
                <p className="text-sm text-muted">
                  {mxnFormatter.format(item.precio)} / {item.unidad} · {item.productor}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Quitar una unidad de ${item.nombre}`}
                  onClick={() =>
                    save(
                      updateCartQuantity(
                        readCart(),
                        item.id_producto_semanal,
                        item.cantidad - 1,
                      ),
                    )
                  }
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </Button>
                <span className="w-8 text-center text-sm font-semibold">
                  {item.cantidad}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Agregar una unidad de ${item.nombre}`}
                  disabled={item.cantidad >= item.stock}
                  onClick={() =>
                    save(
                      updateCartQuantity(
                        readCart(),
                        item.id_producto_semanal,
                        item.cantidad + 1,
                      ),
                    )
                  }
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
              <p className="w-24 text-right font-semibold text-clay-900">
                {mxnFormatter.format(item.precio * item.cantidad)}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Eliminar ${item.nombre} del carrito`}
                onClick={() =>
                  save(removeCartItem(readCart(), item.id_producto_semanal))
                }
              >
                <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-2 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Subtotal</span>
            <span className="font-medium">{mxnFormatter.format(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">
              IVA ({(ivaRate * 100).toLocaleString("es-MX", { maximumFractionDigits: 2 })}%)
            </span>
            <span className="font-medium">{mxnFormatter.format(totals.iva)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-border pt-2 text-base font-semibold">
            <span>Total</span>
            <span>{mxnFormatter.format(totals.total)}</span>
          </div>
        </CardContent>
      </Card>

      <form action={createOrder} className="flex flex-col gap-2">
        <input
          type="hidden"
          name="items"
          value={JSON.stringify(cartToOrderItems(items))}
        />
        <ConfirmButton disabled={items.length === 0} />
        <p className="text-center text-xs text-muted">
          El precio, el IVA y el stock se vuelven a validar en el servidor al
          confirmar el pedido.
        </p>
      </form>
    </div>
  );
}
