import { getAdminClient } from "@/lib/supabase-server";

export type ActiveUserOption = {
  id: number;
  nombre: string;
  correo: string;
};

/** Catálogo de usuarios activos para seleccionar jefes, miembros e integrantes. */
export async function listActiveUsers(): Promise<ActiveUserOption[]> {
  const admin = getAdminClient();
  const [{ data: usuarios }, { data: personas }] = await Promise.all([
    admin
      .from("usuario")
      .select("id_usuario, fk_persona, correo, estado")
      .eq("estado", true)
      .limit(200),
    admin.from("persona").select("id_persona, nombre, apellido_paterno, apellido_materno"),
  ]);

  const byPersona = new Map(
    (personas ?? []).map((persona) => [persona.id_persona, persona] as const),
  );

  return (usuarios ?? []).map((usuario) => {
    const persona = byPersona.get(usuario.fk_persona);
    const nombre = persona
      ? [persona.nombre, persona.apellido_paterno, persona.apellido_materno]
          .filter(Boolean)
          .join(" ")
      : usuario.correo;
    return { id: usuario.id_usuario, nombre, correo: usuario.correo };
  });
}
