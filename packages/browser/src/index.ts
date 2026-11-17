export interface CodeVaidyaOptions {
  /** Public ingest key of the project (used from P8). */
  key?: string;
  /** Code Vaidya base URL (used from P8). */
  endpoint?: string;
}

/** Starts the Code Vaidya browser snippet. A no-op until P8 adds error capture and the report button. */
export function init(_options: CodeVaidyaOptions = {}): void {
  // Intentionally empty in P0.
}
