export default function HeroSection({
  globeSlot,
  nextSequence = 1,
  nextAmountInr = 1,
  totalVerified = 0,
  onJoinClick,
  onExploreWallClick,
}) {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-sage/10 bg-gradient-to-b from-forest-deep via-forest to-forest"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-10 lg:py-16">
        {/* Left copy */}
        <div className="space-y-5 lg:col-span-6">
          <p className="owow-eyebrow">Global Digital Participation Wall</p>

          <h1 className="text-3xl font-extrabold leading-tight text-sage sm:text-4xl lg:text-[2.75rem]">
            One World. One Wall.
            <span className="mt-1 block text-xl font-semibold text-sage-muted sm:text-2xl">
              Leave a permanent, verified mark on the global map.
            </span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-sage-muted sm:text-[15px]">
            Join participants worldwide with a unique sequential number. Every
            verified entry advances the global fee by exactly ₹1—transparent,
            server-verified, and permanently recorded.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onJoinClick}
              className="owow-btn-primary px-5 py-3"
            >
              Claim #{nextSequence} for ₹{nextAmountInr}
            </button>
            <button
              type="button"
              onClick={onExploreWallClick}
              className="owow-btn-secondary px-5 py-3"
            >
              Explore Global Wall
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-3 sm:max-w-md sm:gap-3">
            <div className="owow-glass p-3">
              <div className="text-[11px] text-sage-muted">Next Spot</div>
              <div className="mt-0.5 font-display text-lg font-bold text-sage sm:text-xl">
                #{nextSequence}
              </div>
            </div>
            <div className="owow-glass p-3">
              <div className="text-[11px] text-sage-muted">Next Fee</div>
              <div className="mt-0.5 font-display text-lg font-bold text-hotpink sm:text-xl">
                ₹{nextAmountInr}
              </div>
            </div>
            <div className="owow-glass p-3">
              <div className="text-[11px] text-sage-muted">Verified</div>
              <div className="mt-0.5 font-display text-lg font-bold text-sage sm:text-xl">
                {totalVerified.toLocaleString("en-IN")}
              </div>
            </div>
          </div>
        </div>

        {/* Right 3D Globe */}
        <div className="relative mx-auto flex w-full max-w-[460px] items-center justify-center lg:col-span-6 lg:max-w-none">
          <div className="aspect-square w-full overflow-hidden rounded-full border border-sage/10 bg-forest-deep/60 shadow-glass">
            {globeSlot}
          </div>
        </div>
      </div>
    </section>
  );
}
