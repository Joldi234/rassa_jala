export type MessageValidation =
  | { ok: true; contenido: string }
  | { ok: false; error: string };

export type ConversationNameValidation =
  | { ok: true; nombre: string }
  | { ok: false; error: string };

export type ParticipantsValidation =
  | { ok: true; ids: number[] }
  | { ok: false; error: string };

export function validarContenidoMensaje(contenido: string): MessageValidation {
  const normalizado = contenido.trim();
  if (normalizado.length < 1 || normalizado.length > 2000) {
    return { ok: false, error: "El mensaje debe tener entre 1 y 2000 caracteres." };
  }
  return { ok: true, contenido: normalizado };
}

/** Los nombres se guardan en `nombre_override` para no perder el nombre original. */
export function validarNombreConversacion(nombre: string): ConversationNameValidation {
  const normalizado = nombre.trim();
  if (normalizado.length < 3 || normalizado.length > 100) {
    return { ok: false, error: "El nombre del grupo debe tener entre 3 y 100 caracteres." };
  }
  return { ok: true, nombre: normalizado };
}

/** El creador se incluye en la vista; el RPC valida que todos estén activos. */
export function validarParticipantes(ids: readonly number[]): ParticipantsValidation {
  const unicos = [...new Set(ids)];
  if (unicos.length < 2) {
    return { ok: false, error: "El grupo requiere al menos dos participantes." };
  }
  if (unicos.some((id) => !Number.isInteger(id) || id <= 0)) {
    return { ok: false, error: "Hay participantes no válidos." };
  }
  return { ok: true, ids: unicos };
}

export function puedeEditarMensaje(autor: number, emisor: number): boolean {
  return autor === emisor;
}
