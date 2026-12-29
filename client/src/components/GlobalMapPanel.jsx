import { useMemo, useState } from "react";

export default function GlobalMapPanel({
  countries = [],
  participants = [],
  selectedCountry,
  onSelectCountry,
}) {
  const [query, setQuery] = useState("");

  const filteredCountries = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return countries;
    return countries.filter((c) => c.country_code.includes(q));
  }, [countries, query]);

  const recentActivity = useMemo(() => {
    if (!selectedCountry) return participants.slice(0, 5);
    return participants
      .filter((p) => p.country_code === selectedCountry)
      .slice(0, 5);
  }, [participants, selectedCountry]);

  return (
    <section className="border-y border-sage/15 bg-forest-elevated/50 py-16">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-hotpink">
                Country-Level Telemetry
              </p>
              <h2 className="text-2xl font-bold text-sage">
                Interactive Global Participation
              </h2>
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ISO code (e.g. IN, US)"
              className="rounded-lg border border-sage/25 bg-forest px-3 py-2 text-xs text-sage placeholder:text-sage-muted"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filteredCountries.length === 0 ? (
              <p className="col-span-full text-sm text-sage-muted">
                No matching countries yet.
              </p>
            ) : (
              filteredCountries.map((row) => (
                <button
                  key={row.country_code}
                  type="button"
                  onClick={() =>
                    onSelectCountry?.(
                      selectedCountry === row.country_code
                        ? null
                        : row.country_code,
                    )
                  }
                  className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                    selectedCountry === row.country_code
                      ? "border-hotpink bg-forest"
                      : "border-sage/15 bg-forest/70 hover:border-sage/40"
                  }`}
                >
                  <span className="text-sm font-semibold text-sage">
                    {row.country_code}
                  </span>
                  <span className="rounded-full bg-hotpink/20 px-2.5 py-0.5 text-xs font-semibold text-hotpink">
                    {row.count}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-sage/15 bg-forest p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-sage">
              {selectedCountry
                ? `Recent in ${selectedCountry}`
                : "Recent Approved Activity"}
            </h3>
            {selectedCountry && (
              <button
                type="button"
                onClick={() => onSelectCountry?.(null)}
                className="text-xs text-hotpink underline"
              >
                Clear filter
              </button>
            )}
          </div>
          <ul className="mt-4 space-y-3">
            {recentActivity.length === 0 ? (
              <li className="text-xs text-sage-muted">
                No approved participants for this filter yet.
              </li>
            ) : (
              recentActivity.map((p) => (
                <li
                  key={p.participant_id}
                  className="flex items-center justify-between rounded-lg border border-sage/10 bg-forest-elevated/60 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-sage">
                    {p.display_name}
                  </span>
                  <span className="text-sage-muted">
                    #{p.sequence_number} · {p.country_code}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
