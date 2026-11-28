import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { mexicanDateTimeFormatter, mxnFormatter } from "@/lib/format";
import { listPanelOrders } from "@/lib/orders/data";
import { isOrderStatus, STATUS_VARIANTS } from "@/lib/orders/rules";

const FILTERS: { value: string; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "pendiente", label: "Pendientes" },
  { value: "confirmado", label: "Confirmados" },
  { value: "en_preparacion", label: "En preparación" },
  { value: "listo_para_retirar", label: "Listos para retirar" },
  { value: "entregado", label: "Entregados" },
  { value: "cancelado", label: "Cancelados" },
];

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; error?: string }>;
}) {
  const { estado, error } = await searchParams;
  const activeFilter = estado && isOrderStatus(estado) ? estado : "";
  const orders = (await listPanelOrders()).filter(
    (order) => !activeFilter || order.status === activeFilter,
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4">
      <PageHeader
        title="Pedidos"
        description="Consulta y gestiona los pedidos del ciclo."
      />
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Button
            key={filter.value}
            asChild
            size="sm"
            variant={activeFilter === filter.value ? "default" : "outline"}
          >
            <Link href={filter.value ? `/dashboard/pedidos?estado=${filter.value}` : "/dashboard/pedidos"}>
              {filter.label}
            </Link>
          </Button>
        ))}
      </div>

      {orders.length === 0 ? (
        <Card>
          <EmptyState
            title="No hay pedidos"
            description="No hay pedidos que coincidan con el filtro seleccionado."
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <Link key={order.id} href={`/dashboard/pedidos/${order.id}`}>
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
