import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { fetchHomepageData } from "../services/api";

const REALTIME_ENABLED =
  import.meta.env.VITE_ENABLE_SUPABASE_REALTIME === "true";

export function useCampaignLive(pollIntervalMs = 20000) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const payload = await fetchHomepageData();
      setData(payload);
      setError(null);
    } catch (err) {
      setError(err?.message || "Unable to load campaign data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, pollIntervalMs);

    let channel;
    if (REALTIME_ENABLED && supabase) {
      channel = supabase
        .channel("owow-public-wall")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "participants" },
          () => refresh(),
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "campaign_sequences" },
          () => refresh(),
        )
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            supabase.removeChannel(channel);
            channel = null;
          }
        });
    }

    return () => {
      window.clearInterval(timer);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [pollIntervalMs, refresh]);

  return { data, loading, error, refresh };
}
