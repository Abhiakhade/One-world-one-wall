import Navbar from "../components/Navbar";

export default function MainLayout({ children, onJoinClick, onAuthClick }) {
  return (
    <div id="top" className="min-h-screen bg-forest text-sage flex flex-col">
      <Navbar onJoinClick={onJoinClick} onAuthClick={onAuthClick} />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-sage/15 bg-forest-elevated py-8 text-xs text-sage-muted">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <p>
            ONE WORLD. ONE WALL. — Pricing &amp; ledger authoritative in INR.
          </p>
          <div className="flex flex-wrap gap-4">
            <a href="#about" className="hover:text-sage">
              About
            </a>
            <a href="#faq" className="hover:text-sage">
              FAQ
            </a>
            <span>Privacy Policy</span>
            <span>Terms</span>
            <span>Refund Policy</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
