// Client-safe types, labels and rules shared by every screen.

export type Role = "volunteer" | "coordinator" | "super_coordinator";
export const ROLES: Role[] = ["volunteer", "coordinator", "super_coordinator"];
export const roleLabel: Record<Role, string> = {
  volunteer: "Volunteer",
  coordinator: "Coordinator",
  super_coordinator: "Super coordinator",
};
export const isStaffRole = (r: Role | null | undefined) =>
  r === "coordinator" || r === "super_coordinator";

export type Audience = "cohort1" | "cohort2" | "everyone";
export const AUDIENCES: Audience[] = ["cohort1", "cohort2", "everyone"];
export const audienceLabel: Record<Audience, string> = {
  cohort1: "Cohort 1",
  cohort2: "Cohort 2",
  everyone: "Everyone",
};
/** Whether a volunteer in `cohort` should receive an announcement. */
export function audienceIncludes(a: Audience, cohort: number | null): boolean {
  if (a === "everyone") return true;
  if (cohort == null) return false;
  return a === "cohort1" ? cohort === 1 : cohort === 2;
}

export type ReadingLevel = "beginner" | "letter" | "word" | "paragraph" | "story";
export const LEVELS: ReadingLevel[] = ["beginner", "letter", "word", "paragraph", "story"];
export const levelLabel: Record<ReadingLevel, string> = {
  beginner: "Beginner",
  letter: "Letter level",
  word: "Word level",
  paragraph: "Paragraph",
  story: "Story",
};
export type Gender = "boy" | "girl";
export const genderLabel: Record<Gender, string> = { boy: "Boy", girl: "Girl" };

export type Progress = "improving" | "noChange" | "notImproving";
export const PROGRESS: Progress[] = ["improving", "noChange", "notImproving"];
export const progressLabel: Record<Progress, string> = {
  improving: "Improving",
  noChange: "No change",
  notImproving: "Not improving",
};

export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Learning areas per grade, following KICD's rationalised CBC. */
export function learningAreasFor(grade: number): string[] {
  if (grade <= 3)
    return [
      "Indigenous Language Activities",
      "Kiswahili Language Activities",
      "English Language Activities",
      "Mathematical Activities",
      "Christian Religious Education Activities (CRE)",
      "Environmental Activities",
      "Creative Activities",
    ];
  if (grade <= 6)
    return [
      "English",
      "Mathematics",
      "Kiswahili",
      "Science and Technology",
      "Social Studies",
      "Agriculture and Nutrition",
      "Christian Religious Education (CRE)",
      "Creative Arts",
    ];
  return [
    "English",
    "Mathematics",
    "Kiswahili",
    "Integrated Science",
    "Pre-Technical Studies",
    "Social Studies",
    "Agriculture and Nutrition",
    "Christian Religious Education (CRE)",
    "Creative Arts and Sports",
  ];
}

// ---------- dates ----------
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export const formatDate = (d: Date) => `${d.getDate()}/${MONTHS[d.getMonth()]}/${d.getFullYear()}`;
export const formatShortDate = (d: Date) =>
  `${d.getDate()} ${(MONTHS[d.getMonth()] ?? "").slice(0, 3)}`;
export function formatTime(d: Date) {
  const h = d.getHours() % 12 === 0 ? 12 : d.getHours() % 12;
  return `${h}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "AM" : "PM"}`;
}
export function formatDuration(ms: number) {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0 && m === 0) return "Less than a minute";
  if (h === 0) return `${m} min`;
  if (m === 0) return h === 1 ? "1 hour" : `${h} hours`;
  return `${h} hr ${m} min`;
}
export const formatTotalHours = (ms: number) =>
  Math.floor(ms / 60000) === 0 ? "0 hours" : formatDuration(ms);

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function parseDay(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}
/** Monday of the week `d` falls in, time stripped. */
export function mondayOf(d: Date) {
  const day = d.getDay() === 0 ? 7 : d.getDay();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (day - 1));
}
export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export type AttendanceRow = { day: string; check_in: string; check_out: string | null };
/** Hours worked across days with both a check in and a check out. */
export function totalWorkedMs(rows: AttendanceRow[]) {
  return rows.reduce(
    (sum, r) =>
      r.check_out ? sum + (new Date(r.check_out).getTime() - new Date(r.check_in).getTime()) : sum,
    0,
  );
}

// ---------- lesson plans ----------
export type CbcLesson = {
  grade: string;
  learningArea: string;
  strand: string;
  subStrand: string;
  outcomes: string[];
  inquiryQuestion: string;
  resources: string[];
  introduction: string;
  development: string[];
  conclusion: string;
  assessment: string;
  competencies: string[];
  values: string[];
};
export type LessonDay = { label: string; title: string; activities: string[]; lessons: CbcLesson[] };
export type LessonPlan = {
  type: "tarl" | "classroom";
  weekStart: string; // YYYY-MM-DD Monday
  days: LessonDay[];
  grade?: number;
  learningArea?: string;
  topics?: string;
};
export const planKey = (p: Pick<LessonPlan, "type" | "grade" | "learningArea">) =>
  p.type === "tarl" ? "tarl" : `classroom|${p.grade}|${p.learningArea}`;

/** Today's lesson day, or null at weekends or outside the plan's week. */
export function dayFor(plan: LessonPlan, date: Date): LessonDay | null {
  const start = parseDay(plan.weekStart);
  const idx = Math.round(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / 86400000,
  );
  return idx >= 0 && idx < plan.days.length ? (plan.days[idx] ?? null) : null;
}

export function formatLessonPlan(plan: LessonPlan) {
  const start = parseDay(plan.weekStart);
  const end = addDays(start, plan.days.length - 1);
  const dates = `${formatShortDate(start)} to ${formatShortDate(end)}`;
  if (plan.type === "tarl") {
    let b = `This week's TaRL plan (${dates})`;
    for (const d of plan.days) {
      b += `\n\n${d.label}: ${d.title}`;
      for (const a of d.activities) b += `\n• ${a}`;
    }
    return b;
  }
  let b = `This week's classroom plan (${dates})\nGrade ${plan.grade} · ${plan.learningArea}\nTopics: ${plan.topics}\n`;
  for (const d of plan.days) b += `\n${d.label}: ${d.lessons.map((l) => l.subStrand).join(", ")}`;
  return b + `\n\nTap "Today's lesson" for the full lesson plan.`;
}

export function formatCbcLesson(l: CbcLesson) {
  let b = `${l.grade} · ${l.learningArea}\nTopic: ${l.subStrand}`;
  if (l.strand) b += `\nStrand: ${l.strand}`;
  b += "\n\nSpecific learning outcomes\nBy the end of the lesson, the learner should be able to:";
  for (const o of l.outcomes) b += `\n• ${o}`;
  b += `\n\nKey inquiry question\n${l.inquiryQuestion}\n\nLearning resources`;
  for (const r of l.resources) b += `\n• ${r}`;
  b += `\n\nIntroduction\n${l.introduction}\n\nLesson development`;
  l.development.forEach((d, i) => (b += `\n${i + 1}. ${d}`));
  b += `\n\nConclusion\n${l.conclusion}\n\nAssessment\n${l.assessment}`;
  b += `\n\nCore competencies: ${l.competencies.join(", ")}\nValues: ${l.values.join(", ")}`;
  return b;
}
