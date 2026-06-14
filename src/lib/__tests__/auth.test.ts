import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('bcryptjs', () => ({
  default: {
    compare: vi.fn(),
  },
}));

import { authOptions } from '../auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

const credentialsProvider = authOptions.providers[0] as any;
const authorize = credentialsProvider.options.authorize;

describe('authOptions authorize', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when credentials are missing', async () => {
    expect(await authorize(undefined)).toBeNull();
    expect(await authorize({})).toBeNull();
    expect(await authorize({ email: 'test@test.com' })).toBeNull();
    expect(await authorize({ password: 'pass' })).toBeNull();
  });

  it('returns null when user is not found', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

    const result = await authorize({
      email: 'unknown@test.com',
      password: 'pass',
    });
    expect(result).toBeNull();
  });

  it('returns null when password is invalid', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: '1',
      email: 'user@test.com',
      password: 'hashed',
      name: 'User',
      createdAt: new Date(),
    });
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

    const result = await authorize({
      email: 'user@test.com',
      password: 'wrong',
    });
    expect(result).toBeNull();
  });

  it('returns user object when credentials are valid', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'user-1',
      email: 'user@test.com',
      password: 'hashed',
      name: 'John',
      createdAt: new Date(),
    });
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);

    const result = await authorize({
      email: 'user@test.com',
      password: 'correct',
    });
    expect(result).toEqual({
      id: 'user-1',
      email: 'user@test.com',
      name: 'John',
    });
  });

  it('returns user with undefined name when name is null', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'user-2',
      email: 'noname@test.com',
      password: 'hashed',
      name: null,
      createdAt: new Date(),
    });
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);

    const result = await authorize({
      email: 'noname@test.com',
      password: 'correct',
    });
    expect(result).toEqual({
      id: 'user-2',
      email: 'noname@test.com',
      name: undefined,
    });
  });
});

describe('authOptions session callback', () => {
  it('sets user.id from token.sub', async () => {
    const callback = authOptions.callbacks!.session!;
    const session = { user: { id: '', email: 'test@test.com' }, expires: '' };
    const result = await (callback as any)({
      session,
      token: { sub: 'token-user-id' },
    });
    expect(result.user.id).toBe('token-user-id');
  });

  it('does not set user.id when token.sub is absent', async () => {
    const callback = authOptions.callbacks!.session!;
    const session = { user: { id: '', email: 'test@test.com' }, expires: '' };
    const result = await (callback as any)({
      session,
      token: {},
    });
    expect(result.user.id).toBe('');
  });
});
