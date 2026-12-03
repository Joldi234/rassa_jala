import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { MarketHero } from "@/components/layout/market-hero";
import { ClearCartOnMount } from "@/components/market/clear-cart-on-mount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nuevo?: string }>;
}) {
  const { id } = await params;
  const { nuevo } = await searchParams;
  const order = await getOrder(Number(id), "buyer");
  if (!order) notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6">
      <MarketHero
        eyebrow="Pedido"
        title={`Pedido #${order.id}`}
        description={mexicanDateTimeFormatter.format(new Date(order.createdAt))}
        meta={
          <Badge variant={STATUS_VARIANTS[order.status]}>{order.statusLabel}</Badge>
        }
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/market/pedidos">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver a mis pedidos
            </Link>
          </Button>
        }
      />

      {nuevo === "1" && (
        <>
          <ClearCartOnMount />
          <p className="rounded-md border border-primary/30 bg-primary-soft px-3 py-2 text-sm text-primary">
            Pedido confirmado. Ya puedes seguir el estado desde Mis pedidos.
          </p>
        </>
      )}

      {order.expired && (
        <p className="rounded-md border border-ochre/30 bg-ochre-soft px-3 py-2 text-sm text-ochre-900">
          Este pedido expiró y ya no puede gestionarse.
        </p>
      )}

      <Card className="border-border/70">
        <CardHeader>
          <CardTitle className="font-serif text-xl">Resumen</CardTitle>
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
          <div className="mt-2 flex justify-between border-t border-border pt-3 text-base font-semibold">
            <span>Total</span>
            <span className="text-clay-900">{mxnFormatter.format(order.total)}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/70">
        <CardHeader>
          <CardTitle className="font-serif text-xl">Productos</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell>Cantidad</TableHeaderCell>
                <TableHeaderCell>Precio unitario</TableHeaderCell>
                <TableHeaderCell className="text-right">Importe</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.lines.map((line) => (
                <TableRow key={line.id}>
                  <TableCell className="font-medium">{line.name}</TableCell>
                  <TableCell>{line.quantity}</TableCell>
                  <TableCell>{mxnFormatter.format(line.unitPrice)}</TableCell>
                  <TableCell className="text-right font-medium">
                    {mxnFormatter.format(line.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-border/70">
        <CardHeader>
          <CardTitle className="font-serif text-xl">Historial</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 p-4 text-sm">
          {order.history.length === 0 ? (
            <p className="text-muted">Aún no hay movimientos registrados.</p>
          ) : (
            order.history.map((entry) => (
              <div key={entry.id} className="flex flex-col gap-1 border-l-2 border-primary-soft pl-3">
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
