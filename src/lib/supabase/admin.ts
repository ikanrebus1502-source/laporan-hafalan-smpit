import { createClient } from "@supabase/supabase-js";
import { createDemoSupabaseClient, isDemoMode } from "@/lib/demo-db";
import { createGasSupabaseClient, isGasDbMode } from "@/lib/gas-db";

/**
 * Server-only database client (3-Mode Automatic Routing):
 * 1. Jika GAS_WEBAPP_URL diisi (tanpa Supabase) -> Google Apps Script (Google Sheets + Drive)
 * 2. Jika SUPABASE_SERVICE_ROLE_KEY diisi -> Supabase PostgreSQL
 * 3. Jika keduanya belum diisi -> Mode Preview Lokal (in-memory)
 */
export function createAdminSupabaseClient() {
  if (isGasDbMode()) {
    return createGasSupabaseClient() as unknown as ReturnType<typeof createClient>;
  }
  if (isDemoMode()) {
    return createDemoSupabaseClient() as unknown as ReturnType<typeof createClient>;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
