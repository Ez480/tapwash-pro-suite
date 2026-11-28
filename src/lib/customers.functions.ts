import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type NewCustomerInput = {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
  address_text?: string;
  location_url?: string;
  language?: string;
  status?: string;
};

const EMAIL_RE = /^[^ @]+@[^ @]+[.][^ @]+$/;

// No validator step: the input is checked by hand below, so this works across TanStack Start versions.
export const createCustomer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data: rawData, context }: { data?: unknown; context: { userId: string } }) => {
    const data = (rawData ?? {}) as NewCustomerInput;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error(roleError.message);
    if (!roleRow) throw new Error("Only admins can add customers");

    const fullName = String(data.full_name ?? "").trim();
    const email = String(data.email ?? "").trim().toLowerCase();
    const password = String(data.password ?? "");
    if (!fullName) throw new Error("Full name is required");
    if (!EMAIL_RE.test(email)) throw new Error("A valid email is required");
    if (password.length < 8) throw new Error("Password must be at least 8 characters");

    const phone = String(data.phone ?? "").trim();
    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, phone },
    });
    if (createError || !created?.user) throw new Error(createError?.message ?? "Could not create the account");

    const extra: Record<string, unknown> = {
      full_name: fullName,
      phone: phone || null,
      address_text: String(data.address_text ?? "").trim() || null,
      location_url: String(data.location_url ?? "").trim() || null,
      language: data.language === "en" ? "en" : "ar",
      status: data.status === "suspended" ? "suspended" : "active",
    };
    const { error: profileError } = await (supabaseAdmin as any).from("profiles").update(extra).eq("id", created.user.id);
    if (profileError) throw new Error("Account created, but saving the profile details failed: " + profileError.message);
    return { ok: true, id: created.user.id };
  });
