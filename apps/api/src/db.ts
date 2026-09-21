import { Prisma, PrismaClient } from '@prisma/client';

export function createPrismaClient(databaseUrl?: string): PrismaClient {
  return new PrismaClient(
    databaseUrl ? { datasources: { db: { url: databaseUrl } } } : undefined,
  );
}

export type Db = PrismaClient;
export type Tx = Db | Prisma.TransactionClient;
