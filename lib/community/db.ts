import { Prisma } from "@prisma/client";
import { getDb } from "../db";
import { CommunityError, digest } from "./security";

export function database() {
  const client = getDb();
  if (!client) throw new CommunityError(503, "Community setup is incomplete.");
  return client;
}

export function prismaError(error: unknown, code: string) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

const TRANSIENT_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024", "P2034"]);

export function isTransientDbError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError) return TRANSIENT_CODES.has(error.code);
  return false;
}

function pause(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function withDbRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (!isTransientDbError(error) || attempt >= maxRetries) throw error;
      await database().$connect().catch(() => {});
      await pause(120 * (attempt + 1));
    }
  }
}

export async function transaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  options: { serializable?: boolean } = {},
) {
  const isolationLevel = options.serializable ? "Serializable" : "ReadCommitted";
  for (let attempt = 0; ; attempt++) {
    try {
      return await database().$transaction(fn, { isolationLevel });
    } catch (error) {
      if (!isTransientDbError(error) || attempt >= 3) throw error;
      await pause(60 * (attempt + 1));
    }
  }
}

export const minute = 60_000;
export const hour = 60 * minute;
export const day = 24 * hour;

export async function increment(tx: Prisma.TransactionClient, scope: string, identity: string, window: number) {
  const period = Math.floor(Date.now() / window);
  const key = digest("rate", `${scope}:${identity}:${period}`);
  const row = await tx.communityRate.upsert({
    where: { key },
    create: { key, count: 1, expiresAt: new Date((period + 1) * window) },
    update: { count: { increment: 1 } },
    select: { count: true },
  });
  return row.count;
}

export async function limit(tx: Prisma.TransactionClient, scope: string, identity: string, ceiling: number, window: number) {
  if (await increment(tx, scope, identity, window) > ceiling) {
    throw new CommunityError(429, "Too many requests. Wait a while and try again.");
  }
}

let lastAuthCleanupAt = 0;

export async function cleanupExpiredAuthRows(force = false) {
  const now = Date.now();
  if (!force && now - lastAuthCleanupAt < 15 * minute) return;
  lastAuthCleanupAt = now;
  const db = database();
  const cutoff = new Date(now);
  await Promise.allSettled([
    db.communitySession.deleteMany({ where: { expiresAt: { lt: cutoff } } }),
    db.communityOtp.deleteMany({ where: { expiresAt: { lt: cutoff } } }),
    db.communityRate.deleteMany({ where: { expiresAt: { lt: cutoff } } }),
  ]);
}
