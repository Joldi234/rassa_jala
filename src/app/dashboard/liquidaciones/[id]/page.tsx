import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { mxnFormatter } from "@/lib/format";
import { marcarLiquidacionPagada } from "@/lib/liquidaciones/actions";
import { getSettlement, listPaymentTypes } from "@/lib/liquidaciones/data";
import { formatMexicanDate } from "@/lib/week";

const SELECT_CLASS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

export default async function SettlementDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const { error, ok } = await searchParams;
  const settlement = await getSettlement(Number(id));
  if (!settlement) notFound();
  const paymentTypes = await listPaymentTypes();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4">
      <PageHeader
        title={`Liquidación #${settlement.id}`}
        description={`${settlement.agricultor} · calculada el ${settlement.fechaLabel}`}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/liquidaciones">Volver</Link>
          </Button>
        }
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      {ok && <p className="text-sm">{ok}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Resumen</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Periodo</span>
            <span>
              {formatMexicanDate(settlement.inicio)} – {formatMexicanDate(settlement.fin)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Ventas incluidas</span>
            <span>{mxnFormatter.format(settlement.ventas)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">
              Comisión ({(settlement.tasaComision * 100).toFixed(0)} %)
            </span>
            <span>{mxnFormatter.format(settlement.comision)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Monto a liquidar</span>
            <span>{mxnFormatter.format(settlement.total)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Estado</span>
            <span>{settlement.estado}</span>
          </div>
          {settlement.folio && (
            <div className="flex justify-between">
              <span className="text-muted">Folio de pago</span>
              <span>{settlement.folio}</span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Pedidos incluidos</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Pedido</TableHeaderCell>
                <TableHeaderCell>Monto aportado</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {settlement.sales.map((sale) => (
                <TableRow key={sale.pedido}>
                  <TableCell>
                    <Link
                      className="underline"
                      href={`/dashboard/pedidos/${sale.pedido}`}
                    >
                      #{sale.pedido}
                    </Link>
                  </TableCell>
                  <TableCell>{mxnFormatter.format(sale.monto)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {settlement.estado !== "pagada" && settlement.total > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Marcar como pagada</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <form action={marcarLiquidacionPagada} className="flex flex-col gap-4">
              <input type="hidden" name="id_liquidacion" value={settlement.id} />
              <div className="flex flex-col gap-2">
                <Label htmlFor="id_tipo_pago">Método de pago</Label>
                <select
                  id="id_tipo_pago"
                  name="id_tipo_pago"
                  required
                  className={SELECT_CLASS}
                >
                  {paymentTypes.map((tipo) => (
                    <option key={tipo.id} value={tipo.id}>
                      {tipo.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="referencia">Referencia (opcional)</Label>
                <Input id="referencia" name="referencia" maxLength={100} />
              </div>
              <Button type="submit" disabled={paymentTypes.length === 0}>
                Marcar como pagada
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
