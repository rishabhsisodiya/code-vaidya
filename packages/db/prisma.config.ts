import { defineConfig } from 'prisma/config';

// The Prisma CLI does not read .env files; the npm scripts pass them with `node --env-file`.
// `prisma generate` needs no database, so the URL is optional here.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL },
});
