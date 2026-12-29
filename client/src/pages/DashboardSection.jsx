import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

const DEFAULT_FORM = {
  full_legal_name: "",
  display_name: "",
  country_code: "IN",
  city: "",
  message: "",
  consent_profile: true,
  consent_photo: false,
  consent_city: false,
  consent_message: false,
};

export default function DashboardSection() {
  const { session, user, signOut } = useAuth();
  const [form, setForm] = useState(DEFAULT_FORM);
  const [participant, setParticipant] = useState(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!session?.access_token) return;
    api
      .get("/participants/me", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      .then(({ data }) => {
        setParticipant(data.participant);
        setForm({
          full_legal_name: data.user.full_legal_name || "",
          display_name: data.participant?.display_name || "",
          country_code: data.participant?.country_code || "IN",
          city: data.participant?.city || "",
          message: data.participant?.message || "",
          consent_profile: data.participant?.consent_profile ?? true,
          consent_photo: data.participant?.consent_photo ?? false,
          consent_city: data.participant?.consent_city ?? false,
          consent_message: data.participant?.consent_message ?? false,
        });
      })
      .catch(() => setStatus("Could not load dashboard profile."));
  }, [session?.access_token]);

  if (!user) return null;

  const saveProfile = async (e) => {
    e.preventDefault();
    setStatus("Saving...");
    try {
      const { data } = await api.patch("/participants/me", form, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      setParticipant(data.participant);
      setStatus("Profile & privacy preferences saved.");
    } catch (err) {
      setStatus(err?.response?.data?.error || "Failed to save profile.");
    }
  };

  return (
    <section
      id="dashboard"
      className="border-t border-sage/15 bg-forest-elevated/70 py-14"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-hotpink">
              Participant Dashboard
            </p>
            <h2 className="text-2xl font-bold text-sage">{user.email}</h2>
            <p className="text-xs text-sage-muted">
              Status: {participant?.status || "PENDING"} · Number:{" "}
              {participant?.participant_id || "Assigned after verified payment"}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="rounded-lg border border-sage/25 px-3 py-1.5 text-xs text-sage hover:border-sage"
          >
            Logout
          </button>
        </div>

        <form
          onSubmit={saveProfile}
          className="mt-6 grid gap-4 rounded-2xl border border-sage/15 bg-forest p-5 sm:grid-cols-2"
        >
          <input
            type="text"
            placeholder="Full legal name (private)"
            value={form.full_legal_name}
            onChange={(e) =>
              setForm({ ...form, full_legal_name: e.target.value })
            }
            className="rounded-lg border border-sage/20 bg-forest-elevated px-3 py-2 text-sm text-sage"
          />
          <input
            type="text"
            required
            placeholder="Public display name"
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            className="rounded-lg border border-sage/20 bg-forest-elevated px-3 py-2 text-sm text-sage"
          />
          <input
            type="text"
            required
            maxLength={2}
            placeholder="Country ISO (e.g. IN)"
            value={form.country_code}
            onChange={(e) =>
              setForm({ ...form, country_code: e.target.value.toUpperCase() })
            }
            className="rounded-lg border border-sage/20 bg-forest-elevated px-3 py-2 text-sm text-sage"
          />
          <input
            type="text"
            placeholder="City (optional)"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="rounded-lg border border-sage/20 bg-forest-elevated px-3 py-2 text-sm text-sage"
          />
          <textarea
            rows={2}
            maxLength={280}
            placeholder="Short public message (optional)"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="rounded-lg border border-sage/20 bg-forest-elevated px-3 py-2 text-sm text-sage sm:col-span-2"
          />

          <div className="flex flex-wrap gap-4 text-xs text-sage-muted sm:col-span-2">
            {[
              ["consent_profile", "Show on Global Wall"],
              ["consent_photo", "Show Photo"],
              ["consent_city", "Show City"],
              ["consent_message", "Show Message"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) =>
                    setForm({ ...form, [key]: e.target.checked })
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="flex items-center justify-between sm:col-span-2">
            <span className="text-xs text-sage-muted">{status}</span>
            <button
              type="submit"
              className="rounded-lg bg-hotpink px-5 py-2 text-sm font-semibold text-white"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
