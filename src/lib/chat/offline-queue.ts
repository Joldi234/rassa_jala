"use client";

const DB_NAME = "rassa-chat";
const STORE = "mensajes-pendientes";

export type PendingMessage = {
  clave: string;
  conversacion: number;
  contenido: string;
  creadoEn: string;
};

function abrirBase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("El almacenamiento offline no está disponible."));
      return;
    }
    const solicitud = indexedDB.open(DB_NAME, 1);
    solicitud.onupgradeneeded = () => {
      const base = solicitud.result;
      if (!base.objectStoreNames.contains(STORE)) {
        base.createObjectStore(STORE, { keyPath: "clave" });
      }
    };
    solicitud.onsuccess = () => resolve(solicitud.result);
    solicitud.onerror = () =>
      reject(solicitud.error ?? new Error("No se pudo abrir la cola de mensajes."));
  });
}

async function escribir(
  modo: IDBTransactionMode,
  accion: (store: IDBObjectStore) => void,
): Promise<void> {
  const base = await abrirBase();
  return new Promise((resolve, reject) => {
    const transaccion = base.transaction(STORE, modo);
    accion(transaccion.objectStore(STORE));
    transaccion.oncomplete = () => {
      base.close();
      resolve();
    };
    transaccion.onerror = () =>
      reject(transaccion.error ?? new Error("No se pudo guardar el mensaje."));
  });
}

async function leer<T>(accion: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const base = await abrirBase();
  return new Promise((resolve, reject) => {
    const transaccion = base.transaction(STORE, "readonly");
    const solicitud = accion(transaccion.objectStore(STORE));
    solicitud.onsuccess = () => resolve(solicitud.result);
    solicitud.onerror = () =>
      reject(solicitud.error ?? new Error("No se pudo leer la cola de mensajes."));
    transaccion.oncomplete = () => base.close();
  });
}

export async function encolarMensaje(
  conversacion: number,
  contenido: string,
  clave: string = crypto.randomUUID(),
): Promise<PendingMessage> {
  const pendiente: PendingMessage = {
    clave,
    conversacion,
    contenido,
    creadoEn: new Date().toISOString(),
  };
  await escribir("readwrite", (store) => {
    store.put(pendiente);
  });
  return pendiente;
}

export async function listarPendientes(): Promise<PendingMessage[]> {
  const pendientes = await leer<PendingMessage[]>((store) => store.getAll());
  return pendientes.sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
}

export async function eliminarPendiente(clave: string): Promise<void> {
  await escribir("readwrite", (store) => {
    store.delete(clave);
  });
}

function esDuplicado(error: unknown): boolean {
  const texto = error instanceof Error ? error.message : String(error);
  return /duplicate key|23505|clave_cliente|ya fue enviado/i.test(texto);
}

export async function sincronizarPendientes(
  enviar: (pendiente: PendingMessage) => Promise<void>,
): Promise<{ entregados: number; pendientes: number }> {
  const pendientes = await listarPendientes();
  let entregados = 0;
  for (const pendiente of pendientes) {
    try {
      await enviar(pendiente);
    } catch (error) {
      if (!esDuplicado(error)) continue;
    }
    await eliminarPendiente(pendiente.clave);
    entregados += 1;
  }
  return { entregados, pendientes: pendientes.length - entregados };
}
