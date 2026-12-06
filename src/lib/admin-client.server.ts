import { createClient } from "@supabase/supabase-js";

// Service-role Supabase client for server functions. The project URL is public
// (it already ships in the browser client), so it falls back to the hardcoded
// value when the Worker has no SUPABASE_URL variable. Only the service-role key
// has to come from the environment.

const FALLBACK_URL = "https://aualcmbftzymhkgqfojw.supabase.co";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function fetchWithKey(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, name) => headers.set(name, value));
    }
    // New Supabase keys are opaque strings, not bearer JWTs.
    if (isNewSupabaseApiKey(key) && headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

export function getAdminClient() {
  const url = process.env["SUPABASE_URL"] || FALLBACK_URL;
  const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"] || "";
  if (!serviceKey) {
    console.error("[supabase-admin] SUPABASE_SERVICE_ROLE_KEY is not set on this Worker");
    throw new Error("Missing Supabase environment variable(s): SUPABASE_SERVICE_ROLE_KEY.");
  }
  return createClient(url, serviceKey, {
    global: { fetch: fetchWithKey(serviceKey) },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

/** Which Supabase-related variable names this Worker can see (names only, never values). */
export function envReport() {
  const names = Object.keys(process.env ?? {});
  return {
    hasUrl: Boolean(process.env["SUPABASE_URL"]),
    hasPublishable: Boolean(process.env["SUPABASE_PUBLISHABLE_KEY"]),
    hasServiceRole: Boolean(process.env["SUPABASE_SERVICE_ROLE_KEY"]),
    supabaseNames: names.filter((name) => name.toUpperCase().includes("SUPABASE")),
    totalNames: names.length,
  };
}
