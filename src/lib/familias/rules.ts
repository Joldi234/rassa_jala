export type FamilyValidation =
  | { ok: true; nombre: string; detalle: string | null }
  | { ok: false; error: string };

export type MemberValidation =
  | { ok: true; id: number }
  | { ok: false; error: string };

/** Las familias se administran sólo desde el panel con rol Admin. */
export function puedeGestionarFamilias(roles: readonly string[]): boolean {
  return roles.includes("Admin");
}

/** La misma normalización y límites se aplican en el RPC de la migración 009. */
export function validarFamilia(nombre: string, detalle: string): FamilyValidation {
  const nombreNormalizado = nombre.trim();
  const detalleNormalizado = detalle.trim();

  if (nombreNormalizado.length < 3 || nombreNormalizado.length > 100) {
    return { ok: false, error: "El nombre de la familia debe tener entre 3 y 100 caracteres." };
  }
  if (detalleNormalizado.length > 300) {
    return { ok: false, error: "El detalle no puede superar 300 caracteres." };
  }

  return {
    ok: true,
    nombre: nombreNormalizado,
    detalle: detalleNormalizado || null,
  };
}

export function validarMiembro(id: number): MemberValidation {
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: "Selecciona un miembro válido." };
  }
  return { ok: true, id };
}
