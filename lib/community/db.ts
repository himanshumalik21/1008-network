import { Prisma, PrismaClient } from "@prisma/client";
import { CommunityError, digest } from "./security";

const runtime = globalThis as typeof globalThis & { communityDb?: PrismaClient };

export function database() {
  if (!process.env.DATABASE_URL) throw new CommunityError(503, "Community setup is incomplete.");
  return runtime.communityDb ??= new PrismaClient();
}

export function prismaError(error: unknown, code: string) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

export async function transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await database().$transaction(fn, { isolationLevel: "Serializable" });
    } catch (error) {
      if (!prismaError(error, "P2034") || attempt === 3) throw error;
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
