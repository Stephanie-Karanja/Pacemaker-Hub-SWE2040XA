import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { FilePenLine, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BackBar, Muted, RedButton, Screen, Title, inputCls } from "@/components/app/ui";
import { supabase } from "@/integrations/supabase/client";
import { LEVELS, genderLabel, levelLabel, type Gender, type ReadingLevel } from "@/lib/domain";
import { meQuery, useMe } from "@/lib/me";
import { learnersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/volunteer/learners")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me) await context.queryClient.ensureQueryData(learnersQuery(me.id));
  },
  head: () => ({ meta: [{ title: "Register Learners — Pacemaker Hub" }] }),
  component: RegisterLearners,
});

type Row = { key: number; name: string; gender: Gender | ""; level: ReadingLevel | "" };
let nextKey = 1;
const blank = (): Row => ({ key: nextKey++, name: "", gender: "", level: "" });

function RegisterLearners() {
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: existing } = useSuspenseQuery(learnersQuery(me.id));
  const [rows, setRows] = useState<Row[]>([blank()]);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async (list: Row[]) => {
      const { error } = await supabase.from("learners").insert(
        list.map((r) => ({ volunteer_id: me.id, name: r.name.trim(), gender: r.gender as Gender, level: r.level as ReadingLevel })),
      );
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["learners", me.id] });
      toast.success("Learners enrolled");
      navigate({ to: "/volunteer/tarl" });
    },
    onError: () => toast.error("Could not save. Please try again."),
  });

  function submit() {
    const filled = rows.filter((r) => r.name.trim() || r.gender || r.level);
    if (filled.length === 0) return setError("Add at least one learner.");
    if (filled.some((r) => !r.name.trim() || !r.gender || !r.level))
      return setError("Each learner needs a name, Boy or Girl, and a baseline level.");
    setError(null);
    save.mutate(filled);
  }

  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <Screen>
      <BackBar to="/volunteer/tarl" />
      <Title icon={<FilePenLine />}>Register Learners</Title>

      {existing.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-2 font-bold">Enrolled ({existing.length})</h2>
          <ul className="divide-y rounded-md border">
            {existing.map((l) => (
              <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-3 py-2 text-sm">
                <span className="truncate">{l.name} · {genderLabel[l.gender]}</span>
                <span className="text-muted-foreground">{levelLabel[l.level]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <h2 className="mb-1 font-bold">Baseline Assessment</h2>
      <Muted className="mb-4 text-sm">Add each learner with their reading level from the baseline.</Muted>
      <div className="space-y-4">
        {rows.map((r, i) => (
          <div key={r.key} className="space-y-2 rounded-md border p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">Learner {i + 1}</span>
              {rows.length > 1 && (
                <button type="button" aria-label="Remove" onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="p-1 text-muted-foreground">
                  <X className="size-4" />
                </button>
              )}
            </div>
            <input className={inputCls} placeholder="Learner name" aria-label="Learner name" value={r.name} onChange={(e) => update(r.key, { name: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              {(["boy", "girl"] as Gender[]).map((g) => (
                <button key={g} type="button" onClick={() => update(r.key, { gender: g })}
                  className={"rounded-sm border py-2 text-sm font-bold " + (r.gender === g ? "border-primary bg-primary text-primary-foreground" : "")}>
                  {genderLabel[g]}
                </button>
              ))}
            </div>
            <select aria-label="Level" className={inputCls} value={r.level} onChange={(e) => update(r.key, { level: e.target.value as ReadingLevel })}>
              <option value="">Level</option>
              {LEVELS.map((l) => <option key={l} value={l}>{levelLabel[l]}</option>)}
            </select>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRows([...rows, blank()])} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-sm border border-primary font-bold text-primary">
        <Plus className="size-5" /> Add learner
      </button>
      {error && <p className="mt-3 text-primary">{error}</p>}
      <RedButton type="button" onClick={submit} loading={save.isPending} className="mt-5">SAVE</RedButton>
    </Screen>
  );
}
