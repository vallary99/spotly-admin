"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { api, ApiError, type AdminHighlight } from "@/lib/api";

const TABS = [
  { key: "REPORTED", label: "Reported" },
  { key: "APPROVED", label: "Live" },
] as const;

// Highlights go live as soon as a host posts them, with no review step.
// This page is the safety net: highlights that collect 3 reports are hidden
// automatically and land in Reported (keep or remove them), and anything on
// the Live tab can be taken off the feed.
export default function HighlightsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("REPORTED");
  const [items, setItems] = useState<AdminHighlight[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([api.highlights.list(tab), api.highlights.counts()])
      .then(([list, c]) => {
        setItems(list);
        setCounts(c);
      })
      .catch(() => setError("Couldn't load highlights."))
      .finally(() => setLoading(false));
  }, [tab]);
  useEffect(load, [load]);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try {
      await fn();
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That didn't work. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell>
      <div className="mb-5">
        <h1 className="text-2xl text-warm-brown">Highlights</h1>
        <p className="text-sm text-warm-clay">
          Videos go live as soon as hosts post them. Reported ones are hidden until you decide.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t.key ? "bg-terracotta text-white" : "border border-border text-warm-clay"}`}
          >
            {t.label}
            {counts[t.key] ? ` (${counts[t.key]})` : ""}
          </button>
        ))}
      </div>

      {error && <p className="mb-3 text-sm text-error">{error}</p>}
      {loading ? (
        <p className="text-sm text-warm-clay">Loading...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-warm-clay">Nothing here.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4">
          {items.map((h) => (
            <div key={h.id} className="overflow-hidden rounded-spotly border border-border bg-surface">
              <video src={h.videoUrl} poster={h.posterUrl ?? undefined} controls playsInline preload="metadata" className="aspect-[9/16] max-h-[420px] w-full bg-black object-contain" />
              <div className="p-3">
                <p className="text-sm font-semibold text-text">{h.businessName}</p>
                <p className="mb-1 text-xs text-warm-clay">
                  {h.businessCity ?? ""} {h.durationSeconds ? `· ${h.durationSeconds}s` : ""} · {new Date(h.createdAt).toLocaleDateString("en-KE")}
                </p>
                {h.caption && <p className="mb-2 text-sm text-text">{h.caption}</p>}
                {h.reportCount > 0 && (
                  <p className="mb-2 text-xs text-error">
                    {h.reportCount} report{h.reportCount === 1 ? "" : "s"}
                    {h.reportReasons ? `: ${h.reportReasons}` : ""}
                  </p>
                )}
                {h.status === "REJECTED" && h.rejectReason && <p className="mb-2 text-xs text-warm-clay">Reason: {h.rejectReason}</p>}
                <div className="flex flex-wrap gap-2">
                  {h.status === "REPORTED" && (
                    <button
                      onClick={() => act(h.id, () => api.highlights.approve(h.id))}
                      disabled={busyId === h.id}
                      className="rounded-full bg-terracotta px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                    >
                      Keep on feed
                    </button>
                  )}
                  {(h.status === "APPROVED" || h.status === "REPORTED") && (
                    <button
                      onClick={() => {
                        if (window.confirm("Take this highlight off the feed? The video stays in the host's gallery.")) {
                          act(h.id, () => api.highlights.remove(h.id));
                        }
                      }}
                      disabled={busyId === h.id}
                      className="rounded-full border border-error px-3.5 py-1.5 text-xs font-semibold text-error disabled:opacity-60"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

    </AdminShell>
  );
}
