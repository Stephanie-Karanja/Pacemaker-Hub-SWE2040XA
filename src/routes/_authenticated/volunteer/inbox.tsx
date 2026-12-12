import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { useEffect, useState } from "react";
import { Muted, Screen, Title } from "@/components/app/ui";
import { supabase } from "@/integrations/supabase/client";
import { formatShortDate, formatTime } from "@/lib/domain";
import { meQuery, useMe } from "@/lib/me";
import { announcementsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/volunteer/inbox")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me) await context.queryClient.ensureQueryData(announcementsQuery(me.id));
  },
  head: () => ({ meta: [{ title: "Inbox — Pacemaker Hub" }] }),
  component: Inbox,
});

function Inbox() {
  const me = useMe();
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(announcementsQuery(me.id));
  // Announcements unread when the Inbox opened stay marked until the volunteer leaves.
  const [fresh] = useState(() => new Set(data.filter((a) => !a.isRead).map((a) => a.id)));

  useEffect(() => {
    if (fresh.size === 0) return;
    void supabase
      .from("announcement_reads")
      .upsert([...fresh].map((id) => ({ user_id: me.id, announcement_id: id })), { onConflict: "user_id,announcement_id", ignoreDuplicates: true })
      .then(() => qc.invalidateQueries({ queryKey: ["announcements", me.id] }));
  }, [fresh, me.id, qc]);

  return (
    <Screen className="pt-8">
      <Title icon={<Megaphone />}>ANNOUNCEMENTS</Title>
      {data.length === 0 ? (
        <Muted>No announcements yet.</Muted>
      ) : (
        <ul className="space-y-3">
          {data.map((a) => (
            <li key={a.id} className={"rounded-md border p-4 " + (fresh.has(a.id) ? "border-primary bg-accent" : "")}>
              <p className="whitespace-pre-wrap">{a.message}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {fresh.has(a.id) && <span className="mr-2 font-bold text-primary">NEW</span>}
                {formatShortDate(new Date(a.sendAt))}, {formatTime(new Date(a.sendAt))}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
