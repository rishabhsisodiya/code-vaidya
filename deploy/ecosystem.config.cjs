// PM2 apps for the VPS. Started and reloaded by deploy/deploy.sh.
//
// Secrets stay in /etc/code-vaidya/.env and are loaded by Node itself (--env-file), so they
// never end up in PM2's saved process list. Only the ports are read here, to build arguments.
const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');

const ROOT = path.resolve(__dirname, '..');
const ENV_FILE = process.env.CV_ENV_FILE || '/etc/code-vaidya/.env';
const fileEnv = fs.existsSync(ENV_FILE) ? parseEnv(fs.readFileSync(ENV_FILE, 'utf8')) : {};
const WEB_PORT = fileEnv.WEB_PORT || '3000';

const common = {
  node_args: `--env-file=${ENV_FILE} --enable-source-maps`,
  env: {
    NODE_ENV: 'production',
    // Set by deploy.sh for every release; shown by GET /v1/health.
    GIT_COMMIT: process.env.GIT_COMMIT || 'unknown',
  },
  instances: 1,
  exec_mode: 'fork',
  max_memory_restart: '400M',
  // Give Nest time to finish requests and pg-boss time to finish jobs.
  kill_timeout: 15000,
  // Crash-loop guard: back off between restarts instead of hammering.
  exp_backoff_restart_delay: 200,
  merge_logs: true,
};

module.exports = {
  apps: [
    {
      ...common,
      name: 'cv-api',
      cwd: path.join(ROOT, 'apps/api'),
      script: 'dist/main.js',
    },
    {
      ...common,
      name: 'cv-worker',
      cwd: path.join(ROOT, 'apps/worker'),
      script: 'dist/main.js',
    },
    {
      ...common,
      name: 'cv-web',
      cwd: path.join(ROOT, 'apps/web'),
      script: require.resolve('next/dist/bin/next', { paths: [ROOT] }),
      args: `start --hostname 127.0.0.1 --port ${WEB_PORT}`,
    },
  ],
};
