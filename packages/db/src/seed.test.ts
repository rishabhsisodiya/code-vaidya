import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from './index.js';
import { seed, WORKSPACE_NAME } from './seed.js';

describe('seed', () => {
  it('upserts the workspace with the fixed id and never renames an existing one', async () => {
    const upsert = vi.fn().mockResolvedValue({ id: 'w1', name: WORKSPACE_NAME });
    const prisma = { workspace: { upsert } } as unknown as PrismaClient;

    await seed(prisma, '0193a1c4-7f3e-7c2a-9b1d-3f5e8a2c4d6e');

    expect(upsert).toHaveBeenCalledWith({
      where: { id: '0193a1c4-7f3e-7c2a-9b1d-3f5e8a2c4d6e' },
      create: { id: '0193a1c4-7f3e-7c2a-9b1d-3f5e8a2c4d6e', name: 'Rirote Global' },
      update: {},
    });
  });
});
