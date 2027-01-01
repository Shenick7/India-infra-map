import { useEffect, useRef } from "react";
import {
  INTEL_API_BASE,
  quakeSeverityLabel,
  type IntelStatusDoc,
  type QuakesEnvelope,
} from "../lib/intel";

export function LiveIntelPanel({
  status,
  quakes,
  error,
  onRetry,
  onClose,
}: {
  status: IntelStatusDoc | null;
  quakes: QuakesEnvelope | null;
  error: string | null;
  onRetry: () => void;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusable = [
        ...panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!panel.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [status, quakes, error]);

  return (
    <aside
      ref={panelRef}
      id="live-intel-panel"
      className="city-rail intel-rail"
      role="dialog"
      aria-modal="true"
      aria-labelledby="intelPanelTitle"
    >
      <div className="detail-handle" />
      <div className="rail-head">
        <h2 id="intelPanelTitle">Live Data Health &amp; Seismic Context</h2>
        <button
          ref={closeRef}
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Close live data health panel"
        >
          ×
        </button>
      </div>

      {error && !status && (
        <div className="intel-fallback" role="alert">
          <p>Live intelligence feed is temporarily unavailable ({error}). All infrastructure map data continues working normally.</p>
          <button type="button" className="primary-btn" onClick={onRetry}>
            Retry live feed
          </button>
        </div>
      )}

      {!status && !error && <p className="intel-muted">Checking official upstream feed freshness…</p>}

      {status && (
        <section className="intel-block" aria-labelledby="intelHealthHeading">
          <div className="intel-block-head">
            <h3 id="intelHealthHeading">Upstream Feed Health</h3>
            <span className="intel-time">Checked: {status.checkedAtIST}</span>
          </div>
          <ul className="intel-feed-list">
            {status.feeds.map((feed) => (
              <li key={feed.id} className="intel-feed-item">
                <div className="intel-feed-top">
                  <strong>{feed.name}</strong>
                  <span className={`intel-badge status-${feed.status}`}>
                    {feed.status.toUpperCase()}
                    {feed.stale ? " · STALE" : ""}
                  </span>
                </div>
                <p className="intel-meta">
                  Upstream: {feed.sourceUpdatedAtIST ?? "Not configured"} · Fetched: {feed.fetchedAtIST ?? "—"}
                </p>
                <p className="intel-meta">
                  {feed.attribution}
                  {feed.note ? ` · ${feed.note}` : ""}
                </p>
              </li>
            ))}
          </ul>
          <p className="intel-meta">
            <a href={`${INTEL_API_BASE}/v1/status`} target="_blank" rel="noopener noreferrer">
              Open full feed status page ↗
            </a>
          </p>
        </section>
      )}

      {quakes && (
        <section className="intel-block" aria-labelledby="intelQuakesHeading">
          <div className="intel-block-head">
            <h3 id="intelQuakesHeading">Recent Seismic Activity (India Region, M3.0+)</h3>
            <span className={quakes.stale ? "intel-badge status-degraded" : "intel-badge status-ok"}>
              {quakes.stale ? "STALE" : "LIVE"} · {quakes.count} events
            </span>
          </div>
          <p className="intel-meta">
            {quakes.source.attribution} ({quakes.source.licence}) · Updated: {quakes.sourceUpdatedAtIST ?? quakes.fetchedAtIST}
          </p>
          {quakes.data.length === 0 ? (
            <p className="intel-muted">No M3.0+ earthquakes recorded in the India bounding box over the last 14 days.</p>
          ) : (
            <ul className="intel-quake-list">
              {quakes.data.slice(0, 8).map((q) => (
                <li key={q.id} className="intel-quake-item">
                  <div className="intel-feed-top">
                    <a href={q.url} target="_blank" rel="noopener noreferrer" className="intel-quake-link">
                      M {q.magnitude.toFixed(1)} — {q.place}
                    </a>
                    <span className={`intel-badge quake-${q.severity}`}>{quakeSeverityLabel(q.severity)}</span>
                  </div>
                  <p className="intel-meta">
                    {q.timeIST} · Depth {q.depthKm} km · {q.lat}°N, {q.lon}°E
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </aside>
  );
}
