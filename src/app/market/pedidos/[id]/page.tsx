import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { getOrder } from "@/lib/orders/data";
import { labelForStatus, STATUS_VARIANTS } from "@/lib/orders/rules";

export default async function PedidoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrder(Number(id), "buyer");
  if (!order) notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
      <PageHeader
        title={`Pedido #${order.id}`}
        description={mexicanDateTimeFormatter.format(new Date(order.createdAt))}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/market/pedidos">Volver a mis pedidos</Link>
          </Button>
        }
      />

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
        <CardContent className="flex flex-col gap-2 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Subtotal</span>
            <span>{mxnFormatter.format(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">IVA</span>
            <span>{mxnFormatter.format(order.iva)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>{mxnFormatter.format(order.total)}</span>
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
                <TableHeaderCell>Precio unitario</TableHeaderCell>
                <TableHeaderCell>Importe</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.lines.map((line) => (
                <TableRow key={line.id}>
                  <TableCell>{line.name}</TableCell>
                  <TableCell>{line.quantity}</TableCell>
                  <TableCell>{mxnFormatter.format(line.unitPrice)}</TableCell>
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
