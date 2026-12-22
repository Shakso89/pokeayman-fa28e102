-- Migration: Harden RLS policies, fix Security Advisor errors, lock down admin_users,
-- restrict teacher/class mutations to authenticated users, and fix function search_path.

-- ============================================================================
-- 1. Lock down public.admin_users (Fixes RLS Disabled Error & Privilege Escalation)
-- ============================================================================
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_users FROM anon, authenticated;
GRANT SELECT ON public.admin_users TO authenticated;
GRANT ALL ON public.admin_users TO service_role;

DROP POLICY IF EXISTS "Users can read own admin status" ON public.admin_users;
CREATE POLICY "Users can read own admin status"
ON public.admin_users
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
-- No INSERT/UPDATE/DELETE policies for anon or authenticated: only service_role / Dashboard can modify admins.

-- ============================================================================
-- 2. Enable RLS on the 4 remaining public tables (Fixes remaining 4 RLS Errors)
-- ============================================================================

-- 2a. public.quiz_results
ALTER TABLE public.quiz_results ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.quiz_results FROM anon;
GRANT SELECT ON public.quiz_results TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.quiz_results TO authenticated;
GRANT ALL ON public.quiz_results TO service_role;

DROP POLICY IF EXISTS "Anyone can read quiz_results" ON public.quiz_results;
CREATE POLICY "Anyone can read quiz_results"
ON public.quiz_results
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage quiz_results" ON public.quiz_results;
CREATE POLICY "Authenticated users can manage quiz_results"
ON public.quiz_results
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- 2b. public.homework_submissions
ALTER TABLE public.homework_submissions ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.homework_submissions FROM anon;
GRANT SELECT ON public.homework_submissions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.homework_submissions TO authenticated;
GRANT ALL ON public.homework_submissions TO service_role;

DROP POLICY IF EXISTS "Anyone can read homework_submissions" ON public.homework_submissions;
CREATE POLICY "Anyone can read homework_submissions"
ON public.homework_submissions
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage homework_submissions" ON public.homework_submissions;
CREATE POLICY "Authenticated users can manage homework_submissions"
ON public.homework_submissions
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- 2c. public.attendance_records
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.attendance_records FROM anon;
GRANT SELECT ON public.attendance_records TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.attendance_records TO authenticated;
GRANT ALL ON public.attendance_records TO service_role;

DROP POLICY IF EXISTS "Anyone can read attendance_records" ON public.attendance_records;
CREATE POLICY "Anyone can read attendance_records"
ON public.attendance_records
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage attendance_records" ON public.attendance_records;
CREATE POLICY "Authenticated users can manage attendance_records"
ON public.attendance_records
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- 2d. public.class_leaderboard_logs
ALTER TABLE public.class_leaderboard_logs ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.class_leaderboard_logs FROM anon;
GRANT SELECT ON public.class_leaderboard_logs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.class_leaderboard_logs TO authenticated;
GRANT ALL ON public.class_leaderboard_logs TO service_role;

DROP POLICY IF EXISTS "Anyone can read class_leaderboard_logs" ON public.class_leaderboard_logs;
CREATE POLICY "Anyone can read class_leaderboard_logs"
ON public.class_leaderboard_logs
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage class_leaderboard_logs" ON public.class_leaderboard_logs;
CREATE POLICY "Authenticated users can manage class_leaderboard_logs"
ON public.class_leaderboard_logs
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================================================
-- 3. Secure teacher/class tables: classes, class_teachers, teacher_credits
--    Allow SELECT for anon & authenticated (so student flows work),
--    but restrict INSERT/UPDATE/DELETE to authenticated teachers/admins only.
-- ============================================================================

-- 3a. public.classes
REVOKE INSERT, UPDATE, DELETE ON public.classes FROM anon;
GRANT SELECT ON public.classes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.classes TO authenticated;

DROP POLICY IF EXISTS "Allow all access to classes" ON public.classes;
DROP POLICY IF EXISTS "Anyone can read classes" ON public.classes;
CREATE POLICY "Anyone can read classes"
ON public.classes
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated teachers can insert classes" ON public.classes;
CREATE POLICY "Authenticated teachers can insert classes"
ON public.classes
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Teachers and admins can delete classes" ON public.classes;
CREATE POLICY "Teachers and admins can delete classes"
ON public.classes
FOR DELETE
TO authenticated
USING (
  auth.uid() = teacher_id
  OR teacher_id IS NULL
  OR auth.uid() IN (SELECT user_id FROM public.admin_users)
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'Admin', 'manager')
  )
);

-- 3b. public.class_teachers
REVOKE INSERT, UPDATE, DELETE ON public.class_teachers FROM anon;
GRANT SELECT ON public.class_teachers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.class_teachers TO authenticated;

DROP POLICY IF EXISTS "Allow manage class_teachers" ON public.class_teachers;
DROP POLICY IF EXISTS "Authenticated teachers can manage class_teachers" ON public.class_teachers;
CREATE POLICY "Authenticated teachers can manage class_teachers"
ON public.class_teachers
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- 3c. public.teacher_credits
REVOKE INSERT, UPDATE, DELETE ON public.teacher_credits FROM anon;
GRANT SELECT ON public.teacher_credits TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.teacher_credits TO authenticated;

DROP POLICY IF EXISTS "Allow manage teacher_credits" ON public.teacher_credits;
DROP POLICY IF EXISTS "Admins can manage teacher_credits" ON public.teacher_credits;
CREATE POLICY "Admins can manage teacher_credits"
ON public.teacher_credits
FOR ALL
TO authenticated
USING (
  auth.uid() IN (SELECT user_id FROM public.admin_users)
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'Admin')
  )
)
WITH CHECK (
  auth.uid() IN (SELECT user_id FROM public.admin_users)
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'Admin')
  )
);

-- ============================================================================
-- 4. Pin search_path on increment_student_coins RPC
-- ============================================================================
ALTER FUNCTION public.increment_student_coins(UUID, INT) SET search_path = public;

NOTIFY pgrst, 'reload schema';
