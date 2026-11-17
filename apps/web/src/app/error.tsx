'use client';

/** Rule L3: route-level error boundary. The server side is logged by instrumentation.ts. */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="panel" role="alert">
      <h1>Something went wrong</h1>
      <p className="lede">
        This page failed to load.{' '}
        {error.digest ? (
          <>
            Reference: <code>{error.digest}</code>
          </>
        ) : null}
      </p>
      <p>
        <button type="button" className="btn" onClick={reset}>
          Try again
        </button>
      </p>
    </section>
  );
}
