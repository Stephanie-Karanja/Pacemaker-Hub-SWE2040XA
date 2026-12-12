import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { ProgressIcon } from "@/components/app/progress-icon";
import { BackBar, Muted, Screen } from "@/components/app/ui";
import { formatShortDate, genderLabel, levelLabel, parseDay, progressLabel } from "@/lib/domain";
import { sessionsQuery } from "@/lib/queries";
import { schoolLearnersQuery } from "@/lib/tarl-queries";

export const Route = createFileRoute("/_authenticated/coordinator/tarl/$schoolId/$learnerId")({
  loader: async ({ context, params }) => {
    const list = await context.queryClient.ensureQueryData(schoolLearnersQuery(params.schoolId));
    const l = list.find((x) => x.id === params.learnerId);
    if (!l) throw notFound();
    await context.queryClient.ensureQueryData(sessionsQuery(l.volunteerId));
  },
  head: () => ({ meta: [{ title: "Learner Progress — Pacemaker Hub" }] }),
  notFoundComponent: () => <Screen><BackBar />Learner not found.</Screen>,
  component: LearnerProgress,
});

function LearnerProgress() {
  const { schoolId, learnerId } = Route.useParams();
  const { data: list } = useSuspenseQuery(schoolLearnersQuery(schoolId));
  const l = list.find((x) => x.id === learnerId)!;
  const { data: sessions } = useSuspenseQuery(sessionsQuery(l.volunteerId));
  const attended = sessions.filter((s) => s.attendance[l.id] === true).length;
  const marked = sessions.filter((s) => s.attendance[l.id] !== undefined).length;

  return (
    <Screen>
      <BackBar to={`/coordinator/tarl/${schoolId}`} />
      <h1 className="text-[22px] font-bold">{l.name}</h1>
      <p className="text-muted-foreground">Volunteer: {l.volunteerName}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-md bg-primary p-3 text-primary-foreground">
          <p className="text-xs">Baseline Assessment</p>
          <p className="font-bold text-secondary">{levelLabel[l.level]}</p>
          <p className="text-xs">{genderLabel[l.gender]}</p>
        </div>
        <div className="rounded-md bg-primary p-3 text-primary-foreground">
          <p className="text-xs">Attendance</p>
          <p className="font-bold text-secondary">{attended} of {marked} sessions</p>
        </div>
      </div>
      {sessions.length === 0 ? (
        <Muted className="mt-6">No sessions have been recorded yet.</Muted>
      ) : (
        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b-[1.5px] border-foreground text-left">
              <th className="py-2">Session</th><th className="py-2">Attendance</th><th className="py-2">Notes</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => {
              const a = s.attendance[l.id];
              const p = s.progress[l.id];
              return (
                <tr key={s.number} className="border-b align-top">
                  <td className="py-2 pr-2"><b>Sess {s.number}</b><br /><span className="text-xs text-muted-foreground">{formatShortDate(parseDay(s.date))}</span></td>
                  <td className="py-2">{a === true ? <Check className="size-5 text-success" aria-label="Present" /> : a === false ? <X className="size-5 text-primary" aria-label="Absent" /> : "—"}</td>
                  <td className="py-2">
                    {p && <span className="flex items-center gap-1"><ProgressIcon p={p} className="size-4" />{progressLabel[p]}</span>}
                    {s.notes[l.id] && <span className="block">{s.notes[l.id]}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Screen>
  );
}
