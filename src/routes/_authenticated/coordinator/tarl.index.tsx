import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronRight, TrendingUp } from "lucide-react";
import { BackBar, Screen, Title } from "@/components/app/ui";
import { schoolsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/coordinator/tarl/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(schoolsQuery),
  head: () => ({ meta: [{ title: "TaRL Progress — Pacemaker Hub" }] }),
  component: TarlProgress,
});

function TarlProgress() {
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  return (
    <Screen>
      <BackBar to="/coordinator" />
      <Title icon={<TrendingUp />}>TaRL Progress</Title>
      <p className="-mt-2 mb-5 text-muted-foreground">Follow TaRL per school</p>
      <ul className="space-y-2">
        {schools.map((s) => (
          <li key={s.id}>
            <Link to="/coordinator/tarl/$schoolId" params={{ schoolId: s.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md bg-primary px-4 py-3 font-bold text-primary-foreground">
              <span className="truncate">{s.name}</span>
              <ChevronRight className="size-5" />
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
