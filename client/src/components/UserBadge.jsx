import { useAuth } from "../context/AuthContext";

export default function UserBadge({ onOpenAuth, onOpenDashboard }) {
  const { isAuthenticated, displayName, avatarUrl, guest, signOut, loading } =
    useAuth();

  if (loading) {
    return <span className="text-xs text-sage-muted">Checking session...</span>;
  }

  if (!isAuthenticated) {
    return (
      <button
        type="button"
        onClick={onOpenAuth}
        className="rounded-lg border border-sage/25 px-3.5 py-2 text-xs font-medium text-sage transition hover:border-sage/50"
      >
        Login / Register
      </button>
    );
  }

  const initials = (displayName || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="flex items-center gap-2 rounded-full border border-sage/20 bg-forest-elevated py-1 pl-1.5 pr-2">
      <button
        type="button"
        onClick={onOpenDashboard}
        className="flex items-center gap-2 text-left"
        title="Open Profile Dashboard"
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName || "User avatar"}
            className="h-7 w-7 rounded-full border border-hotpink object-cover"
          />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-hotpink text-xs font-bold text-white">
            {initials}
          </span>
        )}
        <span className="max-w-[140px] truncate text-xs font-semibold text-sage">
          {displayName}
        </span>
        {guest && (
          <span className="rounded-full bg-forest px-1.5 py-0.5 text-[10px] text-sage-muted">
            Guest
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={signOut}
        className="rounded-full border border-sage/25 px-2.5 py-1 text-[11px] font-medium text-sage transition hover:border-hotpink hover:text-hotpink"
      >
        Logout
      </button>
    </div>
  );
}
