"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import type { Viewer } from "@/lib/community/shared";
import { api, ApiError, errorText, input, primary, secondary } from "./client";

export function AccountForm({ viewer, onChange }: { viewer: Viewer; onChange: (viewer: Viewer | null) => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(viewer.name ?? "");
  const [username, setUsername] = useState(viewer.username ?? "");
  const [roleTitle, setRoleTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [industry, setIndustry] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [seekingHelp, setSeekingHelp] = useState("");
  const [offeringHelp, setOfferingHelp] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const usernameInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (usernameError && !busy) usernameInput.current?.focus();
  }, [usernameError, busy]);

  async function run(operation: () => Promise<void>) {
    setBusy(true);
    setError("");
    setUsernameError("");
    try {
      await operation();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setStep(1);
        setUsernameError(err.message);
      } else {
        setError(errorText(err));
      }
    } finally {
      setBusy(false);
    }
  }

  function nextStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setUsernameError("");
    setStep(2);
  }

  function finishSetup(skipExtras: boolean) {
    void run(async () => {
      const payload: Record<string, unknown> = { action: "setupProfile", name, username };
      if (!skipExtras) {
        payload.roleTitle = roleTitle;
        payload.company = company;
        payload.location = location;
        payload.industry = industry;
        payload.bio = bio;
        payload.skills = skills;
        payload.seekingHelp = seekingHelp;
        payload.offeringHelp = offeringHelp;
        payload.linkedinUrl = linkedinUrl;
      }
      const result = await api<{ viewer: Viewer }>({ payload });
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
    <section id="community-account" aria-labelledby="account-heading">
      <h2 id="account-heading" className="text-xl font-bold text-slate-950">
        {step === 1 ? "Set up your member handle" : "Complete your founder profile"}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        {step === 1
          ? "Step 1 of 2 · Choose how your name and @username appear in discussions."
          : "Step 2 of 2 · Optional details help founders, investors, and operators find you. You can skip and finish anytime in Settings."}
      </p>

      {step === 1 ? (
        <form className="mt-5 grid gap-4" onSubmit={nextStep}>
          <label className="grid gap-1.5 text-sm font-medium text-slate-900">Full name
            <input className={input} autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={e => setName(e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-slate-900">Community username
            <input ref={usernameInput} className={`${input} ${usernameError ? "border-red-600" : ""}`}
              autoComplete="nickname" required pattern="[A-Za-z][A-Za-z0-9_]{2,23}" maxLength={24}
              value={username} onChange={e => { setUsername(e.target.value); setUsernameError(""); }}
              aria-invalid={Boolean(usernameError)} aria-describedby={usernameError ? "username-note username-error" : "username-note"} />
            <span id="username-note" className="text-xs font-normal text-slate-600">3–24 characters starting with a letter (letters, numbers, or underscores).</span>
            {usernameError && <span id="username-error" role="alert" className="text-sm font-normal text-red-800">{usernameError} Choose another.</span>}
          </label>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="submit" className={primary} disabled={busy}>Continue</button>
            <button type="button" className={secondary} disabled={busy} onClick={signOut}>Sign out</button>
          </div>
        </form>
      ) : (
        <form className="mt-5 grid gap-3" onSubmit={e => { e.preventDefault(); finishSetup(false); }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-semibold text-slate-700">Role / Title
              <input className={input} placeholder="e.g. Founder, CTO, Angel" maxLength={80} value={roleTitle} onChange={e => setRoleTitle(e.target.value)} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">Company / Venture
              <input className={input} placeholder="Optional" maxLength={80} value={company} onChange={e => setCompany(e.target.value)} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">Location
              <input className={input} placeholder="e.g. Bengaluru, Mumbai" maxLength={80} value={location} onChange={e => setLocation(e.target.value)} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">Industry
              <input className={input} placeholder="e.g. FinTech, Manufacturing" maxLength={80} value={industry} onChange={e => setIndustry(e.target.value)} />
            </label>
          </div>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">Short bio
            <textarea className={input} rows={2} maxLength={800} placeholder="What are you building or looking for?" value={bio} onChange={e => setBio(e.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">Skills (comma-separated)
            <input className={input} placeholder="e.g. GTM, Full-stack, Supply Chain" value={skills} onChange={e => setSkills(e.target.value)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-semibold text-slate-700">Need help with
              <input className={input} placeholder="e.g. Technical Co-Founder, Seed" value={seekingHelp} onChange={e => setSeekingHelp(e.target.value)} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">Can help others with
              <input className={input} placeholder="e.g. B2B Sales, Ops SOPs" value={offeringHelp} onChange={e => setOfferingHelp(e.target.value)} />
            </label>
          </div>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">LinkedIn or Website URL
            <input className={input} placeholder="https://linkedin.com/in/..." maxLength={240} value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} />
          </label>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button type="submit" className={primary} disabled={busy}>
              {busy ? <InfinityLoader size="xs" showLabel label="Saving…" /> : "Save & enter community"}
            </button>
            <button type="button" className={secondary} disabled={busy} onClick={() => finishSetup(true)}>Skip for now</button>
            <button type="button" className="ml-auto text-xs font-semibold text-slate-600 hover:underline" disabled={busy} onClick={() => setStep(1)}>Back</button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
    </section>
  );
}
