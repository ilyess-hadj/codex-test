import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { prompt } = body as { prompt?: string };
  const url = `https://placehold.co/1024x768?text=${encodeURIComponent(prompt ?? 'image')}`;
  return NextResponse.json({ url });
}
