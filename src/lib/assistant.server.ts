import { streamResponse } from "@lovable.dev/ai-gateway";
import type { CbcLesson, LessonDay, LessonPlan } from "./domain";

const MODEL = "openai/gpt-6.1-sol";

const SYSTEM = `You are the Pacemaker Hub teaching assistant for volunteer teachers in Kenyan public primary schools.
Volunteers run TaRL (Teaching at the Right Level) reading camps, grouping learners by level: Beginner, Letter level, Word level, Paragraph, Story.
They also support classroom lessons following Kenya's KICD Competency Based Curriculum (CBC).
Use simple, practical English, low-cost materials (chalkboard, manila paper, bottle tops, sticks), short activities under 10 minutes, and plain text without markdown headings or tables. Bullets with "•" are fine.`;

async function runText(input: string, json?: { name: string; schema: Record<string, unknown> }) {
  const stream = await streamResponse({
    model: MODEL,
    instructions: SYSTEM,
    input,
    ...(json ? { text: { format: { type: "json_schema", name: json.name, schema: json.schema, strict: true } } } : {}),
  });
  let out = "";
  for await (const ev of stream) {
    if (ev.type === "response.output_text.delta") out += ev.delta;
  }
  return out.trim();
}

const str = { type: "string" } as const;
const strArr = { type: "array", items: str } as const;

export type AssistantContext = {
  volunteerName: string;
  schoolName: string;
  classes: string;
  subjects: string;
  learnersByLevel: Record<string, number>;
  sessionsHeld: number;
};

function describe(ctx: AssistantContext) {
  const levels = Object.entries(ctx.learnersByLevel)
    .filter(([, n]) => n > 0)
    .map(([l, n]) => `${n} ${l}`)
    .join(", ");
  return `Volunteer: ${ctx.volunteerName}. School: ${ctx.schoolName || "not set"}. Classes: ${ctx.classes || "not set"}. Subjects: ${ctx.subjects || "not set"}. TaRL learners by level: ${levels || "none enrolled yet"}. TaRL sessions held so far: ${ctx.sessionsHeld}.`;
}

const LABELS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export async function makeTarlPlan(ctx: AssistantContext, weekStart: string): Promise<LessonPlan> {
  const raw = await runText(
    `${describe(ctx)}\nWrite this week's TaRL reading camp plan, Monday to Friday. For each day give a short focus title (without the day name) and 3-4 concrete activities. Mention how to group the learners by their levels in the first activity of each day. If no learners are enrolled, tell them to enroll learners first so groups can be tailored.`,
    {
      name: "tarl_plan",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["days"],
        properties: {
          days: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["title", "activities"],
              properties: { title: str, activities: strArr },
            },
          },
        },
      },
    },
  );
  const parsed = JSON.parse(raw) as { days: { title: string; activities: string[] }[] };
  const days: LessonDay[] = LABELS.map((label, i) => ({
    label,
    title: parsed.days[i]?.title ?? "Review",
    activities: parsed.days[i]?.activities ?? [],
    lessons: [],
  }));
  return { type: "tarl", weekStart, days };
}

const lessonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["strand", "subStrand", "outcomes", "inquiryQuestion", "resources", "introduction", "development", "conclusion", "assessment", "competencies", "values"],
  properties: {
    strand: str, subStrand: str, outcomes: strArr, inquiryQuestion: str, resources: strArr,
    introduction: str, development: strArr, conclusion: str, assessment: str, competencies: strArr, values: strArr,
  },
};

export async function makeClassroomPlan(
  ctx: AssistantContext,
  req: { grade: number; learningArea: string; topics: string },
  weekStart: string,
): Promise<LessonPlan> {
  const raw = await runText(
    `${describe(ctx)}\nWrite a CBC classroom lesson plan for Grade ${req.grade} ${req.learningArea}, one lesson per day Monday to Friday, built around these topics the volunteer is teaching this week: ${req.topics}.\nFollow the KICD curriculum design: name the strand, use the topic as the sub-strand, 2-3 specific learning outcomes, a key inquiry question, learning resources, introduction, 3-4 lesson development steps, conclusion, assessment, core competencies and values.`,
    {
      name: "classroom_plan",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["lessons"],
        properties: { lessons: { type: "array", items: lessonSchema } },
      },
    },
  );
  const parsed = JSON.parse(raw) as { lessons: Omit<CbcLesson, "grade" | "learningArea">[] };
  const days: LessonDay[] = LABELS.map((label, i) => {
    const l = parsed.lessons[i] ?? parsed.lessons[parsed.lessons.length - 1];
    return {
      label,
      title: req.learningArea,
      activities: [],
      lessons: l ? [{ ...l, grade: `Grade ${req.grade}`, learningArea: req.learningArea }] : [],
    };
  });
  return { type: "classroom", weekStart, days, grade: req.grade, learningArea: req.learningArea, topics: req.topics.trim() };
}

export async function chatReply(
  ctx: AssistantContext,
  history: { role: "user" | "assistant"; text: string }[],
  plansText: string,
) {
  const convo = history
    .slice(-12)
    .map((m) => `${m.role === "user" ? "Volunteer" : "Assistant"}: ${m.text}`)
    .join("\n\n");
  return runText(
    `${describe(ctx)}\n\nThis week's saved plans:\n${plansText || "None yet."}\n\nToday is ${new Date().toDateString()}.\n\nConversation so far:\n${convo}\n\nReply to the volunteer's last message. Help with lesson plans, teaching ideas, classroom games, quick quizzes and advice. Keep it short and practical.`,
  );
}
