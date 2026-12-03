import { getAdminClient } from "@/lib/supabase-server";

/** Tasa de IVA por defecto si la configuración no existe o es inválida. */
export const DEFAULT_IVA_RATE = 0.21;

/** Lee la tasa de IVA configurada (0 a 1). Solo servidor. */
export async function getIvaRate(): Promise<number> {
  const admin = getAdminClient();
  const { data } = await admin
    .from("configuracion")
    .select("valor")
    .eq("clave", "iva_rate")
    .maybeSingle();

  const rate = Number(data?.valor);
  if (!Number.isFinite(rate) || rate < 0 || rate > 1) return DEFAULT_IVA_RATE;
  return rate;
}
