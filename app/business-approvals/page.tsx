"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { api, type AdminBusinessDetail } from "@/lib/api";

const CATEGORY_LABELS: Record<string, string> = {
  FASHION: "Fashion",
  BEAUTY: "Beauty",
  ART_CRAFTS: "Art & Crafts",
  JEWELLERY_ACCESSORIES: "Jewellery & Accessories",
  GIFTS_LIFESTYLE: "Gifts & Lifestyle",
  FOOD_DRINKS: "Food & Drinks",
};

// Pulled out of the general Businesses table into its own focused queue
// (Val, Sep 2026) — Moderation Queue already worked this way (a stack
// of items needing a decision, nothing else on the page); Business
// Approvals getting a different, buried-in-a-filtered-table treatment
// for a functionally similar workflow was an inconsistency, not a
// deliberate choice.
export default function BusinessApprovalsPage() {
  const [items, setItems] = useState<AdminBusinessDetail[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const load = async () => {
    const { results } = await api.businesses.list({ type: "MADE_IN_KENYA", approvalStatus: "PENDING" });
    const details = await Promise.all(results.map((b) => api.businesses.getDetail(b.id)));
    setItems(details);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const approve = async (id: string) => {
    setBusyId(id);
    try {
      await api.businesses.approveMadeInKenya(id);
      setItems((prev) => prev?.filter((i) => i.id !== id) ?? null);
    } catch {
      // same posture as Moderation Queue's own resolve() — a 401 is
      // already handled globally; this just stops it also crashing as
      // an unhandled rejection here.
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (id: string) => {
    setBusyId(id);
    try {
      await api.businesses.rejectMadeInKenya(id, reason || undefined);
      setItems((prev) => prev?.filter((i) => i.id !== id) ?? null);
      setRejectingId(null);
      setReason("");
    } catch {
      // same as above
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell>
      <h1 className="mb-1 text-2xl text-warm-brown">Business Approvals</h1>
      <p className="mb-6 text-sm text-warm-clay">
        {items ? `${items.length} pending` : "…"}, Made in Kenya applications waiting for review.
      </p>

      {items === null && <p className="text-warm-clay">Loading…</p>}
      {items?.length === 0 && (
        <div className="rounded-spotly border border-border bg-surface p-10 text-center text-warm-clay">
          <i className="bi bi-check-circle mb-2 block text-3xl text-success" />
          Nothing pending review.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items?.map((item) => (
          <div key={item.id} className="rounded-spotly border border-border bg-surface p-5">
            <div className="mb-2 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-warm-brown">{item.name}</h3>
                <p className="text-xs text-terracotta">
                  {item.madeInKenyaCategory ? CATEGORY_LABELS[item.madeInKenyaCategory] ?? item.madeInKenyaCategory : "No category set"}
                </p>
              </div>
              <span className="shrink-0 text-xs text-warm-clay">{new Date(item.createdAt).toLocaleDateString()}</span>
            </div>
            {item.description && <p className="mb-3 text-sm text-text">{item.description}</p>}
            <div className="mb-4 space-y-0.5 text-xs text-warm-clay">
              <p><i className="bi bi-geo-alt mr-1.5" />{[item.neighborhood, item.city].filter(Boolean).join(", ") || "No location set"}</p>
              {item.website && <p><i className="bi bi-globe mr-1.5" />{item.website}</p>}
              {item.owner && <p><i className="bi bi-person mr-1.5" />{item.owner.name} ({item.owner.email})</p>}
            </div>

            {rejectingId === item.id ? (
              <div className="flex items-center gap-2">
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason (optional)"
                  className="flex-1 rounded-full border border-border bg-cream px-3 py-1.5 text-xs outline-none focus:border-terracotta"
                />
                <button onClick={() => reject(item.id)} disabled={busyId === item.id} className="rounded-full bg-error px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
                  Confirm
                </button>
                <button onClick={() => { setRejectingId(null); setReason(""); }} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold">
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex gap-1.5">
                <button
                  onClick={() => approve(item.id)}
                  disabled={busyId === item.id}
                  className="flex-1 rounded-full bg-success py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  Approve
                </button>
                <button
                  onClick={() => setRejectingId(item.id)}
                  disabled={busyId === item.id}
                  className="flex-1 rounded-full bg-error py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
