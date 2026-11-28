import { requirePanelUser } from "@/lib/auth/roles";
import type { RowOf } from "@/lib/database.types";
import { getServerClient } from "@/lib/supabase-server";
import { listActiveUsers } from "@/lib/usuarios/data";

const LIMIT = 200;

export type FamilyItem = {
  id: number;
  nombre: string;
  detalle: string | null;
  jefeId: number;
  activa: boolean;
  miembros: number;
};

export type FamilyMember = {
  id: number;
  nombre: string;
  correo: string;
  limite: number | null;
};

export type FamilyDetail = {
  familia: RowOf<"familia">;
  miembros: FamilyMember[];
  chatId: number | null;
};

export async function listFamilias(): Promise<FamilyItem[]> {
  await requirePanelUser();
  const supabase = await getServerClient();
  const { data: familias, error } = await supabase
    .from("familia")
    .select("id_familia, nombre_familia, detalle_familia, fk_jefe_familia, estado")
    .order("nombre_familia", { ascending: true })
    .limit(LIMIT);
  if (error) throw new Error("No se pudieron cargar las familias.");

  const ids = (familias ?? []).map((familia) => familia.id_familia);
  if (ids.length === 0) return [];

  const { data: miembros, error: membersError } = await supabase
    .from("familia_usuario")
    .select("fk_familia")
    .in("fk_familia", ids)
    .eq("estado", true);
  if (membersError) throw new Error("No se pudieron cargar los miembros de las familias.");

  const conteos = new Map<number, number>();
  for (const miembro of miembros ?? []) {
    conteos.set(miembro.fk_familia, (conteos.get(miembro.fk_familia) ?? 0) + 1);
  }

  return (familias ?? []).map((familia) => ({
    id: familia.id_familia,
    nombre: familia.nombre_familia,
    detalle: familia.detalle_familia,
    jefeId: familia.fk_jefe_familia,
    activa: familia.estado,
    miembros: conteos.get(familia.id_familia) ?? 0,
  }));
}

export async function getFamiliaDetalle(id: number): Promise<FamilyDetail | null> {
  await requirePanelUser();
  const supabase = await getServerClient();
  const { data: familia, error } = await supabase
    .from("familia")
    .select("*")
    .eq("id_familia", id)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar la familia.");
  if (!familia) return null;

  const [{ data: miembros, error: membersError }, { data: chat, error: chatError }, usuarios] =
    await Promise.all([
      supabase
        .from("familia_usuario")
        .select("fk_usuario")
        .eq("fk_familia", id)
        .eq("estado", true)
        .limit(LIMIT),
      supabase
        .from("conversacion")
        .select("id_conversacion")
        .eq("fk_familia", id)
        .eq("estado", true)
        .maybeSingle(),
      listActiveUsers(),
    ]);
  if (membersError) throw new Error("No se pudieron cargar los miembros de la familia.");
  if (chatError) throw new Error("No se pudo cargar el chat de la familia.");

  const memberIds = (miembros ?? []).map((miembro) => miembro.fk_usuario);
  const limitePorUsuario = new Map<number, number>();
  if (memberIds.length > 0) {
    const { data: limites, error: limitsError } = await supabase
      .from("limite_cliente")
      .select("fk_usuario, monto")
      .in("fk_usuario", memberIds);
    if (limitsError) throw new Error("No se pudieron cargar los límites de crédito.");
    for (const limite of limites ?? []) {
      limitePorUsuario.set(limite.fk_usuario, limite.monto);
    }
  }

  const usuariosPorId = new Map(usuarios.map((usuario) => [usuario.id, usuario] as const));
  return {
    familia,
    miembros: memberIds.map((usuarioId) => {
      const usuario = usuariosPorId.get(usuarioId);
      return {
        id: usuarioId,
        nombre: usuario?.nombre ?? `#${usuarioId}`,
        correo: usuario?.correo ?? "",
        limite: limitePorUsuario.get(usuarioId) ?? null,
      };
    }),
    chatId: chat?.id_conversacion ?? null,
  };
}
