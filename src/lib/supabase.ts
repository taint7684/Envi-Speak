import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;

function publicCredentials() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Supabase is not configured. Set the public URL and publishable key in .env.local.",
    );
  }
  let role: unknown;
  try {
    const payload = publishableKey.split(".")[1];
    if (payload) role = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).role;
  } catch {
    // Publishable keys are opaque strings.
  }
  if (publishableKey.startsWith("sb_secret_") || role === "service_role" || publishableKey.includes("service_role")) {
    throw new Error(
      "A service-role key must never be used by the browser client.",
    );
  }
  return { url, publishableKey };
}

export function getSupabaseClient(): SupabaseClient {
  if (client) return client;
  const { url, publishableKey } = publicCredentials();

  client = createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
      flowType: "pkce",
    },
  });

  return client;
}

export function getAccountDataClient(accessToken: string): SupabaseClient {
  const { url, publishableKey } = publicCredentials();
  return createClient(url, publishableKey, {
    accessToken: async () => accessToken,
  });
}
