import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCheck } from "lucide-react";
import { MensajeForm } from "@/components/chat/mensaje-form";
import { MarketHero } from "@/components/layout/market-hero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-6">
      <MarketHero
        eyebrow="Conversación"
        title={conversacion.nombre}
        description={`${conversacion.tipo}${conversacion.esFamilia ? " · Familia" : ""}`}
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/market/chat">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver a conversaciones
            </Link>
          </Button>
        }
      />

      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {ok && (
        <p className="rounded-md border border-primary/20 bg-primary-soft/60 px-3 py-2 text-sm text-primary">
          {ok}
        </p>
      )}

      <Card className="border-border/70">
        <CardHeader>
          <CardTitle className="font-serif text-xl">Integrantes</CardTitle>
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
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          Marcar mensajes como leídos
        </Button>
      </form>

      {conversacion.mensajes.length === 0 ? (
        <Card className="border-dashed border-border bg-surface/60">
          <EmptyState
            title="No hay mensajes todavía"
            description="Escribe el primero para iniciar la conversación."
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {conversacion.mensajes.map((mensaje) => {
            const esMio = puedeEditarMensaje(mensaje.autorId, context.profile.id_usuario);
            return (
              <div
                key={mensaje.id}
                className={
                  esMio
                    ? "ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary-soft px-4 py-3"
                    : "mr-auto w-fit max-w-[85%] rounded-2xl rounded-bl-sm border border-border/70 bg-surface px-4 py-3"
                }
              >
                <p className="text-xs text-muted">
                  {mensaje.autor} · {formatDateTime(mensaje.creadoEn)}
                  {mensaje.editadoEn ? " · editado" : ""}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{mensaje.contenido}</p>
                {esMio && (
                  <form action={editarMensaje} className="mt-3 flex flex-col gap-2">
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
              </div>
            );
          })}
        </div>
      )}

      <Card className="border-border/70">
        <CardHeader>
          <CardTitle className="font-serif text-xl">Nuevo mensaje</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <MensajeForm conversacion={conversacion.id} />
        </CardContent>
      </Card>
    </main>
  );
}
