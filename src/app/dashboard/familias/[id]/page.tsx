import Link from "next/link";
import { notFound, redirect } from "next/navigation";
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
  actualizarFamilia,
  agregarMiembroFamilia,
  cambiarJefeFamilia,
  removerMiembroFamilia,
} from "@/lib/familias/actions";
import { getFamiliaDetalle } from "@/lib/familias/data";
import { puedeGestionarFamilias } from "@/lib/familias/rules";
import { mxnFormatter } from "@/lib/format";
import { listActiveUsers } from "@/lib/usuarios/data";

export default async function DetalleFamiliaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const [{ id }, { error, ok }] = await Promise.all([params, searchParams]);
  const familiaId = Number(id);
  if (!Number.isInteger(familiaId) || familiaId <= 0) notFound();

  const context = await requirePanelUser();
  if (!puedeGestionarFamilias(context.roles)) redirect("/market");

  const [detalle, usuarios] = await Promise.all([
    getFamiliaDetalle(familiaId),
    listActiveUsers(),
  ]);
  if (!detalle) notFound();

  const { familia, miembros, chatId } = detalle;
  const idsMiembros = new Set(miembros.map((miembro) => miembro.id));
  const candidatos = usuarios.filter((usuario) => !idsMiembros.has(usuario.id));

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4">
      <PageHeader
        title={`Familia: ${familia.nombre_familia}`}
        description={familia.detalle_familia ?? "Sin detalle registrado."}
      />
      <Link className="text-sm underline" href="/dashboard/familias">
        Volver a familias
      </Link>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {ok && <p className="text-sm">{ok}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Datos de la familia</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <form action={actualizarFamilia} className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <input type="hidden" name="id" value={familia.id_familia} />
            <div className="flex flex-col gap-2">
              <Label htmlFor="nombre">Nombre</Label>
              <Input
                id="nombre"
                name="nombre"
                minLength={3}
                maxLength={100}
                defaultValue={familia.nombre_familia}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="detalle">Detalle</Label>
              <Input
                id="detalle"
                name="detalle"
                maxLength={300}
                defaultValue={familia.detalle_familia ?? ""}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Guardar cambios</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Miembros y crédito</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {miembros.length === 0 ? (
            <p className="p-4 text-sm text-muted">Esta familia no tiene miembros activos.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Miembro</TableHeaderCell>
                  <TableHeaderCell>Correo</TableHeaderCell>
                  <TableHeaderCell>Límite de crédito</TableHeaderCell>
                  <TableHeaderCell>Rol</TableHeaderCell>
                  <TableHeaderCell>Acciones</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {miembros.map((miembro) => {
                  const esJefe = miembro.id === familia.fk_jefe_familia;
                  return (
                    <TableRow key={miembro.id}>
                      <TableCell>{miembro.nombre}</TableCell>
                      <TableCell>{miembro.correo}</TableCell>
                      <TableCell>
                        {miembro.limite === null
                          ? "Sin límite registrado"
                          : mxnFormatter.format(miembro.limite)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={esJefe ? "default" : "secondary"}>
                          {esJefe ? "Jefe" : "Miembro"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          {!esJefe && (
                            <form action={cambiarJefeFamilia}>
                              <input type="hidden" name="id" value={familia.id_familia} />
                              <input type="hidden" name="usuario" value={miembro.id} />
                              <Button type="submit" variant="outline" size="sm">
                                Asignar jefe
                              </Button>
                            </form>
                          )}
                          <form action={removerMiembroFamilia}>
                            <input type="hidden" name="id" value={familia.id_familia} />
                            <input type="hidden" name="usuario" value={miembro.id} />
                            <Button type="submit" variant="destructive" size="sm">
                              Remover
                            </Button>
                          </form>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Agregar miembro</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <form action={agregarMiembroFamilia} className="flex flex-wrap items-end gap-4">
            <input type="hidden" name="id" value={familia.id_familia} />
            <div className="flex min-w-48 flex-1 flex-col gap-2">
              <Label htmlFor="usuario">Usuario</Label>
              <select
                id="usuario"
                name="usuario"
                required
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {candidatos.map((usuario) => (
                  <option key={usuario.id} value={usuario.id}>
                    {usuario.nombre}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" disabled={candidatos.length === 0}>
              Agregar miembro
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Chat de la familia</CardTitle>
        </CardHeader>
        <CardContent className="p-4 text-sm">
          {chatId ? (
            <Link className="underline" href={`/market/chat/${chatId}`}>
              Abrir chat de la familia
            </Link>
          ) : (
            <p className="text-muted">Esta familia no tiene un chat activo.</p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
