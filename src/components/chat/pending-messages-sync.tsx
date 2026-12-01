"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { reenviarMensajesPendientes } from "@/lib/chat/sync";

const INTERVALO_MS = 30_000;

/** Reenvía la cola de chat desde el layout de la aplicación, no sólo al montar el compositor. */
export function PendingMessagesSync() {
  const router = useRouter();
  const [aviso, setAviso] = useState<string | null>(null);

  const sincronizar = useCallback(async () => {
    try {
      const resultado = await reenviarMensajesPendientes();
      if (resultado.entregados === 0) return;
      setAviso(
        `Se enviaron ${resultado.entregados} mensaje(s) pendiente(s). Quedan ${resultado.pendientes} por enviar.`,
      );
      router.refresh();
    } catch {
      setAviso("No se pudieron sincronizar los mensajes guardados. Se intentará de nuevo.");
    }
  }, [router]);

  useEffect(() => {
    const inicial = window.setTimeout(() => {
      void sincronizar();
    }, 0);
    window.addEventListener("online", sincronizar);
    const intervalo = window.setInterval(() => {
      void sincronizar();
    }, INTERVALO_MS);
    return () => {
      window.clearTimeout(inicial);
      window.removeEventListener("online", sincronizar);
      window.clearInterval(intervalo);
    };
  }, [sincronizar]);

  if (!aviso) return null;
  return (
    <p role="status" aria-live="polite" className="px-4 pt-2 text-sm text-muted">
      {aviso}
    </p>
  );
}
