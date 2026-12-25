"use client";

import { useState, type FormEvent } from "react";
import type { Viewer } from "@/lib/community/shared";
import { api, errorText, input, panel, primary, secondary } from "./client";

export function AccountForm({ viewer, onChange }: { viewer: Viewer | null; onChange: (viewer: Viewer | null) => void }) {
  const [email, setEmail] = useState("");
  const [challenge, setChallenge] = useState("");
  const [delivery, setDelivery] = useState<"local-log" | "email">("email");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function run(event: FormEvent<HTMLFormElement> | null, operation: () => Promise<void>) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await operation();
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function sendCode() {
    const { challenge, delivery } = await api<{ challenge: string; delivery: "local-log" | "email" }>({ payload: { action: "requestCode", email } });
    setChallenge(challenge);
    setCode("");
    setDelivery(delivery);
    setNotice(delivery === "local-log" ? "Test code generated in the local server log." : "Verification email requested. Check your inbox and spam folder.");
  }

  return (
    <section className={panel} id="community-account" aria-labelledby="account-heading">
      <h2 id="account-heading" className="text-lg font-bold text-slate-950">
        {viewer ? viewer.username ? "Your account" : "Set up your profile" : challenge ? "Verify your email" : "Sign in or create an account"}
      </h2>
      {viewer?.username ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-700">{viewer.name} <span className="font-semibold">@{viewer.username}</span></p>
          <button type="button" className={secondary} disabled={busy} onClick={() => void run(null, async () => {
            await api({ payload: { action: "signOut" } });
            setChallenge("");
            setCode("");
            setEmail("");
            onChange(null);
          })}>Sign out</button>
        </div>
      ) : viewer ? (
        <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={event => void run(event, async () => {
          const result = await api<{ viewer: Viewer }>({ payload: { action: "setupProfile", name, username } });
          onChange(result.viewer);
        })}>
          <label className="grid gap-1.5 text-sm font-medium">Name
            <input className={input} autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={event => setName(event.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">Community username
            <input className={input} autoComplete="username" required pattern="[A-Za-z][A-Za-z0-9_]{2,23}" maxLength={24} value={username} onChange={event => setUsername(event.target.value)} aria-describedby="username-note" />
            <span id="username-note" className="text-xs font-normal text-slate-600">3–24 characters. Start with a letter. This appears on posts and comments.</span>
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button className={primary} disabled={busy}>Save profile</button>
            <button type="button" className={secondary} disabled={busy} onClick={() => void run(null, async () => {
              await api({ payload: { action: "signOut" } });
              setChallenge("");
              setEmail("");
              onChange(null);
            })}>Sign out</button>
          </div>
        </form>
      ) : challenge ? (
        <form className="mt-4 space-y-4" onSubmit={event => void run(event, async () => {
          const result = await api<{ viewer: Viewer }>({ payload: { action: "verifyCode", email, challenge, code } });
          setChallenge("");
          setCode("");
          onChange(result.viewer);
        })}>
          <p className="break-all text-sm text-slate-600">{delivery === "local-log" ? "Enter the six-digit test code from the local server log." : `Enter the six-digit code emailed to ${email}.`} It expires in 10 minutes.</p>
          <label className="grid max-w-xs gap-1.5 text-sm font-medium">Verification code
            <input className={input} autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={event => setCode(event.target.value.replace(/[^0-9]/g, ""))} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className={primary} disabled={busy}>Verify code</button>
            <button className={secondary} type="button" disabled={busy} onClick={() => void run(null, sendCode)}>Resend code</button>
            <button className={secondary} type="button" disabled={busy} onClick={() => { setChallenge(""); setCode(""); setError(""); setNotice(""); }}>Change email</button>
          </div>
        </form>
      ) : (
        <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={event => void run(event, sendCode)}>
          <label className="grid min-w-0 grow basis-56 gap-1.5 text-sm font-medium">Email address
            <input className={input} type="email" autoComplete="email" maxLength={254} required value={email} onChange={event => setEmail(event.target.value)} />
          </label>
          <button className={primary} disabled={busy}>{busy ? "Requesting…" : "Get verification code"}</button>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-emerald-800">{notice}</p>}
    </section>
  );
}
