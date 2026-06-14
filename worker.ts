import { Worker } from 'bullmq';
import { prisma } from './src/lib/prisma.js';
import { redis } from './src/lib/redis.js';
import { runMockProvider } from './src/lib/providers.js';
import type { AssetType } from '@prisma/client';

const worker = new Worker(
  'generation',
  async (job) => {
    const { jobId, prompt, type } = job.data as {
      jobId: string;
      prompt: string;
      type: AssetType;
    };

    try {
      await prisma.job.update({
        where: { id: jobId },
        data: { status: 'RUNNING' },
      });
    } catch (error) {
      console.error(`Failed to mark job ${jobId} as RUNNING:`, error);
      throw error;
    }

    const result = await runMockProvider(type, prompt);

    const updated = await prisma.job.update({
      where: { id: jobId },
      data: { status: 'SUCCEEDED', result },
    });

    if (updated.projectId) {
      await prisma.asset.create({
        data: {
          type,
          content: result,
          projectId: updated.projectId,
        },
      });
    }

    return { result };
  },
  { connection: redis }
);

worker.on('failed', async (job, error) => {
  if (!job) {
    console.error('Worker job failed with no job reference:', error);
    return;
  }
  try {
    await prisma.job.update({
      where: { id: job.data.jobId },
      data: { status: 'FAILED', result: error.message },
    });
  } catch (dbError) {
    console.error(`Failed to mark job ${job.data.jobId} as FAILED in database:`, dbError);
  }
});

worker.on('error', (error) => {
  console.error('Worker encountered an error:', error);
});

console.log('DreamHub worker running');
