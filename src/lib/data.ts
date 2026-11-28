import { getServerClient } from "@/lib/supabase-server";

/** Perfil del usuario autenticado, vinculado por auth_user_id. */
export async function getCurrentProfile() {
  const supabase = await getServerClient();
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
export async function getCurrentRoles(idUsuario: number): Promise<string[]> {
  const supabase = await getServerClient();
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

/** Publicación vigente con sus productos activos. */
export async function getCurrentPublication() {
  const supabase = await getServerClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: publication } = await supabase
    .from("publicacion_semanal")
    .select("id_publicacion, fk_agricultor, fecha_publicacion, semana, estado, creado_en")
    .eq("estado", "publicado")
    .lte("fecha_publicacion", today)
    .order("fecha_publicacion", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!publication) return null;

  const { data: items } = await supabase
    .from("producto_semanal")
    .select("id_producto_semanal, fk_producto, fk_unidad, stock, precio, foto")
    .eq("fk_publicacion", publication.id_publicacion)
    .eq("estado", "activo");

  return { ...publication, items: items ?? [] };
}
