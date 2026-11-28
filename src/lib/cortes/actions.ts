"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePanelUser } from "@/lib/auth/roles";
import {
  canRegisterCorte,
  validarCorte,
} from "@/lib/cortes/rules";
import { getServerClient } from "@/lib/supabase-server";
import { isoDateInMexico } from "@/lib/week";

const ROUTE = "/dashboard/cortes";

function fail(message: string): never {
  redirect(`${ROUTE}?error=${encodeURIComponent(message)}`);
}

export async function registrarCorte(formData: FormData): Promise<void> {
  const context = await requirePanelUser();
  if (!canRegisterCorte(context.roles)) redirect("/market");

  const montoReal = Number(String(formData.get("monto_real") ?? "").trim());
  const fecha = String(formData.get("fecha") ?? "").trim() || isoDateInMexico();
  const parsed = validarCorte(montoReal, fecha);
  if (!parsed.ok) fail(parsed.error);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("registrar_corte", {
    p_monto_real: parsed.montoReal,
    p_fecha: parsed.fecha,
  });
  if (error) {
    const text = error.message.toLowerCase();
    if (text.includes("ya existe")) {
      fail("Ya existe un corte de caja para esta fecha.");
    }
    if (text.includes("permiso")) {
      fail("No tienes permiso para registrar un corte de caja.");
    }
    fail("No se pudo registrar el corte. Intenta de nuevo.");
  }

  revalidatePath(ROUTE);
  redirect(`${ROUTE}?ok=${encodeURIComponent("Corte de caja registrado correctamente.")}`);
}
