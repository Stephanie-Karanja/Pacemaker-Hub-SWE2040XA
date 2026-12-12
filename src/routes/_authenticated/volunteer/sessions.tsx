import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, NotebookPen, Plus, StickyNote, X } from "lucide-react";
import { ProgressIcon } from "@/components/app/progress-icon";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { BackBar, Muted, RedButton, Screen, Title, inputCls } from "@/components/app/ui";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { PROGRESS, dayKey, formatShortDate, parseDay, progressLabel, type Progress } from "@/lib/domain";
import { meQuery, useMe } from "@/lib/me";
import { learnersQuery, sessionsQuery, type Learner, type Session } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/volunteer/sessions")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me)
      await Promise.all([
        context.queryClient.ensureQueryData(learnersQuery(me.id)),
        context.queryClient.ensureQueryData(sessionsQuery(me.id)),
      ]);
  },
  head: () => ({ meta: [{ title: "Session Updates — Pacemaker Hub" }] }),
  component: SessionUpdates,
});

const clone = (s: Session[]): Session[] =>
  s.map((x) => ({ ...x, attendance: { ...x.attendance }, progress: { ...x.progress }, notes: { ...x.notes } }));

function SessionUpdates() {
  const me = useMe();
  const qc = useQueryClient();
  const { data: learners } = useSuspenseQuery(learnersQuery(me.id));
  const { data: saved } = useSuspenseQuery(sessionsQuery(me.id));
  const [sessions, setSessions] = useState<Session[]>(() => clone(saved));
  const [justSaved, setJustSaved] = useState(false);
  const [noteFor, setNoteFor] = useState<Learner | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSessions(clone(saved));
  }, [saved]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("tarl_sessions").upsert(
        sessions.map((s) => ({
          volunteer_id: me.id, number: s.number, session_date: s.date,
          attendance: s.attendance, progress: s.progress, notes: s.notes,
        })),
        { onConflict: "volunteer_id,number" },
      );
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["sessions", me.id] });
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1800);
    },
    onError: () => toast.error("Could not save. Try again."),
  });

  function addSession() {
    setSessions((s) => [...s, { number: s.length + 1, date: dayKey(new Date()), attendance: {}, progress: {}, notes: {} }]);
    setJustSaved(false);
    requestAnimationFrame(() => scroller.current?.scrollTo({ left: 99999, behavior: "smooth" }));
  }

  function toggle(num: number, id: string) {
    setSessions((all) =>
      all.map((s) => {
        if (s.number !== num) return s;
        const cur = s.attendance[id];
        return { ...s, attendance: { ...s.attendance, [id]: cur === undefined ? true : !cur } };
      }),
    );
    setJustSaved(false);
  }

  const latestProgress = (id: string) => {
    for (let i = sessions.length - 1; i >= 0; i--) {
      const p = sessions[i]?.progress[id];
      if (p) return p;
    }
    return null;
  };
  const hasNote = (id: string) => sessions.some((s) => (s.notes[id] ?? "") !== "");

  return (
    <Screen>
      <BackBar to="/volunteer/tarl" />
      <Title icon={<NotebookPen />}>Session Updates</Title>

      {learners.length === 0 ? (
        <Muted>No learners yet. Enroll learners first, then come back to record attendance.</Muted>
      ) : (
        <>
          {sessions.length > 0 ? (
            <>
              <p className="mb-3 text-xs text-muted-foreground">
                Tap a box to mark present and tap again to mark absent. Tap a name to add a progress note.
              </p>
              <div className="flex">
                <div className="w-[120px] shrink-0">
                  <div className="flex h-14 items-center border-b-[1.5px] border-foreground font-bold">Name</div>
                  {learners.map((l) => (
                    <button key={l.id} type="button" onClick={() => setNoteFor(l)} className="flex h-[52px] w-full items-center gap-1 border-b text-left text-sm">
                      <span className="line-clamp-2 min-w-0 flex-1">{l.name}</span>
                      {latestProgress(l.id) ? <ProgressIcon p={latestProgress(l.id)!} /> : hasNote(l.id) && <StickyNote className="size-4 shrink-0 text-primary" />}
                    </button>
                  ))}
                </div>
                <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto">
                  <div className="flex w-max">
                    {sessions.map((s) => (
                      <div key={s.number} className="w-16">
                        <div className="flex h-14 flex-col items-center justify-center border-b-[1.5px] border-foreground">
                          <span className="text-[13px] font-bold">Sess {s.number}</span>
                          <span className="text-[11px] text-muted-foreground">{formatShortDate(parseDay(s.date))}</span>
                        </div>
                        {learners.map((l) => {
                          const v = s.attendance[l.id];
                          return (
                            <button key={l.id} type="button" aria-label={`${l.name} session ${s.number}`} onClick={() => toggle(s.number, l.id)} className="flex h-[52px] w-full items-center justify-center border-b">
                              <span className={"flex size-7 items-center justify-center rounded-xs border-[1.5px] " + (v === true ? "border-success bg-success text-primary-foreground" : v === false ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40")}>
                                {v === true && <Check className="size-4" />}
                                {v === false && <X className="size-4" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <Muted>No sessions yet. Start Session 1 when your first session begins.</Muted>
          )}
          <button type="button" onClick={addSession} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-sm border border-primary font-bold text-primary">
            <Plus className="size-5" /> Start Session {sessions.length + 1}
          </button>
          {sessions.length > 0 && (
            <RedButton type="button" className="mt-5" loading={save.isPending} onClick={() => save.mutate()}>
              {justSaved ? <><Check className="size-5" /> SAVED</> : "SAVE"}
            </RedButton>
          )}
        </>
      )}

      <Sheet open={!!noteFor} onOpenChange={(o) => !o && setNoteFor(null)}>
        <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-2xl">
          {noteFor && (
            <NoteSheet
              learner={noteFor}
              sessions={sessions}
              onDone={(p, note) => {
                setSessions((all) => {
                  const copy = clone(all);
                  const last = copy[copy.length - 1];
                  if (!last) return all;
                  if (p) last.progress[noteFor.id] = p; else delete last.progress[noteFor.id];
                  if (note.trim()) last.notes[noteFor.id] = note.trim(); else delete last.notes[noteFor.id];
                  return copy;
                });
                setJustSaved(false);
                setNoteFor(null);
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </Screen>
  );
}

function NoteSheet({ learner, sessions, onDone }: { learner: Learner; sessions: Session[]; onDone: (p: Progress | null, note: string) => void }) {
  const current = sessions[sessions.length - 1];
  const [p, setP] = useState<Progress | null>(current?.progress[learner.id] ?? null);
  const [note, setNote] = useState(current?.notes[learner.id] ?? "");
  const previous = [...sessions.slice(0, -1)].reverse().find((s) => s.notes[learner.id] || s.progress[learner.id]);
  const prevText = previous
    ? `Sess ${previous.number}: ${[previous.progress[learner.id] && progressLabel[previous.progress[learner.id]!], previous.notes[learner.id]].filter(Boolean).join(" · ")}`
    : null;

  if (!current) return null;
  return (
    <div className="space-y-4 px-4 pb-6">
      <SheetHeader className="px-0">
        <SheetTitle>{learner.name}</SheetTitle>
        <p className="text-sm text-muted-foreground">Sess {current.number} · {formatShortDate(parseDay(current.date))}</p>
      </SheetHeader>
      {prevText && <p className="rounded-sm bg-muted p-2 text-sm">Last time: {prevText}</p>}
      <div>
        <p className="mb-2 font-bold">How is the learner doing?</p>
        <div className="grid grid-cols-3 gap-2">
          {PROGRESS.map((x) => (
            <button key={x} type="button" onClick={() => setP(p === x ? null : x)}
              className={"flex flex-col items-center gap-1 rounded-sm border p-2 text-xs font-bold " + (p === x ? "border-primary bg-accent" : "")}>
              <ProgressIcon p={x} className="size-5" />
              {progressLabel[x]}
            </button>
          ))}
        </div>
      </div>
      <textarea className={inputCls + " min-h-24"} maxLength={200} placeholder="Add a short note (up to 200 characters). E.g. read 8 words today, up from 5" value={note} onChange={(e) => setNote(e.target.value)} />
      <RedButton type="button" onClick={() => onDone(p, note)}>DONE</RedButton>
    </div>
  );
}
