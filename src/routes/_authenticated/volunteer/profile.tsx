import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, School } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field, Muted, RedButton, Screen, inputCls } from "@/components/app/ui";
import { useSignOut } from "@/components/app/sign-out";
import { supabase } from "@/integrations/supabase/client";
import { meQuery, useMe } from "@/lib/me";
import { profileQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/volunteer/profile")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me) await context.queryClient.ensureQueryData(profileQuery(me.id));
  },
  head: () => ({ meta: [{ title: "Profile — Pacemaker Hub" }] }),
  component: Profile,
});

function Profile() {
  const me = useMe();
  const qc = useQueryClient();
  const signOut = useSignOut();
  const { data } = useSuspenseQuery(profileQuery(me.id));
  const [phone, setPhone] = useState(data.phone);
  const [email, setEmail] = useState(data.contact_email || me.email);
  const [classes, setClasses] = useState(data.classes);
  const [subjects, setSubjects] = useState(data.subjects);
  const [errs, setErrs] = useState<{ phone?: string; email?: string }>({});
  const [saved, setSaved] = useState(false);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("profiles").update({ phone: phone.trim(), contact_email: email.trim(), classes: classes.trim(), subjects: subjects.trim() }).eq("id", me.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["profile", me.id] });
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    },
    onError: () => toast.error("Could not save. Try again."),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errs = {};
    if (phone.trim() && phone.replace(/\D/g, "").length < 7) next.phone = "Enter a valid phone number";
    if (email.trim() && !email.includes("@")) next.email = "Enter a valid email address";
    setErrs(next);
    if (!next.phone && !next.email) save.mutate();
  }

  return (
    <Screen className="pt-8">
      <div className="mb-6 flex items-center gap-4">
        <span className="flex size-16 items-center justify-center rounded-full bg-primary text-2xl font-extrabold text-primary-foreground">
          {me.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold">{me.name}</h1>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <School className="size-4" /> {me.schoolName || "No school yet"} {me.cohort ? `· Cohort ${me.cohort}` : ""}
          </p>
        </div>
      </div>
      <h2 className="font-bold">My details</h2>
      <Muted className="mb-4 text-sm">Fill these in so your coordinator can reach you.</Muted>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Phone number" error={errs.phone}>
          <input className={inputCls} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0700 000 000" />
        </Field>
        <Field label="Email address" error={errs.email}>
          <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Classes supported">
          <input className={inputCls} value={classes} onChange={(e) => setClasses(e.target.value)} placeholder="e.g. Grade 5, Grade 8" />
        </Field>
        <Field label="Subjects supported">
          <input className={inputCls} value={subjects} onChange={(e) => setSubjects(e.target.value)} placeholder="e.g. English, Mathematics" />
        </Field>
        <RedButton type="submit" loading={save.isPending}>{saved ? <><Check className="size-5" /> SAVED</> : "SAVE"}</RedButton>
      </form>
      <button type="button" onClick={signOut} className="mx-auto mt-6 block text-sm font-bold text-muted-foreground">Log out</button>
    </Screen>
  );
}
