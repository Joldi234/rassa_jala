import { isoWeekRange } from "@/lib/week";

export const COMISION_RASSA = 0.1;
export const REFERENCE_MAX_LENGTH = 100;

export type PeriodValidation =
  | { ok: true; inicio: string; fin: string }
  | { ok: false; error: string };

/** La semana ISO pertenece a su año ISO, no al año natural del domingo. */
export function validarPeriodo(anio: number, semana: number): PeriodValidation {
  const range = isoWeekRange(anio, semana);
  if (!range) {
    return {
      ok: false,
      error: "La semana y el año no forman un periodo válido.",
    };
  }
  return { ok: true, inicio: range.start, fin: range.end };
}

/** Redondeo HALF_UP en centavos, igual que `round(numeric, 2)` en SQL. */
export function calcularComision(montoVentas: number): number {
  const centavos = Math.round(montoVentas * 100);
  return Math.round(centavos * COMISION_RASSA) / 100;
}

export function montoLiquidar(montoVentas: number, comision: number): number {
  return (Math.round(montoVentas * 100) - Math.round(comision * 100)) / 100;
}

export function canManageLiquidaciones(roles: readonly string[]): boolean {
  return roles.includes("Admin");
}

export type MarkPaidInput = { tipoPago: number; referencia?: string | null };

export function validarPagoLiquidacion(input: MarkPaidInput):
  | { ok: true; referencia: string }
  | { ok: false; error: string } {
  if (!Number.isInteger(input.tipoPago) || input.tipoPago <= 0) {
    return { ok: false, error: "Selecciona un método de pago." };
  }
  return {
    ok: true,
    referencia: (input.referencia ?? "").trim().slice(0, REFERENCE_MAX_LENGTH),
  };
}
