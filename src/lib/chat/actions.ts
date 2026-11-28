"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMarketUser } from "@/lib/auth/roles";
import {
  puedeEditarMensaje,
  validarContenidoMensaje,
  validarNombreConversacion,
  validarParticipantes,
} from "@/lib/chat/rules";
import { getServerClient } from "@/lib/supabase-server";

const ROUTE = "/market/chat";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type SendResult = { ok: true; id: number } | { ok: false; error: string };

function fail(message: string): never {
  redirect(`${ROUTE}?error=${encodeURIComponent(message)}`);
}

function ok(message: string, ruta: string): never {
  redirect(`${ruta}?ok=${encodeURIComponent(message)}`);
}

function entero(valor: FormDataEntryValue | null): number {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : 0;
}

function mensajeRpc(error: string): string {
  const texto = error.toLowerCase();
  if (texto.includes("integrante") || texto.includes("permiso") || texto.includes("sólo")) {
    return "No tienes permiso para realizar esta acción en el chat.";
  }
  if (texto.includes("mensaje debe tener")) {
    return "El mensaje debe tener entre 1 y 2000 caracteres.";
  }
  if (texto.includes("nombre del grupo")) {
    return "El nombre del grupo debe tener entre 3 y 100 caracteres.";
  }
  if (texto.includes("activo") || texto.includes("otro usuario")) {
    return "Los participantes deben ser usuarios activos.";
  }
  return "No se pudo completar la operación. Intenta de nuevo.";
}

/** Resultado explícito: la cola offline necesita el error y no debe navegar. */
export async function enviarMensaje(
  conversacion: number,
  contenido: string,
  claveCliente: string | null,
): Promise<SendResult> {
  await requireMarketUser();
  if (!Number.isInteger(conversacion) || conversacion <= 0) {
    return { ok: false, error: "Selecciona una conversación válida." };
  }
  const validado = validarContenidoMensaje(contenido);
  if (!validado.ok) return { ok: false, error: validado.error };
  if (claveCliente !== null && !UUID.test(claveCliente)) {
    return { ok: false, error: "La clave del mensaje no es válida." };
  }

  const supabase = await getServerClient();
  const { data, error } = await supabase.rpc("enviar_mensaje", {
    p_conversacion: conversacion,
    p_contenido: validado.contenido,
    p_clave_cliente: claveCliente,
  });
  if (error) {
    const texto = error.message.toLowerCase();
    if (
      texto.includes("duplicate key") ||
      texto.includes("23505") ||
      texto.includes("clave_cliente")
    ) {
      return { ok: false, error: "El mensaje ya fue enviado." };
    }
    return { ok: false, error: mensajeRpc(error.message) };
  }
  if (data === null) return { ok: false, error: "No se pudo enviar el mensaje." };

  revalidatePath(ROUTE);
  revalidatePath(`${ROUTE}/${conversacion}`);
  return { ok: true, id: data };
}

export async function crearConversacionPrivada(formData: FormData): Promise<void> {
  const context = await requireMarketUser();
  const otro = entero(formData.get("otro"));
  if (!otro) fail("Selecciona un usuario válido.");
  if (otro === context.profile.id_usuario) fail("No puedes iniciar un chat contigo mismo.");
  const participantes = validarParticipantes([context.profile.id_usuario, otro]);
  if (!participantes.ok) fail(participantes.error);

  const supabase = await getServerClient();
  const { data, error } = await supabase.rpc("crear_conversacion_privada", {
    p_otro: otro,
  });
  if (error || data === null) fail(mensajeRpc(error?.message ?? ""));

  revalidatePath(ROUTE);
  ok("Conversación privada lista.", `${ROUTE}/${data}`);
}

export async function crearConversacionGrupal(formData: FormData): Promise<void> {
  const context = await requireMarketUser();
  const usuarios = formData
    .getAll("usuarios")
    .map((valor) => entero(valor))
    .filter((id) => id > 0);
  const participantes = validarParticipantes([context.profile.id_usuario, ...usuarios]);
  if (!participantes.ok) fail(participantes.error);
  const nombre = validarNombreConversacion(String(formData.get("nombre") ?? ""));
  if (!nombre.ok) fail(nombre.error);

  const supabase = await getServerClient();
  const { data, error } = await supabase.rpc("crear_conversacion_grupal", {
    p_nombre: nombre.nombre,
    p_usuarios: participantes.ids,
  });
  if (error || data === null) fail(mensajeRpc(error?.message ?? ""));

  revalidatePath(ROUTE);
  ok("Grupo creado correctamente.", `${ROUTE}/${data}`);
}

