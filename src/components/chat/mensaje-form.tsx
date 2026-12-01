"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { enviarMensaje } from "@/lib/chat/actions";
import { encolarMensaje } from "@/lib/chat/offline-queue";
import { validarContenidoMensaje } from "@/lib/chat/rules";

export function MensajeForm({ conversacion }: { conversacion: number }) {
  const router = useRouter();
  const [contenido, setContenido] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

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
        await encolarMensaje(conversacion, validado.contenido, clave);
        setContenido("");
        setAviso("No se pudo enviar el mensaje. Quedó guardado para reintentarlo.");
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
