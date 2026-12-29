ALTER TABLE public.participants
  ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT FALSE;

-- Allow public guest display without requiring users_private row
GRANT SELECT, INSERT, UPDATE ON public.participants TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.reservations TO service_role;