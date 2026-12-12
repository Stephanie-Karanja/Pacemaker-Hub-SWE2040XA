import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Audience, Gender, Progress, ReadingLevel } from "./domain";

export type Announcement = { id: string; message: string; audience: Audience; sendAt: string; isRead: boolean };

/** A volunteer's delivered announcements, newest first (RLS filters by cohort and time). */
export const announcementsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["announcements", userId],
    queryFn: async (): Promise<Announcement[]> => {
      const [{ data: a, error }, { data: reads }] = await Promise.all([
        supabase.from("announcements").select("id, message, audience, send_at").lte("send_at", new Date().toISOString()).order("send_at", { ascending: false }),
        supabase.from("announcement_reads").select("announcement_id").eq("user_id", userId),
      ]);
      if (error) throw error;
      const read = new Set((reads ?? []).map((r) => r.announcement_id));
      return (a ?? []).map((r) => ({ id: r.id, message: r.message, audience: r.audience as Audience, sendAt: r.send_at, isRead: read.has(r.id) }));
    },
  });

export const allAnnouncementsQuery = queryOptions({
  queryKey: ["announcements", "all"],
  queryFn: async () => {
    const { data, error } = await supabase.from("announcements").select("id, message, audience, send_at").order("send_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => ({ id: r.id, message: r.message, audience: r.audience as Audience, sendAt: r.send_at }));
  },
});

export const todayAttendanceQuery = (userId: string, day: string) =>
  queryOptions({
    queryKey: ["attendance", userId, day],
    queryFn: async () => {
      const { data, error } = await supabase.from("attendance").select("id, day, check_in, check_out").eq("user_id", userId).eq("day", day).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const weekAttendanceQuery = (userId: string, from: string, to: string) =>
  queryOptions({
    queryKey: ["attendance-week", userId, from],
    queryFn: async () => {
      const { data, error } = await supabase.from("attendance").select("day, check_in, check_out").eq("user_id", userId).gte("day", from).lte("day", to);
      if (error) throw error;
      return data ?? [];
    },
  });

export type Learner = { id: string; name: string; gender: Gender; level: ReadingLevel; volunteerId: string };
export const learnersQuery = (volunteerId: string) =>
  queryOptions({
    queryKey: ["learners", volunteerId],
    queryFn: async (): Promise<Learner[]> => {
      const { data, error } = await supabase.from("learners").select("id, name, gender, level, volunteer_id").eq("volunteer_id", volunteerId).order("created_at");
      if (error) throw error;
      return (data ?? []).map((l) => ({ id: l.id, name: l.name, gender: l.gender as Gender, level: l.level as ReadingLevel, volunteerId: l.volunteer_id }));
    },
  });

export type Session = {
  id?: string;
  number: number;
  date: string;
  attendance: Record<string, boolean>;
  progress: Record<string, Progress>;
  notes: Record<string, string>;
};
export const sessionsQuery = (volunteerId: string) =>
  queryOptions({
    queryKey: ["sessions", volunteerId],
    queryFn: async (): Promise<Session[]> => {
      const { data, error } = await supabase.from("tarl_sessions").select("id, number, session_date, attendance, progress, notes").eq("volunteer_id", volunteerId).order("number");
      if (error) throw error;
      return (data ?? []).map((s) => ({
        id: s.id,
        number: s.number,
        date: s.session_date,
        attendance: (s.attendance ?? {}) as Record<string, boolean>,
        progress: (s.progress ?? {}) as Record<string, Progress>,
        notes: (s.notes ?? {}) as Record<string, string>,
      }));
    },
  });

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("phone, contact_email, classes, subjects").eq("id", userId).maybeSingle();
      if (error) throw error;
      return data ?? { phone: "", contact_email: "", classes: "", subjects: "" };
    },
  });

export const schoolsQuery = queryOptions({
  queryKey: ["schools"],
  queryFn: async () => {
    const { data, error } = await supabase.from("schools").select("id, name, location, total_students, boys, girls").order("name");
    if (error) throw error;
    return data ?? [];
  },
});

export type Volunteer = {
  id: string; name: string; cohort: number | null; schoolId: string | null; schoolName: string;
  phone: string; classes: string; subjects: string;
};
/** Every volunteer (staff only, via RLS). */
export const volunteersQuery = queryOptions({
  queryKey: ["volunteers"],
  queryFn: async (): Promise<Volunteer[]> => {
    const { data: roles, error: rErr } = await supabase.from("user_roles").select("user_id").eq("role", "volunteer");
    if (rErr) throw rErr;
    const ids = (roles ?? []).map((r) => r.user_id);
    if (ids.length === 0) return [];
    const { data, error } = await supabase.from("profiles").select("id, name, cohort, school_id, phone, classes, subjects, schools(name)").in("id", ids).order("name");
    if (error) throw error;
    return (data ?? []).map((p) => ({
      id: p.id, name: p.name, cohort: p.cohort, schoolId: p.school_id, schoolName: p.schools?.name ?? "",
      phone: p.phone, classes: p.classes, subjects: p.subjects,
    }));
  },
});
