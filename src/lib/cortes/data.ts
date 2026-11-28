import { requirePanelUser } from "@/lib/auth/roles";
import { isoDateInMexico } from "@/lib/week";
import { getServerClient } from "@/lib/supabase-server";

const CORTE_LIMIT = 100;

export type CashCutSummary = {
  id: number;
  fecha: string;
  real: number;
  teorico: number;
  diferencia: number;
  estado: string;
};

/** El panel filtra además por vendedor para no depender sólo de RLS. */
export async function listCortes(): Promise<CashCutSummary[]> {
  const context = await requirePanelUser();
  const supabase = await getServerClient();
  let query = supabase
    .from("corte")
    .select("id_corte, fecha, monto_real, monto_teorico, diferencia, estado")
    .order("fecha", { ascending: false })
    .limit(CORTE_LIMIT);
  if (!context.roles.includes("Admin")) {
    query = query.eq("fk_vendedor", context.profile.id_usuario);
  }
  const { data, error } = await query;
  if (error) throw new Error("No se pudieron cargar los cortes de caja.");

  return (data ?? []).map((corte) => ({
    id: corte.id_corte,
    fecha: corte.fecha,
    real: corte.monto_real,
    teorico: corte.monto_teorico,
    diferencia: corte.diferencia,
    estado: corte.estado,
  }));
}

/** Monto esperado del día en curso; el RPC aplica la misma regla del cierre. */
export async function theoreticalCash(fecha?: string): Promise<number> {
  await requirePanelUser();
  const supabase = await getServerClient();
  const { data, error } = await supabase.rpc("corte_teorico", {
    p_fecha: fecha ?? isoDateInMexico(),
  });
  if (error) throw new Error("No se pudo calcular el monto esperado.");
  return Number(data ?? 0);
}
