import { createFileRoute } from "@tanstack/react-router";
import { Bot, CalendarDays, CircleHelp, Gamepad2, GraduationCap, Lightbulb, ListChecks, BookOpen, RefreshCw, Send, ClipboardList } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BackBar, Field, RedButton, inputCls } from "@/components/app/ui";
import { useAssistant } from "@/components/app/assistant-store";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { GRADES, learningAreasFor } from "@/lib/domain";

export const Route = createFileRoute("/_authenticated/volunteer/assistant")({
  head: () => ({ meta: [{ title: "Teaching Assistant — Pacemaker Hub" }] }),
  component: Assistant,
});

function Assistant() {
  const a = useAssistant();
  const [text, setText] = useState("");
  const [planOpen, setPlanOpen] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const opened = useRef(false);

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    void a.open();
  }, [a]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [a.messages.length, a.busy]);

  const chips = [
    { label: "TaRL plan", icon: BookOpen, run: a.showTarl },
    { label: "New TaRL plan", icon: RefreshCw, run: a.newTarl },
    { label: "Classroom plan", icon: GraduationCap, run: () => setPlanOpen(true) },
    { label: "My classroom plans", icon: ListChecks, run: a.showClassroom },
    { label: "Today's lesson", icon: CalendarDays, run: a.todaysLesson },
    { label: "Quiz", icon: ClipboardList, run: () => a.send("Make a short quiz for today's lesson.") },
    { label: "Classroom games", icon: Gamepad2, run: () => a.send("Suggest fun classroom games for today's lesson.") },
    { label: "Teaching ideas", icon: Lightbulb, run: () => a.send("Give me some teaching ideas for my learners today.") },
    { label: "Teaching advice", icon: CircleHelp, run: () => a.send("I need some teaching advice.") },
  ];

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col bg-background">
      <header className="flex items-center gap-2 border-b px-4 pt-3">
        <BackBar to="/volunteer" />
        <Bot className="mb-2 size-7 text-primary" />
        <h1 className="mb-2 text-lg font-bold">Teaching Assistant</h1>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {a.messages.map((m) => (
          <div key={m.id} className={"max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] " + (m.isUser ? "ml-auto rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted")}>
            {m.text}
          </div>
        ))}
        {a.busy && <div className="w-fit rounded-2xl bg-muted px-4 py-2.5 text-[15px] text-muted-foreground animate-pulse">Thinking…</div>}
        <div ref={end} />
      </div>
      <div className="border-t px-3 pb-3 pt-2">
        <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
          {chips.map((c) => (
            <button key={c.label} type="button" disabled={a.busy} onClick={() => void c.run()} className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary px-3 py-1.5 text-[13px] font-bold text-primary disabled:opacity-50">
              <c.icon className="size-4" /> {c.label}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void a.send(text);
            setText("");
          }}
        >
          <input className={inputCls + " rounded-full"} placeholder="What would you like to know?" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" aria-label="Send" disabled={a.busy || !text.trim()} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50">
            <Send className="size-5" />
          </button>
        </form>
      </div>
      <Sheet open={planOpen} onOpenChange={setPlanOpen}>
        <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-2xl">
          <ClassroomPlanForm onSubmit={(r) => { setPlanOpen(false); void a.makeClassroom(r); }} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

function ClassroomPlanForm({ onSubmit }: { onSubmit: (r: { grade: number; learningArea: string; topics: string }) => void }) {
  const [grade, setGrade] = useState<number | "">("");
  const [area, setArea] = useState("");
  const [topics, setTopics] = useState("");
  const ready = grade !== "" && area && topics.trim();
  return (
    <div className="space-y-4 px-4 pb-6">
      <SheetHeader className="px-0">
        <SheetTitle>Classroom lesson plan</SheetTitle>
        <p className="text-sm text-muted-foreground">Pick a grade and a learning area, and type the topics you are teaching this week.</p>
      </SheetHeader>
      <Field label="Grade">
        <select className={inputCls} value={grade} onChange={(e) => { setGrade(e.target.value ? Number(e.target.value) : ""); setArea(""); }}>
          <option value="">Select grade</option>
          {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
        </select>
      </Field>
      <Field label="Learning area">
        <select className={inputCls} value={area} disabled={grade === ""} onChange={(e) => setArea(e.target.value)}>
          <option value="">{grade === "" ? "Pick a grade first" : "Select learning area"}</option>
          {grade !== "" && learningAreasFor(grade).map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </Field>
      <Field label="Topics this week">
        <textarea className={inputCls + " min-h-20"} placeholder="e.g. Fractions, Measuring length" value={topics} onChange={(e) => setTopics(e.target.value)} />
      </Field>
      <RedButton type="button" disabled={!ready} onClick={() => grade !== "" && onSubmit({ grade, learningArea: area, topics })}>MAKE MY PLAN</RedButton>
    </div>
  );
}
