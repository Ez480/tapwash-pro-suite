import { createClient } from "@supabase/supabase-js";

// Service-role Supabase client for server functions.
//
// The Worker bindings are read through the runtime `cloudflare:workers` module
// when this deployment exposes it, and fall back to process.env otherwise. The
// module is imported dynamically inside a try/catch so nothing can throw at
// module load, and a deployment without the module simply uses process.env.

const FALLBACK_URL = "https://aualcmbftzymhkgqfojw.supabase.co";

type Bindings = Record<string, unknown>;

let bindingsCache: Bindings | null | undefined;

async function workerBindings(): Promise<Bindings> {
  if (bindingsCache !== undefined) return bindingsCache ?? {};
  try {
    const specifier = "cloudflare:" + "workers";
    const mod = (await import(/* @vite-ignore */ specifier)) as { env?: unknown };
    const env = mod?.env;
    bindingsCache = env && typeof env === "object" ? (env as Bindings) : null;
  } catch {
    bindingsCache = null;
  }
  return bindingsCache ?? {};
}

/** One variable, from the Worker bindings first and process.env second. Never throws. */
export async function readEnv(name: string): Promise<string> {
  const binding = (await workerBindings())[name];
  if (typeof binding === "string" && binding) return binding;
  try {
    const env = typeof process !== "undefined" ? (process.env as Record<string, string | undefined> | undefined) : undefined;
    const value = env ? env[name] : undefined;
    return typeof value === "string" ? value : "";
  } catch {
    return "";
  }
}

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

export async function getAdminClient() {
  const url = (await readEnv("SUPABASE_URL")) || FALLBACK_URL;
  const serviceKey = await readEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceKey) {
    console.error("[supabase-admin] no service-role key visible to this Worker");
    throw new Error("Missing Supabase environment variable(s): SUPABASE_SERVICE_ROLE_KEY.");
  }
  return createClient(url, serviceKey, {
    global: { fetch: fetchWithKey(serviceKey) },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

/** Which Supabase-related variable names this Worker can see. Names only, never values. */
export async function envReport() {
  const bindings = await workerBindings();
  const bindingNames = Object.keys(bindings);
  let processNames: string[] = [];
  try {
    processNames = Object.keys(process.env ?? {});
  } catch {
    processNames = [];
  }
  const all = Array.from(new Set([...bindingNames, ...processNames]));
  return {
    bindingCount: bindingNames.length,
    processCount: processNames.length,
    hasUrl: Boolean(await readEnv("SUPABASE_URL")),
    hasServiceRole: Boolean(await readEnv("SUPABASE_SERVICE_ROLE_KEY")),
    supabaseNames: all.filter((name) => name.toUpperCase().includes("SUPABASE")),
    names: all.slice(0, 60),
  };
}
