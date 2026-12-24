import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { ensureDatabaseUrl } from './prisma/database-url.js';

/** The JSON body of a POST, or {} when there is none (a plain POST still just migrates). */
async function readBody(req: import('node:http').IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * "Migrate mode" (RUN_MODE=migrate): used by a second Lambda made from the same image.
 *
 * The database sits in private subnets, so a laptop can't run `prisma migrate deploy`.
 * Instead this tiny server does it when it gets a POST request. Run it once after each deploy:
 *   aws lambda invoke --function-name buildy-<env>-migrate --payload <POST event> out.json
 *
 * GET/HEAD only answer "ok" (the Lambda Web Adapter's readiness check is a GET, and must never
 * run migrations). This Lambda has no public URL; only people with AWS access can invoke it.
 * After migrating it inserts the city list (prisma/seed-cities.ts, insert-only). It never runs the
 * full seed: demo buildings and mock users must not reach prod.
 */
export async function runMigrateServer() {
  const port = Number(process.env.PORT ?? 3000);

  createServer(async (req, res) => {
    if (req.method !== 'POST') {
      res.writeHead(200, { 'content-type': 'text/plain' });
      res.end('migrate mode: send POST to run `prisma migrate deploy`\n');
      return;
    }
    try {
      await ensureDatabaseUrl();
      const body = await readBody(req);
      // POST {"grantAdmin":"a@b.com"} (optionally "revoke":true): sets the global admin flag instead of migrating.
      if (typeof body.grantAdmin === 'string') {
        const args = ['prisma/grant-admin.ts', body.grantAdmin, ...(body.revoke === true ? ['--revoke'] : [])];
        const r = spawnSync('node_modules/.bin/tsx', args, { env: { ...process.env, HOME: '/tmp' }, encoding: 'utf8' });
        res.writeHead(r.status === 0 ? 200 : 500, { 'content-type': 'text/plain' });
        res.end(`exit ${r.status}
${r.stdout}
${r.stderr}
${r.error ?? ''}`);
        return;
      }
      // The Prisma CLI (schema engine) takes SSL settings from the URL, not from our code.
      const ca = process.env.DB_SSL_CA;
      const url = ca
        ? `${process.env.DATABASE_URL}&sslmode=require&sslcert=${encodeURIComponent(ca)}`
        : process.env.DATABASE_URL;
      const result = spawnSync('node_modules/.bin/prisma', ['migrate', 'deploy'], {
        env: { ...process.env, DATABASE_URL: url, HOME: '/tmp' }, // Lambda only lets us write in /tmp
        encoding: 'utf8',
      });
      let report = `exit ${result.status}\n${result.stdout}\n${result.stderr}\n${result.error ?? ''}`;
      let ok = result.status === 0;
      if (ok) {
        // Reference data the app needs (the city list). Insert-only, no demo users.
        const cities = spawnSync('node_modules/.bin/tsx', ['prisma/seed-cities.ts'], {
          env: { ...process.env, HOME: '/tmp' }, // plain DATABASE_URL: SSL comes from DB_SSL_CA in the script
          encoding: 'utf8',
        });
        ok = cities.status === 0;
        report += `\n--- cities ---\nexit ${cities.status}\n${cities.stdout}\n${cities.stderr}\n${cities.error ?? ''}`;
      }
      if (ok) {
        // The open recruiter building (create-only; no mock users).
        const demo = spawnSync('node_modules/.bin/tsx', ['prisma/seed-demo.ts'], {
          env: { ...process.env, HOME: '/tmp' },
          encoding: 'utf8',
        });
        ok = demo.status === 0;
        report += `\n--- demo building ---\nexit ${demo.status}\n${demo.stdout}\n${demo.stderr}\n${demo.error ?? ''}`;
      }
      res.writeHead(ok ? 200 : 500, { 'content-type': 'text/plain' });
      res.end(report);
    } catch (err) {
      res.writeHead(500, { 'content-type': 'text/plain' });
      res.end(`failed: ${err instanceof Error ? err.message : String(err)}\n`);
    }
  }).listen(port, () => console.log(`migrate mode listening on ${port}`));
}
