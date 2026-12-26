import { PrismaClient } from "@prisma/client";

const runtime = globalThis as typeof globalThis & { prismaDb?: PrismaClient };

function normalizedDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (!url.searchParams.has("connection_limit")) url.searchParams.set("connection_limit", "5");
    if (!url.searchParams.has("pool_timeout")) url.searchParams.set("pool_timeout", "15");
    if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "10");
    return url.toString();
  } catch {
    return raw;
  }
}

export function getDb(): PrismaClient | null {
  const url = normalizedDatabaseUrl();
  if (!url) return null;
  return (runtime.prismaDb ??= new PrismaClient({
    datasources: { db: { url } },
  }));
}
