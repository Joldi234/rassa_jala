"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePanelUser } from "@/lib/auth/roles";
import {
  puedeGestionarFamilias,
  validarFamilia,
  validarMiembro,
} from "@/lib/familias/rules";
import { getServerClient } from "@/lib/supabase-server";

const ROUTE = "/dashboard/familias";

function fail(mensaje: string, id?: number): never {
  const destino = id ? `${ROUTE}/${id}` : ROUTE;
  redirect(`${destino}?error=${encodeURIComponent(mensaje)}`);
}

function terminar(mensaje: string, id?: number): never {
  revalidatePath(ROUTE);
  if (id) revalidatePath(`${ROUTE}/${id}`);
  const destino = id ? `${ROUTE}/${id}` : ROUTE;
  redirect(`${destino}?ok=${encodeURIComponent(mensaje)}`);
}

async function autorizar(): Promise<void> {
  const context = await requirePanelUser();
  if (!puedeGestionarFamilias(context.roles)) redirect("/market");
}

function texto(formData: FormData, campo: string): string {
  return String(formData.get(campo) ?? "").trim();
}

function idFamilia(formData: FormData): number {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) fail("Selecciona una familia válida.");
  return id;
}

function mensajeRpc(error: string): string {
  const textoError = error.toLowerCase();
  if (
    textoError.includes("nombre de la familia") ||
    textoError.includes("detalle") ||
    textoError.includes("ya pertenece") ||
    textoError.includes("jefe activo")
  ) {
    return error;
  }
  if (textoError.includes("permiso") || textoError.includes("administrador")) {
    return "No tienes permiso para gestionar familias.";
  }
  if (textoError.includes("no encontrada")) return "La familia no existe.";
  if (textoError.includes("miembro activo")) {
    return "El usuario debe ser miembro activo de la familia.";
  }
  if (textoError.includes("activo")) return "El usuario debe estar activo.";
  return "No se pudo guardar la familia. Intenta de nuevo.";
}

export async function crearFamilia(formData: FormData): Promise<void> {
  await autorizar();
  const parsed = validarFamilia(texto(formData, "nombre"), texto(formData, "detalle"));
  if (!parsed.ok) fail(parsed.error);
  const jefe = validarMiembro(Number(formData.get("jefe")));
  if (!jefe.ok) fail(jefe.error);

  const supabase = await getServerClient();
  const { data, error } = await supabase.rpc("crear_familia", {
    p_nombre: parsed.nombre,
    p_detalle: parsed.detalle ?? "",
    p_jefe: jefe.id,
  });
  if (error) fail(mensajeRpc(error.message));

  terminar("Familia creada correctamente.", data ?? undefined);
}

export async function actualizarFamilia(formData: FormData): Promise<void> {
  await autorizar();
  const id = idFamilia(formData);
  const parsed = validarFamilia(texto(formData, "nombre"), texto(formData, "detalle"));
  if (!parsed.ok) fail(parsed.error, id);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("actualizar_familia", {
    p_id: id,
    p_nombre: parsed.nombre,
    p_detalle: parsed.detalle ?? "",
  });
  if (error) fail(mensajeRpc(error.message), id);

  terminar("Familia actualizada correctamente.", id);
}

export async function eliminarFamilia(formData: FormData): Promise<void> {
  await autorizar();
  const id = idFamilia(formData);
  const permanente = texto(formData, "permanente") === "true";

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("eliminar_familia", {
    p_id: id,
    p_permanente: permanente,
  });
  if (error) fail(mensajeRpc(error.message), id);

  terminar(
    permanente ? "Familia eliminada definitivamente." : "Familia desactivada correctamente.",
    permanente ? undefined : id,
  );
}

export async function restaurarFamilia(formData: FormData): Promise<void> {
  await autorizar();
  const id = idFamilia(formData);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("restaurar_familia", { p_id: id });
  if (error) fail(mensajeRpc(error.message), id);

  terminar("Familia restaurada correctamente.", id);
}

export async function cambiarJefeFamilia(formData: FormData): Promise<void> {
  await autorizar();
  const id = idFamilia(formData);
  const usuario = validarMiembro(Number(formData.get("usuario")));
  if (!usuario.ok) fail(usuario.error, id);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("cambiar_jefe_familia", {
    p_id: id,
    p_usuario: usuario.id,
  });
  if (error) fail(mensajeRpc(error.message), id);

  terminar("Jefe de familia asignado correctamente.", id);
}

export async function agregarMiembroFamilia(formData: FormData): Promise<void> {
  await autorizar();
  const id = idFamilia(formData);
  const usuario = validarMiembro(Number(formData.get("usuario")));
  if (!usuario.ok) fail(usuario.error, id);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("agregar_miembro_familia", {
    p_id: id,
    p_usuario: usuario.id,
  });
  if (error) fail(mensajeRpc(error.message), id);

  terminar("Miembro agregado correctamente.", id);
}

export async function removerMiembroFamilia(formData: FormData): Promise<void> {
  await autorizar();
  const id = idFamilia(formData);
  const usuario = validarMiembro(Number(formData.get("usuario")));
  if (!usuario.ok) fail(usuario.error, id);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("remover_miembro_familia", {
    p_id: id,
    p_usuario: usuario.id,
  });
  if (error) fail(mensajeRpc(error.message), id);

  terminar("Miembro removido correctamente.", id);
}
