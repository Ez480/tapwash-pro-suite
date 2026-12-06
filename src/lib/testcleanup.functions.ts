import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// TEMPORARY: removes the throwaway accounts created while testing the stored
// signup credentials. Only admin-role accounts may call it, and it only ever
// touches auth users whose email carries the +tapwashcredtest test tag.

const TEST_EMAIL = /\+tapwashcredtest\d*@/i;

export const deleteTestAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }: { context: { userId: string } }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error(roleError.message);
    if (!roleRow) throw new Error("Only admins can run this");

    const removed: { email: string; id: string }[] = [];
    for (let page = 1; page <= 10; page += 1) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw new Error(error.message);
      const users = data?.users ?? [];
      for (const user of users) {
        const email = String(user.email ?? "");
        if (!TEST_EMAIL.test(email)) continue;
        const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user.id);
        if (deleteError) throw new Error(`${email}: ${deleteError.message}`);
        removed.push({ email, id: user.id });
      }
      if (users.length < 200) break;
    }

    return { removed };
  });
