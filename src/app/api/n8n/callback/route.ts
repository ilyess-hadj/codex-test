import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  return NextResponse.json({ acknowledged: true, payload });
}
