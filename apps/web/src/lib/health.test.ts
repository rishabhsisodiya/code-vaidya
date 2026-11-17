import { describe, expect, it, vi } from 'vitest';
import { fetchHealth } from './health';

const healthy = {
  status: 'ok',
  version: '0.0.0',
  commit: 'abc1234',
  db: 'ok',
  worker: { lastHeartbeat: '2026-11-17T09:05:00.000Z' },
};

function respond(status: number, body: unknown) {
  return vi
    .fn()
    .mockResolvedValue(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
    );
}

describe('fetchHealth', () => {
  it('calls /v1/health on the API base URL and returns the parsed body', async () => {
    const fetchImpl = respond(200, healthy);
    const result = await fetchHealth('http://127.0.0.1:4000', fetchImpl);

    expect(result).toEqual({ kind: 'ok', health: healthy });
    const [url] = fetchImpl.mock.calls[0] as [URL];
    expect(url.toString()).toBe('http://127.0.0.1:4000/v1/health');
  });

  it('still reads the body of a 503 (database down)', async () => {
    const down = { ...healthy, status: 'error', db: 'error', worker: { lastHeartbeat: null } };
    const result = await fetchHealth('http://api', respond(503, down));
    expect(result).toEqual({ kind: 'ok', health: down });
  });

  it('reports an unreachable API instead of throwing', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('fetch failed'));
    expect(await fetchHealth('http://api', fetchImpl)).toEqual({
      kind: 'unreachable',
      reason: 'fetch failed',
    });
  });

  it('reports a non-JSON response', async () => {
    const result = await fetchHealth('http://api', respond(502, '<html>Bad Gateway</html>'));
    expect(result).toEqual({ kind: 'invalid', reason: 'HTTP 502: response is not JSON' });
  });

  it('reports a body that does not match the shared schema', async () => {
    const result = await fetchHealth('http://api', respond(200, { status: 'maybe' }));
    expect(result.kind).toBe('invalid');
  });
});
