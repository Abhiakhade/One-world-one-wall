import { Router } from "express";
import {
  getNextPricingQuote,
  reserveSlotForUser,
} from "../services/pricingEngine.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { supabaseAdmin } from "../config/supabase.js";

const router = Router();

router.get("/current", async (_req, res, next) => {
  try {
    const quote = await getNextPricingQuote();
    return res.json(quote);
  } catch (err) {
    return next(err);
  }
});

router.get("/next", async (_req, res, next) => {
  try {
    const quote = await getNextPricingQuote();
    return res.json(quote);
  } catch (err) {
    return next(err);
  }
});

router.post("/reserve", requireAuth, async (req, res, next) => {
  try {
    const { data: existingParticipant, error: pErr } = await supabaseAdmin
      .from("participants")
      .select("id, status, participant_id, sequence_number")
      .eq("auth_user_id", req.user.id)
      .maybeSingle();

    if (pErr) throw pErr;
    if (existingParticipant?.status === "VERIFIED") {
      return res.status(409).json({
        error: "Participant already verified",
        participantId: existingParticipant.participant_id,
      });
    }

    const reservation = await reserveSlotForUser(req.user.id, 600);
    return res.status(201).json({ reservation });
  } catch (err) {
    return next(err);
  }
});

router.post("/release", requireAuth, async (req, res, next) => {
  try {
    const nowIso = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("reservations")
      .update({ status: "RELEASED", updated_at: nowIso })
      .eq("auth_user_id", req.user.id)
      .eq("status", "ACTIVE");

    if (error) throw error;
    return res.json({ released: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
