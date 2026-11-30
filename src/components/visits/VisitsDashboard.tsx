import React, { useEffect, useMemo, useState } from "react";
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
  firstRecordedAt: string | null;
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
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "Asia/Macau",
});

export default function VisitsDashboard({ countsUrl = "", collaboratorRoutes, home }: Props) {
  const [snapshot, setSnapshot] = useState<VisitSnapshot | null>(null);
  const [refreshFailed, setRefreshFailed] = useState(false);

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

  const topCountries = useMemo(() => {
    const totals = new Map<string, number>();
    for (const row of snapshot?.data ?? []) {
      const country = row.country || "Unknown location";
      totals.set(country, (totals.get(country) ?? 0) + row.count);
    }
    return Array.from(totals).sort(([a, n], [b, m]) => m - n || a.localeCompare(b)).slice(0, 12);
  }, [snapshot]);

  const recordedSince = snapshot?.firstRecordedAt
    ? dateFormat.format(new Date(snapshot.firstRecordedAt))
    : null;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="min-w-0">
        <WorldMap
          dots={dots}
          routes={collaboratorRoutes}
          home={home}
          visitorColor="var(--color-visitor)"
          collaboratorColor="var(--color-coral)"
          homeColor="var(--color-forest)"
        />
      </div>
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
          <h2 className="type-label text-muted">All-time visits</h2>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink">Total</p>
            <span className="shrink-0 rounded-full border border-border bg-page px-2 py-1 text-xs font-semibold text-ink">
              {snapshot ? numberFormat.format(snapshot.total) : "—"}
            </span>
          </div>
          {recordedSince && (
            <p className="mt-2 text-sm text-muted">
              Saved visits since {recordedSince}. Each new page opening adds a visit.
            </p>
          )}
          {topCountries.length > 0 && (
            <>
              <h3 className="type-label mt-4 text-muted">Top countries and regions</h3>
              <ol className="mt-4 space-y-2 text-sm">
                {topCountries.map(([country, count]) => (
                  <li key={country} className="flex items-start justify-between gap-3">
                    <span className="text-ink/90">{country}</span>
                    <span className="shrink-0 rounded-full border border-border bg-page px-2 py-1 text-xs font-semibold text-ink">
                      {numberFormat.format(count)}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
          {(!countsUrl || refreshFailed) && (
            <p className="mt-3 text-xs text-muted" role="status">
              {snapshot ? "Showing the last saved counts. The next update will retry automatically." : "Visit counts are temporarily unavailable."}
            </p>
          )}
          {countsUrl && !snapshot && !refreshFailed && (
            <p className="mt-3 text-xs text-muted" role="status">Loading visit counts…</p>
          )}
        </div>
      </div>
    </div>
  );
}
