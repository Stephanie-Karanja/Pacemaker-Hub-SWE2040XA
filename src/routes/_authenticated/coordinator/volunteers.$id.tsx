import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useState } from "react";
import { BackBar, Screen, Spinner, Title } from "@/components/app/ui";
import { addDays, dayKey, formatDuration, formatShortDate, formatTime, formatTotalHours, mondayOf, totalWorkedMs } from "@/lib/domain";
import { volunteersQuery, weekAttendanceQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/coordinator/volunteers/$id")({
  loader: ({ context }) => context.queryClient.ensureQueryData(volunteersQuery),
  head: () => ({ meta: [{ title: "Hours Done — Pacemaker Hub" }] }),
  component: Hours,
});

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

function Hours() {
  const { id } = Route.useParams();
  const { data: vols } = useSuspenseQuery(volunteersQuery);
  const v = vols.find((x) => x.id === id);
  const [start, setStart] = useState(() => mondayOf(new Date()));
  const from = dayKey(start);
  const { data, isPending, isError } = useQuery(weekAttendanceQuery(id, from, dayKey(addDays(start, 4))));
  const isThisWeek = from === dayKey(mondayOf(new Date()));

  return (
    <Screen>
      <BackBar to="/coordinator/volunteers" />
      <Title icon={<Clock />}>Hours Done</Title>
      <p className="-mt-3 mb-4 font-bold">{v?.name ?? "Volunteer"}</p>
      <div className="mb-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
        <button type="button" aria-label="Previous week" onClick={() => setStart(addDays(start, -7))} className="rounded-full p-2 hover:bg-muted"><ChevronLeft /></button>
        <span className="text-center text-sm font-bold">Mon {formatShortDate(start)} to Fri {formatShortDate(addDays(start, 4))}</span>
        <button type="button" aria-label="Next week" disabled={isThisWeek} onClick={() => setStart(addDays(start, 7))} className="rounded-full p-2 hover:bg-muted disabled:opacity-30"><ChevronRight /></button>
      </div>
      {isPending ? <Spinner /> : isError ? <p>Couldn't load the hours.</p> : (
        <>
          <ul className="space-y-2">
            {DAYS.map((label, i) => {
              const r = data.find((x) => x.day === dayKey(addDays(start, i)));
              return (
                <li key={label} className="rounded-md border p-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <span className="font-bold">{label}</span>
                    <span className="text-sm font-semibold">
                      {!r ? "—" : r.check_out ? formatDuration(new Date(r.check_out).getTime() - new Date(r.check_in).getTime()) : "In progress"}
                    </span>
                  </div>
                  {r && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      Time in {formatTime(new Date(r.check_in))} · Time out {r.check_out ? formatTime(new Date(r.check_out)) : "—"}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-4 rounded-md bg-primary p-4 text-primary-foreground">
            <p className="text-sm">Total hours of the week</p>
            <p className="text-2xl font-extrabold text-secondary">{formatTotalHours(totalWorkedMs(data))}</p>
          </div>
        </>
      )}
    </Screen>
  );
}
