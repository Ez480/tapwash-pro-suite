import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";

// Plaintext signup passwords, stored on purpose at the owner's instruction.
// Only this file reads or writes them. The password is never logged, never
// returned to the browser except to an authenticated admin, and never sent
// anywhere but Supabase over HTTPS.

type StoredCredential = { email: string | null; password: string; created_at: string };

// The project URL and publishable key are public - they already ship in
// src/integrations/supabase/client.ts - so they fall back to those values when
// the Worker has no Supabase variables set.
const PUBLIC_URL = "https://aualcmbftzymhkgqfojw.supabase.co";
const PUBLIC_KEY = "sb_publishable_PKyGTmUBRBajj3J5mOzfRg_ecOJu5Bd";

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
  const url = process.env["SUPABASE_URL"] || PUBLIC_URL;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || PUBLIC_KEY;
  return createClient(url, key, {
    global: { fetch: createSupabaseFetch(key) },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

/** The signed-in user's id, taken from the bearer token the browser attaches. */
async function requireUserId(): Promise<string> {
  const request = getRequest();
  const header = request?.headers?.get("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) throw new Error("Unauthorized");
  const { data, error } = await anonClient().auth.getUser(token);
  if (error || !data?.user?.id) throw new Error("Unauthorized");
  return data.user.id;
}

async function findUserIdByEmail(email: string): Promise<string> {
  const { getAdminClient } = await import("@/lib/admin-client.server");
  const admin = await getAdminClient();
  const { data: profile } = await (admin as any)
    .from("profiles")
    .select("id")
    .ilike("email", email)
    .maybeSingle();
  if (profile?.id) return String(profile.id);

  for (let page = 1; page <= 5; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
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

    const { getAdminClient } = await import("@/lib/admin-client.server");
    const admin = await getAdminClient();

    const { error } = await (admin as any)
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
export const getCustomerCredential = createServerFn({ method: "POST" }).handler(
  async ({ data }: { data?: unknown }) => {
    const input = (data ?? {}) as { userId?: unknown };
    const targetId = String(input.userId ?? "").trim();
    if (!targetId) throw new Error("A customer is required");

    const callerId = await requireUserId();
    const { getAdminClient } = await import("@/lib/admin-client.server");
    const admin = await getAdminClient();

    const { data: roleRow, error: roleError } = await admin
      .from("user_roles")
      .select("user_id")
      .eq("user_id", callerId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error(roleError.message);
    if (!roleRow) throw new Error("Only admins can read customer passwords");

    const { data: row, error } = await (admin as any)
      .from("customer_credentials")
      .select("email, password, created_at")
      .eq("user_id", targetId)
      .maybeSingle();
    if (error) throw new Error(error.message);

    return { credential: (row ?? null) as StoredCredential | null };
  },
);
