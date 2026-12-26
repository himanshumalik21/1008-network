"use client";

import { useState, type FormEvent } from "react";
import type { Viewer } from "@/lib/community/shared";
import { api, errorText, input, panel, primary, secondary } from "./client";

export function AccountForm({ viewer, onChange }: { viewer: Viewer; onChange: (viewer: Viewer | null) => void }) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(operation: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await operation();
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const result = await api<{ viewer: Viewer }>({ payload: { action: "setupProfile", name, username } });
      onChange(result.viewer);
    });
  }

  function signOut() {
    void run(async () => {
      await api({ payload: { action: "signOut" } });
      onChange(null);
    });
  }

  return (
    <section className={viewer.username ? panel : undefined} id="community-account" aria-labelledby="account-heading">
      <h2 id="account-heading" className="text-lg font-bold text-slate-950">
        {viewer.username ? "Your account" : "Set up your profile"}
      </h2>
      {viewer.username ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-700">{viewer.name} <span className="font-semibold">@{viewer.username}</span></p>
          <button type="button" className={secondary} disabled={busy} onClick={signOut}>Sign out</button>
        </div>
      ) : (
        <form className="mt-4 grid gap-4" onSubmit={saveProfile}>
          <label className="grid gap-1.5 text-sm font-medium">Name
            <input className={input} autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={event => setName(event.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">Community username
            <input className={input} autoComplete="nickname" required pattern="[A-Za-z][A-Za-z0-9_]{2,23}" maxLength={24} value={username} onChange={event => setUsername(event.target.value)} aria-describedby="username-note" />
            <span id="username-note" className="text-xs font-normal text-slate-600">3–24 characters. Start with a letter. This appears on posts and comments.</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button className={primary} disabled={busy}>Save profile</button>
            <button type="button" className={secondary} disabled={busy} onClick={signOut}>Sign out</button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
    </section>
  );
}
