import { getAdminClient, getServerClient } from "@/lib/supabase-server";
import type { RassaClient } from "@/lib/supabase";

/** Perfil del usuario autenticado, vinculado por auth_user_id. */
export async function getCurrentProfile(client?: RassaClient) {
  const supabase = client ?? (await getServerClient());
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("usuario")
    .select("id_usuario, fk_persona, telefono, correo, fk_rol, estado, auth_user_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  return data;
}

/** Roles activos del perfil. Consultas separadas para no depender de joins anidados. */
export async function getCurrentRoles(
  idUsuario: number,
  client?: RassaClient,
): Promise<string[]> {
  const supabase = client ?? (await getServerClient());
  const [{ data: assignments }, { data: catalog }] = await Promise.all([
    supabase
      .from("usuario_roles")
      .select("fk_rol")
      .eq("fk_usuario", idUsuario)
      .eq("estado", true),
    supabase.from("roles").select("id_rol, nombre_rol").eq("estado", true),
  ]);

  const activeRoles = new Set(assignments?.map((item) => item.fk_rol) ?? []);
  return (catalog ?? [])
    .filter((role) => activeRoles.has(role.id_rol))
    .map((role) => role.nombre_rol);
}

/** Catálogo público de localidades; se lee con service_role porque RLS lo reserva a autenticados. */
export async function getLocalities(): Promise<
  { id: number; name: string; municipality: string }[]
> {
  const admin = getAdminClient();
  const [{ data: localities }, { data: municipalities }] = await Promise.all([
    admin.from("localidad").select("id_localidad, nombre, fk_municipio"),
    admin.from("municipio").select("id_municipio, nombre"),
  ]);
  const names = new Map<number, string>(
    (municipalities ?? []).map((item) => [item.id_municipio, item.nombre] as const),
  );
  return (localities ?? []).map((locality) => ({
    id: locality.id_localidad,
    name: locality.nombre,
    municipality: names.get(locality.fk_municipio) ?? "",
  }));
}

const PUBLICATION_LIMIT = 100;
const MEXICO_TIME_ZONE = "America/Mexico_City";
const DAY_IN_MS = 86_400_000;

export type CurrentCatalogItem = {
  id: number;
  publicationId: number;
  week: number;
  name: string;
  category: string;
  unit: string;
  stock: number;
  price: number;
  imageUrl: string | null;
  farmer: string;
};

export type CurrentPublication = {
  id: number;
  week: number;
  publishedAt: string;
  farmer: string;
  items: CurrentCatalogItem[];
};

/** Fecha de México sin depender del huso del servidor ni de toISOString(). */
function isoDateInMexico(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: MEXICO_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  const year = part("year");
  const month = part("month");
  const day = part("day");
  if (!year || !month || !day) {
    throw new Error("No se pudo resolver la fecha local de México.");
  }
  return `${year}-${month}-${day}`;
}

/** Lunes y domingo de la semana ISO de la fecha local de México. */
export function currentWeekRange(now: Date = new Date()) {
  const [year, month, day] = isoDateInMexico(now).split("-").map(Number);
  const todayUtc = Date.UTC(year, month - 1, day);
  const weekday = new Date(todayUtc).getUTCDay();
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  const monday = new Date(todayUtc + mondayOffset * DAY_IN_MS);
  const sunday = new Date(todayUtc + (mondayOffset + 6) * DAY_IN_MS);
  return {
    start: monday.toISOString().slice(0, 10),
    end: sunday.toISOString().slice(0, 10),
  };
}

/** Sólo URLs http(s) absolutas; nunca confiamos en rutas relativas del navegador. */
function safeMediaUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function personFullName(
  person:
    | {
        nombre: string;
        apellido_paterno: string;
        apellido_materno: string | null;
      }
    | undefined,
): string {
  if (!person) return "Productor";
  return [person.nombre, person.apellido_paterno, person.apellido_materno]
    .filter(Boolean)
    .join(" ")
    .trim();
}

/** Publicaciones publicadas esta semana con sus artículos activos y datos de catálogo. */
export async function getCurrentPublication(): Promise<CurrentPublication[]> {
  const admin = getAdminClient();
  const range = currentWeekRange();

  const { data: publications } = await admin
    .from("publicacion_semanal")
    .select("id_publicacion, fk_agricultor, fecha_publicacion, semana")
    .eq("estado", "publicado")
    .gte("fecha_publicacion", range.start)
    .lte("fecha_publicacion", range.end)
    .order("fecha_publicacion", { ascending: false })
    .limit(PUBLICATION_LIMIT);

  const activePublications = publications ?? [];
  if (activePublications.length === 0) return [];

  const publicationIds = activePublications.map((item) => item.id_publicacion);
  const farmerIds = [...new Set(activePublications.map((item) => item.fk_agricultor))];

  const [{ data: weeklyItems }, { data: farmers }] = await Promise.all([
    admin
      .from("producto_semanal")
      .select(
        "id_producto_semanal, fk_publicacion, fk_producto, fk_unidad, stock, precio, foto",
      )
      .in("fk_publicacion", publicationIds)
      .eq("estado", "activo"),
    admin
      .from("usuario")
      .select("id_usuario, fk_persona")
      .in("id_usuario", farmerIds),
  ]);

  const activeItems = weeklyItems ?? [];
  const personaIds = [...new Set((farmers ?? []).map((farmer) => farmer.fk_persona))];
  const { data: personas } = personaIds.length
    ? await admin
        .from("persona")
        .select("id_persona, nombre, apellido_paterno, apellido_materno")
        .in("id_persona", personaIds)
    : { data: [] };

  const personaById = new Map((personas ?? []).map((person) => [person.id_persona, person]));
  const farmerById = new Map(
    (farmers ?? []).map((farmer) => [
      farmer.id_usuario,
      personFullName(personaById.get(farmer.fk_persona)),
    ]),
  );

  if (activeItems.length === 0) {
    return activePublications.map((publication) => ({
      id: publication.id_publicacion,
      week: publication.semana,
      publishedAt: publication.fecha_publicacion,
      farmer: farmerById.get(publication.fk_agricultor) ?? "Productor",
      items: [],
    }));
  }

  const productIds = [...new Set(activeItems.map((item) => item.fk_producto))];
  const [{ data: products }, { data: units }, { data: categories }, { data: images }] =
    await Promise.all([
      admin
        .from("producto")
        .select("id_producto, nombre_producto, fk_categoria, estado")
        .in("id_producto", productIds)
        .eq("estado", true),
      admin.from("unidad").select("id_unidad, tipo, estado").eq("estado", true),
      admin.from("categoria_producto").select("id_categoria, nombre").eq("estado", true),
      admin
        .from("producto_imagen")
        .select("id_imagen, fk_producto, url, es_principal")
        .in("fk_producto", productIds),
    ]);

  const productById = new Map((products ?? []).map((product) => [product.id_producto, product]));
  const unitById = new Map((units ?? []).map((unit) => [unit.id_unidad, unit.tipo]));
  const categoryById = new Map(
    (categories ?? []).map((category) => [category.id_categoria, category.nombre]),
  );
  const imagesByProduct = new Map<number, { url: string; principal: boolean }[]>();
  for (const image of images ?? []) {
    const url = safeMediaUrl(image.url);
    if (!url) continue;
    const entries = imagesByProduct.get(image.fk_producto) ?? [];
    entries.push({ url, principal: image.es_principal });
    imagesByProduct.set(image.fk_producto, entries);
  }

  const itemsByPublication = new Map<number, CurrentCatalogItem[]>();
  for (const item of activeItems) {
    const product = productById.get(item.fk_producto);
    const unit = unitById.get(item.fk_unidad);
    if (!product || !unit) continue;

    const publication = activePublications.find(
      (candidate) => candidate.id_publicacion === item.fk_publicacion,
    );
    if (!publication) continue;

    const storedImage = safeMediaUrl(item.foto);
    const catalogImages = imagesByProduct.get(item.fk_producto) ?? [];
    const imageUrl =
      storedImage ?? catalogImages.find((image) => image.principal)?.url ?? catalogImages[0]?.url ?? null;

    const entry: CurrentCatalogItem = {
      id: item.id_producto_semanal,
      publicationId: publication.id_publicacion,
      week: publication.semana,
      name: product.nombre_producto,
      category: categoryById.get(product.fk_categoria) ?? "Sin categoría",
      unit,
      stock: item.stock,
      price: item.precio,
      imageUrl,
      farmer: farmerById.get(publication.fk_agricultor) ?? "Productor",
    };
    const entries = itemsByPublication.get(entry.publicationId) ?? [];
    entries.push(entry);
    itemsByPublication.set(entry.publicationId, entries);
  }

  return activePublications.map((publication) => ({
    id: publication.id_publicacion,
    week: publication.semana,
    publishedAt: publication.fecha_publicacion,
    farmer: farmerById.get(publication.fk_agricultor) ?? "Productor",
    items: itemsByPublication.get(publication.id_publicacion) ?? [],
  }));
}
