import { Router } from "express";
import crypto from "node:crypto";
import { z } from "zod";
import { supabaseAdmin } from "../config/supabase.js";
import { reserveSlotForUser } from "../services/pricingEngine.js";

const router = Router();

const guestJoinSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80),
  country_code: z
    .string()
    .trim()
    .length(2, "Use a 2-letter ISO country code (e.g. IN, US)")
    .transform((v) => v.toUpperCase()),
});

router.post("/join", async (req, res, next) => {
  try {
    const parsed = guestJoinSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { display_name, country_code } = parsed.data;
    const guestId = crypto.randomUUID();
    const reservation = await reserveSlotForUser(guestId, 600);

    await supabaseAdmin
      .from("reservations")
      .update({ is_guest: true })
      .eq("id", reservation.reservationId);

    const { data: participant, error: pErr } = await supabaseAdmin
      .from("participants")
      .insert({
        auth_user_id: guestId,
        display_name,
        country_code,
        consent_profile: true,
        consent_photo: false,
        consent_city: false,
        consent_message: false,
        is_guest: true,
      })
      .select("id, display_name, country_code, is_guest")
      .single();

    if (pErr) throw pErr;

    return res.status(201).json({
      guest: {
        guestId,
        display_name: participant.display_name,
        country_code: participant.country_code,
      },
      reservation,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
