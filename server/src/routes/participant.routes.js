import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { supabaseAdmin } from "../config/supabase.js";

const router = Router();

const updateProfileSchema = z.object({
  display_name: z.string().trim().min(2).max(80).optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9_]{3,30}$/,
      "Username must be 3-30 lowercase alphanumeric/underscore chars",
    )
    .nullable()
    .optional(),
  bio: z.string().trim().max(240).nullable().optional(),
  country_code: z
    .string()
    .trim()
    .length(2)
    .transform((v) => v.toUpperCase())
    .optional(),
  city: z.string().trim().max(80).nullable().optional(),
  message: z.string().trim().max(240).nullable().optional(),
  photo_path: z.string().trim().max(500).nullable().optional(),
  consent_profile: z.boolean().optional(),
  consent_photo: z.boolean().optional(),
  consent_city: z.boolean().optional(),
  consent_message: z.boolean().optional(),
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [participantRes, privateRes, ledgerRes] = await Promise.all([
      supabaseAdmin
        .from("participants")
        .select("*")
        .eq("auth_user_id", userId)
        .eq("is_guest", false)
        .maybeSingle(),
      supabaseAdmin
        .from("users_private")
        .select("email, email_verified, updated_at")
        .eq("auth_user_id", userId)
        .maybeSingle(),
      supabaseAdmin
        .from("transaction_ledger")
        .select("id, entry_type, amount_paise, currency, created_at")
        .eq("auth_user_id", userId)
        .order("created_at", { ascending: false })
        .limit(25),
    ]);

    if (participantRes.error) throw participantRes.error;
    if (privateRes.error && privateRes.error.code !== "42P01")
      throw privateRes.error;
    if (ledgerRes.error && ledgerRes.error.code !== "42P01")
      throw ledgerRes.error;

    const participant = participantRes.data ?? null;
    let rank = null;

    if (
      participant?.status === "VERIFIED" &&
      Number(participant.net_contribution_paise || 0) > 0
    ) {
      const { count } = await supabaseAdmin
        .from("participants")
        .select("id", { count: "exact", head: true })
        .eq("status", "VERIFIED")
        .eq("consent_profile", true)
        .gt(
          "net_contribution_paise",
          Number(participant.net_contribution_paise),
        );
      rank = (count ?? 0) + 1;
    }

    const cards =
      participant?.participant_id && participant?.status === "VERIFIED"
        ? [
            {
              participant_id: participant.participant_id,
              sequence_number: participant.sequence_number,
              country_code: participant.country_code,
              net_contribution_paise: Number(
                participant.net_contribution_paise || 0,
              ),
              joined_at: participant.joined_at,
            },
          ]
        : [];

    return res.json({
      participant,
      privateAccount: privateRes.data ?? {
        email: req.user.email ?? null,
        email_verified: Boolean(req.user.email_confirmed_at),
      },
      cards,
      history: ledgerRes.data ?? [],
      rank,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch("/me", requireAuth, async (req, res, next) => {
  try {
    // Explicitly strip/reject protected server-owned fields if sent by client
    const forbidden = [
      "sequence_number",
      "participant_id",
      "status",
      "net_contribution_paise",
      "is_guest",
      "auth_user_id",
    ];
    for (const key of forbidden) {
      if (Object.prototype.hasOwnProperty.call(req.body ?? {}, key)) {
        return res
          .status(400)
          .json({ error: `Field "${key}" cannot be modified directly.` });
      }
    }

    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const userId = req.user.id;
    const payload = {
      ...parsed.data,
      auth_user_id: userId,
      is_guest: false,
      updated_at: new Date().toISOString(),
    };

    if (payload.username) {
      const { data: conflict } = await supabaseAdmin
        .from("participants")
        .select("auth_user_id")
        .eq("username", payload.username)
        .neq("auth_user_id", userId)
        .maybeSingle();

      if (conflict) {
        return res.status(409).json({ error: "Username is already taken." });
      }
    }

    const { data, error } = await supabaseAdmin
      .from("participants")
      .upsert(payload, { onConflict: "auth_user_id" })
      .select("*")
      .single();

    if (error) throw error;

    await supabaseAdmin
      .from("users_private")
      .upsert(
        {
          auth_user_id: userId,
          email: req.user.email ?? null,
          email_verified: Boolean(req.user.email_confirmed_at),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "auth_user_id" },
      )
      .catch(() => {});

    return res.json({ participant: data });
  } catch (err) {
    return next(err);
  }
});

export default router;
