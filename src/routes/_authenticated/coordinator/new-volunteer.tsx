import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Eye, EyeOff, UserPlus } from "lucide-react";
import { useState } from "react";
import { BackBar, Field, RedButton, Screen, Title, inputCls } from "@/components/app/ui";
import { schoolsQuery } from "@/lib/queries";
import { createVolunteer } from "@/lib/staff.functions";

export const Route = createFileRoute("/_authenticated/coordinator/new-volunteer")({
  loader: ({ context }) => context.queryClient.ensureQueryData(schoolsQuery),
  head: () => ({ meta: [{ title: "New Volunteer — Pacemaker Hub" }] }),
  component: NewVolunteer,
});

type Errs = Partial<Record<"name" | "email" | "phone" | "school" | "cohort" | "password" | "form", string>>;

function NewVolunteer() {
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const qc = useQueryClient();
  const create = useServerFn(createVolunteer);
  const [f, setF] = useState({ name: "", email: "", phone: "", schoolId: "", cohort: "", password: "" });
  const [hide, setHide] = useState(true);
  const [errs, setErrs] = useState<Errs>({});
  const [done, setDone] = useState<{ email: string; password: string } | null>(null);

  const m = useMutation({
    mutationFn: () =>
      create({ data: { name: f.name, email: f.email, phone: f.phone, schoolId: f.schoolId, cohort: f.cohort === "1" ? 1 : 2, temporaryPassword: f.password } }),
    onSuccess: async (res) => {
      if (!res.ok) return setErrs({ form: res.error });
      await qc.invalidateQueries({ queryKey: ["volunteers"] });
      setDone({ email: f.email.trim(), password: f.password });
    },
    onError: () => setErrs({ form: "Couldn't create the account. Try again." }),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n: Errs = {};
    if (!f.name.trim()) n.name = "Enter the volunteer's name";
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) n.email = "Enter a valid email address";
    if (f.phone.replace(/\D/g, "").length < 7) n.phone = "Enter a valid phone number";
    if (!f.schoolId) n.school = "Choose a school";
    if (!f.cohort) n.cohort = "Choose a cohort";
    if (f.password.length < 6) n.password = "Use at least 6 characters";
    setErrs(n);
    if (Object.keys(n).length === 0) m.mutate();
  }

  if (done) {
    return (
      <Screen>
        <BackBar to="/coordinator" />
        <div className="mt-6 text-center">
          <CheckCircle2 className="mx-auto size-14 text-success" />
          <h1 className="mt-3 text-[22px] font-bold">Account created</h1>
          <p className="mt-2 text-muted-foreground">Give these to the volunteer. They will be asked to choose their own password the first time they sign in.</p>
        </div>
        <div className="mt-6 space-y-2 rounded-md bg-accent p-4">
          <p><b>Email:</b> {done.email}</p>
          <p><b>Temporary password:</b> {done.password}</p>
        </div>
        <Link to="/coordinator" className="mt-6 flex h-12 items-center justify-center rounded-sm bg-primary font-bold text-primary-foreground">DONE</Link>
      </Screen>
    );
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <Screen>
      <BackBar to="/coordinator" />
      <Title icon={<UserPlus />}>New Volunteer</Title>
      <p className="-mt-3 mb-6 text-muted-foreground">Let's make them one of us</p>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Name" error={errs.name}><input className={inputCls} value={f.name} onChange={set("name")} /></Field>
        <Field label="Email address" error={errs.email}><input className={inputCls} type="email" value={f.email} onChange={set("email")} /></Field>
        <Field label="Phone number" error={errs.phone}><input className={inputCls} type="tel" value={f.phone} onChange={set("phone")} /></Field>
        <Field label="School assigned" error={errs.school}>
          <select className={inputCls} value={f.schoolId} onChange={set("schoolId")}>
            <option value="">Select school</option>
            {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Cohort" error={errs.cohort}>
          <select className={inputCls} value={f.cohort} onChange={set("cohort")}>
            <option value="">Select cohort</option>
            <option value="1">Cohort 1</option>
            <option value="2">Cohort 2</option>
          </select>
        </Field>
        <Field label="Temporary password" error={errs.password}>
          <div className="relative">
            <input className={inputCls + " pr-11"} type={hide ? "password" : "text"} autoComplete="new-password" placeholder="At least 6 characters" value={f.password} onChange={set("password")} />
            <button type="button" aria-label={hide ? "Show password" : "Hide password"} onClick={() => setHide(!hide)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground">
              {hide ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
            </button>
          </div>
        </Field>
        {errs.form && <p className="text-primary">{errs.form}</p>}
        <RedButton type="submit" loading={m.isPending}>CREATE ACCOUNT</RedButton>
      </form>
    </Screen>
  );
}
