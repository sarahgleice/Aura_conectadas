import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

/**
 * Cliente Prisma reutilizável para acesso ao PostgreSQL.
 */
export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

/**
 * Verifica a disponibilidade da conexão com o PostgreSQL sem expor detalhes internos.
 */
export async function checkDatabaseConnection(client: PrismaClient = prisma): Promise<boolean> {
  try {
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

/**
 * Encerra a conexão ativa do cliente Prisma de forma segura.
 */
export async function disconnectDatabase(client: PrismaClient = prisma): Promise<void> {
  await client.$disconnect();
}
