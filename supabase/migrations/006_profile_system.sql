ALTER TABLE public.participants
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_participants_username_ci
  ON public.participants (LOWER(username))
  WHERE username IS NOT NULL;

-- Ensure users_private stays locked to the authenticated owner under RLS
ALTER TABLE IF EXISTS public.users_private ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'users_private'
      AND policyname = 'users_private_select_own'
  ) THEN
    CREATE POLICY users_private_select_own
      ON public.users_private
      FOR SELECT
      USING (auth.uid() = auth_user_id);
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE ON public.participants TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.users_private TO service_role;
NOTIFY pgrst, 'reload schema';