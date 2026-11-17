import { z } from 'zod';

export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

/** Variables every server process (api, worker) needs. */
export const baseEnvShape = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  WORKSPACE_ID: z.uuid(),
  GIT_COMMIT: z.string().min(1).default('unknown'),
};

/** Builds a server env schema: the base variables, the app's own, and the shared rules. */
export function serverEnvSchema<T extends z.ZodRawShape>(extra: T) {
  return (
    z
      .object({ ...baseEnvShape, ...extra })
      // Rule L8: no debug logging in production.
      .refine(
        (env) => {
          // TS cannot see through the generic spread; the base keys are always there.
          const { NODE_ENV, LOG_LEVEL } = env as unknown as { NODE_ENV: string; LOG_LEVEL: string };
          return NODE_ENV !== 'production' || !['debug', 'trace'].includes(LOG_LEVEL);
        },
        {
          path: ['LOG_LEVEL'],
          message: 'debug and trace are not allowed when NODE_ENV=production',
        },
      )
  );
}

export const baseEnvSchema = serverEnvSchema({});
export type BaseEnv = z.output<typeof baseEnvSchema>;

export class EnvValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid environment configuration:\n${issues.map((i) => `  - ${i}`).join('\n')}`);
    this.name = 'EnvValidationError';
  }
}

type EnvSource = Record<string, string | undefined>;

/**
 * Validates the environment against a zod schema and returns the typed result.
 * Throws EnvValidationError naming every missing or invalid variable.
 */
export function loadEnv<S extends z.ZodType>(
  schema: S,
  source: EnvSource = process.env,
): z.output<S> {
  // Treat empty strings as missing, so `WORKSPACE_ID=` in a copied .env.example fails clearly.
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== ''));
  const result = schema.safeParse(cleaned);
  if (result.success) return result.data;

  const issues = result.error.issues.map((issue) => {
    const name = issue.path.join('.') || '(root)';
    const missing = issue.code === 'invalid_type' && cleaned[name] === undefined;
    return missing ? `${name} is missing` : `${name}: ${issue.message}`;
  });
  throw new EnvValidationError(issues);
}

/**
 * loadEnv for process start-up: on failure, prints the problems to stderr and exits with code 1.
 * Runs before the logger exists, which is why it writes to stderr directly.
 */
export function loadEnvOrExit<S extends z.ZodType>(
  schema: S,
  source: EnvSource = process.env,
  exit: (code: number) => never = (code) => process.exit(code),
): z.output<S> {
  try {
    return loadEnv(schema, source);
  } catch (error) {
    if (!(error instanceof EnvValidationError)) throw error;
    process.stderr.write(`${error.message}\n`);
    return exit(1);
  }
}
