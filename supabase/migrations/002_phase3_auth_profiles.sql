-- Private account data (never exposed on public wall / leaderboards)
CREATE TABLE IF NOT EXISTS public.users_private (
  auth_user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_legal_name TEXT,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS so browsers can only read/update their own private record
ALTER TABLE public.users_private ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own private row"
  ON public.users_private
  FOR ALL
  USING (auth.uid() = auth_user_id)
  WITH CHECK (auth.uid() = auth_user_id);

-- Grant service_role full access (matches Phase 1 fix)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users_private TO service_role;

-- Create public avatars bucket if not present (run once)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;