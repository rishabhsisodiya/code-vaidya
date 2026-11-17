import { formatDisplayTime, type HealthResponse } from '@codevaidya/shared';
import type { Metadata } from 'next';
import { webEnv } from '@/lib/env';
import { fetchHealth } from '@/lib/health';
import { logger } from '@/lib/logger';
import styles from './status.module.css';

export const metadata: Metadata = { title: 'Status' };
// Always live: never cache or prerender the health result.
export const dynamic = 'force-dynamic';

const HEARTBEAT_STALE_MS = 15 * 60 * 1000; // three missed 5-minute heartbeats

function Pill({ tone, children }: { tone: 'ok' | 'warn' | 'bad'; children: string }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

function WorkerState({ lastHeartbeat }: HealthResponse['worker']) {
  if (!lastHeartbeat) return <Pill tone="warn">no heartbeat yet</Pill>;
  const stale = Date.now() - new Date(lastHeartbeat).getTime() > HEARTBEAT_STALE_MS;
  return (
    <>
      <Pill tone={stale ? 'warn' : 'ok'}>{stale ? 'stale' : 'running'}</Pill>{' '}
      <span className="mono">{formatDisplayTime(lastHeartbeat)}</span>
    </>
  );
}

export default async function StatusPage() {
  const result = await fetchHealth(webEnv().API_BASE_URL);
  if (result.kind !== 'ok') logger.warn({ result }, 'status page: API health unavailable');

  return (
    <>
      <div>
        <h1>System status</h1>
        <p className="lede">Whether Code Vaidya itself is healthy. Checked as you open the page.</p>
      </div>

      <section className="panel" aria-labelledby="api-title">
        <div className={styles.head}>
          <h2 id="api-title">API</h2>
          {result.kind === 'ok' ? (
            <Pill tone={result.health.status === 'ok' ? 'ok' : 'bad'}>
              {result.health.status === 'ok' ? 'healthy' : 'unhealthy'}
            </Pill>
          ) : (
            <Pill tone="bad">unreachable</Pill>
          )}
        </div>

        {result.kind === 'ok' ? (
          <dl className={styles.kv}>
            <dt>Database</dt>
            <dd>
              <Pill tone={result.health.db === 'ok' ? 'ok' : 'bad'}>{result.health.db}</Pill>
            </dd>
            <dt>Worker</dt>
            <dd>
              <WorkerState {...result.health.worker} />
            </dd>
            <dt>Version</dt>
            <dd className="mono">{result.health.version}</dd>
            <dt>Commit</dt>
            <dd className="mono">{result.health.commit}</dd>
          </dl>
        ) : (
          <>
            <p className="lede">
              The web app could not read <code>/v1/health</code>: {result.reason}
            </p>
            <p className={styles.note}>
              Check that <code>cv-api</code> is running and that <code>API_BASE_URL</code> points to
              it.
            </p>
          </>
        )}
        <p className={styles.note}>Checked {formatDisplayTime(new Date())}</p>
      </section>
    </>
  );
}
