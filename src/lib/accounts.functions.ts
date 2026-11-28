import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ResetLinkInput = { email: string };

const EMAIL_RE = /^[^ @]+@[^ @]+[.][^ @]+$/;

// Admin only. Passwords cannot be read; this makes a one-time password-reset link for a login email.
export const createResetLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data: rawData, context }: { data?: unknown; context: { userId: string } }) => {
    const data = (rawData ?? {}) as ResetLinkInput;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error(roleError.message);
    if (!roleRow) throw new Error("Only admins can create reset links");

    const email = String(data.email ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new Error("This account has no valid email");

    const { getRequest } = await import("@tanstack/react-start/server");
    const origin = new URL(getRequest().url).origin;
    const { data: out, error } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: origin + "/reset-password" },
    });
    if (error) throw new Error(error.message);
    const link = out?.properties?.action_link;
    if (!link) throw new Error("Could not create the link");
    return { link: String(link) };
  });
