import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Gender, ReadingLevel } from "./domain";

export type SchoolLearner = { id: string; name: string; gender: Gender; level: ReadingLevel; volunteerId: string; volunteerName: string };

/** Every learner enrolled by any volunteer at a school. */
export const schoolLearnersQuery = (schoolId: string) =>
  queryOptions({
    queryKey: ["school-learners", schoolId],
    queryFn: async (): Promise<SchoolLearner[]> => {
      const { data: vols, error: vErr } = await supabase.from("profiles").select("id, name").eq("school_id", schoolId);
      if (vErr) throw vErr;
      const ids = (vols ?? []).map((v) => v.id);
      if (!ids.length) return [];
      const { data, error } = await supabase.from("learners").select("id, name, gender, level, volunteer_id").in("volunteer_id", ids).order("name");
      if (error) throw error;
      const names = new Map((vols ?? []).map((v) => [v.id, v.name]));
      return (data ?? []).map((l) => ({
        id: l.id, name: l.name, gender: l.gender as Gender, level: l.level as ReadingLevel,
        volunteerId: l.volunteer_id, volunteerName: names.get(l.volunteer_id) ?? "",
      }));
    },
  });
