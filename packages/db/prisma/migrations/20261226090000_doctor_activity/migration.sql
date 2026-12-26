-- CreateEnum
CREATE TYPE "DoctorDesignation" AS ENUM ('ORTHO', 'GYNAEC', 'GP', 'OTHERS');

-- CreateEnum
CREATE TYPE "DoctorActivityAction" AS ENUM ('CREATED', 'UPDATED', 'DELETED');

-- CreateTable
CREATE TABLE "DoctorActivity" (
    "id" TEXT NOT NULL,
    "doctorName" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "designation" "DoctorDesignation" NOT NULL,
    "amountPaise" BIGINT NOT NULL,
    "activityDate" DATE NOT NULL,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "updatedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DoctorActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DoctorActivityAudit" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" "DoctorActivityAction" NOT NULL,
    "changes" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DoctorActivityAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DoctorActivityAccess" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "grantedById" TEXT,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "revokedById" TEXT,

    CONSTRAINT "DoctorActivityAccess_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DoctorActivity_activityDate_idx" ON "DoctorActivity"("activityDate");

-- CreateIndex
CREATE INDEX "DoctorActivity_region_idx" ON "DoctorActivity"("region");

-- CreateIndex
CREATE INDEX "DoctorActivity_designation_idx" ON "DoctorActivity"("designation");

-- CreateIndex
CREATE INDEX "DoctorActivity_doctorName_idx" ON "DoctorActivity"("doctorName");

-- CreateIndex
CREATE INDEX "DoctorActivity_deletedAt_idx" ON "DoctorActivity"("deletedAt");

-- CreateIndex
CREATE INDEX "DoctorActivityAudit_activityId_createdAt_idx" ON "DoctorActivityAudit"("activityId", "createdAt");

-- CreateIndex
CREATE INDEX "DoctorActivityAudit_actorId_createdAt_idx" ON "DoctorActivityAudit"("actorId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DoctorActivityAccess_userId_key" ON "DoctorActivityAccess"("userId");

-- CreateIndex
CREATE INDEX "DoctorActivityAccess_revokedAt_idx" ON "DoctorActivityAccess"("revokedAt");

-- AddForeignKey
ALTER TABLE "DoctorActivity" ADD CONSTRAINT "DoctorActivity_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorActivity" ADD CONSTRAINT "DoctorActivity_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorActivityAudit" ADD CONSTRAINT "DoctorActivityAudit_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "DoctorActivity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorActivityAudit" ADD CONSTRAINT "DoctorActivityAudit_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorActivityAccess" ADD CONSTRAINT "DoctorActivityAccess_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorActivityAccess" ADD CONSTRAINT "DoctorActivityAccess_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorActivityAccess" ADD CONSTRAINT "DoctorActivityAccess_revokedById_fkey" FOREIGN KEY ("revokedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed initial authorized accounts (Omkar Doiphode, Somesh Karbhari, Hemant Botre, Parth Botre)
INSERT INTO "DoctorActivityAccess" ("id", "userId", "grantedAt")
SELECT
    'daa_' || u."id",
    u."id",
    CURRENT_TIMESTAMP
FROM "User" u
WHERE lower(u."email") IN (
    'domkar.parshlopharma@gmail.com',
    'karbhariss@gmail.com',
    'hemantbotre@gmail.com',
    'parthbotre.51@gmail.com'
)
AND u."deletedAt" IS NULL
ON CONFLICT ("userId") DO NOTHING;
