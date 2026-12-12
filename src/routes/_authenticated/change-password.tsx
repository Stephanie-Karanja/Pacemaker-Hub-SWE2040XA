import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Field, Logo, RedButton, Screen, inputCls } from "@/components/app/ui";
import { useSignOut } from "@/components/app/sign-out";
import { supabase } from "@/integrations/supabase/client";
import { isStaffRole } from "@/lib/domain";
import { meQuery, useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/change-password")({
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  head: () => ({ meta: [{ title: "Choose a new password — Pacemaker Hub" }] }),
  component: ChangePassword,
});

const MIN = 6;

function ChangePassword() {
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<{ current?: string; pw?: string; confirm?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof err = {};
    if (!current) next.current = "Enter the temporary password you signed in with";
    if (pw.length < MIN) next.pw = `Use at least ${MIN} characters`;
    if (confirm !== pw) next.confirm = "The passwords do not match";
    setErr(next);
    if (next.current || next.pw || next.confirm) return;
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: pw, current_password: current });
    if (!error) await supabase.from("profiles").update({ must_change_password: false }).eq("id", me.id);
    setLoading(false);
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("weak")) return setErr({ pw: "This password is too easy to guess. Choose a stronger one." });
      if (m.includes("current") || m.includes("invalid")) return setErr({ current: "That isn't your temporary password." });
      if (m.includes("same")) return setErr({ pw: "Choose a password different from the temporary one." });
      return setErr({ form: "Couldn't save your password. Try again." });
    }
    await qc.invalidateQueries({ queryKey: ["me"] });
    navigate({ to: isStaffRole(me.role) ? "/coordinator" : "/volunteer", replace: true });
  }

  return (
    <Screen>
      <Logo size={120} className="mt-6" />
      <h1 className="mt-6 text-center text-[22px] font-bold">Choose a new password</h1>
      <p className="mb-7 mt-1 text-center text-muted-foreground">
        You signed in with a temporary password. Choose your own to continue.
      </p>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Temporary password" error={err.current}>
          <input className={inputCls} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label="New password" error={err.pw}>
          <input className={inputCls} type="password" autoComplete="new-password" placeholder={`At least ${MIN} characters`} value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        <Field label="Confirm password" error={err.confirm}>
          <input className={inputCls} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        {err.form && <p className="text-primary">{err.form}</p>}
        <RedButton type="submit" loading={loading}>SAVE PASSWORD</RedButton>
        <button type="button" onClick={signOut} className="mx-auto block text-sm font-bold text-muted-foreground">Log out</button>
      </form>
    </Screen>
  );
}
