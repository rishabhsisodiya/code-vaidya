import { API_PREFIX, healthResponseSchema, type HealthResponse } from '@codevaidya/shared';

export type HealthResult =
  | { kind: 'ok'; health: HealthResponse }
  | { kind: 'unreachable'; reason: string }
  | { kind: 'invalid'; reason: string };

/**
 * Calls GET /v1/health. Never throws: the status page must render whatever happens.
 * A 503 still carries a valid body (db down), so the body is parsed regardless of status.
 */
export async function fetchHealth(
  apiBaseUrl: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5000,
): Promise<HealthResult> {
  const url = new URL(`/${API_PREFIX}/health`, apiBaseUrl);
  let res: Response;
  try {
    res = await fetchImpl(url, { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    return {
      kind: 'unreachable',
      reason: error instanceof Error ? error.message : String(error),
    };
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { kind: 'invalid', reason: `HTTP ${res.status}: response is not JSON` };
  }

  const parsed = healthResponseSchema.safeParse(body);
  if (!parsed.success) {
    return { kind: 'invalid', reason: `HTTP ${res.status}: unexpected response shape` };
  }
  return { kind: 'ok', health: parsed.data };
}
