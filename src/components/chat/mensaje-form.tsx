"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { enviarMensaje } from "@/lib/chat/actions";
import { encolarMensaje, sincronizarPendientes } from "@/lib/chat/offline-queue";
import { validarContenidoMensaje } from "@/lib/chat/rules";

export function MensajeForm({ conversacion }: { conversacion: number }) {
  const router = useRouter();
  const [contenido, setContenido] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let activo = true;
    async function reproducir() {
      try {
        const resultado = await sincronizarPendientes(async (pendiente) => {
          const enviado = await enviarMensaje(
            pendiente.conversacion,
            pendiente.contenido,
            pendiente.clave,
          );
          if (!enviado.ok) throw new Error(enviado.error);
        });
        if (!activo || resultado.entregados === 0) return;
        setAviso(
          `Se enviaron ${resultado.entregados} mensaje(s) pendiente(s). Quedan ${resultado.pendientes} por enviar.`,
        );
        router.refresh();
      } catch {
        if (activo) {
          setAviso("No se pudieron sincronizar los mensajes guardados. Se intentará de nuevo.");
        }
      }
    }

    void reproducir();
    window.addEventListener("online", reproducir);
    return () => {
      activo = false;
      window.removeEventListener("online", reproducir);
    };
  }, [router]);

  async function manejarEnvio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validado = validarContenidoMensaje(contenido);
    if (!validado.ok) {
      setAviso(validado.error);
      return;
    }

    const clave = crypto.randomUUID();
    setEnviando(true);
    setAviso(null);
    try {
      if (!navigator.onLine) {
        await encolarMensaje(conversacion, validado.contenido, clave);
        setContenido("");
        setAviso("Sin conexión. Tu mensaje se enviará cuando vuelvas a estar en línea.");
        return;
      }
      const resultado = await enviarMensaje(conversacion, validado.contenido, clave);
      if (!resultado.ok) {
        setAviso(resultado.error);
        return;
      }
      setContenido("");
      router.refresh();
    } catch {
      try {
        await encolarMensaje(conversacion, validado.contenido, clave);
        setContenido("");
        setAviso("No se pudo enviar el mensaje. Quedó guardado para reintentarlo.");
      } catch {
        setAviso("No se pudo guardar el mensaje. Intenta de nuevo.");
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={manejarEnvio} className="flex flex-col gap-2">
      <label htmlFor="contenido" className="text-sm font-medium">
        Mensaje
      </label>
      <textarea
        id="contenido"
        value={contenido}
        onChange={(event) => setContenido(event.target.value)}
        maxLength={2000}
        rows={3}
        placeholder="Escribe tu mensaje"
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {aviso && (
        <p role="status" aria-live="polite" className="text-sm text-muted">
          {aviso}
        </p>
      )}
      <Button type="submit" disabled={enviando}>
        {enviando ? "Enviando…" : "Enviar mensaje"}
      </Button>
    </form>
  );
}
