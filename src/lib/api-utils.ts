import { NextResponse } from 'next/server';

export function apiError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function parseBody<T>(request: Request): Promise<T> {
  return (await request.json()) as T;
}
