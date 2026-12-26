import { PrismaClient } from "@prisma/client";

const runtime = globalThis as typeof globalThis & { prismaDb?: PrismaClient };

export function getDb(): PrismaClient | null {
  if (!process.env.DATABASE_URL) return null;
  return (runtime.prismaDb ??= new PrismaClient());
}
