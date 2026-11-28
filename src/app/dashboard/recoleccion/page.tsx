import Link from "next/link";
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
import {
  programarRecoleccion,
  cambiarEstadoRecoleccion,
  cancelarRecoleccion,
} from "@/lib/recolecciones/actions";
import { listFarmers, listRecolecciones } from "@/lib/recolecciones/data";
import { canManageCollections, type CollectionState } from "@/lib/recolecciones/rules";
import { requirePanelUser } from "@/lib/auth/roles";
import { formatMexicanDate, isoDateInMexico } from "@/lib/week";

const ESTADOS: Record<CollectionState, string> = {
  pendiente: "Pendiente",
  en_ruta: "En ruta",
  recolectado: "Recolectado",
  cancelado: "Cancelado",
};

function variante(estado: CollectionState): "warning" | "default" | "success" | "secondary" {
  if (estado === "pendiente") return "warning";
  if (estado === "en_ruta") return "default";
  if (estado === "recolectado") return "success";
  return "secondary";
}

export default async function RecoleccionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { error, ok } = await searchParams;
  const [context, recolecciones, agricultores] = await Promise.all([
    requirePanelUser(),
    listRecolecciones(),
    listFarmers(),
  ]);
  const puedeGestionar = canManageCollections(context.roles);
  const hoy = isoDateInMexico();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4">
      <PageHeader
        title="Recolecciones"
        description="Programación y seguimiento de la recolección de productos."
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      {ok && <p className="text-sm">{ok}</p>}

      {puedeGestionar && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Programar recolección</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <form
              action={programarRecoleccion}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 sm:items-end"
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor="agricultor">Agricultor</Label>
                <select
                  id="agricultor"
                  name="agricultor"
                  required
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
                <Input id="fecha" name="fecha" type="date" min={hoy} defaultValue={hoy} required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="hora_inicio">Hora de inicio</Label>
                <Input id="hora_inicio" name="hora_inicio" type="time" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="hora_fin">Hora de fin</Label>
                <Input id="hora_fin" name="hora_fin" type="time" />
              </div>
              <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1">
                <Label htmlFor="comentarios">Comentarios</Label>
                <Input id="comentarios" name="comentarios" maxLength={500} />
              </div>
              <div className="sm:col-span-2 lg:col-span-5">
                <Button type="submit" disabled={agricultores.length === 0}>
                  Programar recolección
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {recolecciones.length === 0 ? (
        <EmptyState
          title="No hay recolecciones"
          description="Programa una recolección para comenzar."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Recolecciones programadas</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Fecha</TableHeaderCell>
                  <TableHeaderCell>Agricultor</TableHeaderCell>
                  <TableHeaderCell>Horario</TableHeaderCell>
                  <TableHeaderCell>Estado</TableHeaderCell>
                  <TableHeaderCell>Acciones</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recolecciones.map((recoleccion) => {
                  const estado = recoleccion.estado as CollectionState;
                  return (
                    <TableRow key={recoleccion.id}>
                      <TableCell>{formatMexicanDate(recoleccion.fecha)}</TableCell>
                      <TableCell>{recoleccion.agricultor}</TableCell>
                      <TableCell>
                        {recoleccion.horaInicio && recoleccion.horaFin
                          ? `${recoleccion.horaInicio}–${recoleccion.horaFin}`
                          : "Sin definir"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={variante(estado)}>{ESTADOS[estado]}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            className="text-sm underline"
                            href={`/dashboard/recoleccion/${recoleccion.id}`}
                          >
                            Detalle
                          </Link>
                          {puedeGestionar && estado === "pendiente" && (
                            <form action={cambiarEstadoRecoleccion}>
                              <input type="hidden" name="id" value={recoleccion.id} />
                              <input type="hidden" name="estado" value="en_ruta" />
                              <Button type="submit" variant="outline" size="sm">
                                Iniciar ruta
                              </Button>
                            </form>
                          )}
                          {puedeGestionar && estado === "en_ruta" && (
                            <form action={cambiarEstadoRecoleccion}>
                              <input type="hidden" name="id" value={recoleccion.id} />
                              <input type="hidden" name="estado" value="recolectado" />
                              <Button type="submit" size="sm">
                                Marcar recolectada
                              </Button>
                            </form>
                          )}
                          {puedeGestionar && estado !== "cancelado" && estado !== "recolectado" && (
                            <form action={cancelarRecoleccion}>
                              <input type="hidden" name="id" value={recoleccion.id} />
                              <Button type="submit" variant="destructive" size="sm">
                                Cancelar
                              </Button>
                            </form>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
