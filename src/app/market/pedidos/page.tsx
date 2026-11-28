import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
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
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4">
      <PageHeader
        title="Mis pedidos"
        description="Historial y seguimiento de tus pedidos."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/market">Ir al mercado</Link>
          </Button>
        }
      />
      {error && <p className="text-sm text-destructive">{error}</p>}

      {orders.length === 0 ? (
        <Card>
          <EmptyState
            title="Aún no tienes pedidos"
            description="Cuando realices un pedido podrás seguirlo desde aquí."
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <Link key={order.id} href={`/market/pedidos/${order.id}`}>
              <Card className="transition-colors hover:border-primary">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold text-foreground">
                      Pedido #{order.id}
                    </span>
                    <span className="text-xs text-muted">
                      {mexicanDateTimeFormatter.format(new Date(order.createdAt))}
                    </span>
                    <span className="text-sm">
                      {order.products.length > 0
                        ? order.products.join(", ")
                        : "Sin productos"}
                      {order.hasMoreProducts ? "…" : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={STATUS_VARIANTS[order.status]}>
                      {order.statusLabel}
                    </Badge>
                    <span className="font-semibold">
                      {mxnFormatter.format(order.total)}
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
