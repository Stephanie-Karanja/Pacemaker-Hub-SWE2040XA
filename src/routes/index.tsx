import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useState } from "react";
import { Logo, Screen } from "@/components/app/ui";
import { ROLES, roleLabel, type Role } from "@/lib/domain";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pacemaker Hub — Choose your role" },
      { name: "description", content: "Sign in to Pacemaker Hub as a volunteer, coordinator or super coordinator." },
      { property: "og:title", content: "Pacemaker Hub" },
      { property: "og:description", content: "Attendance, TaRL progress, announcements and an AI teaching assistant for Pacemaker volunteers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RoleSelect,
});

function RoleSelect() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Role | null>(null);

  function pick(role: Role) {
    setSelected(role);
    setTimeout(() => navigate({ to: "/login", search: { role } }), 350);
  }

  return (
    <Screen className="flex flex-col justify-center">
      <Logo size={120} className="mb-10" />
      <h1 className="mb-6 text-lg font-bold">Please select your Role</h1>
      <div className="space-y-2">
        {ROLES.map((role) => (
          <button key={role} type="button" onClick={() => pick(role)} className="flex items-center gap-3 rounded-full py-2 pr-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
              {selected === role && <Check className="size-[18px]" />}
            </span>
            <span className="flex h-8 w-[190px] items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
              {roleLabel[role]}
            </span>
          </button>
        ))}
      </div>
    </Screen>
  );
}
