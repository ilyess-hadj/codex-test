import { describe, it, expect } from 'vitest';
import { POST } from '../route';

function makeRequest(body: Record<string, unknown>) {
  return new Request('http://localhost/api/n8n/callback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/n8n/callback', () => {
  it('returns acknowledged: true with payload echoed back', async () => {
    const payload = { jobId: 'abc', status: 'done' };
    const res = await POST(makeRequest(payload));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.acknowledged).toBe(true);
    expect(json.payload).toEqual(payload);
  });

  it('handles empty payload', async () => {
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.acknowledged).toBe(true);
    expect(json.payload).toEqual({});
  });
});
