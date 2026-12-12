import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronRight, School } from "lucide-react";
import { BackBar, Screen, Title } from "@/components/app/ui";
import { schoolsQuery, volunteersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/coordinator/schools/")({
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(schoolsQuery), context.queryClient.ensureQueryData(volunteersQuery)]),
  head: () => ({ meta: [{ title: "Schools — Pacemaker Hub" }] }),
  component: Schools,
});

function Schools() {
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const { data: vols } = useSuspenseQuery(volunteersQuery);
  const withVols = schools.filter((s) => vols.some((v) => v.schoolId === s.id)).length;
  return (
    <Screen>
      <BackBar to="/coordinator" />
      <Title icon={<School />}>Our Volunteers</Title>
      <p className="-mt-2 mb-5 text-muted-foreground">Our Volunteers are in {withVols} of {schools.length} schools</p>
      <ul className="space-y-2">
        {schools.map((s) => (
          <li key={s.id}>
            <Link to="/coordinator/schools/$id" params={{ id: s.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md bg-primary px-4 py-3 font-bold text-primary-foreground">
              <span className="truncate">{s.name}</span>
              <ChevronRight className="size-5" />
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
