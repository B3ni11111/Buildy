import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { requestContextMiddleware } from './auth/request-context.js';
import { ensureDatabaseUrl } from './prisma/database-url.js';
import { runMigrateServer } from './migrate-server.js';

async function bootstrap() {
  await ensureDatabaseUrl(); // on AWS: builds DATABASE_URL from the Secrets Manager secret
  const app = await NestFactory.create(AppModule);
  // First, so every guard/service can see the per-request "view as resident" flag.
  app.use(requestContextMiddleware);
  const corsOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',');
  // maxAge: the browser remembers the permission check, instead of asking before every request.
  app.enableCors({ origin: corsOrigins, maxAge: 7200 });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  if (process.env.DEV_LOGIN === 'true') {
    console.warn('⚠ DEV_LOGIN is on: anyone can sign in as a seeded mock user. Local development only.');
  }
  await app.listen(process.env.PORT ?? 3000);
}
if (process.env.RUN_MODE === 'migrate') {
  await runMigrateServer(); // second Lambda: only runs DB migrations on POST (see migrate-server.ts)
} else {
  await bootstrap();
}
