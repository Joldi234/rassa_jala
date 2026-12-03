"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePanelUser } from "@/lib/auth/roles";
import { getServerClient } from "@/lib/supabase-server";

const ROUTE = "/dashboard/configuracion";

function finish(params: string): never {
  revalidatePath(ROUTE);
  revalidatePath("/market/carrito");
  redirect(`${ROUTE}?${params}`);
}

export async function updateIvaRate(formData: FormData): Promise<void> {
  const context = await requirePanelUser();
  if (!context.roles.includes("Admin")) redirect("/market");

  const raw = String(formData.get("iva_porcentaje") ?? "").trim().replace(",", ".");
  const porcentaje = Number(raw);
  if (
    !Number.isFinite(porcentaje) ||
    porcentaje < 0 ||
    porcentaje > 100 ||
    Math.abs(Math.round(porcentaje * 100) - porcentaje * 100) > 1e-6
  ) {
    finish(`error=${encodeURIComponent("El IVA debe estar entre 0 y 100 con máximo dos decimales.")}`);
  }

  const rate = (porcentaje / 100).toFixed(4);
  const supabase = await getServerClient();
  const { error } = await supabase
    .from("configuracion")
    .upsert(
      { clave: "iva_rate", valor: rate, actualizado_en: new Date().toISOString() },
      { onConflict: "clave" },
    );
  if (error) {
    finish(`error=${encodeURIComponent("No se pudo guardar la configuración.")}`);
  }

  finish(`ok=${encodeURIComponent("Tasa de IVA actualizada.")}`);
}
