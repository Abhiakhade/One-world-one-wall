import crypto from "node:crypto";
import { supabaseAdmin } from "../config/supabase.js";

export function calculateFeePaise(sequenceNumber) {
  const seq = Number(sequenceNumber);
  if (!Number.isInteger(seq) || seq < 1) {
    throw new Error("Invalid participant sequence number");
  }
  return seq * 100;
}

async function expireStaleReservations() {
  const nowIso = new Date().toISOString();
  const { error } = await supabaseAdmin
    .from("reservations")
    .update({ status: "EXPIRED", updated_at: nowIso })
    .eq("status", "ACTIVE")
    .lte("expires_at", nowIso);

  if (error && error.code !== "42P01") {
    throw error;
  }
  return nowIso;
}

export async function getNextPricingQuote() {
  const nowIso = await expireStaleReservations();

  const [seqRes, activeRes] = await Promise.all([
    supabaseAdmin
      .from("campaign_sequences")
      .select("last_assigned_sequence")
      .eq("id", 1)
      .maybeSingle(),
    supabaseAdmin
      .from("reservations")
      .select("sequence_number")
      .eq("status", "ACTIVE")
      .gt("expires_at", nowIso),
  ]);

  if (seqRes.error) throw seqRes.error;
  if (activeRes.error && activeRes.error.code !== "42P01")
    throw activeRes.error;

  const lastAssigned = Number(seqRes.data?.last_assigned_sequence ?? 0);
  const heldSet = new Set(
    (activeRes.data ?? []).map((r) => Number(r.sequence_number)),
  );

  let candidate = lastAssigned + 1;
  while (heldSet.has(candidate)) {
    candidate += 1;
  }

  return {
    currency: "INR",
    lastAssignedSequence: lastAssigned,
    nextSequence: candidate,
    amountPaise: calculateFeePaise(candidate),
    amountInr: candidate,
    formula: "Next fee (INR) = Next available participant number × ₹1",
  };
}

async function reserveSlotFallback(authUserId, ttlSeconds) {
  const nowIso = await expireStaleReservations();
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();

  const existing = await supabaseAdmin
    .from("reservations")
    .select("id, sequence_number, amount_paise, expires_at")
    .eq("auth_user_id", authUserId)
    .eq("status", "ACTIVE")
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing.data) {
    return {
      reservationId: existing.data.id,
      sequenceNumber: Number(existing.data.sequence_number),
      amountPaise: Number(existing.data.amount_paise),
      amountInr: Number(existing.data.sequence_number),
      expiresAt: existing.data.expires_at,
      reusedExisting: true,
    };
  }

  const quote = await getNextPricingQuote();
  const reservationId = crypto.randomUUID();
  const amountPaise = calculateFeePaise(quote.nextSequence);

  const { data, error } = await supabaseAdmin
    .from("reservations")
    .insert({
      id: reservationId,
      auth_user_id: authUserId,
      sequence_number: quote.nextSequence,
      amount_paise: amountPaise,
      status: "ACTIVE",
      expires_at: expiresAt,
    })
    .select("id, sequence_number, amount_paise, expires_at")
    .single();

  if (error) throw error;

  return {
    reservationId: data.id,
    sequenceNumber: Number(data.sequence_number),
    amountPaise: Number(data.amount_paise),
    amountInr: Number(data.sequence_number),
    expiresAt: data.expires_at,
    reusedExisting: false,
  };
}

export async function reserveSlotForUser(authUserId, ttlSeconds = 600) {
  const { data, error } = await supabaseAdmin.rpc(
    "reserve_next_participant_slot",
    {
      p_auth_user_id: authUserId,
      p_ttl_seconds: ttlSeconds,
    },
  );

  if (error) {
    if (error.code === "PGRST202") {
      return reserveSlotFallback(authUserId, ttlSeconds);
    }
    throw error;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error("Failed to allocate reservation slot");
  }

  return {
    reservationId: row.reservation_id,
    sequenceNumber: Number(row.sequence_number),
    amountPaise: Number(row.amount_paise),
    amountInr: Number(row.sequence_number),
    expiresAt: row.expires_at,
    reusedExisting: Boolean(row.reused_existing),
  };
}
