import { describe, it, expect } from 'vitest';
import { POST } from '../route';

function makeRequest(body: Record<string, unknown>) {
  return new Request('http://localhost/api/n8n/trigger', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/n8n/trigger', () => {
  it('returns received: true with the payload echoed back', async () => {
    const payload = { workflow: 'test', data: { foo: 'bar' } };
    const res = await POST(makeRequest(payload));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.received).toBe(true);
    expect(json.payload).toEqual(payload);
  });

  it('handles empty payload', async () => {
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.received).toBe(true);
    expect(json.payload).toEqual({});
  });
});
