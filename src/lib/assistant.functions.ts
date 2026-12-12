import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { GatewayError } from "@lovable.dev/ai-gateway";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { formatLessonPlan, planKey, type LessonPlan } from "./domain";
import { chatReply, makeClassroomPlan, makeTarlPlan, type AssistantContext } from "./assistant.server";

async function buildContext(sb: SupabaseClient<Database>, userId: string): Promise<AssistantContext> {
  const [{ data: profile }, { data: learners }, { count }] = await Promise.all([
    sb.from("profiles").select("name, classes, subjects, schools(name)").eq("id", userId).maybeSingle(),
    sb.from("learners").select("level").eq("volunteer_id", userId),
    sb.from("tarl_sessions").select("id", { count: "exact", head: true }).eq("volunteer_id", userId),
  ]);
  const byLevel: Record<string, number> = {};
  for (const l of learners ?? []) byLevel[l.level] = (byLevel[l.level] ?? 0) + 1;
  return {
    volunteerName: profile?.name ?? "",
    schoolName: profile?.schools?.name ?? "",
    classes: profile?.classes ?? "",
    subjects: profile?.subjects ?? "",
    learnersByLevel: byLevel,
    sessionsHeld: count ?? 0,
  };
}

function friendly(e: unknown): string {
  if (e instanceof GatewayError) {
    console.error("AI gateway error", e.code, e.ids);
    if (e.code === "payment_required") return "The assistant is out of AI credits right now.";
    if (e.code === "rate_limited") return "The assistant is busy right now. Please try again in a minute.";
  } else console.error(e);
  return "Sorry, I couldn't do that just now. Please try again.";
}

async function savePlan(sb: SupabaseClient<Database>, userId: string, plan: LessonPlan) {
  const { error } = await sb.from("lesson_plans").upsert(
    { user_id: userId, plan_key: planKey(plan), week_start: plan.weekStart, plan: plan as never },
    { onConflict: "user_id,plan_key,week_start" },
  );
  if (error) throw error;
}

const Week = z.object({ weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

export const generateTarlPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Week.parse(d))
  .handler(async ({ data, context }) => {
    try {
      const ctx = await buildContext(context.supabase, context.userId);
      const plan = await makeTarlPlan(ctx, data.weekStart);
      await savePlan(context.supabase, context.userId, plan);
      return { ok: true as const, plan };
    } catch (e) {
      return { ok: false as const, error: friendly(e) };
    }
  });

export const generateClassroomPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    Week.extend({
      grade: z.number().int().min(1).max(9),
      learningArea: z.string().min(1).max(120),
      topics: z.string().trim().min(1).max(1000),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    try {
      const ctx = await buildContext(context.supabase, context.userId);
      const plan = await makeClassroomPlan(ctx, data, data.weekStart);
      await savePlan(context.supabase, context.userId, plan);
      return { ok: true as const, plan };
    } catch (e) {
      return { ok: false as const, error: friendly(e) };
    }
  });

export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    Week.extend({
      history: z
        .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(8000) }))
        .min(1)
        .max(40),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    try {
      const ctx = await buildContext(context.supabase, context.userId);
      const { data: rows } = await context.supabase
        .from("lesson_plans")
        .select("plan")
        .eq("user_id", context.userId)
        .eq("week_start", data.weekStart);
      const plansText = (rows ?? []).map((r) => formatLessonPlan(r.plan as unknown as LessonPlan)).join("\n\n");
      const text = await chatReply(ctx, data.history, plansText);
      return { ok: true as const, text };
    } catch (e) {
      return { ok: false as const, error: friendly(e) };
    }
  });
