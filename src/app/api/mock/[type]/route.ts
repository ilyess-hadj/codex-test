import { NextResponse } from 'next/server';
import { parseBody } from '@/lib/api-utils';

const MOCK_GENERATORS: Record<string, (prompt: string) => Record<string, string>> = {
  text: (prompt) => ({ content: `Mock text output for: ${prompt}` }),
  image: (prompt) => ({ url: `https://placehold.co/1024x768?text=${encodeURIComponent(prompt)}` }),
  video: (prompt) => ({ url: `https://example.com/mock-video/${encodeURIComponent(prompt)}` }),
};

interface MockPayload {
  prompt?: string;
}

export async function POST(request: Request, { params }: { params: { type: string } }) {
  const generator = MOCK_GENERATORS[params.type];
  if (!generator) {
    return NextResponse.json({ error: 'Unknown type' }, { status: 404 });
  }

  const { prompt } = await parseBody<MockPayload>(request);
  return NextResponse.json(generator(prompt ?? params.type));
}
