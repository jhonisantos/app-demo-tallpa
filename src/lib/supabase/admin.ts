import { createClient } from "@supabase/supabase-js";

/**
 * Client Supabase com Service Role Key — bypassa RLS.
 * USO EXCLUSIVO em Server Actions para operações de Admin Auth.
 * NUNCA expor no cliente (Client Components / browser).
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios para o admin client."
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
