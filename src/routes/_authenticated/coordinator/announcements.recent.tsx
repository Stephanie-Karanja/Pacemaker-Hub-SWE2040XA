import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { BackBar, Muted, Screen, Title } from "@/components/app/ui";
import { audienceLabel, formatShortDate, formatTime } from "@/lib/domain";
import { allAnnouncementsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/coordinator/announcements/recent")({
  loader: ({ context }) => context.queryClient.ensureQueryData(allAnnouncementsQuery),
  head: () => ({ meta: [{ title: "Recent Announcements — Pacemaker Hub" }] }),
  component: Recent,
});

function Recent() {
  const { data } = useSuspenseQuery(allAnnouncementsQuery);
  const now = Date.now();
  return (
    <Screen>
      <BackBar to="/coordinator/announcements" />
      <Title icon={<History />}>Recent Announcements</Title>
      {data.length === 0 ? <Muted>No announcements yet.</Muted> : (
        <ul className="space-y-3">
          {data.map((a) => {
            const d = new Date(a.sendAt);
            const scheduled = d.getTime() > now;
            const when = `${formatShortDate(d)}, ${formatTime(d)}`;
            return (
              <li key={a.id} className="rounded-md border p-4">
                {scheduled && <span className="mb-2 inline-block rounded-full bg-secondary px-2 py-0.5 text-xs font-bold">Scheduled</span>}
                <p className="whitespace-pre-wrap">{a.message}</p>
                <p className="mt-2 text-xs text-muted-foreground">To: {audienceLabel[a.audience]} · {scheduled ? `Will be sent ${when}` : `Sent ${when}`}</p>
              </li>
            );
          })}
        </ul>
      )}
    </Screen>
  );
}
