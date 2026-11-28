import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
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
import { calcularLiquidacion } from "@/lib/liquidaciones/actions";
import { listFarmers, listSettlements } from "@/lib/liquidaciones/data";
import { formatMexicanDate, isoDateInMexico, isoWeekAndYear } from "@/lib/week";

const SELECT_CLASS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

export default async function LiquidacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const [farmers, settlements] = await Promise.all([
    listFarmers(),
    listSettlements(),
  ]);
  const week = isoWeekAndYear(isoDateInMexico());

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4">
      <PageHeader
        title="Liquidaciones"
        description="Cálculo y pago semanal a agricultores."
      />
      {error && <p className="text-sm text-destructive">{error}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Calcular liquidación</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <form
            action={calcularLiquidacion}
            className="grid gap-4 sm:grid-cols-4 sm:items-end"
          >
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Label htmlFor="id_agricultor">Agricultor</Label>
              <select
                id="id_agricultor"
                name="id_agricultor"
                required
                className={SELECT_CLASS}
              >
                {farmers.map((farmer) => (
                  <option key={farmer.id} value={farmer.id}>
                    {farmer.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="anio">Año ISO</Label>
              <Input
                id="anio"
                name="anio"
                type="number"
                min={2000}
                max={2100}
                defaultValue={week.year}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="semana">Semana ISO</Label>
              <Input
                id="semana"
                name="semana"
                type="number"
                min={1}
                max={53}
                defaultValue={week.week}
                required
              />
            </div>
            <div className="sm:col-span-4">
              <Button type="submit" disabled={farmers.length === 0}>
                Calcular liquidación
              </Button>
            </div>
          </form>
          {farmers.length === 0 && (
            <p className="mt-3 text-sm text-muted">
              No hay agricultores activos para liquidar.
            </p>
          )}
        </CardContent>
      </Card>

      {settlements.length === 0 ? (
        <EmptyState
          title="No hay liquidaciones"
          description="Calcula una liquidación para comenzar."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Liquidaciones calculadas</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Agricultor</TableHeaderCell>
                  <TableHeaderCell>Periodo</TableHeaderCell>
                  <TableHeaderCell>Ventas</TableHeaderCell>
                  <TableHeaderCell>Comisión</TableHeaderCell>
                  <TableHeaderCell>A liquidar</TableHeaderCell>
                  <TableHeaderCell>Estado</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {settlements.map((settlement) => (
                  <TableRow key={settlement.id}>
                    <TableCell>
                      <Link
                        className="font-medium underline"
                        href={`/dashboard/liquidaciones/${settlement.id}`}
                      >
                        {settlement.agricultor}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {formatMexicanDate(settlement.inicio)} – {formatMexicanDate(settlement.fin)}
                    </TableCell>
                    <TableCell>{mxnFormatter.format(settlement.ventas)}</TableCell>
                    <TableCell>{mxnFormatter.format(settlement.comision)}</TableCell>
                    <TableCell>{mxnFormatter.format(settlement.total)}</TableCell>
                    <TableCell>{settlement.estado}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
