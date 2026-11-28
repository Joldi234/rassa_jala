const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_AMOUNT = 99_999_999.99;

export type CorteValidation =
  | { ok: true; montoReal: number; fecha: string }
  | { ok: false; error: string };

export function validarCorte(montoReal: number, fecha: string): CorteValidation {
  if (!Number.isFinite(montoReal) || montoReal < 0 || montoReal > MAX_AMOUNT) {
    return { ok: false, error: "El monto contado debe ser un número positivo." };
  }
  if (!ISO_DATE.test(fecha)) {
    return { ok: false, error: "Selecciona una fecha válida." };
  }
  const millis = Date.parse(`${fecha}T00:00:00Z`);
  if (Number.isNaN(millis) || new Date(millis).toISOString().slice(0, 10) !== fecha) {
    return { ok: false, error: "Selecciona una fecha válida." };
  }
  return { ok: true, montoReal: Math.round(montoReal * 100) / 100, fecha };
}

export function canRegisterCorte(roles: readonly string[]): boolean {
  return roles.includes("Admin") || roles.includes("Vendedor");
}
