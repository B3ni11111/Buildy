-- The open recruiter building: joinable by anyone, content reset every 24 hours, members kept.
ALTER TABLE "buildings" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "buildings" ADD COLUMN "demo_reset_at" TIMESTAMP(3);
