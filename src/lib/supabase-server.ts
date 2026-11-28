import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { requiredEnv, type RassaClient } from "@/lib/supabase";

/**
 * Cliente de servidor con la sesión del navegador.
 * Las cookies se escriben solo desde Server Actions/Route Handlers; en un
 * Server Component la escritura falla y se ignora de forma controlada.
 */
export async function getServerClient(): Promise<RassaClient> {
  const cookieStore = await cookies();

  return createClient(
    requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      auth: {
        storage: {
          getItem: (key) => cookieStore.get(key)?.value ?? null,
          setItem: (key, value) => {
            try {
              cookieStore.set(key, value, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                path: "/",
              });
            } catch {
              // Los Server Components no pueden escribir cookies.
            }
          },
          removeItem: (key) => {
            try {
              cookieStore.delete(key);
            } catch {
              // Los Server Components no pueden escribir cookies.
            }
          },
        },
        persistSession: true,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}

/** Cliente privilegiado: solo servidor, omite RLS. Nunca importar en cliente. */
export function getAdminClient(): RassaClient {
  if (typeof window !== "undefined") {
    throw new Error("El cliente administrativo solo puede usarse en el servidor.");
  }

  return createClient(
    requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
