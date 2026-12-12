import { createFileRoute, Link } from "@tanstack/react-router";
import { Megaphone, School, TrendingUp, UserPlus, Users } from "lucide-react";
import { Logo, Screen } from "@/components/app/ui";
import { useSignOut } from "@/components/app/sign-out";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/coordinator/")({
  head: () => ({ meta: [{ title: "Dashboard — Pacemaker Hub" }] }),
  component: Dashboard,
});

const tiles = [
  { to: "/coordinator/volunteers", label: "Check Volunteers", icon: Users },
  { to: "/coordinator/new-volunteer", label: "New Volunteer", icon: UserPlus },
  { to: "/coordinator/announcements", label: "Announcements", icon: Megaphone },
  { to: "/coordinator/schools", label: "Schools", icon: School },
  { to: "/coordinator/tarl", label: "TaRL Progress", icon: TrendingUp },
] as const;

function Dashboard() {
  const me = useMe();
  const signOut = useSignOut();
  return (
    <Screen className="pt-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold">HELLO {me.name.toUpperCase()},</h1>
          <p className="text-muted-foreground">Let's see what our fellows are up today</p>
        </div>
        <Logo size={56} />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3">
        {tiles.map((t, i) => (
          <Link key={t.to} to={t.to} className={"flex flex-col items-start gap-3 rounded-md bg-primary p-4 text-primary-foreground shadow " + (i === tiles.length - 1 ? "col-span-2" : "")}>
            <span className="flex size-11 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <t.icon className="size-6" />
            </span>
            <span className="font-bold">{t.label}</span>
          </Link>
        ))}
      </div>
      <div className="mt-8 flex justify-center">
        <button type="button" onClick={signOut} className="rounded-full bg-muted px-6 py-1.5 text-[13px] font-bold">Back To Role</button>
      </div>
    </Screen>
  );
}
