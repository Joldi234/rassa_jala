import { requirePanelUser, type SessionContext } from "@/lib/auth/roles";
import type { RowOf } from "@/lib/database.types";
import { getServerClient } from "@/lib/supabase-server";

const LIMIT = 200;

export type FarmerOption = {
  id: number;
  nombre: string;
  correo: string;
};

export type CollectionItem = {
  id: number;
  agricultorId: number;
  agricultor: string;
  fecha: string;
  horaInicio: string | null;
  horaFin: string | null;
  estado: string;
  comentarios: string | null;
};

export type CollectionHistoryItem = {
  id: number;
  anterior: string | null;
  nuevo: string;
  cambiadoPor: number | null;
  creadoEn: string;
};

export type CollectionDetail = CollectionItem & {
  historial: CollectionHistoryItem[];
};

function farmerName(persona: RowOf<"persona"> | null, correo: string): string {
  if (!persona) return correo;
  return [persona.nombre, persona.apellido_paterno, persona.apellido_materno]
    .filter(Boolean)
    .join(" ");
}

export async function listFarmers(): Promise<FarmerOption[]> {
  await requirePanelUser();
  const supabase = await getServerClient();
  const { data: roles } = await supabase
    .from("roles")
    .select("id_rol")
    .eq("nombre_rol", "Agricultor")
    .eq("estado", true);
  const roleIds = (roles ?? []).map((rol) => rol.id_rol);
  if (roleIds.length === 0) return [];

  const { data: memberships } = await supabase
    .from("usuario_roles")
    .select("fk_usuario")
    .in("fk_rol", roleIds)
    .eq("estado", true);
  const ids = [...new Set((memberships ?? []).map((m) => m.fk_usuario))];
  if (ids.length === 0) return [];

  const { data: usuarios, error } = await supabase
    .from("usuario")
    .select("id_usuario, fk_persona, correo, estado")
    .in("id_usuario", ids)
    .eq("estado", true)
    .limit(LIMIT);
  if (error) throw new Error("No se pudieron cargar los agricultores.");

  const personaIds = [...new Set((usuarios ?? []).map((u) => u.fk_persona))];
  let personas: RowOf<"persona">[] = [];
  if (personaIds.length) {
    const { data } = await supabase
      .from("persona")
      .select("*")
      .in("id_persona", personaIds);
    personas = data ?? [];
  }
  const byPersona = new Map(personas.map((p) => [p.id_persona, p]));

  return (usuarios ?? []).map((usuario) => ({
    id: usuario.id_usuario,
    nombre: farmerName(byPersona.get(usuario.fk_persona) ?? null, usuario.correo),
    correo: usuario.correo,
  }));
}

async function panelContext(): Promise<SessionContext> {
  return requirePanelUser();
}

/** El agricultor sólo ve sus propias recolecciones; Admin y Vendedor ven todas. */
export async function listRecolecciones(): Promise<CollectionItem[]> {
  const context = await panelContext();
  const supabase = await getServerClient();
  let query = supabase
    .from("recoleccion")
    .select("*")
    .order("fecha_recoleccion", { ascending: false })
    .order("id_recoleccion", { ascending: false })
    .limit(LIMIT);
  if (!context.roles.some((rol) => rol === "Admin" || rol === "Vendedor")) {
    query = query.eq("fk_agricultor", context.profile.id_usuario);
  }
  const { data, error } = await query;
  if (error) throw new Error("No se pudieron cargar las recolecciones.");

  const agricultores = await listFarmers();
  const nombres = new Map(agricultores.map((a) => [a.id, a.nombre]));
  return (data ?? []).map((recoleccion) => ({
    id: recoleccion.id_recoleccion,
    agricultorId: recoleccion.fk_agricultor,
    agricultor: nombres.get(recoleccion.fk_agricultor) ?? `#${recoleccion.fk_agricultor}`,
    fecha: recoleccion.fecha_recoleccion,
    horaInicio: recoleccion.hora_inicio,
    horaFin: recoleccion.hora_fin,
    estado: recoleccion.estado,
    comentarios: recoleccion.comentarios,
  }));
}

export async function getRecoleccion(id: number): Promise<CollectionDetail | null> {
  const context = await panelContext();
  const supabase = await getServerClient();
  const { data, error } = await supabase
    .from("recoleccion")
    .select("*")
    .eq("id_recoleccion", id)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar la recolección.");
  if (!data) return null;
  const esPanel = context.roles.some((rol) => rol === "Admin" || rol === "Vendedor");
  if (!esPanel && data.fk_agricultor !== context.profile.id_usuario) return null;

  const { data: historial, error: historyError } = await supabase
    .from("historial_estado_recoleccion")
    .select("*")
    .eq("fk_recoleccion", id)
    .order("id_historial", { ascending: true });
  if (historyError) throw new Error("No se pudo cargar el historial de la recolección.");

  const agricultores = await listFarmers();
  const nombre = agricultores.find((a) => a.id === data.fk_agricultor)?.nombre ?? `#${data.fk_agricultor}`;
  return {
    id: data.id_recoleccion,
    agricultorId: data.fk_agricultor,
    agricultor: nombre,
    fecha: data.fecha_recoleccion,
    horaInicio: data.hora_inicio,
    horaFin: data.hora_fin,
    estado: data.estado,
    comentarios: data.comentarios,
    historial: (historial ?? []).map((h) => ({
      id: h.id_historial,
      anterior: h.estado_anterior,
      nuevo: h.estado_nuevo,
      cambiadoPor: h.fk_cambiado_por,
      creadoEn: h.creado_en,
    })),
  };
}
