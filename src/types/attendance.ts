export type SessionId = 'pagi' | 'siang' | 'malam';

export type IndonesianTimezone = 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';

export interface SessionWindowConfig {
  id: SessionId;
  label: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  timeRangeLabel: string;
}

export interface BimtekLink {
  linkId: string;
  title: string;
  code: string;
  organizer: string;
  location: string;
  startDate: string; // '2026-12-16'
  endDate: string;   // '2026-12-25'
  timezone: IndonesianTimezone;
  isActive: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  attendanceId: string; // `${dateKey}_${sessionId}_${userId}`
  linkId: string;
  dateKey: string;      // '2026-12-16'..'2026-12-25'
  sessionId: SessionId;
  userId: string;
  userEmail: string;
  participantName: string;
  participantIdNo: string;
  unit: string;
  notes: string;
  entrySource: 'participant_link' | 'admin_manual' | 'simulation';
  recordedAt?: unknown;
  recordedAtIso: string;
}

export interface ScheduleEvaluation {
  dateKey: string;
  formattedDate: string;
  formattedTime: string;
  timezoneLabel: string;
  isWithinDatePeriod: boolean;
  periodStatus: 'before_period' | 'during_period' | 'after_period';
  activeSession: SessionWindowConfig | null;
  isAttendanceOpen: boolean;
  nextOpeningInfo: {
    dateKey: string;
    session: SessionWindowConfig;
    secondsRemaining: number;
    label: string;
  } | null;
  secondsUntilClose: number | null;
  dayIndex: number | null; // 1..10 if within 16-25 Dec 2026
}
