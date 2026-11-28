"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/roles";
import {
  validarPagoLiquidacion,
  validarPeriodo,
} from "@/lib/liquidaciones/rules";
import { getServerClient } from "@/lib/supabase-server";

const ROUTE = "/dashboard/liquidaciones";

function fail(route: string, message: string): never {
  redirect(`${route}?error=${encodeURIComponent(message)}`);
}

function readNumber(formData: FormData, key: string): number {
  return Number(String(formData.get(key) ?? "").trim());
}

function errorMessage(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("ya existe")) {
    return "Ya existe una liquidación para este agricultor y periodo.";
  }
  if (text.includes("periodo")) return "La semana y el año no son válidos.";
  if (text.includes("no tiene monto")) return "La liquidación no tiene monto por pagar.";
  if (text.includes("ya está marcada")) return message;
  if (text.includes("metodo") || text.includes("método")) {
    return "Selecciona un método de pago válido.";
  }
  return "No se pudo completar la operación. Intenta de nuevo.";
}

export async function calcularLiquidacion(formData: FormData): Promise<void> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  if (!context.roles.includes("Admin")) redirect("/market");

  const agricultor = readNumber(formData, "id_agricultor");
  const anio = readNumber(formData, "anio");
  const semana = readNumber(formData, "semana");

  if (!Number.isInteger(agricultor) || agricultor <= 0) {
    fail(ROUTE, "Selecciona un agricultor.");
  }
  const periodo = validarPeriodo(anio, semana);
  if (!periodo.ok) fail(ROUTE, periodo.error);

  const supabase = await getServerClient();
  const { data, error } = await supabase.rpc("calcular_liquidacion", {
    p_agricultor: agricultor,
    p_anio: anio,
    p_semana: semana,
  });
  if (error || !data) fail(ROUTE, errorMessage(error?.message ?? ""));

  revalidatePath(ROUTE);
  redirect(`${ROUTE}/${data.id_liquidacion}`);
}

export async function marcarLiquidacionPagada(formData: FormData): Promise<void> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  if (!context.roles.includes("Admin")) redirect("/market");

  const liquidacion = readNumber(formData, "id_liquidacion");
  if (!Number.isInteger(liquidacion) || liquidacion <= 0) {
    fail(ROUTE, "La liquidación no es válida.");
  }
  const route = `${ROUTE}/${liquidacion}`;
  const tipoPago = readNumber(formData, "id_tipo_pago");
  const parsed = validarPagoLiquidacion({
    tipoPago,
    referencia: String(formData.get("referencia") ?? ""),
  });
  if (!parsed.ok) fail(route, parsed.error);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("marcar_liquidacion_pagada", {
    p_liquidacion: liquidacion,
    p_tipo: tipoPago,
    p_referencia: parsed.referencia,
  });
  if (error) fail(route, errorMessage(error.message));

  revalidatePath(ROUTE);
  revalidatePath(route);
  redirect(`${route}?ok=${encodeURIComponent("La liquidación quedó marcada como pagada.")}`);
}
