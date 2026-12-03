"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/roles";
import { getFarmerPublication } from "@/lib/publications/data";
import {
  hasErrors,
  validateItemInput,
  validatePublishableItem,
  type PublicationItemInput,
} from "@/lib/publications/validation";
import { getServerClient, getAdminClient } from "@/lib/supabase-server";
import { nextMonday } from "@/lib/week";

const LIST_ROUTE = "/agricultor/publicar";
const detailRoute = (id: number) => `${LIST_ROUTE}/${id}`;

const FOTO_BUCKET = "productos";
const MAX_FOTO_BYTES = 5 * 1024 * 1024;
const FOTO_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

async function uploadFoto(file: File, publicationId: number): Promise<string> {
  const ext = FOTO_EXTENSIONS[file.type];
  if (!ext) {
    throw new Error("Formato de imagen no permitido. Usa JPG, PNG, WEBP o GIF.");
  }
  if (file.size > MAX_FOTO_BYTES) {
    throw new Error("La imagen supera el límite de 5 MB.");
  }

  const admin = getAdminClient();
  await admin.storage.createBucket(FOTO_BUCKET, { public: true }).catch(() => {});

  const path = `publicaciones/${publicationId}/${crypto.randomUUID()}.${ext}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { error } = await admin
    .storage.from(FOTO_BUCKET)
    .upload(path, bytes, { contentType: file.type, upsert: false });
  if (error) throw new Error("No se pudo subir la imagen. Intenta de nuevo.");

  return admin.storage.from(FOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

async function resolveFoto(
  formData: FormData,
  publicationId: number,
  current: string | null,
): Promise<string | null> {
  const file = formData.get("foto_archivo");
  if (file && typeof file !== "string" && file.size > 0) {
    return uploadFoto(file, publicationId);
  }
  return current;
}

async function requireFarmer(): Promise<number> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  if (!context.roles.includes("Agricultor")) redirect("/market");
  return context.profile.id_usuario;
}

function fail(route: string, message: string): never {
  redirect(`${route}?error=${encodeURIComponent(message)}`);
}

function readNumber(formData: FormData, key: string): number {
  return Number(String(formData.get(key) ?? "").trim());
}

function readItem(formData: FormData): PublicationItemInput {
  const foto = String(formData.get("foto") ?? "").trim();
  return {
    fk_producto: readNumber(formData, "fk_producto"),
    fk_unidad: readNumber(formData, "fk_unidad"),
    stock: readNumber(formData, "stock"),
    precio: readNumber(formData, "precio"),
    foto: foto || null,
  };
}

function firstError(errors: Record<string, string>): string {
  return Object.values(errors)[0] ?? "Revisa los datos del producto.";
}

async function editablePublication(farmerId: number, id: number, route: string) {
  const publication = await getFarmerPublication(farmerId, id);
  if (!publication) fail(LIST_ROUTE, "Publicación no encontrada.");
  if (publication.estado !== "borrador") {
    fail(route, "Solo se pueden modificar publicaciones en borrador.");
  }
  return publication;
}

export async function createPublication(): Promise<void> {
  const farmerId = await requireFarmer();

  const target = nextMonday();
  const supabase = await getServerClient();
  const { data: existing } = await supabase
    .from("publicacion_semanal")
    .select("id_publicacion")
    .eq("fk_agricultor", farmerId)
    .eq("anio", target.year)
    .eq("semana", target.week)
    .neq("estado", "cancelado")
    .limit(1)
    .maybeSingle();
  if (existing) {
    fail(
      LIST_ROUTE,
      `Ya existe una publicación para la semana ${target.week} de ${target.year}.`,
    );
  }

  const { data, error } = await supabase
    .from("publicacion_semanal")
    .insert({
      fk_agricultor: farmerId,
      fecha_publicacion: target.date,
      semana: target.week,
      anio: target.year,
      estado: "borrador",
    })
    .select("id_publicacion")
    .single();
  if (error || !data) fail(LIST_ROUTE, "No se pudo crear la publicación.");

  revalidatePath(LIST_ROUTE);
  redirect(detailRoute(data.id_publicacion));
}

export async function addPublicationItem(formData: FormData): Promise<void> {
  const farmerId = await requireFarmer();
  const publicationId = readNumber(formData, "publicacion_id");
  const route = detailRoute(publicationId);
  await editablePublication(farmerId, publicationId, route);

  const input = readItem(formData);
  try {
    input.foto = await resolveFoto(formData, publicationId, input.foto);
  } catch (error) {
    fail(route, error instanceof Error ? error.message : "No se pudo subir la imagen.");
  }
  const errors = validateItemInput(input);
  if (hasErrors(errors)) fail(route, firstError(errors));

  const supabase = await getServerClient();
  const [{ data: product }, { data: unit }] = await Promise.all([
    supabase
      .from("producto")
      .select("id_producto")
      .eq("id_producto", input.fk_producto)
      .eq("estado", true)
      .maybeSingle(),
    supabase
      .from("unidad")
      .select("id_unidad")
      .eq("id_unidad", input.fk_unidad)
      .eq("estado", true)
      .maybeSingle(),
  ]);
  if (!product || !unit) {
    fail(route, "El producto o la unidad ya no están disponibles.");
  }

  const { error } = await supabase
    .from("producto_semanal")
    .insert({ fk_publicacion: publicationId, ...input });
  if (error) fail(route, "No se pudo agregar el producto.");

  revalidatePath(route);
  redirect(route);
}

export async function updatePublicationItem(formData: FormData): Promise<void> {
  const farmerId = await requireFarmer();
  const publicationId = readNumber(formData, "publicacion_id");
  const itemId = readNumber(formData, "item_id");
  const route = detailRoute(publicationId);
  await editablePublication(farmerId, publicationId, route);

  const supabase = await getServerClient();
  const { data: item } = await supabase
    .from("producto_semanal")
    .select("id_producto_semanal")
    .eq("id_producto_semanal", itemId)
    .eq("fk_publicacion", publicationId)
    .eq("estado", "activo")
    .maybeSingle();
  if (!item) fail(route, "Producto no encontrado en esta publicación.");

  const input = readItem(formData);
  try {
    input.foto = await resolveFoto(formData, publicationId, input.foto);
  } catch (error) {
    fail(route, error instanceof Error ? error.message : "No se pudo subir la imagen.");
  }
  const errors = validateItemInput(input);
  if (hasErrors(errors)) fail(route, firstError(errors));

  const { error } = await supabase
    .from("producto_semanal")
    .update(input)
    .eq("id_producto_semanal", itemId)
    .eq("fk_publicacion", publicationId);
  if (error) fail(route, "No se pudo actualizar el producto.");

  revalidatePath(route);
  redirect(route);
}

export async function removePublicationItem(formData: FormData): Promise<void> {
  const farmerId = await requireFarmer();
  const publicationId = readNumber(formData, "publicacion_id");
  const itemId = readNumber(formData, "item_id");
  const route = detailRoute(publicationId);
  await editablePublication(farmerId, publicationId, route);

  const supabase = await getServerClient();
  const { data } = await supabase
    .from("producto_semanal")
    .update({ estado: "inactivo" })
    .eq("id_producto_semanal", itemId)
    .eq("fk_publicacion", publicationId)
    .eq("estado", "activo")
    .select("id_producto_semanal");
  if (!data?.length) fail(route, "Producto no encontrado en esta publicación.");

  revalidatePath(route);
  redirect(route);
}

export async function publishPublication(formData: FormData): Promise<void> {
  const farmerId = await requireFarmer();
  const publicationId = readNumber(formData, "publicacion_id");
  const route = detailRoute(publicationId);
  const publication = await getFarmerPublication(farmerId, publicationId);
  if (!publication) fail(LIST_ROUTE, "Publicación no encontrada.");
  if (publication.estado !== "borrador") {
    fail(route, "Solo se puede publicar una publicación en borrador.");
  }
  if (publication.items.length === 0) {
    fail(route, "No hay productos activos para publicar.");
  }
  if (
    publication.items.some((item) =>
      hasErrors(validatePublishableItem(item)),
    )
  ) {
    fail(
      route,
      "Todos los productos deben tener stock, precio, unidad y foto antes de publicar.",
    );
  }

  const supabase = await getServerClient();
  const { data } = await supabase
    .from("publicacion_semanal")
    .update({ estado: "publicado" })
    .eq("id_publicacion", publicationId)
    .eq("fk_agricultor", farmerId)
    .eq("estado", "borrador")
    .select("id_publicacion");
  if (!data?.length) fail(route, "La publicación ya no está en borrador.");

  revalidatePath(LIST_ROUTE);
  revalidatePath(route);
  redirect(route);
}

export async function closePublication(formData: FormData): Promise<void> {
  const farmerId = await requireFarmer();
  const publicationId = readNumber(formData, "publicacion_id");
  const route = detailRoute(publicationId);

  const supabase = await getServerClient();
  const { data } = await supabase
    .from("publicacion_semanal")
    .update({ estado: "cerrado" })
    .eq("id_publicacion", publicationId)
    .eq("fk_agricultor", farmerId)
    .eq("estado", "publicado")
    .select("id_publicacion");
  if (!data?.length) fail(route, "Solo se puede cerrar una publicación publicada.");

  revalidatePath(LIST_ROUTE);
  revalidatePath(route);
  redirect(route);
}

export async function cancelPublication(formData: FormData): Promise<void> {
  const farmerId = await requireFarmer();
  const publicationId = readNumber(formData, "publicacion_id");

  const supabase = await getServerClient();
  const { data } = await supabase
    .from("publicacion_semanal")
    .update({ estado: "cancelado" })
    .eq("id_publicacion", publicationId)
    .eq("fk_agricultor", farmerId)
    .eq("estado", "borrador")
    .select("id_publicacion");
  if (!data?.length) {
    fail(LIST_ROUTE, "Solo se puede cancelar una publicación en borrador.");
  }

  revalidatePath(LIST_ROUTE);
  redirect(LIST_ROUTE);
}
