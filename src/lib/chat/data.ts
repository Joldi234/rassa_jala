import { requireMarketUser } from "@/lib/auth/roles";
import { getServerClient } from "@/lib/supabase-server";
import { ordenarMensajesAscendente } from "@/lib/chat/rules";
import { listActiveUsers } from "@/lib/usuarios/data";

const LIMIT = 200;

export type ConversationKind = "privada" | "grupal";

export type ConversationSummary = {
  id: number;
  nombre: string;
  tipo: ConversationKind;
  esFamilia: boolean;
  ultimoMensaje: string | null;
  ultimoMensajeEn: string | null;
  noLeidos: number;
};

export type ConversationMember = {
  id: number;
  nombre: string;
  rol: string;
};

export type ConversationMessage = {
  id: number;
  autorId: number;
  autor: string;
  contenido: string;
  creadoEn: string;
  editadoEn: string | null;
  leido: boolean;
};

export type ConversationDetail = {
  id: number;
  nombre: string;
  tipo: ConversationKind;
  esFamilia: boolean;
  integrantes: ConversationMember[];
  mensajes: ConversationMessage[];
};

type ConversacionRow = {
  id_conversacion: number;
  nombre: string | null;
  tipo: boolean;
  fk_familia: number | null;
  nombre_override: string | null;
};

type MiembroRow = { fk_conversacion: number; fk_usuario: number };

/** El nombre original de familia no se pierde al renombrar el chat. */
function nombreConversacion(
  conversacion: ConversacionRow,
  nombreFamilia: string | null,
  miembros: MiembroRow[],
  nombres: Map<number, string>,
  yo: number,
): string {
  if (conversacion.nombre_override) return conversacion.nombre_override;
  if (conversacion.fk_familia !== null && nombreFamilia) return nombreFamilia;
  if (conversacion.nombre) return conversacion.nombre;
  if (!conversacion.tipo) {
    const otro = miembros.find((miembro) => miembro.fk_usuario !== yo);
    if (otro) return nombres.get(otro.fk_usuario) ?? `#${otro.fk_usuario}`;
  }
  return `Conversación #${conversacion.id_conversacion}`;
}

export async function listConversaciones(): Promise<ConversationSummary[]> {
  const context = await requireMarketUser();
  const supabase = await getServerClient();
  const { data: conversaciones, error } = await supabase
    .from("conversacion")
    .select("*")
    .eq("estado", true)
    .order("creado_en", { ascending: false })
    .limit(LIMIT);
  if (error) throw new Error("No se pudieron cargar las conversaciones.");
  const ids = (conversaciones ?? []).map((conversacion) => conversacion.id_conversacion);
  if (ids.length === 0) return [];

  const { data: miembros, error: miembrosError } = await supabase
    .from("integrantes")
    .select("fk_conversacion, fk_usuario")
    .in("fk_conversacion", ids)
    .eq("estado", true);
  if (miembrosError) throw new Error("No se pudieron cargar los integrantes.");

  // shortcut: un solo barrido de 2000 mensajes; historiales más largos pueden perder conteos.
  const { data: mensajes, error: mensajesError } = await supabase
    .from("mensaje")
    .select("fk_conversacion, fk_emisor, contenido, creado_en, leido")
    .in("fk_conversacion", ids)
    .eq("estado", true)
    .order("creado_en", { ascending: false })
    .limit(LIMIT * 10);
  if (mensajesError) throw new Error("No se pudieron cargar los mensajes.");

  const familiaIds = [
    ...new Set(
      (conversaciones ?? [])
        .map((conversacion) => conversacion.fk_familia)
        .filter((id): id is number => id !== null),
    ),
  ];
  const nombresFamilia = new Map<number, string>();
  if (familiaIds.length > 0) {
    const { data: familias, error: familiasError } = await supabase
      .from("familia")
      .select("id_familia, nombre_familia")
      .in("id_familia", familiaIds);
    if (familiasError) throw new Error("No se pudieron cargar las familias.");
    for (const familia of familias ?? []) {
      nombresFamilia.set(familia.id_familia, familia.nombre_familia);
    }
  }

  const usuarios = await listActiveUsers();
  const nombres = new Map(usuarios.map((usuario) => [usuario.id, usuario.nombre] as const));
  const ultimos = new Map<number, { contenido: string | null; creado_en: string }>();
  const noLeidos = new Map<number, number>();
  for (const mensaje of mensajes ?? []) {
    if (!ultimos.has(mensaje.fk_conversacion)) {
      ultimos.set(mensaje.fk_conversacion, mensaje);
    }
    if (!mensaje.leido && mensaje.fk_emisor !== context.profile.id_usuario) {
      noLeidos.set(
        mensaje.fk_conversacion,
        (noLeidos.get(mensaje.fk_conversacion) ?? 0) + 1,
      );
    }
  }

  return (conversaciones ?? []).map((conversacion) => {
    const ultimo = ultimos.get(conversacion.id_conversacion);
    return {
      id: conversacion.id_conversacion,
      nombre: nombreConversacion(
        conversacion,
        nombresFamilia.get(conversacion.fk_familia ?? -1) ?? null,
        (miembros ?? []).filter(
          (miembro) => miembro.fk_conversacion === conversacion.id_conversacion,
        ),
        nombres,
        context.profile.id_usuario,
      ),
      tipo: conversacion.tipo ? "grupal" : "privada",
      esFamilia: conversacion.fk_familia !== null,
      ultimoMensaje: ultimo?.contenido ?? null,
      ultimoMensajeEn: ultimo?.creado_en ?? null,
      noLeidos: noLeidos.get(conversacion.id_conversacion) ?? 0,
    };
  });
}

