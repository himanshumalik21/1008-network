import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { CommunityError, digest } from "./security";

const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummy = "s1:" + "00".repeat(16) + ":" + "00".repeat(32);
const weak = /^(?:password|passw0rd|qwerty|123456|12345678|letmein|changeme|admin|welcome|iloveyou|1008network)[\d!@#$._ -]*$/i;
let activeHashes = 0;

export function passwordInput(value: unknown, newPassword = false, email = "") {
  const message = newPassword
    ? "Use 8–256 characters with letters or numbers and at least one special character."
    : "Email or password is incorrect.";
  if (typeof value !== "string" || value.length > 512) throw new CommunityError(newPassword ? 400 : 401, message);
  const normalized = value.normalize("NFC");
  const length = [...normalized].length;
  if (!length || length > 256 || (newPassword && length < 8)) {
    throw new CommunityError(newPassword ? 400 : 401, message);
  }
  const trimmed = normalized.trim();
  if (newPassword) {
    const hasAlphanumeric = /[\p{L}\p{N}]/u.test(normalized);
    const hasSpecial = /[^\p{L}\p{N}\s]/u.test(normalized);
    if (!trimmed || !hasAlphanumeric || !hasSpecial || weak.test(trimmed) || /^(.)\1+$/su.test(trimmed) ||
        (email && trimmed.toLowerCase() === email)) {
      throw new CommunityError(400, message);
    }
  }
  return normalized;
}

async function derive(password: string, salt: Buffer) {
  if (activeHashes >= 4) throw new CommunityError(429, "Sign-in is busy. Try again shortly.");
  activeHashes++;
  try {
    const keyed = digest("password-input-v1", password);
    return await new Promise<Buffer>((resolve, reject) => {
      scrypt(keyed, salt, 32, options, (error, key) => error ? reject(error) : resolve(key));
    });
  } finally {
    activeHashes--;
  }
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `s1:${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined) {
  const valid = Boolean(stored && /^s1:[a-f0-9]{32}:[a-f0-9]{64}$/.test(stored));
  const [, salt, expected] = (valid ? stored! : dummy).split(":");
  const actual = await derive(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(actual, Buffer.from(expected, "hex")) && valid;
}
