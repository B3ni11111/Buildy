-- Things the new web app has that the old one did not (2026-11-21):
--  * buildings.floors: the 3D building's floors,
--  * docs.committee_only: who can see a document,
--  * issues.location: where in the building,
--  * notifications: payment reminders (the apps read them; nothing external is sent).
ALTER TABLE "buildings" ADD COLUMN "floors" SMALLINT NOT NULL DEFAULT 3;
ALTER TABLE "docs" ADD COLUMN "committee_only" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "issues" ADD COLUMN "location" TEXT;

CREATE TYPE "notification_kind" AS ENUM ('payment_reminder');
CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "building_id" UUID NOT NULL,
    "kind" "notification_kind" NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMP(3),
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications"("user_id", "created_at");
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
