import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Plaintext signup passwords, stored on purpose at the owner's instruction.
// Only this file reads or writes them. The password is never logged, never
// returned to the browser except to an authenticated admin, and never sent
// anywhere but Supabase over HTTPS.

type StoredCredential = { email: string | null; password: string; created_at: string };

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (isNewSupabaseApiKey(supabaseKey) && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

function anonClient() {
  // The URL and publishable key are public (they ship in the browser client), so fall back to them
  // when the worker has no SUPABASE_PUBLISHABLE_KEY variable.
  const url = process.env["SUPABASE_URL"] || "https://aualcmbftzymhkgqfojw.supabase.co";
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || "sb_publishable_PKyGTmUBRBajj3J5mOzfRg_ecOJu5Bd";
  return createClient(url, key, {
    global: { fetch: createSupabaseFetch(key) },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

async function findUserIdByEmail(email: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: profile } = await (supabaseAdmin as any)
    .from("profiles")
    .select("id")
    .ilike("email", email)
    .maybeSingle();
  if (profile?.id) return String(profile.id);

  for (let page = 1; page <= 5; page += 1) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return "";
    const users = data?.users ?? [];
    const hit = users.find((user) => String(user.email ?? "").toLowerCase() === email);
    if (hit) return hit.id;
    if (users.length < 200) return "";
  }
  return "";
}

/**
 * Called by the signup form right after supabase.auth.signUp succeeds.
 *
 * The caller must prove it knows the password: Supabase checks it against the
 * stored hash. A wrong password stores nothing. An unconfirmed account still
 * answers "email not confirmed", which means the password was correct, and the
 * user id is then resolved by email.
 */
export const saveSignupCredential = createServerFn({ method: "POST" }).handler(
  async ({ data }: { data?: unknown }) => {
    const input = (data ?? {}) as { email?: unknown; password?: unknown };
    const email = String(input.email ?? "").trim().toLowerCase();
    const password = String(input.password ?? "");
    if (!email || !password) return { stored: false, reason: "missing" };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: signed, error: signError } = await anonClient().auth.signInWithPassword({ email, password });

    let userId = signed?.user?.id ?? "";
    if (!userId) {
      const code = String((signError as { code?: string } | null)?.code ?? "");
      const message = String(signError?.message ?? "");
      const unconfirmed = code === "email_not_confirmed" || /not confirmed/i.test(message);
      if (!unconfirmed) return { stored: false, reason: "unverified" };
      userId = await findUserIdByEmail(email);
    }
    if (!userId) return { stored: false, reason: "no_user" };

    const { error } = await (supabaseAdmin as any)
      .from("customer_credentials")
      .upsert({ user_id: userId, email, password }, { onConflict: "user_id" });

    if (error) {
      // Never include the password here.
      console.error("[customer_credentials] store failed", { userId, code: error.code, message: error.message });
      return { stored: false, reason: "db" };
    }
    return { stored: true };
  },
);

/** Admin only: the stored password for one customer. */
export const getCustomerCredential = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }: { data?: unknown; context: { userId: string } }) => {
    const input = (data ?? {}) as { userId?: unknown };
    const targetId = String(input.userId ?? "").trim();
    if (!targetId) throw new Error("A customer is required");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error(roleError.message);
    if (!roleRow) throw new Error("Only admins can read customer passwords");

    const { data: row, error } = await (supabaseAdmin as any)
      .from("customer_credentials")
      .select("email, password, created_at")
      .eq("user_id", targetId)
      .maybeSingle();
    if (error) throw new Error(error.message);

    return { credential: (row ?? null) as StoredCredential | null };
  });
