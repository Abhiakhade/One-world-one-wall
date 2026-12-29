import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export default function TopTenCarousel({ contributors = [], onViewAll }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);

  useEffect(() => {
    if (paused || contributors.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % contributors.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused, contributors.length]);

  const current = contributors[index] || null;
  const prev = () =>
    setIndex((i) => (i - 1 + contributors.length) % contributors.length);
  const next = () => setIndex((i) => (i + 1) % contributors.length);

  return (
    <section id="leaderboard" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-hotpink">
            Verified Net Contributions
          </p>
          <h2 className="mt-1 text-2xl font-bold text-sage sm:text-3xl">
            Top 10 Highest Contributors
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="rounded-lg border border-sage/25 px-3 py-1.5 text-xs text-sage"
          >
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={onViewAll}
            className="rounded-lg bg-hotpink px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            View All Contributors
          </button>
        </div>
      </div>

      {!current ? (
        <div className="mt-6 rounded-2xl border border-sage/15 bg-forest-elevated p-8 text-sm text-sage-muted">
          No verified net contributors recorded yet. Refunds and pending/failed
          checkouts are excluded.
        </div>
      ) : (
        <div
          className="mt-6 rounded-2xl border border-sage/20 bg-forest-elevated p-6"
          onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchStartX === null) return;
            const delta = e.changedTouches[0].clientX - touchStartX;
            if (delta > 50) prev();
            if (delta < -50) next();
            setTouchStartX(null);
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={current.participant_id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                {current.photo_url ? (
                  <img
                    src={current.photo_url}
                    alt={current.display_name}
                    className="h-16 w-16 rounded-full border-2 border-hotpink object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-sage/30 bg-forest text-lg font-bold text-sage">
                    {current.display_name?.[0] || "?"}
                  </div>
                )}
                <div>
                  <div className="text-xs font-semibold text-hotpink">
                    Rank #{index + 1} · {current.participant_id}
                  </div>
                  <div className="text-xl font-bold text-sage">
                    {current.display_name}
                  </div>
                  <div className="text-xs text-sage-muted">
                    #{current.sequence_number} · {current.country_code}
                    {current.city ? ` · ${current.city}` : ""}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-sage/15 bg-forest px-5 py-3 text-right">
                <div className="text-xs text-sage-muted">
                  Verified Net Contribution
                </div>
                <div className="text-2xl font-bold text-sage">
                  ₹
                  {Math.round(
                    Number(current.net_contribution_paise || 0) / 100,
                  ).toLocaleString("en-IN")}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex items-center justify-between">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={prev}
                className="rounded-lg border border-sage/25 px-3 py-1 text-xs"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={next}
                className="rounded-lg border border-sage/25 px-3 py-1 text-xs"
              >
                Next
              </button>
            </div>
            <div className="flex gap-1.5">
              {contributors.map((item, idx) => (
                <button
                  key={item.participant_id}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === index ? "w-6 bg-hotpink" : "w-2 bg-sage/30"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
