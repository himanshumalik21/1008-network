export type RememberedProfile = {
  name: string | null;
  username: string;
  email?: string;
  headline?: string | null;
};

const STORAGE_KEY = "1008-remembered-profile";

export function readRememberedProfile(): RememberedProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RememberedProfile> | null;
    if (!parsed || typeof parsed !== "object") return null;
    const username = typeof parsed.username === "string" ? parsed.username.trim() : "";
    const name = typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : null;
    if (!username && !name) return null;
    return {
      username,
      name,
      email: typeof parsed.email === "string" && parsed.email.trim() ? parsed.email.trim() : undefined,
      headline: typeof parsed.headline === "string" && parsed.headline.trim() ? parsed.headline.trim() : null,
    };
  } catch {
    return null;
  }
}

export function saveRememberedProfile(next: {
  name?: string | null;
  username?: string | null;
  email?: string | null;
  headline?: string | null;
}) {
  if (typeof window === "undefined") return;
  try {
    const existing = readRememberedProfile();
    const username = next.username?.trim() ?? existing?.username ?? "";
    const name = next.name?.trim() || existing?.name || null;
    if (!username && !name) return;

    const sameAccount = !existing?.username || !username || existing.username === username;
    const email = next.email?.trim() || (sameAccount ? existing?.email : undefined);
    const headline = next.headline !== undefined
      ? (next.headline?.trim() || null)
      : (sameAccount ? existing?.headline ?? null : null);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ name, username, ...(email ? { email } : {}), ...(headline ? { headline } : {}) })
    );
  } catch {
    // Storage access is optional
  }
}

export function clearRememberedProfile() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage access is optional
  }
}
