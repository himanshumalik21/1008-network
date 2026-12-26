"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Download, Lock, Mail, Settings as SettingsIcon, ShieldAlert, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { profileCompletionPercent, type SessionItem, type Viewer } from "@/lib/community/shared";
import { CommunityShell } from "./CommunityShell";
import { api, errorText } from "./client";
import styles from "./CommunityFeed.module.css";

type Tab = "profile" | "security" | "privacy" | "danger";

export function SettingsView({ initialViewer }: { initialViewer: Viewer | null }) {
  const router = useRouter();
  const [viewer, setViewer] = useState<Viewer | null>(initialViewer);
  const [tab, setTab] = useState<Tab>("profile");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Profile form state
  const [name, setName] = useState(initialViewer?.name ?? "");
  const [headline, setHeadline] = useState(initialViewer?.headline ?? "");
  const [bio, setBio] = useState(initialViewer?.bio ?? "");
  const [roleTitle, setRoleTitle] = useState(initialViewer?.roleTitle ?? "");
  const [company, setCompany] = useState(initialViewer?.company ?? "");
  const [location, setLocation] = useState(initialViewer?.location ?? "");
  const [industry, setIndustry] = useState(initialViewer?.industry ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initialViewer?.websiteUrl ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(initialViewer?.linkedinUrl ?? "");
  const [skills, setSkills] = useState((initialViewer?.skills ?? []).join(", "));
  const [seekingHelp, setSeekingHelp] = useState((initialViewer?.seekingHelp ?? []).join(", "));
  const [offeringHelp, setOfferingHelp] = useState((initialViewer?.offeringHelp ?? []).join(", "));

  // Security & email change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailChallenge, setEmailChallenge] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [sessions, setSessions] = useState<SessionItem[]>([]);

  // Privacy & notifications
  const [profileVisibility, setProfileVisibility] = useState<"PUBLIC" | "MEMBERS_ONLY">(initialViewer?.profileVisibility ?? "PUBLIC");
  const [notifyReplies, setNotifyReplies] = useState(initialViewer?.notifyReplies ?? true);
  const [notifyMentions, setNotifyMentions] = useState(initialViewer?.notifyMentions ?? true);
  const [notifyModeration, setNotifyModeration] = useState(initialViewer?.notifyModeration ?? true);
  const [notifyDigest, setNotifyDigest] = useState(initialViewer?.notifyDigest ?? false);

  // Deactivate / delete
  const [dangerPassword, setDangerPassword] = useState("");

  useEffect(() => {
    if (tab === "security" && viewer?.username) {
      api<{ items: SessionItem[] }>({ query: { view: "sessions" } })
        .then(res => setSessions(res.items))
        .catch(() => {});
    }
  }, [tab, viewer?.username]);

  function clearFeedback() {
    setError("");
    setNotice("");
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    clearFeedback();
    try {
      const res = await api<{ viewer: Viewer }>({
        payload: {
          action: "updateProfile",
          name,
          headline,
          bio,
          roleTitle,
          company,
          location,
          industry,
          websiteUrl,
          linkedinUrl,
          skills,
          seekingHelp,
          offeringHelp,
          profileVisibility,
        },
      });
      setViewer(res.viewer);
      setNotice("Profile updated.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePassword(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    clearFeedback();
    try {
      await api({ payload: { action: "changePassword", currentPassword, newPassword } });
      setCurrentPassword("");
      setNewPassword("");
      setNotice("Password updated and other active sessions signed out.");
      const res = await api<{ items: SessionItem[] }>({ query: { view: "sessions" } });
      setSessions(res.items);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function startEmailChange(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    clearFeedback();
    try {
      if (!emailChallenge) {
        const res = await api<{ challenge: string }>({ payload: { action: "requestEmailChange", newEmail, currentPassword: emailPassword } });
        setEmailChallenge(res.challenge);
        setNotice("Verification code sent to your new email address.");
      } else {
        await api({ payload: { action: "confirmEmailChange", challenge: emailChallenge, newEmail, code: emailCode } });
        setEmailChallenge("");
        setEmailCode("");
        setEmailPassword("");
        setNewEmail("");
        setNotice("Email address updated.");
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function savePreferences(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    clearFeedback();
    try {
      const res = await api<{ viewer: Viewer }>({
        payload: {
          action: "updatePreferences",
          profileVisibility,
          notifyReplies,
          notifyMentions,
          notifyModeration,
          notifyDigest,
        },
      });
      setViewer(res.viewer);
      setNotice("Privacy and notification preferences saved.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function exportData() {
    setBusy(true);
    clearFeedback();
    try {
      const data = await api<Record<string, unknown>>({ query: { view: "export" } });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `1008-community-export-${viewer?.username ?? "account"}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice("Data export downloaded.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleAccountLifecycle(action: "deactivateAccount" | "deleteAccount") {
    const confirmMsg = action === "deleteAccount"
      ? "Permanently delete your account, profile, posts, and comments? This cannot be undone."
      : "Deactivate your account? You can reactivate anytime by signing back in.";
    if (!window.confirm(confirmMsg)) return;
    setBusy(true);
    clearFeedback();
    try {
      await api({ payload: { action, currentPassword: dangerPassword } });
      router.push("/community");
      router.refresh();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const completion = viewer ? profileCompletionPercent({
    name,
    username: viewer.username,
    headline,
    bio,
    location,
    industry,
    roleTitle,
    skills: skills.split(",").map(s => s.trim()).filter(Boolean),
    seekingHelp: seekingHelp.split(",").map(s => s.trim()).filter(Boolean),
    offeringHelp: offeringHelp.split(",").map(s => s.trim()).filter(Boolean),
  }) : 0;

  return (
    <CommunityShell initialViewer={viewer} onViewerChange={v => { setViewer(v); router.refresh(); }}>
      {({ viewer: activeViewer, openAuth }) => (
        <>
          <header className={styles.section}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                  <SettingsIcon size={22} aria-hidden="true" className={styles.accent} /> Account & Privacy Settings
                </h1>
                <p className={`mt-1 text-sm ${styles.muted}`}>Manage your founder profile, password, email, active sessions, and privacy controls.</p>
              </div>
              {activeViewer?.username && <span className={styles.badge}>Profile {completion}% complete</span>}
            </div>

            {activeViewer?.username && (
              <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Settings sections">
                {([
                  ["profile", "Profile", User],
                  ["security", "Security & Sessions", Lock],
                  ["privacy", "Privacy & Notifications", Mail],
                  ["danger", "Deactivate / Delete", ShieldAlert],
                ] as const).map(([id, label, Icon]) => (
                  <button key={id} type="button" role="tab" aria-selected={tab === id}
                    className={styles.filter} onClick={() => { setTab(id); clearFeedback(); }}>
                    <Icon size={14} aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>
            )}
          </header>

          <section className={styles.section}>
            {!activeViewer?.username ? (
              <div className="py-6 text-center">
                <p className={`text-sm ${styles.muted}`}>Sign in to manage your profile and account settings.</p>
                <button type="button" className={`${styles.button} mt-3`} onClick={() => openAuth("signin")}>Sign in</button>
              </div>
            ) : (
              <div className="max-w-2xl space-y-6">
                {notice && <p role="status" className={`text-sm ${styles.success}`}>{notice}</p>}
                {error && <p role="alert" className={`text-sm ${styles.error}`}>{error}</p>}

                {tab === "profile" && (
                  <form className="grid gap-4" onSubmit={saveProfile}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="grid gap-1 text-xs font-semibold">Full name *
                        <input className={styles.field} required minLength={2} maxLength={80} value={name} onChange={e => setName(e.target.value)} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold">Username (read-only)
                        <input className={styles.field} disabled value={`@${activeViewer.username}`} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold sm:col-span-2">One-line headline
                        <input className={styles.field} maxLength={120} placeholder="Building B2B supply-chain tooling in Pune" value={headline} onChange={e => setHeadline(e.target.value)} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold">Professional role
                        <input className={styles.field} maxLength={80} placeholder="Founder, CTO, Operator, Angel" value={roleTitle} onChange={e => setRoleTitle(e.target.value)} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold">Company / Venture
                        <input className={styles.field} maxLength={80} value={company} onChange={e => setCompany(e.target.value)} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold">City / Location
                        <input className={styles.field} maxLength={80} value={location} onChange={e => setLocation(e.target.value)} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold">Industry
                        <input className={styles.field} maxLength={80} value={industry} onChange={e => setIndustry(e.target.value)} />
                      </label>
                    </div>
                    <label className="grid gap-1 text-xs font-semibold">Biography
                      <textarea className={styles.field} rows={3} maxLength={800} value={bio} onChange={e => setBio(e.target.value)} />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold">Skills (comma-separated, up to 10)
                      <input className={styles.field} value={skills} onChange={e => setSkills(e.target.value)} />
                    </label>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="grid gap-1 text-xs font-semibold">Need help with (comma-separated)
                        <input className={styles.field} value={seekingHelp} onChange={e => setSeekingHelp(e.target.value)} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold">Can help others with (comma-separated)
                        <input className={styles.field} value={offeringHelp} onChange={e => setOfferingHelp(e.target.value)} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold">Website URL
                        <input className={styles.field} placeholder="https://..." maxLength={240} value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold">LinkedIn URL
                        <input className={styles.field} placeholder="https://linkedin.com/in/..." maxLength={240} value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} />
                      </label>
                    </div>
                    <button type="submit" className={`${styles.button} justify-self-start`} disabled={busy}>
                      {busy ? <InfinityLoader size="xs" showLabel label="Saving…" /> : "Save profile"}
                    </button>
                  </form>
                )}

                {tab === "security" && (
                  <div className="space-y-8">
                    <form className="grid gap-3 rounded-2xl border p-4" onSubmit={handleChangePassword}>
                      <h2 className="text-base font-bold">Change password</h2>
                      <label className="grid gap-1 text-xs font-semibold">Current password
                        <input type="password" className={styles.field} required value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
                      </label>
                      <label className="grid gap-1 text-xs font-semibold">New password (8+ characters, with at least 1 special character)
                        <input type="password" className={styles.field} required minLength={8} maxLength={256} value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                      </label>
                      <button type="submit" className={`${styles.button} justify-self-start`} disabled={busy}>Update password</button>
                    </form>

                    <form className="grid gap-3 rounded-2xl border p-4" onSubmit={startEmailChange}>
                      <h2 className="text-base font-bold">Change email address</h2>
                      <label className="grid gap-1 text-xs font-semibold">New email address
                        <input type="email" className={styles.field} required readOnly={Boolean(emailChallenge)} value={newEmail} onChange={e => setNewEmail(e.target.value)} />
                      </label>
                      {!emailChallenge ? (
                        <label className="grid gap-1 text-xs font-semibold">Current password
                          <input type="password" className={styles.field} required value={emailPassword} onChange={e => setEmailPassword(e.target.value)} />
                        </label>
                      ) : (
                        <label className="grid gap-1 text-xs font-semibold">6-digit code sent to new email
                          <input className={styles.field} required pattern="[0-9]{6}" maxLength={6} value={emailCode} onChange={e => setEmailCode(e.target.value)} />
                        </label>
                      )}
                      <button type="submit" className={`${styles.button} justify-self-start`} disabled={busy}>
                        {emailChallenge ? "Confirm new email" : "Send verification code"}
                      </button>
                    </form>

                    <div className="space-y-3 rounded-2xl border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold">Active sessions ({sessions.length})</h2>
                        <button type="button" className={styles.buttonSecondary} disabled={busy || sessions.length <= 1}
                          onClick={async () => {
                            setBusy(true);
                            await api({ payload: { action: "revokeOtherSessions" } });
                            const res = await api<{ items: SessionItem[] }>({ query: { view: "sessions" } });
                            setSessions(res.items);
                            setNotice("Signed out all other sessions.");
                            setBusy(false);
                          }}>
                          Sign out other sessions
                        </button>
                      </div>
                      <ul className="space-y-2 text-xs">
                        {sessions.map(s => (
                          <li key={s.id} className={`flex items-center justify-between rounded-lg border p-2.5 ${styles.line}`}>
                            <span>{s.current ? "Current session" : "Signed-in device"} · Last active {new Date(s.lastSeenAt).toLocaleString("en-IN")}</span>
                            <span className={styles.muted}>Expires {new Date(s.expiresAt).toLocaleDateString("en-IN")}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {tab === "privacy" && (
                  <div className="space-y-6">
                    <form className="grid gap-4 rounded-2xl border p-4" onSubmit={savePreferences}>
                      <h2 className="text-base font-bold">Profile visibility & notifications</h2>
                      <div className="grid gap-1.5 text-xs font-semibold">
                        <span>Who can view your full profile details?</span>
                        <CustomSelect
                          ariaLabel="Profile visibility"
                          value={profileVisibility}
                          variant="field"
                          options={[
                            { value: "PUBLIC", label: "Public (visible in member directory & search)" },
                            { value: "MEMBERS_ONLY", label: "Members only (hidden from logged-out visitors)" },
                          ]}
                          onChange={val => setProfileVisibility(val === "MEMBERS_ONLY" ? "MEMBERS_ONLY" : "PUBLIC")}
                        />
                      </div>
                      <label className="flex items-center gap-2.5 text-sm">
                        <input type="checkbox" checked={notifyReplies} onChange={e => setNotifyReplies(e.target.checked)} />
                        Notify me when someone comments on my posts or replies to me
                      </label>
                      <label className="flex items-center gap-2.5 text-sm">
                        <input type="checkbox" checked={notifyMentions} onChange={e => setNotifyMentions(e.target.checked)} />
                        Notify me when someone @mentions my username
                      </label>
                      <label className="flex items-center gap-2.5 text-sm">
                        <input type="checkbox" checked={notifyModeration} onChange={e => setNotifyModeration(e.target.checked)} />
                        Send moderation and account safety updates
                      </label>
                      <label className="flex items-center gap-2.5 text-sm">
                        <input type="checkbox" checked={notifyDigest} onChange={e => setNotifyDigest(e.target.checked)} />
                        Receive weekly community highlights digest
                      </label>
                      <button type="submit" className={`${styles.button} justify-self-start`} disabled={busy}>Save preferences</button>
                    </form>

                    <div className="rounded-2xl border p-4">
                      <h2 className="text-base font-bold">Export your personal data</h2>
                      <p className={`mt-1 text-sm ${styles.muted}`}>Download a JSON archive of your profile and active posts, comments, and bookmarks from the past 45 days (older posts are permanently purged).</p>
                      <button type="button" className={`${styles.buttonSecondary} mt-3`} disabled={busy} onClick={() => void exportData()}>
                        <Download size={15} aria-hidden="true" /> Export my data (JSON)
                      </button>
                    </div>
                  </div>
                )}

                {tab === "danger" && (
                  <div className="space-y-4 rounded-2xl border border-red-300 p-4">
                    <h2 className="text-base font-bold text-red-700">Deactivate or permanently delete account</h2>
                    <p className={`text-sm ${styles.muted}`}>
                      Deactivating hides your profile and signs you out until you log back in. Deleting permanently removes your account, posts, and comments.
                    </p>
                    <label className="grid gap-1 text-xs font-semibold">Confirm current password
                      <input type="password" className={styles.field} required value={dangerPassword} onChange={e => setDangerPassword(e.target.value)} />
                    </label>
                    <div className="flex flex-wrap gap-3">
                      <button type="button" className={styles.buttonSecondary} disabled={busy || !dangerPassword}
                        onClick={() => void handleAccountLifecycle("deactivateAccount")}>
                        Deactivate account
                      </button>
                      <button type="button" className="inline-flex min-h-11 items-center rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                        disabled={busy || !dangerPassword} onClick={() => void handleAccountLifecycle("deleteAccount")}>
                        Delete account permanently
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </CommunityShell>
  );
}
