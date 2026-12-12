import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { BackBar, Field, Logo, RedButton, Screen, inputCls } from "@/components/app/ui";
import { supabase } from "@/integrations/supabase/client";
import { ROLES, roleLabel, type Role } from "@/lib/domain";
import { meQuery } from "@/lib/me";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { role: Role } => {
    const r = s["role"];
    return { role: ROLES.includes(r as Role) ? (r as Role) : "volunteer" };
  },
  head: () => ({
    meta: [
      { title: "Sign in — Pacemaker Hub" },
      { name: "description", content: "Sign in to Pacemaker Hub with your email address and password." },
      { property: "og:title", content: "Sign in — Pacemaker Hub" },
      { property: "og:description", content: "Sign in to Pacemaker Hub." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Login,
});

const tagline: Record<Role, string> = {
  volunteer: "Empowering every Volunteer",
  coordinator: "Facilitating made easier",
  super_coordinator: "Empowering every Super coordinator",
};

function Login() {
  const { role } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [splash, setSplash] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [hide, setHide] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSplash(false), 1800);
    return () => clearTimeout(t);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) return setError("Enter a valid email address");
    if (!password) return setError("Enter your password");
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setLoading(false);
      return setError("Wrong email or password. Try again.");
    }
    const me = await qc.fetchQuery({ ...meQuery, staleTime: 0 });
    const ok = me?.role === role || (role === "coordinator" && me?.role === "super_coordinator");
    if (!me || !ok) {
      await supabase.auth.signOut();
      qc.clear();
      setLoading(false);
      return setError(`This account is not registered as a ${roleLabel[role]}.`);
    }
    if (me.mustChangePassword) navigate({ to: "/change-password", replace: true });
    else navigate({ to: role === "volunteer" ? "/volunteer" : "/coordinator", replace: true });
  }

  if (splash) {
    return (
      <Screen className="flex flex-col items-center justify-center text-center animate-in fade-in duration-700">
        <Logo size={200} />
        <h1 className="mt-4 text-[22px] font-bold">Pacemaker Hub</h1>
        <p className="mt-1 text-muted-foreground">{tagline[role]}</p>
      </Screen>
    );
  }

  return (
    <Screen className="animate-in fade-in duration-300">
      <BackBar to="/" />
      <Logo size={160} />
      <p className="mb-7 mt-4 text-center">
        {role === "volunteer" ? "We want to make you one of us" : "Let's get started"}
      </p>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Email address">
          <input className={inputCls} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <div className="relative">
            <input className={inputCls + " pr-11"} type={hide ? "password" : "text"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" aria-label={hide ? "Show password" : "Hide password"} onClick={() => setHide(!hide)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground">
              {hide ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
            </button>
          </div>
        </Field>
        {error && <p className="text-[15px] text-primary">{error}</p>}
        <RedButton type="submit" loading={loading} className="mt-2">LOGIN</RedButton>
      </form>
    </Screen>
  );
}
