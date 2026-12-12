import { createFileRoute, Link } from "@tanstack/react-router";
import { History, Megaphone, NotebookPen } from "lucide-react";
import { BackBar, Screen, Title } from "@/components/app/ui";

export const Route = createFileRoute("/_authenticated/coordinator/announcements/")({
  head: () => ({ meta: [{ title: "Announcements — Pacemaker Hub" }] }),
  component: Menu,
});

function Menu() {
  return (
    <Screen>
      <BackBar to="/coordinator" />
      <Title icon={<Megaphone />}>Announcements</Title>
      <div className="space-y-3">
        <Link to="/coordinator/announcements/new" className="flex items-center gap-3 rounded-md bg-primary p-4 font-bold text-primary-foreground shadow">
          <NotebookPen className="size-6 text-secondary" /> Create New Announcement
        </Link>
        <Link to="/coordinator/announcements/recent" className="flex items-center gap-3 rounded-md bg-primary p-4 font-bold text-primary-foreground shadow">
          <History className="size-6 text-secondary" /> Recent Announcements
        </Link>
      </div>
    </Screen>
  );
}
