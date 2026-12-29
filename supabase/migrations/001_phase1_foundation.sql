CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.campaign_sequences (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  last_assigned_sequence BIGINT NOT NULL DEFAULT 0 CHECK (last_assigned_sequence >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.campaign_sequences (id, last_assigned_sequence)
VALUES (1, 0)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.campaign_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'ONE WORLD. ONE WALL.',
  tagline TEXT NOT NULL DEFAULT 'Your Name. Your Story. Your Place in the World.',
  supporting_message TEXT NOT NULL DEFAULT 'One planet. Millions of stories. One global wall.',
  hero_subtitle TEXT NOT NULL DEFAULT 'Every person has a story. Every participation adds another place to our global wall.',
  campaign_story TEXT NOT NULL DEFAULT 'A public digital wall where participants from anywhere in the world reserve a sequential INR spot and optionally share their approved identity.',
  announcement TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.campaign_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  participant_id TEXT UNIQUE,
  sequence_number BIGINT UNIQUE,
  display_name TEXT NOT NULL,
  country_code CHAR(2) NOT NULL DEFAULT 'IN',
  city TEXT,
  photo_path TEXT,
  message TEXT,
  consent_profile BOOLEAN NOT NULL DEFAULT TRUE,
  consent_photo BOOLEAN NOT NULL DEFAULT FALSE,
  consent_city BOOLEAN NOT NULL DEFAULT FALSE,
  consent_message BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'VERIFIED', 'HIDDEN', 'REMOVED')),
  net_contribution_paise BIGINT NOT NULL DEFAULT 0 CHECK (net_contribution_paise >= 0),
  joined_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_participants_wall_feed
  ON public.participants (sequence_number DESC)
  WHERE status = 'VERIFIED' AND consent_profile = TRUE;

CREATE INDEX IF NOT EXISTS idx_participants_leaderboard_contrib
  ON public.participants (net_contribution_paise DESC, sequence_number ASC)
  WHERE status = 'VERIFIED' AND consent_profile = TRUE;