"use client";

import { enviarMensaje } from "@/lib/chat/actions";
import { sincronizarPendientes, type SyncResult } from "@/lib/chat/offline-queue";

const MAX_INTENTOS = 4;
const ESPERA_BASE_MS = 500;

function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Reenvía la cola offline con reintentos acotados y retroceso exponencial.
 * El duplicado lo resuelve `sincronizarPendientes` como entrega confirmada.
 */
export async function reenviarMensajesPendientes(): Promise<SyncResult> {
  let resultado: SyncResult = { entregados: 0, pendientes: 0, fallidos: 0 };
  for (let intento = 0; intento < MAX_INTENTOS; intento += 1) {
    resultado = await sincronizarPendientes(async (pendiente) => {
      const enviado = await enviarMensaje(
        pendiente.conversacion,
        pendiente.contenido,
        pendiente.clave,
      );
      if (!enviado.ok) throw new Error(enviado.error);
    });
    if (resultado.fallidos === 0 || intento === MAX_INTENTOS - 1) return resultado;
    await esperar(ESPERA_BASE_MS * 2 ** intento);
  }
  return resultado;
}
