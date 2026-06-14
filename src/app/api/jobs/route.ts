import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generationQueue } from '@/lib/queues';
import { parseBody, apiError } from '@/lib/api-utils';
import type { AssetType } from '@prisma/client';

interface CreateJobPayload {
  prompt?: string;
  type?: AssetType;
  userId?: string;
  projectId?: string;
}

export async function POST(request: Request) {
  const { prompt, type, userId, projectId } = await parseBody<CreateJobPayload>(request);

  if (!prompt || !type || !userId) {
    return apiError('prompt, type, and userId are required.', 400);
  }

  const job = await prisma.job.create({
    data: {
      prompt,
      type,
      userId,
      projectId,
    },
  });

  await generationQueue.add('generate', {
    jobId: job.id,
    prompt,
    type,
  });

  return NextResponse.json(job, { status: 201 });
}
