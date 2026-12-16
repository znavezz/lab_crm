-- Migration: Add Attendance Tracking
-- Purpose: Track lab member presence/status for analytics and reporting
-- Design: presenceStatus on Member + range-based AttendanceLog for analytics

-- CreateEnum for presence status (different from existing MemberStatus which tracks employment status)
CREATE TYPE "PresenceStatus" AS ENUM ('IN_LAB', 'WORKING_FROM_HOME', 'OUT');

-- CreateEnum for status change source
CREATE TYPE "StatusSource" AS ENUM ('MOBILE_APP', 'WEB', 'AUTO');

-- =====================================================
-- Add presence fields directly to Member table
-- =====================================================
ALTER TABLE "Member" 
  ADD COLUMN "presenceStatus" "PresenceStatus" NOT NULL DEFAULT 'OUT',
  ADD COLUMN "presenceUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "presenceNote" TEXT;

-- CreateIndex for presence queries
CREATE INDEX "Member_presenceStatus_idx" ON "Member"("presenceStatus");
CREATE INDEX "Member_presenceUpdatedAt_idx" ON "Member"("presenceUpdatedAt");

-- =====================================================
-- AttendanceLog: Range-based historical tracking for analytics
-- Stores time RANGES (startTime to endTime) for easy overlap queries
-- =====================================================
CREATE TABLE "AttendanceLog" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "memberId" TEXT NOT NULL,
    "status" "PresenceStatus" NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endTime" TIMESTAMP(3),  -- NULL means still ongoing
    "source" "StatusSource" NOT NULL DEFAULT 'MOBILE_APP',
    "note" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: AttendanceLog (optimized for analytics queries)
CREATE INDEX "AttendanceLog_memberId_idx" ON "AttendanceLog"("memberId");
CREATE INDEX "AttendanceLog_status_idx" ON "AttendanceLog"("status");
CREATE INDEX "AttendanceLog_startTime_idx" ON "AttendanceLog"("startTime");
CREATE INDEX "AttendanceLog_endTime_idx" ON "AttendanceLog"("endTime");
CREATE INDEX "AttendanceLog_memberId_startTime_idx" ON "AttendanceLog"("memberId", "startTime");
-- Index for "who was here at time X" queries
CREATE INDEX "AttendanceLog_time_range_idx" ON "AttendanceLog"("startTime", "endTime");

-- AddForeignKey
ALTER TABLE "AttendanceLog" ADD CONSTRAINT "AttendanceLog_memberId_fkey" 
    FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =====================================================
-- PlannedAttendance: Weekly planning
-- Members can plan their attendance for the upcoming week
-- =====================================================
CREATE TABLE "PlannedAttendance" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "memberId" TEXT NOT NULL,
    "plannedDate" DATE NOT NULL,
    "plannedStatus" "PresenceStatus" NOT NULL,
    "expectedArrival" TIME,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlannedAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: PlannedAttendance
CREATE INDEX "PlannedAttendance_memberId_idx" ON "PlannedAttendance"("memberId");
CREATE INDEX "PlannedAttendance_plannedDate_idx" ON "PlannedAttendance"("plannedDate");
CREATE INDEX "PlannedAttendance_memberId_plannedDate_idx" ON "PlannedAttendance"("memberId", "plannedDate");
CREATE UNIQUE INDEX "PlannedAttendance_memberId_plannedDate_key" ON "PlannedAttendance"("memberId", "plannedDate");

-- AddForeignKey
ALTER TABLE "PlannedAttendance" ADD CONSTRAINT "PlannedAttendance_memberId_fkey" 
    FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =====================================================
-- Trigger: Auto-log attendance changes with time ranges
-- When Member.presenceStatus changes:
--   1. Close the previous log entry (set endTime)
--   2. Create a new log entry with the new status
-- =====================================================
CREATE OR REPLACE FUNCTION log_attendance_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if presenceStatus actually changed
    IF OLD."presenceStatus" IS DISTINCT FROM NEW."presenceStatus" THEN
        -- Close the previous attendance log entry (set endTime)
        UPDATE "AttendanceLog"
        SET "endTime" = CURRENT_TIMESTAMP
        WHERE "memberId" = NEW.id
          AND "endTime" IS NULL;
        
        -- Create new log entry for the new status
        INSERT INTO "AttendanceLog" ("memberId", "status", "source", "note")
        VALUES (NEW.id, NEW."presenceStatus", 'WEB', NEW."presenceNote");
        
        -- Update the presenceUpdatedAt timestamp
        NEW."presenceUpdatedAt" = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on Member to auto-log presence changes
CREATE TRIGGER member_presence_change_trigger
    BEFORE UPDATE ON "Member"
    FOR EACH ROW
    EXECUTE FUNCTION log_attendance_change();

-- =====================================================
-- Initialize: Create initial AttendanceLog entry for existing members
-- =====================================================
INSERT INTO "AttendanceLog" ("memberId", "status", "source", "note")
SELECT id, 'OUT', 'AUTO', 'Initial status'
FROM "Member";
