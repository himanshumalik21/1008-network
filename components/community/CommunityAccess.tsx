"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import type { Viewer } from "@/lib/community/shared";
import { api, errorText, input, primary } from "./client";

type Mode = "signin" | "signup" | "reset";
const titles: Record<Mode, string> = { signin: "Sign in", signup: "Create your account", reset: "Reset your password" };
const accessButton = `${primary} w-full min-h-12 bg-[#4338CA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700`;
const textButton = "inline-flex min-h-11 items-center font-semibold text-indigo-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:opacity-50";

export function AccessLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate grid min-h-[100svh] place-items-center overflow-hidden bg-[#eff1fb] px-4 pb-12 pt-28 text-[#0A2540] sm:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_85%,#c8f4eb,transparent_42%),radial-gradient(ellipse_at_92%_12%,#ddd7ff,transparent_45%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-35 [background-image:radial-gradient(#8583b8_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(120deg,#000,transparent_60%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-36 top-24 -z-10 h-80 w-[32rem] -rotate-[30deg] rounded-[6rem] border border-indigo-300/70 sm:h-[27rem] sm:w-[42rem]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-44 top-32 -z-10 h-80 w-[32rem] -rotate-[30deg] rounded-[6rem] border border-indigo-300/60 sm:h-[27rem] sm:w-[42rem]" />
      <div className="w-full max-w-[440px]">
        <div className="rounded-[28px] border border-white bg-white p-6 shadow-[0_24px_80px_-32px_rgba(29,24,86,0.35)] ring-1 ring-indigo-950/5 sm:p-9">
          <div className="mb-7 flex justify-center"><Logo asLink={false} animated={false} size="xl" /></div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function CommunityAccess({ initialReset, onSignIn }: { initialReset: boolean; onSignIn: (viewer: Viewer) => void }) {
  const [mode, setMode] = useState<Mode>(initialReset ? "reset" : "signin");
  const [email, setEmail] = useState("");
  const [challenge, setChallenge] = useState("");
  const [delivery, setDelivery] = useState<"local-log" | "email">("email");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function changeMode(next: Mode) {
    setMode(next);
    setChallenge("");
    setCode("");
    setPassword("");
    setShowPassword(false);
    setError("");
    setNotice("");
  }

  async function run(operation: () => Promise<void>) {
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
    const result = await api<{ challenge: string; delivery: "local-log" | "email" }>({
      payload: { action: "requestPasswordCode", email, purpose: mode },
    });
    setChallenge(result.challenge);
    setDelivery(result.delivery);
    setCode("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      if (mode === "signin") {
        const result = await api<{ viewer: Viewer }>({ payload: { action: "signInWithPassword", email, password } });
        onSignIn(result.viewer);
        return;
      }
      if (!challenge) return sendCode();
      const { viewer } = await api<{ viewer: Viewer | null }>({
        payload: { action: "completePassword", purpose: mode, email, challenge, code, password },
      });
      if (viewer) onSignIn(viewer);
      else {
        changeMode("signin");
        setNotice("Password updated. Sign in with your new password.");
      }
    });
  }

  return (
    <AccessLayout>
      <h1 className="text-center text-3xl font-bold tracking-tight text-[#0A2540]">{titles[mode]}</h1>
      <p className="mt-2 text-center text-sm leading-relaxed text-slate-600">
        {mode === "signin" ? "Access the private 1008 Network community." :
          mode === "signup" ? "Verify your email to join the community." :
          "Use an email code to set a new password."}
      </p>

      <form className="mt-7 grid gap-4" onSubmit={submit}>
        <label htmlFor="community-email" className="grid gap-1.5 text-sm font-semibold">Email address
          <input id="community-email" className={`${input} min-h-12`} name="email" type="email" autoComplete={mode === "signin" ? "username" : "email"}
            maxLength={254} required readOnly={Boolean(challenge)} disabled={busy}
            value={email} onChange={event => setEmail(event.target.value)} />
        </label>

        {challenge && <>
          <p role="status" className="rounded-xl bg-indigo-50 px-3 py-2.5 text-sm leading-relaxed text-indigo-950">
            {delivery === "local-log" ? "Check the local server log for your test message." :
              mode === "signup" ? "Check your inbox and spam folder for a verification code or instructions for your existing account." :
                "If this address can continue, a six-digit code will arrive by email. Check your spam folder."}
            {" Verification codes expire in 10 minutes."}
          </p>
          <label htmlFor="community-code" className="grid gap-1.5 text-sm font-semibold">Verification code
            <input id="community-code" className={`${input} min-h-12`} name="code" autoComplete="one-time-code" inputMode="numeric"
              pattern="[0-9]{6}" maxLength={6} required disabled={busy} value={code}
              onChange={event => setCode(event.target.value.replace(/[^0-9]/g, ""))} />
          </label>
        </>}

        {(mode === "signin" || challenge) && <div>
          <label htmlFor="community-password" className="mb-1.5 block text-sm font-semibold">
            {mode === "signin" ? "Password" : "New password"}
          </label>
          <div className="relative">
            <input id="community-password" className={`${input} min-h-12 pr-14`} name="password"
              type={showPassword ? "text" : "password"} autoComplete={mode === "signin" ? "current-password" : "new-password"}
              maxLength={512} required disabled={busy} aria-describedby={challenge ? "password-note" : undefined}
              value={password} onChange={event => setPassword(event.target.value)} />
            <button type="button" className="absolute inset-y-0 right-1 grid min-w-11 place-items-center rounded-lg text-slate-600 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
              aria-label={showPassword ? "Hide password" : "Show password"} disabled={busy} onClick={() => setShowPassword(value => !value)}>
              {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
            </button>
          </div>
          {challenge && <p id="password-note" className="mt-2 text-xs leading-relaxed text-slate-600">Use at least 15 characters. A unique passphrase works well.</p>}
          {mode === "signin" && <button type="button" className={`${textButton} text-sm`} disabled={busy} onClick={() => changeMode("reset")}>Reset password</button>}
        </div>}

        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-900">{error}</p>}
        {notice && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">{notice}</p>}
        <button className={accessButton} disabled={busy}>
          {busy ? "Working…" : mode === "signin" ? "Sign in" : !challenge ? "Email me a code" :
            mode === "signup" ? "Verify and create account" : "Save new password"}
        </button>
      </form>

      {challenge && <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm">
        <button type="button" className={textButton} disabled={busy} onClick={() => void run(sendCode)}>Resend code</button>
        <button type="button" className={textButton} disabled={busy} onClick={() => changeMode(mode)}>Change email</button>
      </div>}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-1.5 border-t border-slate-200 pt-3 text-sm text-slate-600">
        {mode === "signin" ? <>New to the community?
          <button type="button" className={textButton} disabled={busy} onClick={() => changeMode("signup")}>Sign up</button>
        </> : <>
          <button type="button" className={textButton} disabled={busy} onClick={() => changeMode("signin")}>Back to sign in</button>
          {mode === "signup" && <button type="button" className={`${textButton} ml-3`} disabled={busy} onClick={() => changeMode("reset")}>Reset password</button>}
        </>}
      </div>
    </AccessLayout>
  );
}
