import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const NewVolunteer = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(7).max(30),
  schoolId: z.string().uuid(),
  cohort: z.union([z.literal(1), z.literal(2)]),
  temporaryPassword: z.string().min(6).max(72),
});

/** A coordinator creates a volunteer's account with a temporary password. */
export const createVolunteer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => NewVolunteer.parse(d))
  .handler(async ({ data, context }) => {
    const { data: staff, error: roleErr } = await context.supabase.rpc("is_staff", {
      _user_id: context.userId,
    });
    if (roleErr || !staff) throw new Error("Only coordinators can create volunteers.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.temporaryPassword,
      email_confirm: true,
    });
    if (error || !created.user) {
      console.error("createVolunteer: createUser failed", error?.message);
      const msg = error?.message.toLowerCase() ?? "";
      if (msg.includes("already")) return { ok: false as const, error: "An account with this email already exists." };
      if (msg.includes("weak") || msg.includes("password"))
        return { ok: false as const, error: "That temporary password is too easy to guess. Choose a stronger one." };
      return { ok: false as const, error: "Couldn't create the account. Try again." };
    }
    const id = created.user.id;
    const { error: pErr } = await supabaseAdmin.from("profiles").insert({
      id,
      name: data.name,
      email: data.email,
      contact_email: data.email,
      phone: data.phone,
      cohort: data.cohort,
      school_id: data.schoolId,
      must_change_password: true,
    });
    const { error: rErr } = await supabaseAdmin.from("user_roles").insert({ user_id: id, role: "volunteer" });
    if (pErr || rErr) {
      console.error("createVolunteer: profile/role insert failed", pErr?.message, rErr?.message);
      await supabaseAdmin.auth.admin.deleteUser(id);
      return { ok: false as const, error: "Couldn't create the account. Try again." };
    }
    return { ok: true as const, id };
  });
