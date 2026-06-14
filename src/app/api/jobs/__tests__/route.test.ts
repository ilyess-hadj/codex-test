import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    job: {
      create: vi.fn(),
    },
  },
}));

vi.mock('@/lib/queues', () => ({
  generationQueue: {
    add: vi.fn(),
  },
}));

import { POST } from '../route';
import { prisma } from '@/lib/prisma';
import { generationQueue } from '@/lib/queues';

function makeRequest(body: Record<string, unknown>) {
  return new Request('http://localhost/api/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/jobs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 when prompt is missing', async () => {
    const res = await POST(makeRequest({ type: 'TEXT', userId: 'u1' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('prompt, type, and userId are required.');
  });

  it('returns 400 when type is missing', async () => {
    const res = await POST(makeRequest({ prompt: 'hello', userId: 'u1' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when userId is missing', async () => {
    const res = await POST(makeRequest({ prompt: 'hello', type: 'TEXT' }));
    expect(res.status).toBe(400);
  });

  it('creates job, enqueues it, and returns 201', async () => {
    const mockJob = {
      id: 'job-1',
      prompt: 'draw cat',
      type: 'IMAGE',
      status: 'QUEUED',
      userId: 'u1',
      projectId: null,
      result: null,
      createdAt: new Date('2024-01-01'),
    };
    vi.mocked(prisma.job.create).mockResolvedValue(mockJob as any);
    vi.mocked(generationQueue.add).mockResolvedValue({} as any);

    const res = await POST(
      makeRequest({ prompt: 'draw cat', type: 'IMAGE', userId: 'u1' })
    );
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.id).toBe('job-1');
    expect(json.prompt).toBe('draw cat');

    expect(prisma.job.create).toHaveBeenCalledWith({
      data: {
        prompt: 'draw cat',
        type: 'IMAGE',
        userId: 'u1',
        projectId: undefined,
      },
    });

    expect(generationQueue.add).toHaveBeenCalledWith('generate', {
      jobId: 'job-1',
      prompt: 'draw cat',
      type: 'IMAGE',
    });
  });

  it('passes projectId when provided', async () => {
    const mockJob = {
      id: 'job-2',
      prompt: 'write story',
      type: 'TEXT',
      status: 'QUEUED',
      userId: 'u1',
      projectId: 'proj-1',
      result: null,
      createdAt: new Date('2024-01-01'),
    };
    vi.mocked(prisma.job.create).mockResolvedValue(mockJob as any);
    vi.mocked(generationQueue.add).mockResolvedValue({} as any);

    const res = await POST(
      makeRequest({ prompt: 'write story', type: 'TEXT', userId: 'u1', projectId: 'proj-1' })
    );
    expect(res.status).toBe(201);

    expect(prisma.job.create).toHaveBeenCalledWith({
      data: {
        prompt: 'write story',
        type: 'TEXT',
        userId: 'u1',
        projectId: 'proj-1',
      },
    });
  });
});
