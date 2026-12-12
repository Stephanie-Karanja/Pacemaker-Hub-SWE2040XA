import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { School } from "lucide-react";
import { BackBar, Screen, Title } from "@/components/app/ui";
import { schoolsQuery, volunteersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/coordinator/schools/$id")({
  loader: async ({ context, params }) => {
    const [schools] = await Promise.all([context.queryClient.ensureQueryData(schoolsQuery), context.queryClient.ensureQueryData(volunteersQuery)]);
    if (!schools.some((s) => s.id === params.id)) throw notFound();
  },
  head: () => ({ meta: [{ title: "School — Pacemaker Hub" }] }),
  notFoundComponent: () => <Screen><BackBar to="/coordinator/schools" />School not found.</Screen>,
  component: SchoolDetails,
});

const NA = "Not added yet";

function SchoolDetails() {
  const { id } = Route.useParams();
  const { data: schools } = useSuspenseQuery(schoolsQuery);
  const { data: vols } = useSuspenseQuery(volunteersQuery);
  const s = schools.find((x) => x.id === id)!;
  const here = vols.filter((v) => v.schoolId === id);
  return (
    <Screen>
      <BackBar to="/coordinator/schools" />
      <Title icon={<School />}>{s.name}</Title>
      <div className="space-y-2 rounded-md border p-4">
        <p><b>Location: </b>{s.location ?? NA}</p>
        <p><b>Total Students: </b>{s.total_students ?? NA}</p>
        <p><b>Student numbers: </b>{s.boys != null && s.girls != null ? <>Boys: {s.boys} · Girls: {s.girls}</> : NA}</p>
        <p><b>Volunteers: </b>{here.length ? here.map((v) => v.name).join(", ") : "None assigned yet"}</p>
      </div>
    </Screen>
  );
}
