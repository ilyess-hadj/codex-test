import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock('bcryptjs', () => ({
  default: {
    hash: vi.fn(),
  },
}));

import { POST } from '../route';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

function makeRequest(body: Record<string, unknown>) {
  return new Request('http://localhost/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/auth/register', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 when email is missing', async () => {
    const res = await POST(makeRequest({ password: 'secret' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('Email and password are required.');
  });

  it('returns 400 when password is missing', async () => {
    const res = await POST(makeRequest({ email: 'test@example.com' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('Email and password are required.');
  });

  it('returns 409 when user already exists', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: '1',
      email: 'test@example.com',
      password: 'hashed',
      name: null,
      createdAt: new Date(),
    });

    const res = await POST(
      makeRequest({ email: 'test@example.com', password: 'secret' })
    );
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error).toBe('User already exists.');
  });

  it('creates user and returns id and email on success', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    vi.mocked(bcrypt.hash).mockResolvedValue('hashedpassword' as never);
    vi.mocked(prisma.user.create).mockResolvedValue({
      id: 'new-id',
      email: 'new@example.com',
      password: 'hashedpassword',
      name: 'Test',
      createdAt: new Date(),
    });

    const res = await POST(
      makeRequest({ email: 'new@example.com', password: 'pass123', name: 'Test' })
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.id).toBe('new-id');
    expect(json.email).toBe('new@example.com');
    expect(bcrypt.hash).toHaveBeenCalledWith('pass123', 10);
  });
});
