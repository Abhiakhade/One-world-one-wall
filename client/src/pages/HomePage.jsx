import { useState } from "react";
import { motion } from "framer-motion";
import MainLayout from "../layouts/MainLayout";
import EarthCanvas from "../components/EarthCanvas";
import TopTenCarousel from "../components/TopTenCarousel";
import GlobalMapPanel from "../components/GlobalMapPanel";
import AuthModal from "../components/AuthModal";
import DashboardSection from "./DashboardSection";
import { useCampaignLive } from "../hooks/useCampaignLive";
import { useAuth } from "../context/AuthContext";

const STEPS = [
  {
    step: "01",
    title: "Register",
    desc: "Create your account and verify your email via Supabase Auth.",
  },
  {
    step: "02",
    title: "Choose your public identity",
    desc: "Set display name, country, optional city/photo, and consent toggles.",
  },
  {
    step: "03",
    title: "Pay the current participation fee",
    desc: "Reserve the next sequential INR spot and complete verified checkout.",
  },
  {
    step: "04",
    title: "Receive your number & join the wall",
    desc: "Get OWOW-XXXXXX, a QR-verifiable PDF certificate, and wall placement.",
  },
];

const FAQS = [
  {
    q: "How is the X+1 participation fee calculated?",
    a: "Next fee in INR = Next available participant number × ₹1. Reservations expire if unpaid so numbers are not lost.",
  },
  {
    q: "Is this an investment, charity, or official record?",
    a: "No. It is a digital participation wall with no guaranteed financial returns, investment framing, or government accreditation.",
  },
  {
    q: "Are refunds reflected on the leaderboard?",
    a: "Yes. Highest Contributions uses verified net amounts after refunds; refunds never alter historical sequence numbers.",
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const { data, loading, error } = useCampaignLive();
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);

  const stats = data?.stats;
  const pricing = data?.pricing;
  const settings = data?.settings;
  const latest = (data?.latestParticipants ?? []).filter(
    (p) => !selectedCountry || p.country_code === selectedCountry,
  );

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleJoinClick = () => {
    if (user) {
      scrollTo("dashboard");
      return;
    }
    setAuthOpen(true);
  };

  return (
    <MainLayout
      onJoinClick={handleJoinClick}
      onAuthClick={() => {
        if (user) {
          scrollTo("dashboard");
        } else {
          setAuthOpen(true);
        }
      }}
    >
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

      {/* 3.2 Hero & 3.3 Live Stats */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="space-y-6 lg:col-span-7"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-sage/20 bg-forest-elevated px-3.5 py-1 text-xs text-sage">
            <span className="h-2 w-2 rounded-full bg-hotpink" />
            {loading
              ? "Syncing live stats..."
              : error
                ? "Polling fallback active"
                : "Live Supabase state"}
          </p>

          <h1 className="text-4xl font-bold tracking-tight text-sage sm:text-6xl">
            {settings?.brand_name || "ONE WORLD. ONE WALL."}
          </h1>

          <p className="max-w-2xl text-lg text-sage-muted">
            {settings?.hero_subtitle ||
              "Every person has a story. Every participation adds another place to our global wall."}
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleJoinClick}
              className="rounded-xl bg-hotpink px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              {user ? "Open Dashboard" : "Join Now"}{" "}
              {pricing
                ? `· ₹${pricing.nextFeeInr.toLocaleString("en-IN")}`
                : ""}
            </button>

            <button
              type="button"
              onClick={() => scrollTo("wall")}
              className="rounded-xl border border-sage/30 px-5 py-3 text-sm font-semibold text-sage hover:border-sage"
            >
              Explore Global Wall
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-5">
            <div className="rounded-xl border border-sage/15 bg-forest-elevated p-3.5">
              <div className="text-[11px] text-sage-muted">Verified</div>
              <div className="mt-1 text-xl font-bold text-sage">
                {stats ? stats.verifiedParticipants : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-sage/15 bg-forest-elevated p-3.5">
              <div className="text-[11px] text-sage-muted">Countries</div>
              <div className="mt-1 text-xl font-bold text-sage">
                {stats ? stats.countriesRepresented : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-sage/15 bg-forest-elevated p-3.5">
              <div className="text-[11px] text-sage-muted">Net INR</div>
              <div className="mt-1 text-xl font-bold text-sage">
                {stats
                  ? `₹${Math.round(stats.totalVerifiedNetPaise / 100).toLocaleString("en-IN")}`
                  : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-sage/15 bg-forest-elevated p-3.5">
              <div className="text-[11px] text-sage-muted">Next Fee</div>
              <div className="mt-1 text-xl font-bold text-hotpink">
                {pricing
                  ? `₹${pricing.nextFeeInr.toLocaleString("en-IN")}`
                  : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-sage/15 bg-forest-elevated p-3.5">
              <div className="text-[11px] text-sage-muted">Latest #</div>
              <div className="mt-1 text-xl font-bold text-sage">
                {stats ? `#${stats.latestParticipantNumber}` : "—"}
              </div>
            </div>
          </div>
        </motion.div>

        <div className="lg:col-span-5">
          <EarthCanvas
            countries={data?.countryBreakdown ?? []}
            selectedCountry={selectedCountry}
            onSelectCountry={setSelectedCountry}
          />
        </div>
      </section>

      {/* Authenticated Participant Dashboard */}
      <DashboardSection />

      {/* 3.4 Top 10 Carousel */}
      <TopTenCarousel
        contributors={data?.topTen ?? []}
        onViewAll={() => scrollTo("wall")}
      />

      {/* 3.5 Interactive Map / Country Panel */}
      <GlobalMapPanel
        countries={data?.countryBreakdown ?? []}
        participants={data?.latestParticipants ?? []}
        selectedCountry={selectedCountry}
        onSelectCountry={setSelectedCountry}
      />

      {/* 3.6 Latest Participants */}
      <section id="wall" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-hotpink">
              Consent-Approved Feed
            </p>
            <h2 className="text-2xl font-bold text-sage">
              Latest Participants
            </h2>
          </div>
          <span className="text-xs text-sage-muted">{latest.length} shown</span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {latest.length === 0 ? (
            <div className="col-span-full rounded-xl border border-sage/15 bg-forest-elevated p-6 text-sm text-sage-muted">
              No verified public participants yet.
            </div>
          ) : (
            latest.map((p) => (
              <article
                key={p.participant_id}
                className="rounded-xl border border-sage/15 bg-forest-elevated p-4"
              >
                <div className="flex items-center gap-3">
                  {p.photo_url ? (
                    <img
                      src={p.photo_url}
                      alt={p.display_name}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-xs font-bold text-sage">
                      {p.display_name?.[0] || "?"}
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold text-sage">
                      {p.display_name}
                    </div>
                    <div className="text-xs text-sage-muted">
                      #{p.sequence_number} · {p.country_code}
                    </div>
                  </div>
                </div>
                <div className="mt-3 text-[11px] text-sage-muted">
                  {p.joined_at
                    ? new Date(p.joined_at).toLocaleDateString("en-IN")
                    : "Verified"}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* 3.7 Campaign Story & 3.8 How It Works */}
      <section
        id="about"
        className="border-t border-sage/15 bg-forest-elevated/50 py-16"
      >
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <p className="text-xs uppercase tracking-widest text-hotpink">
              Campaign Story
            </p>
            <h2 className="text-2xl font-bold text-sage">
              Why One World. One Wall. Exists
            </h2>
            <p className="text-sm leading-relaxed text-sage-muted">
              {settings?.campaign_story ||
                "A transparent digital participation wall where each sequential spot is priced at sequence × ₹1 in INR."}
            </p>
          </div>

          <div
            id="how-it-works"
            className="grid gap-4 sm:grid-cols-2 lg:col-span-7"
          >
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-xl border border-sage/15 bg-forest p-4"
              >
                <div className="text-xs font-bold text-hotpink">
                  STEP {s.step}
                </div>
                <div className="mt-1 text-base font-semibold text-sage">
                  {s.title}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-sage-muted">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-bold text-sage">
          Frequently Asked Questions
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-xl border border-sage/15 bg-forest-elevated p-4"
            >
              <h3 className="text-sm font-semibold text-sage">{item.q}</h3>
              <p className="mt-2 text-xs leading-relaxed text-sage-muted">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3.9 Final CTA */}
      <section
        id="final-cta"
        className="border-t border-sage/15 bg-forest-elevated py-16 text-center"
      >
        <div className="mx-auto max-w-2xl px-4">
          <h2 className="text-3xl font-bold text-sage">
            Your Place on the Wall Is Waiting.
          </h2>
          <p className="mt-2 text-sm text-sage-muted">
            Current verified next fee:{" "}
            {pricing
              ? `₹${pricing.nextFeeInr.toLocaleString("en-IN")} (#${pricing.nextSequence})`
              : "Checking..."}
          </p>
          <button
            type="button"
            onClick={handleJoinClick}
            className="mt-6 rounded-xl bg-hotpink px-6 py-3 text-sm font-semibold text-white"
          >
            {user ? "Go to Dashboard" : "Become a Participant"}
          </button>
        </div>
      </section>
    </MainLayout>
  );
}
