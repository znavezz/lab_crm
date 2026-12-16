-- Revert: Add Attendance Tracking

-- Drop triggers first
DROP TRIGGER IF EXISTS member_presence_change_trigger ON "Member";

-- Drop trigger functions
DROP FUNCTION IF EXISTS log_attendance_change();

-- Drop tables
DROP TABLE IF EXISTS "PlannedAttendance";
DROP TABLE IF EXISTS "AttendanceLog";

-- Remove presence columns from Member
ALTER TABLE "Member" 
  DROP COLUMN IF EXISTS "presenceStatus",
  DROP COLUMN IF EXISTS "presenceUpdatedAt",
  DROP COLUMN IF EXISTS "presenceNote";

-- Drop indexes (if they weren't dropped with columns)
DROP INDEX IF EXISTS "Member_presenceStatus_idx";
DROP INDEX IF EXISTS "Member_presenceUpdatedAt_idx";

-- Drop enums
DROP TYPE IF EXISTS "StatusSource";
DROP TYPE IF EXISTS "PresenceStatus";
