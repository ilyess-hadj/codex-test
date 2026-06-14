import { NextResponse } from 'next/server';
import { parseBody } from '@/lib/api-utils';

export async function POST(request: Request) {
  const payload = await parseBody<unknown>(request);
  return NextResponse.json({ acknowledged: true, payload });
}
