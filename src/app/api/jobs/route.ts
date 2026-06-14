import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { generationQueue } from '@/lib/queues';
import { requireSession } from '@/lib/session';

const createJobSchema = z.object({
  prompt: z.string().min(1).max(2000),
  type: z.enum(['TEXT', 'IMAGE', 'VIDEO']),
  projectId: z.string().cuid().optional(),
});

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input.', details: parsed.error.flatten() }, { status: 400 });
  }

  const { prompt, type, projectId } = parsed.data;
  const userId = session.user.id;

  if (projectId) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project || project.userId !== userId) {
      return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }
  }

  const job = await prisma.job.create({
    data: { prompt, type, userId, projectId },
  });

  await generationQueue.add('generate', {
    jobId: job.id,
    prompt,
    type,
  });

  return NextResponse.json(job, { status: 201 });
}
