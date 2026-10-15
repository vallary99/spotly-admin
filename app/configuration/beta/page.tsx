"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { api, ApiError, type BetaOverview } from "@/lib/api";

const fmt = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric" }) : "-";

// Beta partners are the first businesses auto-offered a free Premium
// trial. Owners still activate the trial themselves. Ending beta emails
// every partner, and the grace period is counted from the moment the
// button is pressed.
export default function BetaProgramPage() {
  const [data, setData] = useState<BetaOverview | null>(null);
  const [limit, setLimit] = useState("100");
  const [trialDays, setTrialDays] = useState("30");
  const [graceDays, setGraceDays] = useState("14");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = (d: BetaOverview) => {
    setData(d);
    setLimit(String(d.partnerLimit));
    setTrialDays(String(d.trialDays));
  };
  useEffect(() => {
    api.beta.get().then(apply).catch(() => setError("Couldn't load beta settings."));
  }, []);

  const run = async (fn: () => Promise<BetaOverview>, done: (d: BetaOverview) => string) => {
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const d = await fn();
      apply(d);
      setMsg(done(d));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(() => api.beta.update(Number(limit), Number(trialDays)), () => "Saved. Partners who haven't started their trial now see the new length.");

  const end = () => {
    const g = Number(graceDays);
    if (!Number.isFinite(g) || g < 0) return setError("Enter the grace period in days (0 or more).");
    if (
      !window.confirm(
        `End the beta now? Every beta partner will be emailed, new businesses stop getting beta access, and the ${g}-day grace period starts today.`,
      )
    )
      return;
    run(() => api.beta.end(g), (d) => `Beta ended. ${d.notified ?? 0} partners notified. Grace period ends ${fmt(d.graceEndsAt)}.`);
  };

  const reopen = () => {
    if (!window.confirm("Reopen the beta? New businesses will get beta access again. Trials already shortened keep their shortened date.")) return;
    run(() => api.beta.reopen(), () => "Beta reopened.");
  };

  const statusLabel =
    data?.status === "ACTIVE" ? "Active" : data?.status === "GRACE_PERIOD" ? `Ended, grace period until ${fmt(data.graceEndsAt)}` : `Ended, grace period closed ${fmt(data?.graceEndsAt ?? null)}`;

  return (
    <AdminShell>
      <div className="mb-5">
        <h1 className="text-2xl text-warm-brown">Beta Program</h1>
        <p className="text-sm text-warm-clay">Control how many beta partners there are, how long their free trial runs, and when beta ends.</p>
      </div>
      {error && <p className="mb-3 text-sm text-error">{error}</p>}
      {msg && <p className="mb-3 text-sm text-warm-brown">{msg}</p>}
      {!data ? (
        <p className="text-sm text-warm-clay">Loading...</p>
      ) : (
        <div className="grid max-w-3xl gap-4">
          <div className="rounded-spotly border border-border bg-surface p-5">
            <p className="mb-3 text-sm font-semibold text-warm-brown">Status: {statusLabel}</p>
            <div className="grid grid-cols-3 gap-3 text-center text-sm">
              <div><p className="text-xl text-warm-brown">{data.partners}</p><p className="text-xs text-warm-clay">Beta partners</p></div>
              <div><p className="text-xl text-warm-brown">{data.trialing}</p><p className="text-xs text-warm-clay">In trial</p></div>
              <div><p className="text-xl text-warm-brown">{data.awaitingActivation}</p><p className="text-xs text-warm-clay">Yet to activate</p></div>
            </div>
          </div>

          <div className="rounded-spotly border border-border bg-surface p-5">
            <p className="mb-3 text-sm font-semibold text-warm-brown">Settings</p>
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-warm-clay">
                Beta partner limit
                <input type="number" min={0} value={limit} onChange={(e) => setLimit(e.target.value)} disabled={!!data.endedAt}
                  className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm text-text" />
              </label>
              <label className="text-xs text-warm-clay">
                Free trial length (days)
                <input type="number" min={1} value={trialDays} onChange={(e) => setTrialDays(e.target.value)} disabled={!!data.endedAt}
                  className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm text-text" />
              </label>
            </div>
            <button onClick={save} disabled={busy || !!data.endedAt}
              className="rounded-full bg-terracotta px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">Save</button>
            <p className="mt-2 text-xs text-warm-clay">Owners still activate their free trial themselves from their dashboard.</p>
          </div>

          <div className="rounded-spotly border border-border bg-surface p-5">
            <p className="mb-1 text-sm font-semibold text-warm-brown">End beta</p>
            {data.endedAt ? (
              <>
                <p className="mb-3 text-xs text-warm-clay">Ended on {fmt(data.endedAt)}. Grace period {data.graceDays} days.</p>
                <button onClick={reopen} disabled={busy} className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-warm-brown disabled:opacity-60">Reopen beta</button>
              </>
            ) : (
              <>
                <p className="mb-3 text-xs text-warm-clay">
                  Emails every beta partner. The grace period starts when you press the button: running trials end by then, and trials not yet activated can still be started until then.
                </p>
                <div className="flex flex-wrap items-end gap-3">
                  <label className="text-xs text-warm-clay">
                    Grace period (days)
                    <input type="number" min={0} value={graceDays} onChange={(e) => setGraceDays(e.target.value)}
                      className="mt-1 block w-32 rounded-lg border border-border px-3 py-2 text-sm text-text" />
                  </label>
                  <button onClick={end} disabled={busy} className="rounded-full border border-error px-5 py-2 text-sm font-semibold text-error disabled:opacity-60">End beta</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
