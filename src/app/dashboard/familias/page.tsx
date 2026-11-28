import Link from "next/link";
import { redirect } from "next/navigation";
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
import { crearFamilia, eliminarFamilia, restaurarFamilia } from "@/lib/familias/actions";
import { listFamilias } from "@/lib/familias/data";
import { puedeGestionarFamilias } from "@/lib/familias/rules";
import { listActiveUsers } from "@/lib/usuarios/data";

export default async function FamiliasPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const context = await requirePanelUser();
  if (!puedeGestionarFamilias(context.roles)) redirect("/market");

  const [{ error, ok }, familias, usuarios] = await Promise.all([
    searchParams,
    listFamilias(),
    listActiveUsers(),
  ]);
  const nombres = new Map(usuarios.map((usuario) => [usuario.id, usuario.nombre] as const));

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4">
      <PageHeader
        title="Familias"
        description="Grupos familiares, membresía y crédito asignado."
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      {ok && <p className="text-sm">{ok}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Crear familia</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <form action={crearFamilia} className="grid gap-4 sm:grid-cols-3 sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="nombre">Nombre</Label>
              <Input id="nombre" name="nombre" minLength={3} maxLength={100} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="detalle">Detalle</Label>
              <Input id="detalle" name="detalle" maxLength={300} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="jefe">Jefe de familia</Label>
              <select
                id="jefe"
                name="jefe"
                required
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {usuarios.map((usuario) => (
                  <option key={usuario.id} value={usuario.id}>
                    {usuario.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" disabled={usuarios.length === 0}>
                Crear familia
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {familias.length === 0 ? (
        <EmptyState
          title="No hay familias registradas"
          description="Crea una familia para comenzar."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Familias registradas</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Familia</TableHeaderCell>
                  <TableHeaderCell>Estado</TableHeaderCell>
                  <TableHeaderCell>Miembros</TableHeaderCell>
                  <TableHeaderCell>Jefe</TableHeaderCell>
                  <TableHeaderCell>Acciones</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {familias.map((familia) => (
                  <TableRow key={familia.id}>
                    <TableCell>
                      <span className="font-medium">{familia.nombre}</span>
                      {familia.detalle && (
                        <span className="block text-xs text-muted">{familia.detalle}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={familia.activa ? "success" : "secondary"}>
                        {familia.activa ? "Activa" : "Inactiva"}
                      </Badge>
                    </TableCell>
                    <TableCell>{familia.miembros}</TableCell>
                    <TableCell>{nombres.get(familia.jefeId) ?? `#${familia.jefeId}`}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link className="text-sm underline" href={`/dashboard/familias/${familia.id}`}>
                          Detalle
                        </Link>
                        {familia.activa ? (
                          <form action={eliminarFamilia}>
                            <input type="hidden" name="id" value={familia.id} />
                            <input type="hidden" name="permanente" value="false" />
                            <Button type="submit" variant="outline" size="sm">
                              Desactivar
                            </Button>
                          </form>
                        ) : (
                          <>
                            <form action={restaurarFamilia}>
                              <input type="hidden" name="id" value={familia.id} />
                              <Button type="submit" variant="outline" size="sm">
                                Restaurar
                              </Button>
                            </form>
                            <form action={eliminarFamilia}>
                              <input type="hidden" name="id" value={familia.id} />
                              <input type="hidden" name="permanente" value="true" />
                              <Button type="submit" variant="destructive" size="sm">
                                Eliminar definitivamente
                              </Button>
                            </form>
                          </>
                        )}
                      </div>
                    </TableCell>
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
