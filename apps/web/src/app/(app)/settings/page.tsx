"use client";

import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { changePassword, fetchSessions, updateProfile } from "@/lib/auth";
import type { SessionInfo } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export default function SettingsPage() {
  const { user, setUser, signOut } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(user?.name ?? "");
  }, [user]);

  useEffect(() => {
    void fetchSessions()
      .then(setSessions)
      .catch(() => setSessions([]));
  }, []);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const updated = await updateProfile({ name });
      setUser(updated);
      setMessage("Profile updated.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Update failed");
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password updated. Please sign in again.");
      await signOut();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Password change failed");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 animate-fade-up">
      <div>
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-semibold">Settings</h1>
      </div>

      {message && <p className="text-sm text-success">{message}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}

      <form onSubmit={saveProfile} className="space-y-4 rounded-[16px] border border-border bg-white p-6">
        <h2 className="font-semibold">Profile</h2>
        <label className="block space-y-1.5 text-sm">
          <span>Name</span>
          <Input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>Email</span>
          <Input value={user?.email ?? ""} disabled />
        </label>
        <Button type="submit">Save profile</Button>
      </form>

      <form onSubmit={savePassword} className="space-y-4 rounded-[16px] border border-border bg-white p-6">
        <h2 className="font-semibold">Security</h2>
        <label className="block space-y-1.5 text-sm">
          <span>Current password</span>
          <Input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>New password</span>
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={8}
            required
          />
        </label>
        <Button type="submit" variant="secondary">
          Update password
        </Button>
      </form>

      <section className="rounded-[16px] border border-border bg-white p-6">
        <h2 className="font-semibold">Sessions</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Active sessions for this account. Changing your password clears all sessions.
        </p>
        <ul className="mt-4 divide-y divide-border">
          {sessions.map((s) => (
            <li key={s.id} className="py-3 text-sm">
              <p className="font-medium">{s.userAgent ?? "Unknown device"}</p>
              <p className="text-muted-foreground">
                {s.ipAddress ?? "—"} · created {formatDateTime(s.createdAt)}
              </p>
            </li>
          ))}
          {sessions.length === 0 && (
            <li className="py-3 text-sm text-muted-foreground">No session details available.</li>
          )}
        </ul>
      </section>

      <section className="rounded-[16px] border border-border bg-secondary/50 p-6">
        <h2 className="font-semibold">Privacy</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Your documents, chunks, embeddings, and conversations are scoped to your user ID.
          Deleting a document removes associated vectors and stored files. Document contents are
          treated as untrusted input by the assistant.
        </p>
        <Button className="mt-4" variant="destructive" onClick={() => void signOut()}>
          Sign out
        </Button>
      </section>
    </div>
  );
}
