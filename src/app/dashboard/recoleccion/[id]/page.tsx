import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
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
import { requirePanelUser } from "@/lib/auth/roles";
import {
  cancelarRecoleccion,
  cambiarEstadoRecoleccion,
  editarRecoleccion,
} from "@/lib/recolecciones/actions";
import { getRecoleccion, listFarmers } from "@/lib/recolecciones/data";
import { canManageCollections, puedeEditar } from "@/lib/recolecciones/rules";
import { formatMexicanDate, isoDateInMexico } from "@/lib/week";

export default async function DetalleRecoleccionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const [{ id }, { error, ok }] = await Promise.all([params, searchParams]);
  const recoleccionId = Number(id);
  if (!Number.isInteger(recoleccionId) || recoleccionId <= 0) notFound();

  const [context, recoleccion, agricultores] = await Promise.all([
    requirePanelUser(),
    getRecoleccion(recoleccionId),
    listFarmers(),
  ]);
  if (!recoleccion) notFound();

  const puedeGestionar = canManageCollections(context.roles);
  const hoy = isoDateInMexico();
  const editable = puedeGestionar && puedeEditar(recoleccion.estado as "pendiente");

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4">
      <PageHeader
        title={`Recolección #${recoleccion.id}`}
        description={`${recoleccion.agricultor} · ${formatMexicanDate(recoleccion.fecha)}`}
      />
      <Link className="text-sm underline" href="/dashboard/recoleccion">
        Volver a recolecciones
      </Link>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {ok && <p className="text-sm">{ok}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Estado actual</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3 p-4 text-sm">
          <Badge>{recoleccion.estado}</Badge>
          <span>
            Horario: {recoleccion.horaInicio ?? "—"} a {recoleccion.horaFin ?? "—"}
          </span>
          {recoleccion.comentarios && <span>Comentarios: {recoleccion.comentarios}</span>}
        </CardContent>
      </Card>

      {editable && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Editar recolección</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <form
              action={editarRecoleccion}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 sm:items-end"
            >
              <input type="hidden" name="id" value={recoleccion.id} />
              <div className="flex flex-col gap-2">
                <Label htmlFor="agricultor">Agricultor</Label>
                <select
                  id="agricultor"
                  name="agricultor"
                  defaultValue={recoleccion.agricultorId}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {agricultores.map((agricultor) => (
                    <option key={agricultor.id} value={agricultor.id}>
                      {agricultor.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="fecha">Fecha</Label>
                <Input
                  id="fecha"
                  name="fecha"
                  type="date"
                  defaultValue={recoleccion.fecha}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="hora_inicio">Hora de inicio</Label>
                <Input
                  id="hora_inicio"
                  name="hora_inicio"
                  type="time"
                  defaultValue={recoleccion.horaInicio ?? ""}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="hora_fin">Hora de fin</Label>
                <Input
                  id="hora_fin"
                  name="hora_fin"
                  type="time"
                  defaultValue={recoleccion.horaFin ?? ""}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="comentarios">Comentarios</Label>
                <Input
                  id="comentarios"
                  name="comentarios"
                  maxLength={500}
                  defaultValue={recoleccion.comentarios ?? ""}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-5">
                <Button type="submit">Guardar cambios</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {puedeGestionar && recoleccion.estado !== "cancelado" && recoleccion.estado !== "recolectado" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Cambiar estado</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3 p-4">
            {recoleccion.estado === "pendiente" && (
              <>
                {recoleccion.fecha < hoy && (
                  <form action={cambiarEstadoRecoleccion}>
                    <input type="hidden" name="id" value={recoleccion.id} />
                    <input type="hidden" name="estado" value="recolectado" />
                    <Button type="submit">Marcar recolectada</Button>
                  </form>
                )}
                <form action={cancelarRecoleccion}>
                  <input type="hidden" name="id" value={recoleccion.id} />
                  <Button type="submit" variant="destructive">
                    Cancelar recolección
                  </Button>
                </form>
              </>
            )}
            {recoleccion.estado === "en_ruta" && (
              <>
                <form action={cambiarEstadoRecoleccion}>
                  <input type="hidden" name="id" value={recoleccion.id} />
                  <input type="hidden" name="estado" value="recolectado" />
                  <Button type="submit">Marcar recolectada</Button>
                </form>
                <form action={cancelarRecoleccion}>
                  <input type="hidden" name="id" value={recoleccion.id} />
                  <Button type="submit" variant="destructive">
                    Cancelar recolección
                  </Button>
                </form>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Historial de estados</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {recoleccion.historial.length === 0 ? (
            <p className="p-4 text-sm text-muted">Sin movimientos registrados.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Fecha</TableHeaderCell>
                  <TableHeaderCell>Estado anterior</TableHeaderCell>
                  <TableHeaderCell>Estado nuevo</TableHeaderCell>
                  <TableHeaderCell>Registrado por</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recoleccion.historial.map((movimiento) => (
                  <TableRow key={movimiento.id}>
                    <TableCell>{formatMexicanDate(movimiento.creadoEn.slice(0, 10))}</TableCell>
                    <TableCell>{movimiento.anterior ?? "—"}</TableCell>
                    <TableCell>{movimiento.nuevo}</TableCell>
                    <TableCell>
                      {movimiento.cambiadoPor ? `#${movimiento.cambiadoPor}` : "Sistema"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
