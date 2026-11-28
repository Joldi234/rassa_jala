import { redirect } from "next/navigation";
import { getCurrentProfile, getCurrentRoles } from "@/lib/data";
import type { RassaClient } from "@/lib/supabase";
import { getServerClient } from "@/lib/supabase-server";
import type { RowOf } from "@/lib/database.types";

export const PANEL_ROLES = ["Admin", "Vendedor", "Agricultor"] as const;

type Profile = NonNullable<Awaited<ReturnType<typeof getCurrentProfile>>>;

export type SessionContext = {
  userId: string;
  email: string;
  profile: Profile;
  persona: RowOf<"persona"> | null;
  roles: string[];
};

/** Cuentas migradas pueden no tener fila en usuario_roles; fk_rol es el respaldo. */
export async function resolveRoles(
  profile: Profile,
  client: RassaClient,
): Promise<string[]> {
  const roles = await getCurrentRoles(profile.id_usuario, client);
  if (roles.length > 0) return roles;
  const { data } = await client
    .from("roles")
    .select("nombre_rol")
    .eq("id_rol", profile.fk_rol)
    .eq("estado", true)
    .maybeSingle();
  return data ? [data.nombre_rol] : [];
}

/** Sesión del servidor: una sola autoridad, las cookies de la acción de inicio de sesión. */
export async function getSessionContext(): Promise<SessionContext | null> {
  const supabase = await getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const profile = await getCurrentProfile(supabase);
  if (!profile) return null;

  const roles = await resolveRoles(profile, supabase);
  const { data: persona } = await supabase
    .from("persona")
    .select("*")
    .eq("id_persona", profile.fk_persona)
    .maybeSingle();

  return {
    userId: user.id,
    email: user.email ?? profile.correo,
    profile,
    persona,
    roles,
  };
}

export async function requirePanelUser(): Promise<SessionContext> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  if (
    !context.roles.some((role) =>
      (PANEL_ROLES as readonly string[]).includes(role),
    )
  ) {
    redirect("/market");
  }
  return context;
}

export async function requireMarketUser(): Promise<SessionContext> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  return context;
}

export function routeForRoles(roles: string[]): string {
  if (roles.includes("Admin")) return "/dashboard/usuarios";
  if (roles.includes("Vendedor")) return "/dashboard/pedidos";
  if (roles.includes("Agricultor")) return "/agricultor/publicar";
  return "/market";
}
