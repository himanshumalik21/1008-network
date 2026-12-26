import {
  createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual,
} from "node:crypto";
import { isIP } from "node:net";

export class CommunityError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let keys: { encryption: Buffer; index: Buffer } | undefined;

export function hasSecretKey() {
  return /^[a-f0-9]{64}$/i.test(process.env.COMMUNITY_SECRET ?? "");
}

function secretKeys() {
  if (keys) return keys;
  const secret = process.env.COMMUNITY_SECRET ?? "";
  if (!/^[a-f0-9]{64}$/i.test(secret)) throw new CommunityError(503, "Community setup is incomplete.");
  const derive = (purpose: string) => Buffer.from(hkdfSync(
    "sha256", Buffer.from(secret, "hex"), "1008-community-v1", purpose, 32,
  ));
  return keys = { encryption: derive("encryption"), index: derive("index") };
}

export function digest(purpose: string, value: string) {
  return createHmac("sha256", secretKeys().index).update(purpose + "\0" + value).digest("hex");
}

export function matchesDigest(actual: string, expected: string) {
  return timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expected, "hex"));
}

export function seal(value: string, context: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKeys().encryption, nonce);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([nonce, cipher.update(value, "utf8"), cipher.final(), cipher.getAuthTag()]);
  return "v1." + data.toString("base64url");
}

export function unseal(value: string, context: string) {
  if (!value.startsWith("v1.")) throw new Error("Unknown community ciphertext version");
  const data = Buffer.from(value.slice(3), "base64url");
  if (data.length < 28) throw new Error("Invalid community ciphertext");
  const decipher = createDecipheriv("aes-256-gcm", secretKeys().encryption, data.subarray(0, 12));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]).toString("utf8");
}

export function cleanEmail(value: unknown) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)) {
    throw new CommunityError(400, "Enter a valid email address.");
  }
  return email;
}

export function textField(value: unknown, min: number, max: number, label: string, multiline = false) {
  const cleaned = typeof value === "string" ? value.normalize("NFKC").replace(/\r\n?/g, "\n").trim() : "";
  const invalid = /[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(cleaned);
  if (invalid || (!multiline && /[\n\t]/.test(cleaned)) || cleaned.length < min || cleaned.length > max) {
    throw new CommunityError(400, `${label} must be ${min}–${max} characters.`);
  }
  return cleaned;
}

export function optionalTextField(value: unknown, max: number, label: string, multiline = false): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new CommunityError(400, `Invalid ${label.toLowerCase()}.`);
  const cleaned = value.normalize("NFKC").replace(/\r\n?/g, "\n").trim();
  if (!cleaned) return null;
  const invalid = /[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(cleaned);
  if (invalid || (!multiline && /[\n\t]/.test(cleaned)) || cleaned.length > max) {
    throw new CommunityError(400, `${label} must be at most ${max} characters.`);
  }
  return cleaned;
}

export function cleanOptionalUrl(value: unknown, label: string): string | null {
  const raw = optionalTextField(value, 240, label);
  if (!raw) return null;
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new CommunityError(400, `Enter a valid ${label} URL.`);
  }
  if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || !parsed.hostname.includes(".")) {
    throw new CommunityError(400, `Enter a valid ${label} URL.`);
  }
  return parsed.toString();
}

export function parseTagList(value: unknown, maxCount = 8, maxLen = 36, label = "Items"): string[] {
  if (value === undefined || value === null) return [];
  const rawItems = Array.isArray(value)
    ? value.map(v => (typeof v === "string" ? v : ""))
    : typeof value === "string"
      ? value.split(/[\n,]+/)
      : null;
  if (!rawItems) throw new CommunityError(400, `Invalid ${label.toLowerCase()}.`);
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of rawItems) {
    const val = item.normalize("NFKC").trim().replace(/\s+/g, " ");
    if (!val) continue;
    if (/[\x00-\x1f\x7f]/.test(val) || val.length > maxLen) {
      throw new CommunityError(400, `Each item in ${label} must be at most ${maxLen} characters.`);
    }
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(val);
    }
    if (cleaned.length > maxCount) {
      throw new CommunityError(400, `Select up to ${maxCount} items for ${label}.`);
    }
  }
  return cleaned;
}

export function idField(value: unknown) {
  if (typeof value !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) {
    throw new CommunityError(400, "Invalid request identifier.");
  }
  return value;
}

export function allowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const raw = process.env.COMMUNITY_ORIGIN ?? "";
  for (const entry of raw.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview" && !trimmed.startsWith("https://")) {
      throw new CommunityError(503, "Community setup is incomplete.");
    }
    origins.add(trimmed);
  }
  if (process.env.VERCEL_ENV === "preview") {
    for (const host of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) {
      const cleanHost = host?.trim();
      if (cleanHost) origins.add(`https://${cleanHost}`);
    }
  }
  if (origins.size === 0) throw new CommunityError(503, "Community setup is incomplete.");
  return origins;
}

export function checkOrigin(origin: string | null) {
  const allowed = allowedOrigins();
  if (!origin || !allowed.has(origin)) {
    throw new CommunityError(403, "Open the community from its own website and try again.");
  }
}

export function requestAddress(headers: Headers) {
  if (process.env.VERCEL !== "1") return "shared";
  const forwarded = headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded && isIP(forwarded)) return forwarded;
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) return realIp;
  return "shared";
}

export function localOtpEnabled() {
  return process.env.NODE_ENV === "development" && process.env.COMMUNITY_LOCAL_OTP === "1" &&
    /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(process.env.COMMUNITY_ORIGIN ?? "");
}

export function contentFingerprint(text: string) {
  return digest("content", text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim());
}

export function extractMentions(text: string): string[] {
  const matches = text.match(/(?:^|\s)@([a-z][a-z0-9_]{2,23})\b/gi) ?? [];
  return [...new Set(matches.map(m => m.trim().slice(1).toLowerCase()))].slice(0, 5);
}

export function moderationCheck(text: string): { reason: string; strike: boolean } | null {
  const normalized = text.toLowerCase().replace(/[\u200b-\u200f\ufeff]/g, "");
  if (!/[\p{L}\p{N}]/u.test(normalized)) {
    return { reason: "Use words to describe what you want to discuss.", strike: false };
  }
  if (/\b(?:https?:\/\/)?(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|is\.gd|cutt\.ly)\/\S+/i.test(normalized)) {
    return { reason: "Shortened links (such as bit.ly or tinyurl) are not permitted. Use the full direct URL instead.", strike: false };
  }
  if (/(.)\1{14,}/u.test(normalized)) {
    return { reason: "This text looks like repetitive spam. Revise it before posting.", strike: true };
  }
  if (/\b(?:guaranteed returns?|double your money|send (?:me|us) your (?:password|otp)|pay (?:a |the )?registration fee to apply|casino bonus|telegram signal group|crypto airdrop)\b/i.test(normalized)) {
    return { reason: "This content violates community safety guidelines.", strike: true };
  }
  return null;
}

export function moderationReason(text: string) {
  return moderationCheck(text)?.reason ?? null;
}
