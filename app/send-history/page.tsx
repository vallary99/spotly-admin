"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { api, type EmailSendLog } from "@/lib/api";

const PAGE_SIZE = 50;

// Split out from Email Templates (which moved under Configuration) into
// its own top-level page (Val, Sep 2026). Email and Business are now
// separate columns rather than one overloaded column that showed a raw
// address for prospect outreach and a business name for everything
// else — recipientEmail is real data now, not a display-time guess.
// Filtering and pagination added in the same round (Val: "fix all
// these") — this was a flat 100-row list with no way to see anything
// older or narrow it down.
export default function SendHistoryPage() {
  const [history, setHistory] = useState<EmailSendLog[]>([]);
  const [total, setTotal] = useState(0);
  const [templateNames, setTemplateNames] = useState<string[]>([]);
  const [templateName, setTemplateName] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.email.sendHistoryTemplateNames().then(setTemplateNames).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api.email
      .sendHistory({
        templateName: templateName || undefined,
        from: from || undefined,
        to: to || undefined,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      })
      .then(({ results, total }) => {
        setHistory(results);
        setTotal(total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [templateName, from, to, page]);

  // Any filter change starts back at the first page — otherwise a
  // narrower filter could land on a now-nonexistent page and show
  // nothing, looking like a bug rather than an empty result.
  const setFilter = (fn: () => void) => { fn(); setPage(0); };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AdminShell>
      <div className="mb-5">
        <h1 className="text-2xl text-warm-brown">Send History</h1>
        <p className="text-sm text-warm-clay">Every email sent, automatic or admin-triggered.</p>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-spotly border border-border bg-surface p-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-warm-clay">Template</span>
          <select
            value={templateName}
            onChange={(e) => setFilter(() => setTemplateName(e.target.value))}
            className="w-full rounded-xl border border-border bg-cream px-3 py-2 text-sm outline-none focus:border-terracotta"
          >
            <option value="">Any</option>
            {templateNames.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-warm-clay">From</span>
          <input type="date" value={from} onChange={(e) => setFilter(() => setFrom(e.target.value))} className="w-full rounded-xl border border-border bg-cream px-3 py-2 text-sm outline-none focus:border-terracotta" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-warm-clay">To</span>
          <input type="date" value={to} onChange={(e) => setFilter(() => setTo(e.target.value))} className="w-full rounded-xl border border-border bg-cream px-3 py-2 text-sm outline-none focus:border-terracotta" />
        </label>
      </div>

      <div className="overflow-x-auto rounded-spotly border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-warm-clay">
              <th className="px-4 py-3">Template</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Business</th>
              <th className="px-4 py-3">Sent By</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-warm-clay">Loading…</td></tr>
            )}
            {!loading && history.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-warm-clay">No sends match these filters.</td></tr>
            )}
            {history.map((h) => (
              <tr key={h.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">{h.templateName}</td>
                <td className="px-4 py-3 text-warm-clay">{h.subject}</td>
                <td className="px-4 py-3">
                  {h.recipientEmail ?? `${h.recipientCount} recipient${h.recipientCount === 1 ? "" : "s"}`}
                </td>
                <td className="px-4 py-3">{h.businessName ?? "—"}</td>
                <td className="px-4 py-3">{h.sentByAdminId ? "Admin" : "System"}</td>
                <td className="px-4 py-3 text-xs text-warm-clay">{new Date(h.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {total > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-warm-clay">
          <span>
            Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
