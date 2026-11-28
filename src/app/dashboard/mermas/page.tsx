import { Badge } from "@/components/ui/badge";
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
import { requirePanelUser } from "@/lib/auth/roles";
import { registrarMerma } from "@/lib/mermas/actions";
import {
  listMermas,
  listWasteCatalog,
  resumenMermas,
  type WasteFilters,
} from "@/lib/mermas/data";
import {
  canManageWastes,
  canViewWasteSummary,
  etiquetaPeriodo,
} from "@/lib/mermas/rules";
import { formatMexicanDate, isoDateInMexico } from "@/lib/week";

const SELECT_CLASS = "h-10 rounded-md border border-input bg-background px-3 text-sm";

type MermasSearchParams = {
  error?: string;
  ok?: string;
  desde?: string;
  hasta?: string;
  producto?: string;
  agrupar?: string;
};

export default async function MermasPage({
  searchParams,
}: {
  searchParams: Promise<MermasSearchParams>;
}) {
  const params = await searchParams;
  const context = await requirePanelUser();
  const puedeGestionar = canManageWastes(context.roles);
  const hoy = isoDateInMexico();
  const filtros: WasteFilters = {
    desde: params.desde ?? `${hoy.slice(0, 7)}-01`,
    hasta: params.hasta ?? hoy,
    producto: Number(params.producto) || null,
    agrupar: params.agrupar === "semana" ? "semana" : "mes",
  };

  const [catalogo, mermas] = await Promise.all([
    listWasteCatalog(),
    listMermas(),
  ]);
  const resumen = canViewWasteSummary(context.roles) ? await resumenMermas(filtros) : null;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4">
      <PageHeader
        title="Mermas"
        description="Registro de pérdidas y resumen por producto, decisión y periodo."
      />
      {params.error && <p className="text-sm text-destructive">{params.error}</p>}
      {params.ok && <p className="text-sm">{params.ok}</p>}

      {!puedeGestionar ? (
        <EmptyState
          title="Sin acceso a mermas"
          description="Solo el personal del panel puede consultar este módulo."
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Registrar merma</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <form
                action={registrarMerma}
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:items-end"
              >
                <div className="flex flex-col gap-2">
                  <Label htmlFor="opcion">Producto del pedido</Label>
                  <select id="opcion" name="opcion" required className={SELECT_CLASS}>
                    {catalogo.opciones.map((opcion) => (
                      <option
                        key={`${opcion.pedido}-${opcion.productoSemanal}`}
                        value={`${opcion.productoSemanal}|${opcion.pedido}`}
                      >
                        {opcion.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="cantidad">Cantidad</Label>
                  <Input id="cantidad" name="cantidad" type="number" min={1} step={1} required />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="decision">Decisión</Label>
                  <select id="decision" name="decision" required className={SELECT_CLASS}>
                    {catalogo.decisiones.map((decision) => (
                      <option key={decision.id} value={decision.id}>
                        {decision.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="motivo">Motivo</Label>
                  <Input id="motivo" name="motivo" maxLength={300} required />
                </div>
                <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="comentarios">Comentarios</Label>
                  <Input id="comentarios" name="comentarios" maxLength={500} />
                </div>
                <div className="sm:col-span-2 lg:col-span-1">
                  <Button type="submit" disabled={catalogo.opciones.length === 0}>
                    Registrar merma
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {mermas.length === 0 ? (
            <EmptyState
              title="No hay mermas registradas"
              description="Las mermas aparecerán aquí después de registrarlas."
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Mermas recientes</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Fecha</TableHeaderCell>
                      <TableHeaderCell>Producto</TableHeaderCell>
                      <TableHeaderCell>Pedido</TableHeaderCell>
                      <TableHeaderCell>Cantidad</TableHeaderCell>
                      <TableHeaderCell>Motivo</TableHeaderCell>
                      <TableHeaderCell>Decisión</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mermas.map((merma) => (
                      <TableRow key={merma.id}>
                        <TableCell>{formatMexicanDate(merma.creadoEn.slice(0, 10))}</TableCell>
                        <TableCell>{merma.producto}</TableCell>
                        <TableCell>{merma.pedidoId ? `#${merma.pedidoId}` : "—"}</TableCell>
                        <TableCell>{merma.cantidad}</TableCell>
                        <TableCell>{merma.motivo}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{merma.decision}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {resumen && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Resumen de mermas</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 p-4">
            <form method="get" className="grid gap-4 sm:grid-cols-5 sm:items-end">
              <div className="flex flex-col gap-2">
                <Label htmlFor="desde">Desde</Label>
                <Input id="desde" name="desde" type="date" defaultValue={filtros.desde} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="hasta">Hasta</Label>
                <Input id="hasta" name="hasta" type="date" defaultValue={filtros.hasta} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="producto">Producto</Label>
                <select
                  id="producto"
                  name="producto"
                  defaultValue={filtros.producto ?? ""}
                  className={SELECT_CLASS}
                >
                  <option value="">Todos</option>
                  {catalogo.productos.map((producto) => (
                    <option key={producto.id} value={producto.id}>
                      {producto.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="agrupar">Agrupar por</Label>
                <select
                  id="agrupar"
                  name="agrupar"
                  defaultValue={filtros.agrupar}
                  className={SELECT_CLASS}
                >
                  <option value="mes">Mes</option>
                  <option value="semana">Semana</option>
                </select>
              </div>
              <Button type="submit" variant="outline">
                Aplicar filtros
              </Button>
            </form>

            <div className="flex flex-wrap gap-6 text-sm">
              <span>
                Unidades mermadas: <strong>{resumen.totalGeneral}</strong>
              </span>
              {resumen.productoMasAfectado && (
                <span>
                  Producto más afectado: {resumen.productoMasAfectado.producto} (
                  {resumen.productoMasAfectado.total})
                </span>
              )}
            </div>

            {resumen.detalle.length === 0 ? (
              <p className="text-sm text-muted">
                No se encontraron mermas con los filtros seleccionados.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Periodo</TableHeaderCell>
                    <TableHeaderCell>Producto</TableHeaderCell>
                    <TableHeaderCell>Decisión</TableHeaderCell>
                    <TableHeaderCell>Unidades</TableHeaderCell>
                    <TableHeaderCell>Mermas</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resumen.detalle.map((fila, indice) => (
                    <TableRow key={`${fila.periodo}-${fila.producto}-${fila.decision}-${indice}`}>
                      <TableCell>{etiquetaPeriodo(fila.periodo, filtros.agrupar)}</TableCell>
                      <TableCell>{fila.producto}</TableCell>
                      <TableCell>{fila.decision}</TableCell>
                      <TableCell>{fila.cantidad}</TableCell>
                      <TableCell>{fila.mermas}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </main>
  );
}
