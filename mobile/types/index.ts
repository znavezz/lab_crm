// Type definitions for Lab Presence App

export type PresenceStatus = 'IN_LAB' | 'WORKING_FROM_HOME' | 'OUT';

export type MemberRole = 'PI' | 'STUDENT' | 'LAB_MANAGER' | 'RESEARCHER' | 'ADVISOR' | 'INTERN' | 'CONTRACTOR' | 'GUEST' | 'ALUMNI' | 'OTHER';

export type MemberRank = 'PROFESSOR' | 'PhD' | 'POSTDOC' | 'MSc' | 'BSc' | 'Mr' | 'Mrs';

export interface Member {
  id: string;
  name: string;
  photoUrl?: string | null;
  role?: MemberRole | null;
  rank?: MemberRank | null;
  presenceStatus: PresenceStatus;
  presenceUpdatedAt: string;
  presenceNote?: string | null;
}

export interface PlannedAttendance {
  id: string;
  memberId: string;
  plannedDate: string;
  plannedStatus: PresenceStatus;
  expectedArrival?: string | null;
  note?: string | null;
}

export interface AttendanceLog {
  id: string;
  memberId: string;
  status: PresenceStatus;
  startTime: string;
  endTime?: string | null;
  source: 'MOBILE_APP' | 'WEB' | 'AUTO';
  note?: string | null;
}

// Context types
export interface StatusContextType {
  currentUser: Member | null;
  teamMembers: Member[];
  isLoading: boolean;
  error: string | null;
  updateStatus: (status: PresenceStatus, note?: string) => Promise<void>;
  refreshTeam: () => Promise<void>;
}

// API response types
export interface PresenceCountsResponse {
  inLab: number;
  workingFromHome: number;
  out: number;
  total: number;
}

