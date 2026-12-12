import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Role } from "./domain";

export type Me = {
  id: string;
  name: string;
  email: string;
  role: Role | null;
  cohort: number | null;
  schoolId: string | null;
  schoolName: string;
  mustChangePassword: boolean;
};

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async (): Promise<Me | null> => {
    const { data: u } = await supabase.auth.getUser();
    const user = u.user;
    if (!user) return null;
    const [{ data: p }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("name, email, cohort, school_id, must_change_password, schools(name)").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    const list = (roles ?? []).map((r) => r.role as Role);
    const role: Role | null = list.includes("super_coordinator")
      ? "super_coordinator"
      : list.includes("coordinator")
        ? "coordinator"
        : list.includes("volunteer")
          ? "volunteer"
          : null;
    return {
      id: user.id,
      name: p?.name || user.email || "",
      email: p?.email || user.email || "",
      role,
      cohort: p?.cohort ?? null,
      schoolId: p?.school_id ?? null,
      schoolName: p?.schools?.name ?? "",
      mustChangePassword: p?.must_change_password ?? false,
    };
  },
});

export function useMe(): Me {
  const { data } = useSuspenseQuery(meQuery);
  if (!data) throw new Error("Not signed in");
  return data;
}
