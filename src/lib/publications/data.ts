/** Lecturas del asistente de publicación con el cliente de sesión (RLS activo). */

import { getServerClient } from "@/lib/supabase-server";
import type { RassaClient } from "@/lib/supabase";
import type { RowOf } from "@/lib/database.types";

export type FarmerPublicationItem = {
  id: number;
  fk_producto: number;
  fk_unidad: number;
  stock: number;
  precio: number;
  foto: string | null;
  estado: string;
};

export type FarmerPublication = {
  id: number;
  fecha: string;
  week: number;
  year: number;
  estado: RowOf<"publicacion_semanal">["estado"];
  items: FarmerPublicationItem[];
};

export type PublicationOption = { id: number; name: string };

const PUBLICATION_FIELDS =
  "id_publicacion, fk_agricultor, fecha_publicacion, semana, anio, estado";
const ITEM_FIELDS =
  "id_producto_semanal, fk_publicacion, fk_producto, fk_unidad, stock, precio, foto, estado";

function toPublication(
  row: Pick<
    RowOf<"publicacion_semanal">,
    "id_publicacion" | "fecha_publicacion" | "semana" | "anio" | "estado"
  >,
  items: FarmerPublicationItem[],
): FarmerPublication {
  return {
    id: row.id_publicacion,
    fecha: row.fecha_publicacion,
    week: row.semana,
    year: row.anio,
    estado: row.estado,
    items,
  };
}

async function activeItems(
  supabase: RassaClient,
  publicationIds: number[],
): Promise<Map<number, FarmerPublicationItem[]>> {
  if (publicationIds.length === 0) return new Map();
  const { data } = await supabase
    .from("producto_semanal")
    .select(ITEM_FIELDS)
    .in("fk_publicacion", publicationIds)
    .eq("estado", "activo");
  const grouped = new Map<number, FarmerPublicationItem[]>();
  for (const row of data ?? []) {
    const item: FarmerPublicationItem = {
      id: row.id_producto_semanal,
      fk_producto: row.fk_producto,
      fk_unidad: row.fk_unidad,
      stock: row.stock,
      precio: row.precio,
      foto: row.foto,
      estado: row.estado ?? "activo",
    };
    const entries = grouped.get(row.fk_publicacion) ?? [];
    entries.push(item);
    grouped.set(row.fk_publicacion, entries);
  }
  return grouped;
}

export async function listFarmerPublications(
  farmerId: number,
): Promise<FarmerPublication[]> {
  const supabase = await getServerClient();
  const { data } = await supabase
    .from("publicacion_semanal")
    .select(PUBLICATION_FIELDS)
    .eq("fk_agricultor", farmerId)
    .neq("estado", "cancelado")
    .order("fecha_publicacion", { ascending: false })
    .limit(50);
  const rows = data ?? [];
  const grouped = await activeItems(
    supabase,
    rows.map((row) => row.id_publicacion),
  );
  return rows.map((row) => toPublication(row, grouped.get(row.id_publicacion) ?? []));
}

export async function getFarmerPublication(
  farmerId: number,
  publicationId: number,
): Promise<FarmerPublication | null> {
  const supabase = await getServerClient();
  const { data: row } = await supabase
    .from("publicacion_semanal")
    .select(PUBLICATION_FIELDS)
    .eq("id_publicacion", publicationId)
    .eq("fk_agricultor", farmerId)
    .neq("estado", "cancelado")
    .maybeSingle();
  if (!row) return null;
  const grouped = await activeItems(supabase, [publicationId]);
  return toPublication(row, grouped.get(publicationId) ?? []);
}

export async function getPublicationOptions(): Promise<{
  products: PublicationOption[];
  units: PublicationOption[];
}> {
  const supabase = await getServerClient();
  const [{ data: products }, { data: units }] = await Promise.all([
    supabase
      .from("producto")
      .select("id_producto, nombre_producto")
      .eq("estado", true)
      .order("nombre_producto"),
    supabase
      .from("unidad")
      .select("id_unidad, tipo")
      .eq("estado", true)
      .order("tipo"),
  ]);
  return {
    products: (products ?? []).map((item) => ({
      id: item.id_producto,
      name: item.nombre_producto,
    })),
    units: (units ?? []).map((item) => ({
      id: item.id_unidad,
      name: item.tipo,
    })),
  };
}
