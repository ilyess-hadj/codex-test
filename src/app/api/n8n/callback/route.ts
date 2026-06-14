import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const apiKey = request.headers.get('x-api-key');
  const expected = process.env.N8N_API_KEY;
  if (!expected || apiKey !== expected) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  await request.json();
  return NextResponse.json({ acknowledged: true });
}
