import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { parseBody, apiError } from '@/lib/api-utils';

interface RegisterPayload {
  email?: string;
  password?: string;
  name?: string;
}

export async function POST(request: Request) {
  const { email, password, name } = await parseBody<RegisterPayload>(request);

  if (!email || !password) {
    return apiError('Email and password are required.', 400);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return apiError('User already exists.', 409);
  }

  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, password: hashed, name },
  });

  return NextResponse.json({ id: user.id, email: user.email });
}
