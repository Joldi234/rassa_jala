export type WasteValidation =
  | { ok: true; cantidad: number; motivo: string; comentarios: string | null }
  | { ok: false; error: string };

export function canManageWastes(roles: readonly string[]): boolean {
  return roles.includes("Admin") || roles.includes("Vendedor");
}

export function canViewWasteSummary(roles: readonly string[]): boolean {
  return roles.includes("Admin");
}

export function validarMerma(
  cantidad: number,
  motivo: string,
  comentarios: string,
): WasteValidation {
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    return { ok: false, error: "La cantidad mermada debe ser un entero positivo." };
  }
  const texto = motivo.trim();
  if (!texto || texto.length > 300) {
    return {
      ok: false,
      error: "El motivo es obligatorio y no puede superar 300 caracteres.",
    };
  }
  return {
    ok: true,
    cantidad,
    motivo: texto,
    comentarios: comentarios.trim() || null,
  };
}

export function etiquetaPeriodo(periodo: string, agrupar: string): string {
  if (agrupar !== "semana") return periodo;
  const [anio, semana] = periodo.split("-");
  return `Semana ${Number(semana)} de ${anio}`;
}
