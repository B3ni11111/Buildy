import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { DEMO_DEFAULTS, DEMO_FILES_PREFIX, DEMO_TX_OPTIONS, SAMPLE_DOCS, restoreDemoContent, samplePdf } from '../src/buildings/demo-content.js';
import { putObject } from '../src/uploads/uploads.js';

// The open recruiter building with its fake neighbours. Safe on AWS, Neon and locally: the fake people
// can't sign in (no real Cognito identity), and nothing here touches real buildings.
// - First run: creates the building and its fake content.
// - Later runs: leave the building alone but mark it due, so the next visit resets it with the current content.
// The sample PDFs are uploaded every run (same keys, so it's idempotent); a failed upload only breaks their download.
const caPath = process.env.DB_SSL_CA;
const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    ...(caPath ? { ssl: { ca: readFileSync(caPath, 'utf8') } } : {}),
  }),
});

const TEL_AVIV = 5000;

async function uploadSamples() {
  for (const d of SAMPLE_DOCS) {
    const buffer = samplePdf(d.lines);
    await putObject(DEMO_FILES_PREFIX + d.file, { originalname: d.file, mimetype: 'application/pdf', size: buffer.length, buffer });
  }
  console.log(`Sample documents uploaded (${SAMPLE_DOCS.length}).`);
}

async function main() {
  await uploadSamples().catch((err) => console.warn('Sample documents not uploaded:', err?.message ?? err));

  const existing = await prisma.building.findFirst({ where: { isDemo: true }, select: { id: true } });
  if (existing) {
    await prisma.building.update({ where: { id: existing.id }, data: { demoResetAt: null } });
    console.log('Demo building exists: it resets with the current content on its next visit.');
    return;
  }
  await prisma.$transaction(async (tx) => {
    const building = await tx.building.create({
      data: {
        name: DEMO_DEFAULTS.name, cityId: TEL_AVIV, address: '1 Demo St', isDemo: true, floors: 4,
        description: DEMO_DEFAULTS.description, entryCode: DEMO_DEFAULTS.entryCode, demoResetAt: new Date(),
      },
    });
    await restoreDemoContent(tx, building.id);
  }, DEMO_TX_OPTIONS);
  console.log('Demo building created with its fake neighbours.');
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
