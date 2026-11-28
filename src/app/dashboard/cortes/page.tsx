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
import { registrarCorte } from "@/lib/cortes/actions";
import { listCortes, theoreticalCash } from "@/lib/cortes/data";
import { mxnFormatter } from "@/lib/format";
import { formatMexicanDate, isoDateInMexico } from "@/lib/week";

function differenceLabel(difference: number): string {
  if (difference === 0) return "Caja cuadrada";
  return difference > 0
    ? `Sobró ${mxnFormatter.format(difference)}`
    : `Faltó ${mxnFormatter.format(Math.abs(difference))}`;
}

export default async function CortesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { error, ok } = await searchParams;
  const [cortes, teorico] = await Promise.all([
    listCortes(),
    theoreticalCash(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4">
      <PageHeader
        title="Corte de caja"
        description="Registro del efectivo contado frente al monto esperado del día."
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      {ok && <p className="text-sm">{ok}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Nuevo corte</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Monto esperado</span>
            <span className="font-semibold">{mxnFormatter.format(teorico)}</span>
          </div>
          <form
            action={registrarCorte}
            className="grid gap-4 sm:grid-cols-2 sm:items-end"
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="monto_real">Monto contado</Label>
              <Input
                id="monto_real"
                name="monto_real"
                type="number"
                min={0}
                max={99999999.99}
                step="0.01"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="fecha">Fecha</Label>
              <Input
                id="fecha"
                name="fecha"
                type="date"
                defaultValue={isoDateInMexico()}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Confirmar corte</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {cortes.length === 0 ? (
        <EmptyState
          title="No hay cortes registrados"
          description="Confirma un corte para comenzar."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Cortes registrados</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Fecha</TableHeaderCell>
                  <TableHeaderCell>Esperado</TableHeaderCell>
                  <TableHeaderCell>Contado</TableHeaderCell>
                  <TableHeaderCell>Diferencia</TableHeaderCell>
                  <TableHeaderCell>Resultado</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cortes.map((corte) => (
                  <TableRow key={corte.id}>
                    <TableCell>{formatMexicanDate(corte.fecha)}</TableCell>
                    <TableCell>{mxnFormatter.format(corte.teorico)}</TableCell>
                    <TableCell>{mxnFormatter.format(corte.real)}</TableCell>
                    <TableCell>{mxnFormatter.format(corte.diferencia)}</TableCell>
                    <TableCell>{differenceLabel(corte.diferencia)}</TableCell>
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
