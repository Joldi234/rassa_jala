export type CollectionState =
  | "pendiente"
  | "en_ruta"
  | "recolectado"
  | "cancelado";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export type CollectionValidation =
  | {
      ok: true;
      agricultor: number;
      fecha: string;
      horaInicio: string | null;
      horaFin: string | null;
      comentarios: string | null;
    }
  | { ok: false; error: string };

export function canManageCollections(roles: readonly string[]): boolean {
  return roles.includes("Admin") || roles.includes("Vendedor");
}

export function validarRecoleccion(
  agricultor: number,
  fecha: string,
  horaInicio: string,
  horaFin: string,
  hoy: string,
  permitirPasada = false,
  comentarios = "",
): CollectionValidation {
  if (!Number.isInteger(agricultor) || agricultor <= 0) {
    return { ok: false, error: "Selecciona un agricultor." };
  }
  if (!ISO_DATE.test(fecha) || Number.isNaN(Date.parse(`${fecha}T00:00:00Z`))) {
    return { ok: false, error: "Selecciona una fecha válida." };
  }
  if (!permitirPasada && fecha < hoy) {
    return { ok: false, error: "La fecha de recolección no puede ser pasada." };
  }

  const inicio = horaInicio.trim();
  const fin = horaFin.trim();
  if (Boolean(inicio) !== Boolean(fin)) {
    return { ok: false, error: "Indica ambas horas de recolección." };
  }
  if (inicio && (!ISO_TIME.test(inicio) || !ISO_TIME.test(fin))) {
    return { ok: false, error: "Indica horas válidas en formato de 24 horas." };
  }
  if (inicio && fin <= inicio) {
    return { ok: false, error: "La hora de fin debe ser mayor a la de inicio." };
  }

  return {
    ok: true,
    agricultor,
    fecha,
    horaInicio: inicio || null,
    horaFin: fin || null,
    comentarios: comentarios.trim() || null,
  };
}

export type TransitionValidation = { ok: true } | { ok: false; error: string };

/** La transición se valida también en el RPC; esta función da feedback inmediato. */
export function validarTransicion(
  estado: CollectionState,
  destino: CollectionState,
  fecha: string,
  hoy: string,
): TransitionValidation {
  if (estado === destino) {
    return { ok: false, error: "La recolección ya está en ese estado." };
  }
  if (estado === "pendiente" && destino === "en_ruta" && fecha < hoy) {
    return { ok: false, error: "No se puede iniciar una ruta en fecha pasada." };
  }
  if (estado === "pendiente" && destino === "recolectado" && fecha >= hoy) {
    return {
      ok: false,
      error: "Solo se puede completar directamente una recolección pasada.",
    };
  }
  if (estado === "pendiente" && (destino === "en_ruta" || destino === "cancelado")) {
    return { ok: true };
  }
  if (estado === "pendiente" && destino === "recolectado") return { ok: true };
  if (estado === "en_ruta" && (destino === "recolectado" || destino === "cancelado")) {
    return { ok: true };
  }
  return { ok: false, error: "Transición de recolección no permitida." };
}

export function puedeEditar(estado: CollectionState): boolean {
  return estado === "pendiente";
}
