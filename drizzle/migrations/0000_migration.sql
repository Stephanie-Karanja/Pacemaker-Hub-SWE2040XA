CREATE TYPE public.app_role AS ENUM ('volunteer', 'coordinator', 'super_coordinator');

CREATE TABLE public.schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  location text,
  total_students integer,
  boys integer,
  girls integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  classes text NOT NULL DEFAULT '',
  subjects text NOT NULL DEFAULT '',
  cohort integer,
  school_id uuid REFERENCES public.schools(id) ON DELETE SET NULL,
  must_change_password boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX profiles_school_id_idx ON public.profiles(school_id);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);

CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  day date NOT NULL,
  check_in timestamptz NOT NULL DEFAULT now(),
  check_out timestamptz,
  UNIQUE (user_id, day)
);

CREATE TABLE public.learners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id uuid NOT NULL,
  name text NOT NULL,
  gender text NOT NULL CHECK (gender IN ('boy','girl')),
  level text NOT NULL CHECK (level IN ('beginner','letter','word','paragraph','story')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX learners_volunteer_idx ON public.learners(volunteer_id);

CREATE TABLE public.tarl_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id uuid NOT NULL,
  number integer NOT NULL,
  session_date date NOT NULL DEFAULT current_date,
  attendance jsonb NOT NULL DEFAULT '{}'::jsonb,
  progress jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (volunteer_id, number)
);

CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL,
  audience text NOT NULL CHECK (audience IN ('cohort1','cohort2','everyone')),
  send_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX announcements_send_at_idx ON public.announcements(send_at);

CREATE TABLE public.announcement_reads (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  announcement_id uuid NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, announcement_id)
);
CREATE INDEX announcement_reads_ann_idx ON public.announcement_reads(announcement_id);

CREATE TABLE public.lesson_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan_key text NOT NULL,
  week_start date NOT NULL,
  plan jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, plan_key, week_start)
);

GRANT SELECT ON public.schools TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (contact_email, phone, classes, subjects, must_change_password) ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.attendance TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learners TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tarl_sessions TO authenticated;
GRANT SELECT, INSERT ON public.announcements TO authenticated;
GRANT SELECT, INSERT ON public.announcement_reads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_plans TO authenticated;
GRANT ALL ON public.schools, public.profiles, public.user_roles, public.attendance, public.learners, public.tarl_sessions, public.announcements, public.announcement_reads, public.lesson_plans TO service_role;

ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tarl_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_plans ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('coordinator','super_coordinator'))
$$;

CREATE OR REPLACE FUNCTION public.my_cohort()
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT cohort FROM public.profiles WHERE id = auth.uid()
$$;

CREATE POLICY "Signed-in users read schools" ON public.schools FOR SELECT TO authenticated USING (true);

CREATE POLICY "Read own profile or staff reads all" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "Read own roles or staff reads all" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff(auth.uid()));

CREATE POLICY "Own attendance or staff" ON public.attendance FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "Check in self" ON public.attendance FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Check out self" ON public.attendance FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Own learners or staff" ON public.learners FOR SELECT TO authenticated
  USING (volunteer_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "Insert own learners" ON public.learners FOR INSERT TO authenticated WITH CHECK (volunteer_id = auth.uid());
CREATE POLICY "Update own learners" ON public.learners FOR UPDATE TO authenticated USING (volunteer_id = auth.uid()) WITH CHECK (volunteer_id = auth.uid());
CREATE POLICY "Delete own learners" ON public.learners FOR DELETE TO authenticated USING (volunteer_id = auth.uid());

CREATE POLICY "Own sessions or staff" ON public.tarl_sessions FOR SELECT TO authenticated
  USING (volunteer_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "Insert own sessions" ON public.tarl_sessions FOR INSERT TO authenticated WITH CHECK (volunteer_id = auth.uid());
CREATE POLICY "Update own sessions" ON public.tarl_sessions FOR UPDATE TO authenticated USING (volunteer_id = auth.uid()) WITH CHECK (volunteer_id = auth.uid());
CREATE POLICY "Delete own sessions" ON public.tarl_sessions FOR DELETE TO authenticated USING (volunteer_id = auth.uid());

CREATE POLICY "Staff read all announcements" ON public.announcements FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));
CREATE POLICY "Volunteers read delivered announcements" ON public.announcements FOR SELECT TO authenticated
  USING (send_at <= now() AND (audience = 'everyone' OR (audience = 'cohort1' AND public.my_cohort() = 1) OR (audience = 'cohort2' AND public.my_cohort() = 2)));
CREATE POLICY "Staff create announcements" ON public.announcements FOR INSERT TO authenticated
  WITH CHECK (public.is_staff(auth.uid()) AND created_by = auth.uid());

CREATE POLICY "Own reads" ON public.announcement_reads FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Mark own read" ON public.announcement_reads FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "Own plans" ON public.lesson_plans FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.my_cohort() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_cohort() TO authenticated, service_role;

INSERT INTO public.schools (name, location, total_students, boys, girls) VALUES
  ('St. Paul''s Gachororo', 'Juja', 993, 504, 489);
INSERT INTO public.schools (name) VALUES
  ('Maua Primary'), ('KU Primary'), ('Kiwanja Primary'), ('Mathare Primary'), ('Githurai Primary');