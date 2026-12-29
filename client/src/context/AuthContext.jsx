import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "../lib/supabase";
import { api } from "../services/api";

const AuthContext = createContext(null);
const GUEST_STORAGE_KEY = "owow_guest";

function readGuestSession() {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.guest?.display_name) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [participationHistory, setParticipationHistory] = useState([]);
  const [cards, setCards] = useState([]);
  const [leaderboardRank, setLeaderboardRank] = useState(null);
  const [guest, setGuest] = useState(() => readGuestSession());
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (activeSession) => {
    if (!activeSession?.access_token) {
      setProfile(null);
      setParticipationHistory([]);
      setCards([]);
      setLeaderboardRank(null);
      return;
    }

    try {
      const { data } = await api.get("/participants/me", {
        headers: { Authorization: `Bearer ${activeSession.access_token}` },
      });
      setProfile(data?.participant ?? null);
      setParticipationHistory(data?.history ?? []);
      setCards(data?.cards ?? []);
      setLeaderboardRank(data?.rank ?? null);
    } catch {
      setProfile(null);
      setParticipationHistory([]);
      setCards([]);
      setLeaderboardRank(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const currentSession = data.session ?? null;
      setSession(currentSession);
      await loadProfile(currentSession);
      if (active) setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        if (!active) return;
        setSession(nextSession);
        if (nextSession) {
          localStorage.removeItem(GUEST_STORAGE_KEY);
          setGuest(null);
          await loadProfile(nextSession);
        } else {
          setProfile(null);
          setParticipationHistory([]);
          setCards([]);
          setLeaderboardRank(null);
        }
      },
    );

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const setGuestSession = useCallback((guestPayload) => {
    if (guestPayload) {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guestPayload));
      setGuest(guestPayload);
    } else {
      localStorage.removeItem(GUEST_STORAGE_KEY);
      setGuest(null);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    localStorage.removeItem(GUEST_STORAGE_KEY);
    setSession(null);
    setProfile(null);
    setParticipationHistory([]);
    setCards([]);
    setLeaderboardRank(null);
    setGuest(null);
  }, []);

  const authUser = session?.user ?? null;
  const displayName =
    profile?.display_name ||
    authUser?.user_metadata?.display_name ||
    authUser?.email?.split("@")[0] ||
    guest?.guest?.display_name ||
    null;

  const avatarUrl =
    (profile?.consent_photo ? profile?.photo_path : null) ||
    authUser?.user_metadata?.avatar_url ||
    null;

  const isAuthenticated = Boolean(authUser || guest);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: authUser,
        profile,
        participationHistory,
        cards,
        leaderboardRank,
        guest,
        displayName,
        avatarUrl,
        isAuthenticated,
        loading,
        refreshProfile: () => loadProfile(session),
        setGuestSession,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
