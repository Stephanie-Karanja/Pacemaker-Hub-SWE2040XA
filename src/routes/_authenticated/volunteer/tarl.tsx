import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, ChevronRight, NotebookPen, Plus } from "lucide-react";
import { Screen, Title } from "@/components/app/ui";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/volunteer/tarl")({
  head: () => ({ meta: [{ title: "TaRL — Pacemaker Hub" }] }),
  component: Tarl,
});

function Tarl() {
  const me = useMe();
  return (
    <Screen className="pt-8">
      <Title icon={<BookOpen />}>TARL CAMP</Title>
      <p className="-mt-3 mb-6 font-semibold text-muted-foreground">{me.schoolName || "No school assigned yet"}</p>
      <div className="space-y-3">
        <Card to="/volunteer/learners" icon={<Plus />} title="Enroll learners" sub="Add learners and record their baseline assessment" />
        <Card to="/volunteer/sessions" icon={<NotebookPen />} title="Session Updates" sub="Update attendance and notes after each session" />
      </div>
    </Screen>
  );
}

function Card({ to, icon, title, sub }: { to: "/volunteer/learners" | "/volunteer/sessions"; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <Link to={to} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md bg-primary p-4 text-primary-foreground shadow">
      <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground [&_svg]:size-5">{icon}</span>
      <span className="min-w-0">
        <span className="block font-bold">{title}</span>
        <span className="block text-sm opacity-90">{sub}</span>
      </span>
      <ChevronRight className="size-5" />
    </Link>
  );
}
