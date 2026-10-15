"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { api, ApiError, type UnverifiedUser } from "@/lib/api";

// Backstop for signups that never verified their email. Expired ones
// are also replaced automatically when the same email signs up again,
// so this is mainly for clearing a typo'd email early. The API refuses
// to delete anyone verified, an admin, or anyone who owns a business.
export default function UnverifiedUsersPage() {
  const [users, setUsers] = useState<UnverifiedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    api.unverifiedUsers
      .list()
      .then(setUsers)
      .catch(() => setError("Couldn't load accounts."))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const remove = async (u: UnverifiedUser) => {
    if (!window.confirm(`Delete the unverified account for ${u.email}? They will be able to sign up again.`)) return;
    setBusyId(u.id);
    setError(null);
    try {
      await api.unverifiedUsers.delete(u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't delete that account.");
    } finally {
      setBusyId(null);
    }
  };

  const fmt = (d: string | null) => (d ? new Date(d).toLocaleString("en-KE") : "-");

  return (
    <AdminShell>
      <div className="mb-5">
        <h1 className="text-2xl text-warm-brown">Unverified Accounts</h1>
        <p className="text-sm text-warm-clay">
          Signups that never confirmed their email. Expired ones are cancelled automatically when the same email signs up
          again; delete here to free an email sooner.
        </p>
      </div>
      {error && <p className="mb-3 text-sm text-error">{error}</p>}
      {loading ? (
        <p className="text-sm text-warm-clay">Loading...</p>
      ) : users.length === 0 ? (
        <p className="text-sm text-warm-clay">No unverified accounts.</p>
      ) : (
        <div className="overflow-x-auto rounded-spotly border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-warm-clay">
              <tr>
                <th className="p-3">Email</th>
                <th className="p-3">Name</th>
                <th className="p-3">Signed up</th>
                <th className="p-3">Link status</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-border">
                  <td className="p-3">{u.email}</td>
                  <td className="p-3">{u.name}</td>
                  <td className="p-3">{fmt(u.createdAt)}</td>
                  <td className="p-3">{u.expired ? "Expired" : `Valid until ${fmt(u.verificationExpiresAt)}`}</td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => remove(u)}
                      disabled={busyId === u.id}
                      className="rounded-full border border-error px-3 py-1 text-xs font-semibold text-error disabled:opacity-60"
                    >
                      {busyId === u.id ? "Deleting..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
