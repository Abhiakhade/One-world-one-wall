import { Router } from "express";
import { supabaseAdmin } from "../config/supabase.js";

const router = Router();

router.get("/", async (_req, res) => {
  const { error } = await supabaseAdmin
    .from("campaign_sequences")
    .select("id")
    .limit(1);
  if (error) {
    return res.status(503).json({ status: "degraded", db: "unreachable" });
  }
  return res.json({
    status: "ok",
    db: "connected",
    timestamp: new Date().toISOString(),
  });
});

export default router;
