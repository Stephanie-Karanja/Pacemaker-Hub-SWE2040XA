import { describe, expect, it } from "vitest";
import { audienceIncludes, dayFor, mondayOf, totalWorkedMs, type LessonPlan } from "@/lib/domain";

describe("announcement audience", () => {
  it("cohort 1 announcements reach only cohort 1", () => {
    expect(audienceIncludes("cohort1", 1)).toBe(true);
    expect(audienceIncludes("cohort1", 2)).toBe(false);
  });
  it("everyone reaches all volunteers", () => {
    expect(audienceIncludes("everyone", 2)).toBe(true);
  });
});

describe("hours worked", () => {
  it("counts only days with a check out", () => {
    const ms = totalWorkedMs([
      { day: "2026-07-27", check_in: "2026-07-27T08:00:00Z", check_out: "2026-07-27T15:30:00Z" },
      { day: "2026-07-28", check_in: "2026-07-28T08:00:00Z", check_out: null },
    ]);
    expect(ms).toBe(7.5 * 3600000);
  });
});

describe("weeks", () => {
  it("Sunday belongs to the week starting the previous Monday", () => {
    const m = mondayOf(new Date(2026, 7, 2)); // Sun 2 Aug 2026
    expect([m.getMonth(), m.getDate()]).toEqual([6, 27]);
  });
  it("plan day lookup returns null at weekends", () => {
    const plan: LessonPlan = {
      type: "tarl",
      weekStart: "2026-07-27",
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((label) => ({
        label, title: label, activities: [], lessons: [],
      })),
    };
    expect(dayFor(plan, new Date(2026, 6, 29))?.label).toBe("Wednesday");
    expect(dayFor(plan, new Date(2026, 7, 1))).toBeNull();
  });
});
