import { pathToFileURL } from 'node:url';
import { loadEnvOrExit } from '@codevaidya/shared';
import { z } from 'zod';
import { createPrismaClient, type PrismaClient } from './index.js';

export const WORKSPACE_NAME = 'Rirote Global';

/** Creates the one workspace with the fixed id from WORKSPACE_ID. Safe to run again. */
export async function seed(prisma: PrismaClient, workspaceId: string) {
  return prisma.workspace.upsert({
    where: { id: workspaceId },
    create: { id: workspaceId, name: WORKSPACE_NAME },
    update: {},
  });
}

async function main() {
  const env = loadEnvOrExit(z.object({ DATABASE_URL: z.string().min(1), WORKSPACE_ID: z.uuid() }));
  const prisma = createPrismaClient(env.DATABASE_URL);
  try {
    const workspace = await seed(prisma, env.WORKSPACE_ID);
    process.stdout.write(`Seeded workspace "${workspace.name}" (${workspace.id})\n`);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    process.stderr.write(
      `Seed failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
    );
    process.exit(1);
  });
}
