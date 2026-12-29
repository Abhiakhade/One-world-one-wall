import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { api } from "../services/api";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export default function DashboardSection({ onOpenAuth, onOpenParticipant }) {
  const {
    user,
    session,
    profile,
    participationHistory,
    cards,
    leaderboardRank,
    guest,
    signOut,
    refreshProfile,
  } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [countryCode, setCountryCode] = useState("IN");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [consentProfile, setConsentProfile] = useState(true);
  const [consentPhoto, setConsentPhoto] = useState(false);
  const [consentCity, setConsentCity] = useState(false);
  const [consentMessage, setConsentMessage] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name || "");
    setUsername(profile.username || "");
    setBio(profile.bio || "");
    setCountryCode(profile.country_code || "IN");
    setCity(profile.city || "");
    setMessage(profile.message || "");
    setConsentProfile(Boolean(profile.consent_profile));
    setConsentPhoto(Boolean(profile.consent_photo));
    setConsentCity(Boolean(profile.consent_city));
    setConsentMessage(Boolean(profile.consent_message));
  }, [profile]);

  if (!user && !guest) {
    return (
      <section id="dashboard" className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-sage/20 bg-forest-elevated p-6 text-sage">
          <p className="text-xs uppercase tracking-widest text-hotpink">
            Participant Hub
          </p>
          <h2 className="mt-1 text-2xl font-bold">Your Profile & Cards</h2>
          <p className="mt-2 text-sm text-sage-muted">
            Sign in to edit your profile, upload an avatar, inspect
            participation history, or continue as a guest.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-4 rounded-xl bg-hotpink px-4 py-2.5 text-sm font-semibold text-white"
          >
            Login / Register / Guest
          </button>
        </div>
      </section>
    );
  }

  if (guest && !user) {
    return (
      <section id="dashboard" className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sage/20 bg-forest-elevated p-6 text-sage">
          <div>
            <p className="text-xs uppercase tracking-widest text-hotpink">
              Guest Session
            </p>
            <h2 className="mt-1 text-2xl font-bold">
              {guest.guest?.display_name}
            </h2>
            <p className="mt-1 text-sm text-sage-muted">
              Country: {guest.guest?.country_code} · Reserved Slot #
              {guest.reservation?.sequenceNumber} (₹
              {guest.reservation?.amountInr})
            </p>
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-xl border border-sage/25 px-4 py-2 text-xs font-semibold text-sage"
            >
              Upgrade to Account
            </button>
            <button
              type="button"
              onClick={signOut}
              className="rounded-xl bg-hotpink px-4 py-2 text-xs font-semibold text-white"
            >
              Logout
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!session?.access_token) return;

    setSaving(true);
    setStatusMsg("");
    setErrorMsg("");

    try {
      let uploadedPhotoPath = profile?.photo_path || null;

      if (avatarFile) {
        if (!ALLOWED_IMAGE_TYPES.has(avatarFile.type)) {
          throw new Error("Avatar must be a JPEG, PNG, or WebP image.");
        }
        if (avatarFile.size > MAX_AVATAR_BYTES) {
          throw new Error("Avatar must be 2 MB or smaller.");
        }
        if (!supabase) {
          throw new Error(
            "Supabase client is not configured for avatar upload.",
          );
        }

        const ext = avatarFile.type.split("/")[1] || "jpg";
        const objectPath = `${user.id}/avatar.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("avatars")
          .upload(objectPath, avatarFile, {
            upsert: true,
            contentType: avatarFile.type,
          });

        if (uploadErr) throw uploadErr;

        const { data: pub } = supabase.storage
          .from("avatars")
          .getPublicUrl(objectPath);
        uploadedPhotoPath = pub?.publicUrl || objectPath;
      }

      await api.patch(
        "/participants/me",
        {
          display_name: displayName.trim(),
          username: username.trim().toLowerCase() || null,
          bio: bio.trim() || null,
          country_code: countryCode.trim().toUpperCase(),
          city: city.trim() || null,
          message: message.trim() || null,
          photo_path: uploadedPhotoPath,
          consent_profile: consentProfile,
          consent_photo: consentPhoto,
          consent_city: consentCity,
          consent_message: consentMessage,
        },
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
        },
      );

      setAvatarFile(null);
      await refreshProfile();
      setStatusMsg("Profile saved.");
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.error ||
          err.message ||
          "Could not update profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  const publicUrl = profile?.participant_id
    ? `${window.location.origin}/participant/${profile.participant_id}`
    : null;

  return (
    <section
      id="dashboard"
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6 text-sage"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-2xl border border-sage/20 bg-forest-elevated p-6 lg:col-span-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-widest text-hotpink">
                Account & Profile
              </p>
              <h2 className="text-2xl font-bold">Edit Profile</h2>
            </div>
            <div className="text-right text-xs text-sage-muted">
              <div>{user.email}</div>
              <div
                className={
                  user.email_confirmed_at
                    ? "text-emerald-400"
                    : "text-amber-300"
                }
              >
                {user.email_confirmed_at
                  ? "Email Verified"
                  : "Verification Pending"}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              placeholder="Display Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm"
            />
            <input
              type="text"
              maxLength={30}
              placeholder="Username (e.g. abhijit_dev)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              maxLength={2}
              placeholder="Country ISO (IN)"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
              className="rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm uppercase"
            />
            <input
              type="text"
              maxLength={80}
              placeholder="City (optional)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm"
            />
          </div>

          <textarea
            rows={2}
            maxLength={240}
            placeholder="Short bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm"
          />

          <textarea
            rows={2}
            maxLength={240}
            placeholder="Wall message (optional)"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm"
          />

          <div>
            <label className="block text-xs text-sage-muted">
              Profile Picture (JPEG/PNG/WebP, max 2 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              className="mt-1.5 text-xs text-sage-muted"
            />
          </div>

          <div className="grid gap-2 text-xs sm:grid-cols-2">
            {[
              ["Public profile visible", consentProfile, setConsentProfile],
              ["Show avatar publicly", consentPhoto, setConsentPhoto],
              ["Show city publicly", consentCity, setConsentCity],
              ["Show wall message publicly", consentMessage, setConsentMessage],
            ].map(([label, checked, setter]) => (
              <label
                key={label}
                className="flex items-center gap-2 rounded-lg bg-forest px-3 py-2"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setter(e.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          {errorMsg && <p className="text-xs text-hotpink">{errorMsg}</p>}
          {statusMsg && <p className="text-xs text-emerald-400">{statusMsg}</p>}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-hotpink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
            <button
              type="button"
              onClick={signOut}
              className="rounded-xl border border-sage/25 px-4 py-2.5 text-sm text-sage hover:border-hotpink"
            >
              Logout
            </button>
          </div>
        </form>

        <aside className="space-y-4 rounded-2xl border border-sage/20 bg-forest-elevated p-6">
          <h3 className="text-lg font-bold">Standing & Cards</h3>
          <div className="rounded-xl bg-forest p-4 text-xs space-y-1.5">
            <div>
              Participant ID:{" "}
              <span className="font-semibold text-hotpink">
                {profile?.participant_id || "Pending verification"}
              </span>
            </div>
            <div>
              Leaderboard Rank:{" "}
              <span className="font-semibold text-sage">
                {leaderboardRank ? `#${leaderboardRank}` : "Unranked"}
              </span>
            </div>
            <div>
              Verified Net:{" "}
              <span className="font-semibold text-sage">
                ₹
                {Math.round(
                  Number(profile?.net_contribution_paise || 0) / 100,
                ).toLocaleString("en-IN")}
              </span>
            </div>
            {publicUrl && (
              <button
                type="button"
                onClick={() => onOpenParticipant?.(profile.participant_id)}
                className="mt-1 block text-left text-hotpink underline"
              >
                Open Public Profile
              </button>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-sage-muted">
              Purchased Cards ({cards.length})
            </h4>
            {cards.length === 0 ? (
              <p className="mt-2 text-xs text-sage-muted">
                No verified cards issued yet.
              </p>
            ) : (
              <ul className="mt-2 space-y-2 text-xs">
                {cards.map((card) => (
                  <li
                    key={card.participant_id}
                    className="flex items-center justify-between rounded-lg bg-forest px-3 py-2"
                  >
                    <span>
                      {card.participant_id} · #{card.sequence_number}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenParticipant?.(card.participant_id)}
                      className="text-hotpink underline"
                    >
                      View
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-sage-muted">
              Participation History ({participationHistory.length})
            </h4>
            {participationHistory.length === 0 ? (
              <p className="mt-2 text-xs text-sage-muted">
                No ledger events recorded yet.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs">
                {participationHistory.slice(0, 6).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-lg bg-forest px-3 py-2"
                  >
                    <span>{item.entry_type || item.status}</span>
                    <span>
                      ₹{Math.round(Number(item.amount_paise || 0) / 100)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
