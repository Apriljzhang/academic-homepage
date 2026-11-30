import React, { useEffect, useMemo, useRef, useState } from "react";
import WorldMap from "./WorldMap";

type CountRow = {
  country: string | null;
  region: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  count: number;
};

type VisitSnapshot = {
  ok: boolean;
  data: CountRow[];
  total: number;
};

type CountryVisits = {
  name: string;
  count: number;
  locations: CountRow[];
};

type Route = {
  start: { lat: number; lng: number; label?: string };
  end: { lat: number; lng: number; label?: string };
};

type Props = {
  countsUrl?: string;
  collaboratorRoutes: Route[];
  home: { lat: number; lng: number; label?: string };
};

const numberFormat = new Intl.NumberFormat("en-GB");

function placeLabel(city: string | null, region: string | null) {
  return city === region ? city : [city, region].filter(Boolean).join(", ");
}

export default function VisitsDashboard({ countsUrl = "", collaboratorRoutes, home }: Props) {
  const [snapshot, setSnapshot] = useState<VisitSnapshot | null>(null);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const detailsHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (selectedCountry) detailsHeading.current?.scrollIntoView({ block: "nearest" });
  }, [selectedCountry]);

  useEffect(() => {
    if (!countsUrl) return;
    const controller = new AbortController();
    let timeout: number | undefined;

    async function load() {
      try {
        const res = await fetch(countsUrl, {
          headers: { accept: "application/json" },
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as VisitSnapshot;
        if (!json.ok || !Array.isArray(json.data) || !Number.isFinite(json.total)) {
          throw new Error("invalid_payload");
        }
        if (controller.signal.aborted) return;
        setSnapshot(json);
        setRefreshFailed(false);
      } catch {
        if (!controller.signal.aborted) setRefreshFailed(true);
      } finally {
        if (!controller.signal.aborted) timeout = window.setTimeout(load, 30000);
      }
    }

    load();
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [countsUrl]);

  const dots = useMemo(
    () =>
      (snapshot?.data ?? [])
        .filter((r) => typeof r.lat === "number" && typeof r.lng === "number")
        .slice(0, 80)
        .map((r) => ({
          lat: r.lat as number,
          lng: r.lng as number,
          label: Array.from(new Set([r.city, r.region, r.country].filter(Boolean))).join(", ") || "Unknown",
          count: r.count,
        })),
    [snapshot],
  );

  const countries = useMemo(() => {
    const totals = new Map<string, CountryVisits>();
    for (const row of snapshot?.data ?? []) {
      const name = row.country || "Unknown location";
      const country = totals.get(name);
      if (country) {
        country.count += row.count;
        country.locations.push(row);
      } else {
        totals.set(name, { name, count: row.count, locations: [row] });
      }
    }
    return Array.from(totals.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [snapshot]);

  const selected = countries.find(({ name }) => name === selectedCountry);
  const places = new Map<string, number>();
  let unlocated = 0;
  for (const row of selected?.locations ?? []) {
    const label = placeLabel(row.city, row.region);
    if (label) places.set(label, (places.get(label) ?? 0) + row.count);
    else unlocated += row.count;
  }
  const orderedPlaces = Array.from(places).sort(([a, n], [b, m]) => m - n || a.localeCompare(b));

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <WorldMap
        dots={dots}
        routes={collaboratorRoutes}
        home={home}
        visitorColor="var(--color-visitor)"
        collaboratorColor="var(--color-coral)"
        homeColor="var(--color-forest)"
      />
      <div className="flex min-h-0 min-w-0 flex-col rounded-xl border border-border bg-surface p-5 shadow-sm lg:[contain:size]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">Total visits</h2>
          <span className="shrink-0 rounded-full border border-border bg-page px-2 py-1 text-xs font-semibold text-ink">
            {snapshot ? numberFormat.format(snapshot.total) : "—"}
          </span>
        </div>
        {countries.length > 0 && (
          <>
            <h3 className="type-label mt-4 text-muted">Countries and regions</h3>
            <ol className="mt-3 min-h-0 max-h-80 space-y-1 overflow-y-auto text-sm lg:max-h-none">
              {countries.map(({ name, count }) => (
                <li key={name}>
                  <button
                    type="button"
                    aria-expanded={name === selectedCountry}
                    aria-controls="visit-location-details"
                    onClick={() => setSelectedCountry(name === selectedCountry ? null : name)}
                    className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left ${name === selectedCountry ? "bg-main-faint font-semibold text-secondary" : "text-ink hover:bg-neutral-hover"}`}
                  >
                    <span>{name}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full border border-border bg-page px-2 py-1 text-xs font-semibold text-ink">
                        {numberFormat.format(count)}
                      </span>
                      <span aria-hidden="true">›</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
        {(!countsUrl || refreshFailed) && (
          <p className="mt-3 text-xs text-muted" role="status">
            {snapshot ? "Showing the last available counts." : "Visit counts are temporarily unavailable."}
          </p>
        )}
        {countsUrl && !snapshot && !refreshFailed && (
          <p className="mt-3 text-xs text-muted" role="status">Loading visit counts…</p>
        )}
      </div>
      <section
        id="visit-location-details"
        aria-label="Visitor locations"
        hidden={!selected}
        className="rounded-xl border border-border bg-surface p-5 lg:col-span-2"
      >
        {selected && (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <h2 ref={detailsHeading} className="type-section-title scroll-mt-24">{selected.name}</h2>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                {numberFormat.format(selected.count)} {selected.count === 1 ? "visit" : "visits"}
              </span>
            </div>
            <table className="mt-4 w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th scope="col" className="pb-2 font-semibold">Place</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Visits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {orderedPlaces.map(([label, count]) => (
                  <tr key={label}>
                    <td className="py-2 pr-3 text-ink">{label}</td>
                    <td className="py-2 text-right tabular-nums text-ink">{numberFormat.format(count)}</td>
                  </tr>
                ))}
                {unlocated > 0 && (
                  <tr className="text-muted">
                    <td className="py-2 pr-3">City or region unavailable</td>
                    <td className="py-2 text-right tabular-nums">{numberFormat.format(unlocated)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </>
        )}
      </section>
    </div>
  );
}
