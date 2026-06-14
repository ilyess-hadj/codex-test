import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generationQueue } from '@/lib/queues';
import type { AssetType } from '@prisma/client';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { prompt, type, userId, projectId } = body as {
    prompt?: string;
    type?: AssetType;
    userId?: string;
    projectId?: string;
  };

  if (!prompt || !type || !userId) {
    return NextResponse.json({ error: 'prompt, type, and userId are required.' }, { status: 400 });
  }

  try {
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
  } catch (error) {
    console.error('Job creation error:', error);
    return NextResponse.json({ error: 'Failed to create job.' }, { status: 500 });
  }
}
