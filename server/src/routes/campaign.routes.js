import { Router } from "express";
import { supabaseAdmin } from "../config/supabase.js";

const router = Router();

router.get("/bootstrap", async (_req, res, next) => {
  try {
    const [settingsRes, seqRes, countRes, countriesRes] = await Promise.all([
      supabaseAdmin
        .from("campaign_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle(),
      supabaseAdmin
        .from("campaign_sequences")
        .select("last_assigned_sequence")
        .eq("id", 1)
        .maybeSingle(),
      supabaseAdmin
        .from("participants")
        .select("id", { count: "exact", head: true })
        .eq("status", "VERIFIED"),
      supabaseAdmin
        .from("participants")
        .select("country_code")
        .eq("status", "VERIFIED"),
    ]);

    if (settingsRes.error) throw settingsRes.error;
    if (seqRes.error) throw seqRes.error;
    if (countRes.error) throw countRes.error;
    if (countriesRes.error) throw countriesRes.error;

    const lastAssigned = Number(seqRes.data?.last_assigned_sequence ?? 0);
    const nextSequence = lastAssigned + 1;
    const nextFeePaise = nextSequence * 100;
    const countriesRepresented = new Set(
      (countriesRes.data ?? []).map((row) => row.country_code).filter(Boolean),
    ).size;

    res.json({
      currency: "INR",
      settings: settingsRes.data,
      pricing: {
        nextSequence,
        nextFeePaise,
        nextFeeInr: nextSequence,
        formula: "Next fee (INR) = Next available participant number × ₹1",
      },
      stats: {
        verifiedParticipants: countRes.count ?? 0,
        countriesRepresented,
        latestParticipantNumber: lastAssigned,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/homepage", async (_req, res, next) => {
  try {
    const [settingsRes, seqRes, topTenRes, latestRes, countriesRes, grossRes] =
      await Promise.all([
        supabaseAdmin
          .from("campaign_settings")
          .select("*")
          .eq("id", 1)
          .maybeSingle(),
        supabaseAdmin
          .from("campaign_sequences")
          .select("last_assigned_sequence")
          .eq("id", 1)
          .maybeSingle(),
        supabaseAdmin
          .from("participants")
          .select(
            "participant_id, sequence_number, display_name, country_code, city, photo_path, consent_photo, consent_city, net_contribution_paise, joined_at",
          )
          .eq("status", "VERIFIED")
          .eq("consent_profile", true)
          .gt("net_contribution_paise", 0)
          .order("net_contribution_paise", { ascending: false })
          .order("sequence_number", { ascending: true })
          .limit(10),
        supabaseAdmin
          .from("participants")
          .select(
            "participant_id, sequence_number, display_name, country_code, city, photo_path, consent_photo, consent_city, joined_at",
          )
          .eq("status", "VERIFIED")
          .eq("consent_profile", true)
          .order("sequence_number", { ascending: false })
          .limit(12),
        supabaseAdmin
          .from("participants")
          .select("country_code")
          .eq("status", "VERIFIED"),
        supabaseAdmin
          .from("participants")
          .select("net_contribution_paise")
          .eq("status", "VERIFIED"),
      ]);

    for (const [label, r] of [
      ["settings", settingsRes],
      ["seq", seqRes],
      ["topTen", topTenRes],
      ["latest", latestRes],
      ["countries", countriesRes],
      ["gross", grossRes],
    ]) {
      if (r.error) {
        const err = new Error(r.error.message || `${label} query failed`);
        err.statusCode = r.status || 500;
        throw err;
      }
    }

    const lastAssigned = Number(seqRes.data?.last_assigned_sequence ?? 0);
    const nextSequence = lastAssigned + 1;
    const countryMap = new Map();
    for (const row of countriesRes.data ?? []) {
      if (!row.country_code) continue;
      countryMap.set(
        row.country_code,
        (countryMap.get(row.country_code) ?? 0) + 1,
      );
    }

    const totalNetPaise = (grossRes.data ?? []).reduce(
      (sum, row) => sum + Number(row.net_contribution_paise ?? 0),
      0,
    );

    const sanitizeParticipant = (row) => ({
      participant_id: row.participant_id,
      sequence_number: row.sequence_number,
      display_name: row.display_name,
      country_code: row.country_code,
      city: row.consent_city ? row.city : null,
      photo_url: row.consent_photo ? row.photo_path : null,
      net_contribution_paise: row.net_contribution_paise ?? 0,
      joined_at: row.joined_at,
    });

    res.json({
      currency: "INR",
      settings: settingsRes.data,
      pricing: {
        nextSequence,
        nextFeePaise: nextSequence * 100,
        nextFeeInr: nextSequence,
        formula: "Next fee (INR) = Next available participant number × ₹1",
      },
      stats: {
        verifiedParticipants: (countriesRes.data ?? []).length,
        countriesRepresented: countryMap.size,
        latestParticipantNumber: lastAssigned,
        totalVerifiedNetPaise: totalNetPaise,
      },
      countryBreakdown: Array.from(countryMap.entries())
        .map(([country_code, count]) => ({ country_code, count }))
        .sort((a, b) => b.count - a.count),
      topTen: (topTenRes.data ?? []).map(sanitizeParticipant),
      latestParticipants: (latestRes.data ?? []).map(sanitizeParticipant),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
