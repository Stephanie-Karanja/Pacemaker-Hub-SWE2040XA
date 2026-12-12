import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronRight, TrendingUp } from "lucide-react";
import { BackBar, Muted, Screen, Title } from "@/components/app/ui";
import { levelLabel } from "@/lib/domain";
import { schoolsQuery } from "@/lib/queries";
import { schoolLearnersQuery } from "@/lib/tarl-queries";

export const Route = createFileRoute("/_authenticated/coordinator/tarl/$schoolId/")({
  loader: ({ context, params }) =>
    Promise.all([context.queryClient.ensureQueryData(schoolsQuery), context.queryClient.ensureQueryData(schoolLearnersQuery(params.schoolId))]),
  head: () => ({ meta: [{ title: "School TaRL — Pacemaker Hub" }] }),
  component: SchoolTarl,
});

function SchoolTarl() {
  const { schoolId } = Route.useParams();
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const { data: learners } = useSuspenseQuery(schoolLearnersQuery(schoolId));
  const school = schools.find((s) => s.id === schoolId);
  return (
    <Screen>
      <BackBar to="/coordinator/tarl" />
      <Title icon={<TrendingUp />}>{school?.name ?? "School"}</Title>
      {learners.length === 0 ? (
        <Muted>No learners have been enrolled at {school?.name ?? "this school"} yet.</Muted>
      ) : (
        <>
          <Muted className="-mt-2 mb-4 text-sm">Tap on their names to view progress</Muted>
          <ul className="divide-y rounded-md border">
            {learners.map((l) => (
              <li key={l.id}>
                <Link to="/coordinator/tarl/$schoolId/$learnerId" params={{ schoolId, learnerId: l.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-3">
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{l.name}</span>
                    <span className="block text-sm text-muted-foreground">{levelLabel[l.level]} · {l.volunteerName}</span>
                  </span>
                  <ChevronRight className="size-5 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}
