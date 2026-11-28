import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { mexicanDateTimeFormatter, mxnFormatter } from "@/lib/format";
import { changeOrderStatus } from "@/lib/orders/actions";
import { getOrder } from "@/lib/orders/data";
import {
  cancellableTargets,
  labelForStatus,
  STATUS_LABELS,
  STATUS_VARIANTS,
} from "@/lib/orders/rules";
import { PAYMENT_REQUIRED_STATUS } from "@/lib/payments/rules";

export default async function PedidoPanelPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const order = await getOrder(Number(id), "panel");
  if (!order) notFound();

  const targets = cancellableTargets(order.status);
  const canSubmit = order.canManage && !order.expired && targets.length > 0;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
      <PageHeader
        title={`Pedido #${order.id}`}
        description={mexicanDateTimeFormatter.format(new Date(order.createdAt))}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/pedidos">Volver a pedidos</Link>
          </Button>
        }
      />

      {error && <p className="text-sm text-destructive">{error}</p>}
      {order.expired && (
        <p className="rounded-md border border-orange-300 bg-orange-50 p-3 text-sm text-orange-800">
          Este pedido expiró y ya no puede gestionarse.
        </p>
      )}

      <Card>
        <CardHeader className="gap-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-xl">Estado del pedido</CardTitle>
            <Badge variant={STATUS_VARIANTS[order.status]}>
              {order.statusLabel}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4">
          <form action={changeOrderStatus} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <input type="hidden" name="id_pedido" value={order.id} />
            <div className="flex w-full flex-col gap-2">
              <Label htmlFor="estado">Nuevo estado</Label>
              <select
                id="estado"
                name="estado"
                defaultValue={targets[0] ?? ""}
                disabled={!canSubmit}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {targets.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" disabled={!canSubmit}>
              Actualizar estado
            </Button>
          </form>
          {order.sellerId === null && order.status === "pendiente" && (
            <p className="text-xs text-muted">
              Este pedido aún no está asignado; al gestionarlo se asigna automáticamente.
            </p>
          )}
          {order.status === PAYMENT_REQUIRED_STATUS && order.canManage && (
            <Button asChild size="sm">
              <Link href={`/dashboard/pagos/nuevo?id=${order.id}`}>
                Registrar pago
              </Link>
            </Button>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-muted">Total</span>
            <span className="font-semibold">{mxnFormatter.format(order.total)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Productos</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell>Cantidad</TableHeaderCell>
                <TableHeaderCell>Importe</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.lines.map((line) => (
                <TableRow key={line.id}>
                  <TableCell>{line.name}</TableCell>
                  <TableCell>{line.quantity}</TableCell>
                  <TableCell>{mxnFormatter.format(line.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Historial</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 p-4 text-sm">
          {order.history.length === 0 ? (
            <p className="text-muted">Aún no hay movimientos registrados.</p>
          ) : (
            order.history.map((entry) => (
              <div key={entry.id} className="flex flex-col gap-1">
                <span>
                  {labelForStatus(entry.previous)} → {labelForStatus(entry.next)}
                </span>
                <span className="text-xs text-muted">
                  {entry.changedBy} ·{" "}
                  {mexicanDateTimeFormatter.format(new Date(entry.changedAt))}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </main>
  );
}