export async function getConversacionDetalle(id: number): Promise<ConversationDetail | null> {
  const context = await requireMarketUser();
  const supabase = await getServerClient();
  const { data: conversacion, error } = await supabase
    .from("conversacion")
    .select("*")
    .eq("id_conversacion", id)
    .eq("estado", true)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar la conversación.");
  if (!conversacion) return null;

  const [{ data: miembros, error: miembrosError }, { data: mensajes, error: mensajesError }] =
    await Promise.all([
      supabase
        .from("integrantes")
        .select("fk_usuario, rol")
        .eq("fk_conversacion", id)
        .eq("estado", true),
      supabase
        .from("mensaje")
        .select("*")
        .eq("fk_conversacion", id)
        .eq("estado", true)
        .order("creado_en", { ascending: false })
        .order("id_mensaje", { ascending: false })
        // shortcut: el detalle muestra los últimos 1000 mensajes; paginar si crece.
        .limit(LIMIT * 5),
    ]);
  if (miembrosError) throw new Error("No se pudieron cargar los integrantes.");
  if (mensajesError) throw new Error("No se pudieron cargar los mensajes.");
  if (!miembros || miembros.length === 0) return null;

  let nombreFamilia: string | null = null;
  if (conversacion.fk_familia !== null) {
    const { data: familia, error: familiaError } = await supabase
      .from("familia")
      .select("nombre_familia")
      .eq("id_familia", conversacion.fk_familia)
      .maybeSingle();
    if (familiaError) throw new Error("No se pudo cargar la familia.");
    nombreFamilia = familia?.nombre_familia ?? null;
  }

  const usuarios = await listActiveUsers();
  const nombres = new Map(usuarios.map((usuario) => [usuario.id, usuario.nombre] as const));
  return {
    id: conversacion.id_conversacion,
    nombre: nombreConversacion(
      conversacion,
      nombreFamilia,
      miembros.map((miembro) => ({
        fk_conversacion: id,
        fk_usuario: miembro.fk_usuario,
      })),
      nombres,
      context.profile.id_usuario,
    ),
    tipo: conversacion.tipo ? "grupal" : "privada",
    esFamilia: conversacion.fk_familia !== null,
    integrantes: miembros.map((miembro) => ({
      id: miembro.fk_usuario,
      nombre: nombres.get(miembro.fk_usuario) ?? `#${miembro.fk_usuario}`,
      rol: miembro.rol,
    })),
    mensajes: ordenarMensajesAscendente(mensajes ?? []).map((mensaje) => ({
      id: mensaje.id_mensaje,
      autorId: mensaje.fk_emisor,
      autor: nombres.get(mensaje.fk_emisor) ?? `#${mensaje.fk_emisor}`,
      contenido: mensaje.contenido ?? "",
      creadoEn: mensaje.creado_en,
      editadoEn: mensaje.editado_en,
      leido: mensaje.leido,
    })),
  };
}
