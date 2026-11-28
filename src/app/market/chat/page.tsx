import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { requireMarketUser } from "@/lib/auth/roles";
import { crearConversacionGrupal, crearConversacionPrivada } from "@/lib/chat/actions";
import { listConversaciones } from "@/lib/chat/data";
import { listActiveUsers } from "@/lib/usuarios/data";
import { cn, formatDateTime } from "@/lib/utils";

type Filtro = "todos" | "individual" | "grupal" | "familia";

const FILTROS: { etiqueta: string; valor: Filtro }[] = [
  { etiqueta: "Todos", valor: "todos" },
  { etiqueta: "Individuales", valor: "individual" },
  { etiqueta: "Grupales", valor: "grupal" },
  { etiqueta: "Familia", valor: "familia" },
];

function esFiltro(valor: string | undefined): valor is Filtro {
  return FILTROS.some((filtro) => filtro.valor === valor);
}

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string; filtro?: string }>;
}) {
  const params = await searchParams;
  const filtro = esFiltro(params.filtro) ? params.filtro : "todos";
  const [context, conversaciones, usuarios] = await Promise.all([
    requireMarketUser(),
    listConversaciones(),
    listActiveUsers(),
  ]);
  const opciones = usuarios.filter((usuario) => usuario.id !== context.profile.id_usuario);
  const visibles = conversaciones.filter((conversacion) => {
    if (filtro === "individual") return conversacion.tipo === "privada";
    if (filtro === "grupal") return conversacion.tipo === "grupal";
    if (filtro === "familia") return conversacion.esFamilia;
    return true;
  });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4">
      <PageHeader
        title="Conversaciones"
        description="Chats privados, grupales y de familia."
      />
      {params.error && <p className="text-sm text-destructive">{params.error}</p>}
      {params.ok && <p className="text-sm">{params.ok}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Iniciar chat privado</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <form action={crearConversacionPrivada} className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="otro">Usuario</Label>
                <select
                  id="otro"
                  name="otro"
                  required
                  disabled={opciones.length === 0}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {opciones.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {usuario.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <Button type="submit" disabled={opciones.length === 0}>
                Iniciar chat
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Crear grupo</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <form action={crearConversacionGrupal} className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="nombre">Nombre del grupo</Label>
                <Input id="nombre" name="nombre" minLength={3} maxLength={100} required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="usuarios">Integrantes</Label>
                <select
                  id="usuarios"
                  name="usuarios"
                  multiple
                  size={4}
                  required
                  disabled={opciones.length === 0}
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {opciones.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {usuario.nombre}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted">
                  Selecciona uno o más usuarios con Ctrl o Cmd.
                </p>
              </div>
              <Button type="submit" disabled={opciones.length === 0}>
                Crear grupo
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <nav className="flex flex-wrap gap-2" aria-label="Filtrar conversaciones">
        {FILTROS.map((opcion) => (
          <Link
            key={opcion.valor}
            href={`/market/chat?filtro=${opcion.valor}`}
            aria-current={filtro === opcion.valor ? "page" : undefined}
            className={cn(
              "rounded-md border px-3 py-1.5 text-sm",
              filtro === opcion.valor
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input text-muted",
            )}
          >
            {opcion.etiqueta}
          </Link>
        ))}
      </nav>

      {visibles.length === 0 ? (
        <EmptyState
          title="No hay conversaciones"
          description="Inicia un chat privado o crea un grupo para comenzar."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Conversaciones</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 p-4">
            {visibles.map((conversacion) => (
              <Link
                key={conversacion.id}
                href={`/market/chat/${conversacion.id}`}
                className="flex items-center justify-between gap-3 rounded-md border border-border p-3 hover:bg-accent"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{conversacion.nombre}</p>
                  <p className="truncate text-sm text-muted">
                    {conversacion.ultimoMensaje ?? "Sin mensajes"}
                    {conversacion.ultimoMensajeEn &&
                      ` · ${formatDateTime(conversacion.ultimoMensajeEn)}`}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {conversacion.esFamilia && <Badge variant="secondary">Familia</Badge>}
                  <Badge variant="outline">{conversacion.tipo}</Badge>
                  {conversacion.noLeidos > 0 && (
                    <Badge>{conversacion.noLeidos} sin leer</Badge>
                  )}
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </main>
  );
}
