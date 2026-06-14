import { describe, it, expect } from 'vitest';
import { runMockProvider } from '../providers';

describe('runMockProvider', () => {
  it('returns text generation string for TEXT type', async () => {
    const result = await runMockProvider('TEXT', 'hello world');
    expect(result).toBe('Mock text generation for: hello world');
  });

  it('returns placeholder image URL for IMAGE type', async () => {
    const result = await runMockProvider('IMAGE', 'a sunset');
    expect(result).toBe(
      `https://placehold.co/600x400?text=${encodeURIComponent('a sunset')}`
    );
  });

  it('returns mock video URL for VIDEO type', async () => {
    const result = await runMockProvider('VIDEO', 'dancing cat');
    expect(result).toBe(
      `https://example.com/mock-video/${encodeURIComponent('dancing cat')}`
    );
  });

  it('encodes special characters in prompt for IMAGE type', async () => {
    const result = await runMockProvider('IMAGE', 'hello & goodbye');
    expect(result).toContain(encodeURIComponent('hello & goodbye'));
  });

  it('encodes special characters in prompt for VIDEO type', async () => {
    const result = await runMockProvider('VIDEO', 'test/path?query=1');
    expect(result).toContain(encodeURIComponent('test/path?query=1'));
  });

  it('returns fallback for unknown type', async () => {
    const result = await runMockProvider('UNKNOWN' as any, 'some prompt');
    expect(result).toBe('Mock output for: some prompt');
  });
});
