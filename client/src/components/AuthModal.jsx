import { useState } from "react";
import { supabase } from "../lib/supabase";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

const GOOGLE_OAUTH_ENABLED =
  import.meta.env.VITE_ENABLE_GOOGLE_OAUTH === "true";

export default function AuthModal({ open, onClose, onGuestReady }) {
  const { setGuestSession, refreshProfile } = useAuth();
  const [mode, setMode] = useState("login"); // 'login' | 'register' | 'guest' | 'reset'
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [countryCode, setCountryCode] = useState("IN");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestCountry, setGuestCountry] = useState("IN");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const resetFeedback = () => {
    setErr("");
    setMsg("");
  };

  const handleGuestSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    resetFeedback();

    try {
      const { data } = await api.post("/guest/join", {
        display_name: guestName.trim(),
        country_code: guestCountry.trim().toUpperCase(),
      });

      setGuestSession(data);
      setMsg(
        `Spot #${data.reservation.sequenceNumber} reserved (₹${data.reservation.amountInr}).`,
      );
      onGuestReady?.(data);
      setTimeout(() => onClose(), 600);
    } catch (error) {
      setErr(
        error?.response?.data?.error || "Could not start guest reservation.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === "guest") return handleGuestSubmit(e);

    if (!supabase) {
      setErr(
        "Supabase client is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Guest mode.",
      );
      return;
    }

    setBusy(true);
    resetFeedback();

    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (data?.session) {
          await refreshProfile();
        }
        onClose();
      } else if (mode === "register") {
        const cleanName = fullName.trim();
        const cleanUsername = username
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "");
        const cleanCountry = countryCode.trim().toUpperCase() || "IN";

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: cleanName,
              username: cleanUsername || undefined,
            },
          },
        });
        if (error) throw error;

        if (data?.session) {
          await api.patch(
            "/participants/me",
            {
              display_name: cleanName,
              username: cleanUsername || undefined,
              country_code: cleanCountry,
              consent_profile: true,
            },
            {
              headers: { Authorization: `Bearer ${data.session.access_token}` },
            },
          );
          await refreshProfile();
          onClose();
        } else {
          setMsg("Account created. Verify your email address, then log in.");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: window.location.origin,
          },
        );
        if (error) throw error;
        setMsg("Password reset link sent to your email.");
      }
    } catch (error) {
      setErr(
        error?.response?.data?.error ||
          error.message ||
          "Authentication failed",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    resetFeedback();
    if (!supabase || !GOOGLE_OAUTH_ENABLED) {
      setErr("Google sign-in is not enabled yet. Use Email or Guest mode.");
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) setErr(error.message || "Google sign-in failed.");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-sage/20 bg-forest-elevated p-6 text-sage shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight">
            {mode === "login"
              ? "Sign In"
              : mode === "register"
                ? "Create Account"
                : mode === "guest"
                  ? "Stay as a Guest"
                  : "Reset Password"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-sage-muted transition hover:text-sage"
          >
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-forest p-1 text-xs">
          {[
            ["login", "Login"],
            ["register", "Register"],
            ["guest", "Guest"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setMode(key);
                resetFeedback();
              }}
              className={`rounded-lg py-1.5 font-medium transition ${
                mode === key
                  ? "bg-hotpink text-white"
                  : "text-sage-muted hover:text-sage"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === "guest" ? (
            <>
              <p className="text-xs text-sage-muted">
                Bypass registration—enter only your name and country code.
              </p>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                placeholder="Your Name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm text-sage focus:border-hotpink focus:outline-none"
              />
              <input
                type="text"
                required
                minLength={2}
                maxLength={2}
                placeholder="Country Code (e.g. IN, US, GB)"
                value={guestCountry}
                onChange={(e) => setGuestCountry(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm uppercase text-sage focus:border-hotpink focus:outline-none"
              />
            </>
          ) : (
            <>
              {mode === "register" && (
                <>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    placeholder="Display Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm text-sage focus:border-hotpink focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={30}
                      placeholder="Username (optional)"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm text-sage focus:border-hotpink focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      maxLength={2}
                      placeholder="Country (IN)"
                      value={countryCode}
                      onChange={(e) =>
                        setCountryCode(e.target.value.toUpperCase())
                      }
                      className="w-full rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm uppercase text-sage focus:border-hotpink focus:outline-none"
                    />
                  </div>
                </>
              )}

              <input
                type="email"
                required
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-sage/25 bg-forest px-3 py-2 text-sm text-sage focus:border-hotpink focus:outline-none"
              />

              {mode !== "reset" && (
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    placeholder="Password (min 6 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-sage/25 bg-forest py-2 pl-3 pr-16 text-sm text-sage focus:border-hotpink focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-sage-muted hover:text-sage"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              )}
            </>
          )}

          {err && <p className="text-xs text-hotpink">{err}</p>}
          {msg && <p className="text-xs text-sage">{msg}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-hotpink py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {busy
              ? "Please wait..."
              : mode === "login"
                ? "Login"
                : mode === "register"
                  ? "Create Account"
                  : mode === "guest"
                    ? "Continue as Guest"
                    : "Send Reset Link"}
          </button>
        </form>

        {mode !== "guest" && mode !== "reset" && GOOGLE_OAUTH_ENABLED && (
          <button
            type="button"
            onClick={handleGoogle}
            className="mt-3 w-full rounded-lg border border-sage/25 py-2 text-xs font-medium text-sage transition hover:border-sage/50"
          >
            Continue with Google
          </button>
        )}

        {mode !== "guest" && (
          <div className="mt-4 flex justify-end text-xs text-sage-muted">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "reset" ? "login" : "reset");
                resetFeedback();
              }}
              className="hover:text-sage"
            >
              {mode === "reset" ? "Back to Login" : "Forgot password?"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
