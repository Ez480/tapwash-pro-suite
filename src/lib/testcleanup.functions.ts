import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";

// TEMPORARY: removes the throwaway accounts created while testing the stored
// signup credentials. Only admin-role accounts may call it, and it only ever
// touches auth users whose email carries the +tapwashcredtest test tag.

const TEST_EMAIL = /\+tapwashcredtest\d*@/i;
const PUBLIC_URL = "https://aualcmbftzymhkgqfojw.supabase.co";
const PUBLIC_KEY = "sb_publishable_PKyGTmUBRBajj3J5mOzfRg_ecOJu5Bd";

async function requireAdminId(): Promise<string> {
  const request = getRequest();
  const header = request?.headers?.get("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) throw new Error("Unauthorized");
  const url = process.env["SUPABASE_URL"] || PUBLIC_URL;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || PUBLIC_KEY;
  const anon = createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await anon.auth.getUser(token);
  if (error || !data?.user?.id) throw new Error("Unauthorized");

  const { getAdminClient } = await import("@/lib/admin-client.server");
  const admin = await getAdminClient();
  const { data: roleRow } = await admin
    .from("user_roles")
    .select("user_id")
    .eq("user_id", data.user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (!roleRow) throw new Error("Only admins can run this");
  return data.user.id;
}

export const probeEnv = createServerFn({ method: "POST" }).handler(async () => {
  // Deliberately does not need the service-role key: this only reports which
  // variable names the Worker can see.
  const request = getRequest();
  const header = request?.headers?.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) throw new Error("Unauthorized");
  const { envReport } = await import("@/lib/admin-client.server");
  return envReport();
});

export const deleteTestAccounts = createServerFn({ method: "POST" }).handler(async () => {
  await requireAdminId();
  const { getAdminClient } = await import("@/lib/admin-client.server");
  const admin = await getAdminClient();

  const removed: { email: string; id: string }[] = [];
  for (let page = 1; page <= 10; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const users = data?.users ?? [];
    for (const user of users) {
      const email = String(user.email ?? "");
      if (!TEST_EMAIL.test(email)) continue;
      const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
      if (deleteError) throw new Error(`${email}: ${deleteError.message}`);
      removed.push({ email, id: user.id });
    }
    if (users.length < 200) break;
  }

  return { removed };
});
