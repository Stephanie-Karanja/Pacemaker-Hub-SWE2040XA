import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Bot, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Screen } from "@/components/app/ui";
import { useSignOut } from "@/components/app/sign-out";
import { supabase } from "@/integrations/supabase/client";
import { dayKey, formatDate, formatDuration, formatTime } from "@/lib/domain";
import { meQuery, useMe } from "@/lib/me";
import { todayAttendanceQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/volunteer/")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me) await context.queryClient.ensureQueryData(todayAttendanceQuery(me.id, dayKey(new Date())));
  },
  head: () => ({ meta: [{ title: "Home — Pacemaker Hub" }] }),
  component: VolunteerHome,
});

function VolunteerHome() {
  const me = useMe();
  const today = dayKey(new Date());
  const qc = useQueryClient();
  const signOut = useSignOut();
  const { data: rec } = useSuspenseQuery(todayAttendanceQuery(me.id, today));

  const act = useMutation({
    mutationFn: async (kind: "in" | "out") => {
      if (kind === "in") {
        const { error } = await supabase.from("attendance").insert({ user_id: me.id, day: today });
        if (error) throw error;
      } else {
        const { error } = await supabase.from("attendance").update({ check_out: new Date().toISOString() }).eq("user_id", me.id).eq("day", today);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance", me.id] });
      qc.invalidateQueries({ queryKey: ["attendance-week", me.id] });
    },
    onError: () => toast.error("Something went wrong. Try again."),
  });

  const checkedIn = !!rec && !rec.check_out;
  const checkedOut = !!rec?.check_out;

  return (
    <Screen className="pt-8">
      <h1 className="text-lg font-bold">WELCOME {me.name.toUpperCase()},</h1>
      <p className="text-muted-foreground">Have a great day teaching</p>

      <section className="mt-7 rounded-md border-[1.5px] border-secondary bg-primary p-5 shadow-md">
        <h2 className="text-lg font-bold text-secondary">Today's Attendance</h2>
        <p className="mb-4 text-sm text-primary-foreground/90">{formatDate(new Date())}</p>
        <div className="rounded-sm bg-background p-4">
          {!rec && <p>Status: Not Checked In</p>}
          {rec && (
            <div className="space-y-1">
              <p className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="size-5 text-success" /> Checked In · {formatTime(new Date(rec.check_in))}
              </p>
              {rec.check_out && (
                <>
                  <p className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="size-5 text-success" /> Checked Out · {formatTime(new Date(rec.check_out))}
                  </p>
                  <p className="pt-2 text-sm">
                    Total Hours Today:{" "}
                    <b>{formatDuration(new Date(rec.check_out).getTime() - new Date(rec.check_in).getTime())}</b>
                  </p>
                </>
              )}
            </div>
          )}
        </div>
        {!checkedOut && (
          <button
            type="button"
            disabled={act.isPending}
            onClick={() => act.mutate(checkedIn ? "out" : "in")}
            className="mt-4 h-11 w-full rounded-xs bg-secondary text-lg font-semibold text-secondary-foreground disabled:opacity-60"
          >
            {act.isPending ? "…" : checkedIn ? "Check Out" : "Check In"}
          </button>
        )}
      </section>

      <div className="mt-7 flex justify-center">
        <button type="button" onClick={signOut} className="rounded-full bg-muted px-6 py-1.5 text-[13px] font-bold">
          Back To Role
        </button>
      </div>

      <Link
        to="/volunteer/assistant"
        aria-label="Teaching Assistant"
        className="fixed bottom-24 right-[max(1.5rem,calc(50%-14rem))] z-10 flex size-14 items-center justify-center rounded-full bg-background shadow-lg ring-1 ring-border"
      >
        <Bot className="size-8" />
      </Link>
    </Screen>
  );
}