export async function editarMensaje(formData: FormData): Promise<void> {
  const context = await requireMarketUser();
  const id = entero(formData.get("mensaje"));
  const conversacion = entero(formData.get("conversacion"));
  if (!id || !conversacion) fail("Selecciona un mensaje válido.");
  const validado = validarContenidoMensaje(String(formData.get("contenido") ?? ""));
  if (!validado.ok) fail(validado.error);

  const supabase = await getServerClient();
  const { data: mensaje } = await supabase
    .from("mensaje")
    .select("fk_emisor, fk_conversacion, estado")
    .eq("id_mensaje", id)
    .maybeSingle();
  if (
    !mensaje ||
    mensaje.fk_conversacion !== conversacion ||
    !mensaje.estado ||
    !puedeEditarMensaje(mensaje.fk_emisor, context.profile.id_usuario)
  ) {
    fail("Sólo el autor puede editar el mensaje.");
  }

  const { error } = await supabase.rpc("editar_mensaje", {
    p_mensaje: id,
    p_contenido: validado.contenido,
  });
  if (error) fail(mensajeRpc(error.message));

  revalidatePath(ROUTE);
  revalidatePath(`${ROUTE}/${conversacion}`);
  ok("Mensaje actualizado.", `${ROUTE}/${conversacion}`);
}

export async function marcarMensajesLeidos(formData: FormData): Promise<void> {
  await requireMarketUser();
  const conversacion = entero(formData.get("conversacion"));
  if (!conversacion) fail("Selecciona una conversación válida.");

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("marcar_mensajes_leidos", {
    p_conversacion: conversacion,
  });
  if (error) fail(mensajeRpc(error.message));

  revalidatePath(ROUTE);
  revalidatePath(`${ROUTE}/${conversacion}`);
  ok("Mensajes marcados como leídos.", `${ROUTE}/${conversacion}`);
}

export async function renombrarConversacion(formData: FormData): Promise<void> {
  await requireMarketUser();
  const conversacion = entero(formData.get("conversacion"));
  if (!conversacion) fail("Selecciona una conversación válida.");
  const nombre = validarNombreConversacion(String(formData.get("nombre") ?? ""));
  if (!nombre.ok) fail(nombre.error);

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("renombrar_conversacion", {
    p_conversacion: conversacion,
    p_nombre: nombre.nombre,
  });
  if (error) fail(mensajeRpc(error.message));

  revalidatePath(ROUTE);
  revalidatePath(`${ROUTE}/${conversacion}`);
  ok("Nombre del grupo actualizado.", `${ROUTE}/${conversacion}`);
}

export async function agregarIntegrante(formData: FormData): Promise<void> {
  await requireMarketUser();
  const conversacion = entero(formData.get("conversacion"));
  const usuario = entero(formData.get("usuario"));
  if (!conversacion || !usuario) fail("Selecciona una conversación y un usuario válidos.");

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("agregar_integrante_conversacion", {
    p_conversacion: conversacion,
    p_usuario: usuario,
  });
  if (error) fail(mensajeRpc(error.message));

  revalidatePath(ROUTE);
  revalidatePath(`${ROUTE}/${conversacion}`);
  ok("Integrante agregado al grupo.", `${ROUTE}/${conversacion}`);
}

export async function removerIntegrante(formData: FormData): Promise<void> {
  await requireMarketUser();
  const conversacion = entero(formData.get("conversacion"));
  const usuario = entero(formData.get("usuario"));
  if (!conversacion || !usuario) fail("Selecciona una conversación y un usuario válidos.");

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("remover_integrante_conversacion", {
    p_conversacion: conversacion,
    p_usuario: usuario,
  });
  if (error) fail(mensajeRpc(error.message));

  revalidatePath(ROUTE);
  revalidatePath(`${ROUTE}/${conversacion}`);
  ok("Integrante removido del grupo.", `${ROUTE}/${conversacion}`);
}
