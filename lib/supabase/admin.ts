import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/types/supabase";
import type { TypedSupabaseClient } from "@/types/supabase-client";

let adminClient: TypedSupabaseClient | null = null;

function getSupabaseAdminEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  return { supabaseUrl, serviceRoleKey };
}

export function createSupabaseAdminClient(): TypedSupabaseClient {
  if (adminClient) {
    return adminClient;
  }

  const { supabaseUrl, serviceRoleKey } = getSupabaseAdminEnv();

  adminClient = createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    },
    global: {
      headers: {
        "X-Client-Info": "math-kids-ai-admin"
      }
    }
  });

  return adminClient;
}
