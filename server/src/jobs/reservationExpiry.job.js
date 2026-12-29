import { supabaseAdmin } from "../config/supabase.js";

export function startReservationExpiryJob(intervalMs = 60000) {
  const sweep = async () => {
    const nowIso = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("reservations")
      .update({ status: "EXPIRED", updated_at: nowIso })
      .eq("status", "ACTIVE")
      .lte("expires_at", nowIso);

    if (error) {
      console.error("[reservation-expiry]", error.message || error);
    }
  };

  sweep();
  const timer = setInterval(sweep, intervalMs);
  timer.unref?.();
  return () => clearInterval(timer);
}
