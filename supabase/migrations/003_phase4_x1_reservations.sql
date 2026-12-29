CREATE TABLE IF NOT EXISTS public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID NOT NULL,
  sequence_number BIGINT NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise = sequence_number * 100),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CONVERTED', 'EXPIRED', 'RELEASED')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevents two concurrent ACTIVE reservations from holding the same sequence number
CREATE UNIQUE INDEX IF NOT EXISTS uq_reservations_active_seq
  ON public.reservations (sequence_number)
  WHERE status = 'ACTIVE';

CREATE INDEX IF NOT EXISTS idx_reservations_user_status
  ON public.reservations (auth_user_id, status, expires_at DESC);

CREATE INDEX IF NOT EXISTS idx_reservations_expiry
  ON public.reservations (status, expires_at)
  WHERE status = 'ACTIVE';

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reservations TO service_role;

-- Atomic X+1 reservation RPC (uses row lock + expires stale holds first)
CREATE OR REPLACE FUNCTION public.reserve_next_participant_slot(
  p_auth_user_id UUID,
  p_ttl_seconds INTEGER DEFAULT 600
)
RETURNS TABLE (
  reservation_id UUID,
  sequence_number BIGINT,
  amount_paise BIGINT,
  expires_at TIMESTAMPTZ,
  reused_existing BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seq_row RECORD;
  v_existing RECORD;
  v_next_seq BIGINT;
  v_expires TIMESTAMPTZ;
  v_new_id UUID;
BEGIN
  IF p_ttl_seconds < 60 OR p_ttl_seconds > 3600 THEN
    RAISE EXCEPTION 'Invalid reservation TTL';
  END IF;

  -- 1. Expire any past-due ACTIVE reservations
  UPDATE public.reservations
  SET status = 'EXPIRED', updated_at = NOW()
  WHERE status = 'ACTIVE' AND expires_at <= NOW();

  -- 2. Return user's own unexpired ACTIVE reservation if one already exists
  SELECT id, sequence_number, amount_paise, expires_at
  INTO v_existing
  FROM public.reservations
  WHERE auth_user_id = p_auth_user_id
    AND status = 'ACTIVE'
    AND expires_at > NOW()
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN QUERY
    SELECT v_existing.id, v_existing.sequence_number, v_existing.amount_paise, v_existing.expires_at, TRUE;
    RETURN;
  END IF;

  -- 3. Lock the single global sequence row
  SELECT last_assigned_sequence
  INTO v_seq_row
  FROM public.campaign_sequences
  WHERE id = 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'campaign_sequences row 1 missing';
  END IF;

  -- 4. Pick the smallest available sequence > last_assigned_sequence not currently ACTIVE
  SELECT COALESCE(
    (
      SELECT candidate
      FROM generate_series(
        v_seq_row.last_assigned_sequence + 1,
        v_seq_row.last_assigned_sequence + 100000
      ) AS candidate
      WHERE NOT EXISTS (
        SELECT 1
        FROM public.reservations r
        WHERE r.sequence_number = candidate
          AND r.status = 'ACTIVE'
          AND r.expires_at > NOW()
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.participants p
        WHERE p.sequence_number = candidate
      )
      ORDER BY candidate ASC
      LIMIT 1
    ),
    v_seq_row.last_assigned_sequence + 1
  ) INTO v_next_seq;

  v_expires := NOW() + make_interval(secs => p_ttl_seconds);

  INSERT INTO public.reservations (
    auth_user_id,
    sequence_number,
    amount_paise,
    status,
    expires_at
  )
  VALUES (
    p_auth_user_id,
    v_next_seq,
    v_next_seq * 100,
    'ACTIVE',
    v_expires
  )
  RETURNING id INTO v_new_id;

  RETURN QUERY
  SELECT v_new_id, v_next_seq, v_next_seq * 100, v_expires, FALSE;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_next_participant_slot(UUID, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reserve_next_participant_slot(UUID, INTEGER) TO service_role;