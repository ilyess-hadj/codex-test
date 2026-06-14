import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    project: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
  },
}));

import { GET, POST } from '../route';
import { prisma } from '@/lib/prisma';

function makeRequest(body: Record<string, unknown>) {
  return new Request('http://localhost/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('GET /api/projects', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns projects ordered by createdAt desc', async () => {
    const mockProjects = [
      { id: 'p2', name: 'Newer', userId: 'u1', createdAt: new Date('2024-02-01') },
      { id: 'p1', name: 'Older', userId: 'u1', createdAt: new Date('2024-01-01') },
    ];
    vi.mocked(prisma.project.findMany).mockResolvedValue(mockProjects as any);

    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toHaveLength(2);
    expect(json[0].name).toBe('Newer');

    expect(prisma.project.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: 'desc' },
    });
  });

  it('returns empty array when no projects exist', async () => {
    vi.mocked(prisma.project.findMany).mockResolvedValue([]);

    const res = await GET();
    const json = await res.json();
    expect(json).toEqual([]);
  });
});

describe('POST /api/projects', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 when name is missing', async () => {
    const res = await POST(makeRequest({ userId: 'u1' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('name and userId are required.');
  });

  it('returns 400 when userId is missing', async () => {
    const res = await POST(makeRequest({ name: 'My Project' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('name and userId are required.');
  });

  it('creates project and returns 201', async () => {
    const mockProject = {
      id: 'proj-new',
      name: 'My Project',
      userId: 'u1',
      createdAt: new Date('2024-01-01'),
    };
    vi.mocked(prisma.project.create).mockResolvedValue(mockProject as any);

    const res = await POST(makeRequest({ name: 'My Project', userId: 'u1' }));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.id).toBe('proj-new');
    expect(json.name).toBe('My Project');

    expect(prisma.project.create).toHaveBeenCalledWith({
      data: { name: 'My Project', userId: 'u1' },
    });
  });
});
