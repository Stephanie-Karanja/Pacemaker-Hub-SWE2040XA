import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search, Users } from "lucide-react";
import { useState } from "react";
import { BackBar, Muted, Screen, Title, inputCls } from "@/components/app/ui";
import { addDays, dayKey, formatTotalHours, mondayOf, totalWorkedMs } from "@/lib/domain";
import { supabase } from "@/integrations/supabase/client";
import { volunteersQuery } from "@/lib/queries";
import { queryOptions } from "@tanstack/react-query";

const weekHoursQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: ["attendance-week", "all", from],
    queryFn: async () => {
      const { data, error } = await supabase.from("attendance").select("user_id, day, check_in, check_out").gte("day", from).lte("day", to);
      if (error) throw error;
      return data ?? [];
    },
  });

const monday = () => dayKey(mondayOf(new Date()));
const friday = () => dayKey(addDays(mondayOf(new Date()), 4));

export const Route = createFileRoute("/_authenticated/coordinator/volunteers/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(volunteersQuery),
      context.queryClient.ensureQueryData(weekHoursQuery(monday(), friday())),
    ]),
  head: () => ({ meta: [{ title: "Check Volunteers — Pacemaker Hub" }] }),
  component: CheckVolunteers,
});

function CheckVolunteers() {
  const { data: vols } = useSuspenseQuery(volunteersQuery);
  const { data: hours } = useSuspenseQuery(weekHoursQuery(monday(), friday()));
  const [q, setQ] = useState("");
  const [cohort, setCohort] = useState<0 | 1 | 2>(0);
  const list = vols.filter(
    (v) => (cohort === 0 || v.cohort === cohort) && (v.name.toLowerCase().includes(q.toLowerCase()) || v.schoolName.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <Screen>
      <BackBar to="/coordinator" />
      <Title icon={<Users />}>Check Volunteers</Title>
      <p className="-mt-2 mb-4 text-muted-foreground">We have a total of {vols.length} volunteer{vols.length === 1 ? "" : "s"}</p>
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input className={inputCls + " pl-9"} placeholder="Search by name or school" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="mb-5 flex gap-2">
        {([0, 1, 2] as const).map((c) => (
          <button key={c} type="button" onClick={() => setCohort(c)} className={"rounded-full border px-3 py-1 text-sm font-bold " + (cohort === c ? "border-primary bg-primary text-primary-foreground" : "")}>
            {c === 0 ? "All cohorts" : `Cohort ${c}`}
          </button>
        ))}
      </div>
      {vols.length === 0 ? (
        <Muted>No volunteers have been registered yet.</Muted>
      ) : list.length === 0 ? (
        <Muted>No volunteers match your search.</Muted>
      ) : (
        <ul className="space-y-3">
          {list.map((v) => (
            <li key={v.id} className="rounded-md border p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold">{v.name}</p>
                  <p className="text-sm text-muted-foreground">{v.schoolName || "No school"} · Cohort {v.cohort ?? "–"}</p>
                </div>
                <span className="text-sm">{v.phone || ""}</span>
              </div>
              <p className="mt-2 text-sm"><b>Classes supported: </b>{v.classes || "Not added yet"}</p>
              <p className="text-sm"><b>Subjects supported: </b>{v.subjects || "Not added yet"}</p>
              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-sm bg-accent px-3 py-2">
                <span className="text-sm">Hours done this week: <b>{formatTotalHours(totalWorkedMs(hours.filter((h) => h.user_id === v.id)))}</b></span>
                <Link to="/coordinator/volunteers/$id" params={{ id: v.id }} className="text-sm font-bold text-primary">View Breakdown</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
