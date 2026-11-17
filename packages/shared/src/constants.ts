/** Prefix for every API route. */
export const API_PREFIX = 'v1';

/** Header that carries the per-request correlation ID (rule L6). */
export const REQUEST_ID_HEADER = 'x-request-id';

/** Time zone used for every date shown in the UI and emails. Storage is always UTC. */
export const DISPLAY_TIME_ZONE = 'Asia/Kolkata';

/** pg-boss queue names (pg-boss allows letters, digits, _ - . / only). */
export const QUEUES = {
  heartbeat: 'system.heartbeat',
} as const;

/** Keys of rows in the `app_meta` table. */
export const APP_META_KEYS = {
  workerLastHeartbeat: 'worker.last_heartbeat',
} as const;
