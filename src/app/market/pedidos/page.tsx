import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { MarketHero } from "@/components/layout/market-hero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { listBuyerOrders } from "@/lib/orders/data";
import { STATUS_VARIANTS } from "@/lib/orders/rules";
import { mexicanDateTimeFormatter, mxnFormatter } from "@/lib/format";

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const orders = await listBuyerOrders();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-6">
      <MarketHero
        eyebrow="Seguimiento"
        title="Mis pedidos"
        description="Revisa el estado, el total y el detalle de tus compras."
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/market">Ir al mercado</Link>
          </Button>
        }
      />

      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {orders.length === 0 ? (
        <Card className="border-dashed border-border bg-surface/60">
          <EmptyState
            title="Aún no tienes pedidos"
            description="Cuando realices un pedido podrás seguirlo desde aquí."
            icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
          />
          <div className="flex justify-center pb-6">
            <Button asChild>
              <Link href="/market">Explorar mercado</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <Link key={order.id} href={`/market/pedidos/${order.id}`} className="block">
              <Card className="border-border/70 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">Pedido #{order.id}</span>
                      <Badge variant={STATUS_VARIANTS[order.status]}>{order.statusLabel}</Badge>
                    </div>
                    <span className="text-xs text-muted">
                      {mexicanDateTimeFormatter.format(new Date(order.createdAt))}
                    </span>
                    <span className="text-sm text-muted">
                      {order.products.length > 0 ? order.products.join(", ") : "Sin productos"}
                      {order.hasMoreProducts ? "…" : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <span className="text-lg font-semibold">{mxnFormatter.format(order.total)}</span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                      Ver detalle <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
