"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePanelUser } from "@/lib/auth/roles";
import { getServerClient } from "@/lib/supabase-server";
import { isoDateInMexico } from "@/lib/week";
import {
  canManageCollections,
  validarRecoleccion,
  validarTransicion,
  type CollectionState,
} from "@/lib/recolecciones/rules";

const ROUTE = "/dashboard/recoleccion";

function fail(message: string): never {
  redirect(`${ROUTE}?error=${encodeURIComponent(message)}`);
}

function mensajeRpc(error: string): string {
  const texto = error.toLowerCase();
  if (texto.includes("ya tiene una recolección")) {
    return "Este agricultor ya tiene una recolección activa para esta fecha.";
  }
  if (texto.includes("stock") || texto.includes("agricultor activo")) return error;
  if (texto.includes("permiso") || texto.includes("solo un")) {
    return "No tienes permiso para gestionar recolecciones.";
  }
  return "No se pudo guardar la recolección. Intenta de nuevo.";
}

function datosFormulario(formData: FormData) {
  return {
    id: Number(formData.get("id")),
    agricultor: Number(formData.get("agricultor")),
    fecha: String(formData.get("fecha") ?? "").trim(),
    horaInicio: String(formData.get("hora_inicio") ?? "").trim(),
    horaFin: String(formData.get("hora_fin") ?? "").trim(),
    comentarios: String(formData.get("comentarios") ?? "").trim(),
  };
}

export async function programarRecoleccion(formData: FormData): Promise<void> {
  const context = await requirePanelUser();
  if (!canManageCollections(context.roles)) redirect("/market");
  const datos = datosFormulario(formData);
  const parsed = validarRecoleccion(
    datos.agricultor,
    datos.fecha,
    datos.horaInicio,
    datos.horaFin,
    isoDateInMexico(),
    false,
    datos.comentarios,
  );
  if (!parsed.ok) fail(parsed.error);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("programar_recoleccion", {
    p_agricultor: parsed.agricultor,
    p_fecha: parsed.fecha,
    p_hora_inicio: parsed.horaInicio,
    p_hora_fin: parsed.horaFin,
    p_comentarios: parsed.comentarios || null,
  });
  if (error) fail(mensajeRpc(error.message));

  revalidatePath(ROUTE);
  redirect(`${ROUTE}?ok=${encodeURIComponent("Recolección programada correctamente.")}`);
}

export async function editarRecoleccion(formData: FormData): Promise<void> {
  const context = await requirePanelUser();
  if (!canManageCollections(context.roles)) redirect("/market");
  const datos = datosFormulario(formData);
  if (!Number.isInteger(datos.id) || datos.id <= 0) fail("Selecciona una recolección válida.");
  const parsed = validarRecoleccion(
    datos.agricultor,
    datos.fecha,
    datos.horaInicio,
    datos.horaFin,
    isoDateInMexico(),
    true,
    datos.comentarios,
  );
  if (!parsed.ok) fail(parsed.error);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("editar_recoleccion", {
    p_id: datos.id,
    p_agricultor: parsed.agricultor,
    p_fecha: parsed.fecha,
    p_hora_inicio: parsed.horaInicio,
    p_hora_fin: parsed.horaFin,
    p_comentarios: parsed.comentarios || null,
  });
  if (error) fail(mensajeRpc(error.message));

  revalidatePath(ROUTE);
  redirect(`${ROUTE}/${datos.id}?ok=${encodeURIComponent("Recolección actualizada correctamente.")}`);
}

export async function cambiarEstadoRecoleccion(formData: FormData): Promise<void> {
  const context = await requirePanelUser();
  if (!canManageCollections(context.roles)) redirect("/market");
  const id = Number(formData.get("id"));
  const estado = String(formData.get("estado") ?? "").trim() as CollectionState;
  if (!Number.isInteger(id) || id <= 0) fail("Selecciona una recolección válida.");

  const supabase = await getServerClient();
  const { data: recoleccion } = await supabase
    .from("recoleccion")
    .select("estado, fecha_recoleccion")
    .eq("id_recoleccion", id)
    .maybeSingle();
  if (!recoleccion) fail("La recolección no existe.");

  const transicion = validarTransicion(
    recoleccion.estado as CollectionState,
    estado,
    recoleccion.fecha_recoleccion,
    isoDateInMexico(),
  );
  if (!transicion.ok) fail(transicion.error);

  const { error } = await supabase.rpc("cambiar_estado_recoleccion", {
    p_id: id,
    p_estado: estado,
  });
  if (error) fail(mensajeRpc(error.message));

  revalidatePath(ROUTE);
  redirect(`${ROUTE}/${id}?ok=${encodeURIComponent("Estado actualizado correctamente.")}`);
}

export async function cancelarRecoleccion(formData: FormData): Promise<void> {
  const context = await requirePanelUser();
  if (!canManageCollections(context.roles)) redirect("/market");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) fail("Selecciona una recolección válida.");

  const supabase = await getServerClient();
  const { data, error } = await supabase.rpc("cancelar_recoleccion", { p_id: id });
  if (error) fail(mensajeRpc(error.message));

  revalidatePath(ROUTE);
  redirect(
    `${ROUTE}/${id}?ok=${encodeURIComponent(
      data?.ya_cancelada
        ? "La recolección ya estaba cancelada."
        : "Recolección cancelada correctamente.",
    )}`,
  );
}
