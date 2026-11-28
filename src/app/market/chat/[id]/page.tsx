import Link from "next/link";
import { notFound } from "next/navigation";
import { MensajeForm } from "@/components/chat/mensaje-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { requireMarketUser } from "@/lib/auth/roles";
import { editarMensaje, marcarMensajesLeidos } from "@/lib/chat/actions";
import { getConversacionDetalle } from "@/lib/chat/data";
import { puedeEditarMensaje } from "@/lib/chat/rules";
import { formatDateTime } from "@/lib/utils";

export default async function DetalleChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const [{ id }, { error, ok }] = await Promise.all([params, searchParams]);
  const conversacionId = Number(id);
  if (!Number.isInteger(conversacionId) || conversacionId <= 0) notFound();

  const [context, conversacion] = await Promise.all([
    requireMarketUser(),
    getConversacionDetalle(conversacionId),
  ]);
  if (!conversacion) notFound();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4">
      <PageHeader
        title={conversacion.nombre}
        description={`${conversacion.tipo}${conversacion.esFamilia ? " · Familia" : ""}`}
      />
      <Link className="text-sm underline" href="/market/chat">
        Volver a conversaciones
      </Link>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {ok && <p className="text-sm">{ok}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Integrantes</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 p-4">
          {conversacion.integrantes.map((integrante) => (
            <Badge key={integrante.id} variant="secondary">
              {integrante.nombre} · {integrante.rol === "admin" ? "Administrador" : "Miembro"}
            </Badge>
          ))}
        </CardContent>
      </Card>

      <form action={marcarMensajesLeidos}>
        <input type="hidden" name="conversacion" value={conversacion.id} />
        <Button type="submit" variant="outline" size="sm">
          Marcar mensajes como leídos
        </Button>
      </form>

      {conversacion.mensajes.length === 0 ? (
        <EmptyState
          title="No hay mensajes todavía"
          description="Escribe el primero para iniciar la conversación."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {conversacion.mensajes.map((mensaje) => {
            const esMio = puedeEditarMensaje(mensaje.autorId, context.profile.id_usuario);
            return (
              <Card
                key={mensaje.id}
                className={esMio ? "ml-auto w-fit max-w-[85%]" : "mr-auto w-fit max-w-[85%]"}
              >
                <CardContent className="p-3">
                  <p className="text-xs text-muted">
                    {mensaje.autor} · {formatDateTime(mensaje.creadoEn)}
                    {mensaje.editadoEn ? " · editado" : ""}
                  </p>
                  <p className="whitespace-pre-wrap break-words text-sm">{mensaje.contenido}</p>
                  {esMio && (
                    <form action={editarMensaje} className="mt-2 flex flex-col gap-2">
                      <input type="hidden" name="mensaje" value={mensaje.id} />
                      <input type="hidden" name="conversacion" value={conversacion.id} />
                      <Label htmlFor={`editar-${mensaje.id}`} className="sr-only">
                        Editar mensaje
                      </Label>
                      <Input
                        id={`editar-${mensaje.id}`}
                        name="contenido"
                        defaultValue={mensaje.contenido}
                        maxLength={2000}
                        required
                      />
                      <Button type="submit" size="sm" variant="outline">
                        Guardar cambios
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Nuevo mensaje</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <MensajeForm conversacion={conversacion.id} />
        </CardContent>
      </Card>
    </main>
  );
}
