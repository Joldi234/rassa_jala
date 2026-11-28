import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export type RassaClient = SupabaseClient<Database>;

export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}. Revisa .env.local`);
  }
  return value;
}

let browserClient: RassaClient | undefined;

/** Cliente anónimo para componentes de cliente; se crea una sola vez. */
export function getBrowserClient(): RassaClient {
  browserClient ??= createClient(
    requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    },
  );
  return browserClient;
}

export type { Database, DatabaseTable, InsertOf, RowOf, UpdateOf } from "@/lib/database.types";
