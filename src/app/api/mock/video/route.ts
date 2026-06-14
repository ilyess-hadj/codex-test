import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { prompt } = body as { prompt?: string };
  const url = `https://example.com/mock-video/${encodeURIComponent(prompt ?? 'video')}`;
  return NextResponse.json({ url });
}
