import { useServerFn } from "@tanstack/react-start";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { askAssistant, generateClassroomPlan, generateTarlPlan } from "@/lib/assistant.functions";
import { dayFor, dayKey, formatCbcLesson, formatLessonPlan, mondayOf, type LessonPlan } from "@/lib/domain";
import { useMe } from "@/lib/me";

export type ChatMessage = { id: number; text: string; isUser: boolean };
const NO_CLASSROOM = 'You have no classroom plan for this week yet. Tap "Classroom plan" to make one.';

type Store = {
  messages: ChatMessage[];
  busy: boolean;
  open: () => Promise<void>;
  send: (text: string) => Promise<void>;
  showTarl: () => void;
  newTarl: () => Promise<void>;
  makeClassroom: (r: { grade: number; learningArea: string; topics: string }) => Promise<void>;
  showClassroom: () => void;
  todaysLesson: () => void;
};
const Ctx = createContext<Store | null>(null);

/** Keeps the assistant chat while the volunteer moves around the app. */
export function AssistantProvider({ children }: { children: ReactNode }) {
  const me = useMe();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const greeted = useRef<string | null>(null);
  const tarl = useRef<LessonPlan | null>(null);
  const classroom = useRef<LessonPlan[]>([]);
  const busyRef = useRef(false);
  const msgsRef = useRef<ChatMessage[]>([]);

  const genTarl = useServerFn(generateTarlPlan);
  const genClass = useServerFn(generateClassroomPlan);
  const ask = useServerFn(askAssistant);

  const add = useCallback((text: string, isUser: boolean) => {
    const m = { id: nextId.current++, text, isUser };
    msgsRef.current = [...msgsRef.current, m];
    setMessages(msgsRef.current);
  }, []);
  const setB = (b: boolean) => {
    busyRef.current = b;
    setBusy(b);
  };
  const week = () => dayKey(mondayOf(new Date()));

  const todayLessons = () =>
    classroom.current.flatMap((p) => dayFor(p, new Date())?.lessons ?? []);

  const open = useCallback(async () => {
    if (busyRef.current) return;
    setB(true);
    try {
      const { data: rows } = await supabase.from("lesson_plans").select("plan").eq("user_id", me.id).eq("week_start", week());
      const plans = (rows ?? []).map((r) => r.plan as unknown as LessonPlan);
      tarl.current = plans.find((p) => p.type === "tarl") ?? null;
      classroom.current = plans.filter((p) => p.type === "classroom");
      let madeNew = false;
      if (!tarl.current) {
        const res = await genTarl({ data: { weekStart: week() } });
        if (res.ok) {
          tarl.current = res.plan;
          madeNew = true;
        } else add(res.error, false);
      }
      const { data: att } = await supabase.from("attendance").select("id").eq("user_id", me.id).eq("day", dayKey(new Date())).maybeSingle();
      const key = `${dayKey(new Date())}|${!!att}`;
      if (greeted.current !== key) {
        greeted.current = key;
        if (madeNew) add("It's a new week, so I have made your TaRL plan.", false);
        let b = `Hello ${me.name}, welcome to today!`;
        b += att ? ` You're checked in at ${me.schoolName || "your school"}.` : " Don't forget to check in on the Home screen when you arrive.";
        const tDay = tarl.current ? dayFor(tarl.current, new Date()) : null;
        const lessons = todayLessons();
        if (!tDay && lessons.length === 0) {
          b += "\n\nThere is no lesson planned for today. I can still suggest a game or some ideas if you are meeting your learners.";
        } else {
          b += "\n\nThis is what we are doing today:";
          if (tDay) {
            b += `\n\nTaRL session: ${tDay.title}`;
            for (const a of tDay.activities) b += `\n• ${a}`;
          }
          if (lessons.length) {
            b += "\n\nClassroom lesson:";
            for (const l of lessons) b += `\n• ${l.grade} ${l.learningArea}: ${l.subStrand}`;
            b += `\n\nTap "Today's lesson" for the full classroom plan.`;
          }
        }
        if (classroom.current.length === 0) b += `\n\n${NO_CLASSROOM}`;
        add(b, false);
      }
    } catch {
      add("Sorry, I couldn't get ready just now. Please try again.", false);
    } finally {
      setB(false);
    }
  }, [me.id, me.name, me.schoolName, add, genTarl]);

  const send = useCallback(async (text: string) => {
    const t = text.trim();
    if (!t || busyRef.current) return;
    add(t, true);
    setB(true);
    try {
      const history = msgsRef.current.map((m) => ({ role: m.isUser ? ("user" as const) : ("assistant" as const), text: m.text.slice(0, 8000) })).slice(-40);
      const res = await ask({ data: { weekStart: week(), history } });
      add(res.ok ? res.text : res.error, false);
    } catch {
      add("Sorry, I couldn't answer that just now. Please try again.", false);
    } finally {
      setB(false);
    }
  }, [add, ask]);

  const store: Store = {
    messages,
    busy,
    open,
    send,
    showTarl: () => {
      if (busyRef.current) return;
      add("Show me this week's TaRL plan.", true);
      add(tarl.current ? formatLessonPlan(tarl.current) : "I do not have a TaRL plan for this week yet.", false);
    },
    newTarl: async () => {
      if (busyRef.current) return;
      add("Make me a new TaRL plan for this week.", true);
      setB(true);
      try {
        const res = await genTarl({ data: { weekStart: week() } });
        if (res.ok) {
          tarl.current = res.plan;
          add(`Here is a fresh plan.\n\n${formatLessonPlan(res.plan)}`, false);
        } else add(res.error, false);
      } catch {
        add("Sorry, I couldn't make a new plan. Please try again.", false);
      } finally {
        setB(false);
      }
    },
    makeClassroom: async (r) => {
      if (busyRef.current) return;
      add(`Make me a classroom lesson plan for Grade ${r.grade} ${r.learningArea}.\nTopics: ${r.topics}`, true);
      setB(true);
      try {
        const res = await genClass({ data: { weekStart: week(), ...r } });
        if (res.ok) {
          classroom.current = [...classroom.current.filter((p) => !(p.grade === r.grade && p.learningArea === r.learningArea)), res.plan];
          add(formatLessonPlan(res.plan), false);
        } else add(res.error, false);
      } catch {
        add("Sorry, I couldn't make that plan. Please try again.", false);
      } finally {
        setB(false);
      }
    },
    showClassroom: () => {
      if (busyRef.current) return;
      add("Show me my classroom plans for this week.", true);
      if (classroom.current.length === 0) return add(NO_CLASSROOM, false);
      for (const p of classroom.current) add(formatLessonPlan(p), false);
    },
    todaysLesson: () => {
      if (busyRef.current) return;
      add("Show me today's lesson plan.", true);
      if (classroom.current.length === 0) return add(NO_CLASSROOM, false);
      const lessons = todayLessons();
      if (lessons.length === 0) return add("There is no classroom lesson planned for today.", false);
      for (const l of lessons) add(formatCbcLesson(l), false);
    },
  };

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useAssistant() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useAssistant outside AssistantProvider");
  return s;
}
