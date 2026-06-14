import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseBody, apiError } from '@/lib/api-utils';

export async function GET() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(projects);
}

interface CreateProjectPayload {
  name?: string;
  userId?: string;
}

export async function POST(request: Request) {
  const { name, userId } = await parseBody<CreateProjectPayload>(request);

  if (!name || !userId) {
    return apiError('name and userId are required.', 400);
  }

  const project = await prisma.project.create({
    data: { name, userId },
  });

  return NextResponse.json(project, { status: 201 });
}
