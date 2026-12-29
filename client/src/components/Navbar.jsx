import { useState } from "react";
import UserBadge from "./UserBadge";

const NAV_LINKS = [
  { label: "Home", href: "#top" },
  { label: "Global Wall", href: "#wall" },
  { label: "Leaderboard", href: "#leaderboard" },
  { label: "About Campaign", href: "#about" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
];

export default function Navbar({ onJoinClick, onAuthClick, onDashboardClick }) {
  const [open, setOpen] = useState(false);

  const handleOpenDashboard = () => {
    if (onDashboardClick) {
      onDashboardClick();
      return;
    }
    document
      .getElementById("dashboard")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-sage/15 bg-forest/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <a
          href="#top"
          className="flex items-center gap-2.5 text-sm font-bold tracking-wider text-sage"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-hotpink" />
          <span>ONE WORLD. ONE WALL.</span>
        </a>

        <nav
          className="hidden items-center gap-6 text-sm text-sage-muted md:flex"
          aria-label="Primary"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="transition hover:text-sage"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <UserBadge
            onOpenAuth={onAuthClick}
            onOpenDashboard={handleOpenDashboard}
          />
          <button
            type="button"
            onClick={onJoinClick}
            className="rounded-lg bg-hotpink px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Join Campaign
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Toggle menu"
          className="rounded-lg border border-sage/25 px-3 py-1.5 text-sm text-sage md:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <div className="border-t border-sage/15 bg-forest-elevated px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3 text-sm text-sage">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="py-1"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2.5">
            <UserBadge
              onOpenAuth={() => {
                setOpen(false);
                onAuthClick?.();
              }}
              onOpenDashboard={() => {
                setOpen(false);
                handleOpenDashboard();
              }}
            />
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onJoinClick?.();
              }}
              className="w-full rounded-lg bg-hotpink py-2.5 text-sm font-semibold text-white"
            >
              Join Campaign
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
