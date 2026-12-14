import type {
  AttendanceRecord,
  IndonesianTimezone,
  ScheduleEvaluation,
  SessionId,
  SessionWindowConfig,
} from '../types/attendance';

export const BIMTEK_START_DATE = '2026-12-16';
export const BIMTEK_END_DATE = '2026-12-25';

export const BIMTEK_DATES: readonly string[] = [
  '2026-12-16',
  '2026-12-17',
  '2026-12-18',
  '2026-12-19',
  '2026-12-20',
  '2026-12-21',
  '2026-12-22',
  '2026-12-23',
  '2026-12-24',
  '2026-12-25',
];

export const SESSION_WINDOWS: readonly SessionWindowConfig[] = [
  {
    id: 'pagi',
    label: 'Sesi Pagi',
    startHour: 5,
    startMinute: 0,
    endHour: 8,
    endMinute: 0,
    timeRangeLabel: '05.00 – 08.00',
  },
  {
    id: 'siang',
    label: 'Sesi Siang',
    startHour: 13,
    startMinute: 0,
    endHour: 14,
    endMinute: 0,
    timeRangeLabel: '13.00 – 14.00',
  },
  {
    id: 'malam',
    label: 'Sesi Malam',
    startHour: 19,
    startMinute: 0,
    endHour: 20,
    endMinute: 0,
    timeRangeLabel: '19.00 – 20.00',
  },
];

export const TIMEZONE_META: Record<
  IndonesianTimezone,
  { abbr: string; offsetHours: number; label: string }
> = {
  'Asia/Jakarta': { abbr: 'WIB', offsetHours: 7, label: 'WIB (UTC+7)' },
  'Asia/Makassar': { abbr: 'WITA', offsetHours: 8, label: 'WITA (UTC+8)' },
  'Asia/Jayapura': { abbr: 'WIT', offsetHours: 9, label: 'WIT (UTC+9)' },
};

export const LINK_CODE_PATTERN = /^[a-zA-Z0-9_-]{4,32}$/;

export interface ZonedClockParts {
  year: number;
  month: number; // 1..12
  day: number;   // 1..31
  hour: number;  // 0..23
  minute: number;
  second: number;
  dateKey: string;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function getZonedClockParts(
  utcDate: Date,
  timezone: IndonesianTimezone = 'Asia/Makassar',
): ZonedClockParts {
  const offsetMs = TIMEZONE_META[timezone].offsetHours * 3600 * 1000;
  const shifted = new Date(utcDate.getTime() + offsetMs);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  const second = shifted.getUTCSeconds();

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dateKey: `${year}-${pad2(month)}-${pad2(day)}`,
  };
}

/**
 * Converts a local dateKey + time in the given Indonesian timezone into a UTC Date.
 */
export function zonedDateTimeToUtc(
  dateKey: string,
  hour: number,
  minute: number,
  second: number,
  timezone: IndonesianTimezone = 'Asia/Makassar',
): Date {
  const [yearStr, monthStr, dayStr] = dateKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const offsetHours = TIMEZONE_META[timezone].offsetHours;
  const utcMs = Date.UTC(year, month - 1, day, hour - offsetHours, minute, second, 0);
  return new Date(utcMs);
}

export function isDateInBimtekPeriod(dateKey: string): boolean {
  return dateKey >= BIMTEK_START_DATE && dateKey <= BIMTEK_END_DATE;
}

export function getSessionForTime(hour: number, minute: number): SessionWindowConfig | null {
  const minutesOfDay = hour * 60 + minute;
  for (const session of SESSION_WINDOWS) {
    const startTotal = session.startHour * 60 + session.startMinute;
    const endTotal = session.endHour * 60 + session.endMinute;
    if (minutesOfDay >= startTotal && minutesOfDay <= endTotal) {
      return session;
    }
  }
  return null;
}

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const INDONESIAN_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function formatIndonesianDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${INDONESIAN_DAYS[utcDay]}, ${d} ${INDONESIAN_MONTHS[m - 1]} ${y}`;
}

export function formatShortIndonesianDate(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number);
  if (!m || !d) return dateKey;
  return `${d} Des`;
}

export function formatDurationCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(clamped / 86400);
  const hours = Math.floor((clamped % 86400) / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  if (days > 0) {
    return `${days} hari ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

export function evaluateAttendanceSchedule(
  nowUtc: Date,
  timezone: IndonesianTimezone = 'Asia/Makassar',
): ScheduleEvaluation {
  const parts = getZonedClockParts(nowUtc, timezone);
  const tzMeta = TIMEZONE_META[timezone];
  const formattedDate = formatIndonesianDate(parts.dateKey);
  const formattedTime = `${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)} ${tzMeta.abbr}`;

  const periodStatus: ScheduleEvaluation['periodStatus'] =
    parts.dateKey < BIMTEK_START_DATE
      ? 'before_period'
      : parts.dateKey > BIMTEK_END_DATE
        ? 'after_period'
        : 'during_period';

  const isWithinDatePeriod = periodStatus === 'during_period';
  const dayIndex = isWithinDatePeriod ? BIMTEK_DATES.indexOf(parts.dateKey) + 1 : null;

  const activeSession = isWithinDatePeriod
    ? getSessionForTime(parts.hour, parts.minute)
    : null;

  const isAttendanceOpen = Boolean(isWithinDatePeriod && activeSession);

  let secondsUntilClose: number | null = null;
  if (isAttendanceOpen && activeSession) {
    const closeUtc = zonedDateTimeToUtc(
      parts.dateKey,
      activeSession.endHour,
      activeSession.endMinute,
      0,
      timezone,
    );
    secondsUntilClose = Math.max(0, Math.floor((closeUtc.getTime() - nowUtc.getTime()) / 1000));
  }

  let nextOpeningInfo: ScheduleEvaluation['nextOpeningInfo'] = null;
  if (periodStatus === 'before_period') {
    const firstSession = SESSION_WINDOWS[0];
    const openUtc = zonedDateTimeToUtc(
      BIMTEK_START_DATE,
      firstSession.startHour,
      firstSession.startMinute,
      0,
      timezone,
    );
    nextOpeningInfo = {
      dateKey: BIMTEK_START_DATE,
      session: firstSession,
      secondsRemaining: Math.max(0, Math.floor((openUtc.getTime() - nowUtc.getTime()) / 1000)),
      label: `${firstSession.label} (${formatIndonesianDate(BIMTEK_START_DATE)} pukul ${firstSession.timeRangeLabel.split(' – ')[0]} ${tzMeta.abbr})`,
    };
  } else if (periodStatus === 'during_period' && !activeSession) {
    const currentMinutes = parts.hour * 60 + parts.minute;
    const upcomingToday = SESSION_WINDOWS.find(
      (s) => s.startHour * 60 + s.startMinute > currentMinutes,
    );

    if (upcomingToday) {
      const openUtc = zonedDateTimeToUtc(
        parts.dateKey,
        upcomingToday.startHour,
        upcomingToday.startMinute,
        0,
        timezone,
      );
      nextOpeningInfo = {
        dateKey: parts.dateKey,
        session: upcomingToday,
        secondsRemaining: Math.max(0, Math.floor((openUtc.getTime() - nowUtc.getTime()) / 1000)),
        label: `${upcomingToday.label} hari ini pukul ${upcomingToday.timeRangeLabel.split(' – ')[0]} ${tzMeta.abbr}`,
      };
    } else if (parts.dateKey < BIMTEK_END_DATE) {
      const nextDayIndex = BIMTEK_DATES.indexOf(parts.dateKey) + 1;
      const nextDateKey = BIMTEK_DATES[nextDayIndex];
      const firstSession = SESSION_WINDOWS[0];
      const openUtc = zonedDateTimeToUtc(
        nextDateKey,
        firstSession.startHour,
        firstSession.startMinute,
        0,
        timezone,
      );
      nextOpeningInfo = {
        dateKey: nextDateKey,
        session: firstSession,
        secondsRemaining: Math.max(0, Math.floor((openUtc.getTime() - nowUtc.getTime()) / 1000)),
        label: `${firstSession.label} (${formatIndonesianDate(nextDateKey)} pukul ${firstSession.timeRangeLabel.split(' – ')[0]} ${tzMeta.abbr})`,
      };
    }
  }

  return {
    dateKey: parts.dateKey,
    formattedDate,
    formattedTime,
    timezoneLabel: tzMeta.abbr,
    isWithinDatePeriod,
    periodStatus,
    activeSession,
    isAttendanceOpen,
    nextOpeningInfo,
    secondsUntilClose,
    dayIndex,
  };
}

export function buildAttendanceDocId(
  dateKey: string,
  sessionId: SessionId,
  userId: string,
): string {
  return `${dateKey}_${sessionId}_${userId}`;
}

export function hasSubmittedSession(
  records: readonly AttendanceRecord[],
  userId: string,
  dateKey: string,
  sessionId: SessionId,
): boolean {
  return records.some(
    (r) => r.userId === userId && r.dateKey === dateKey && r.sessionId === sessionId,
  );
}

export function countDailyAttendances(
  records: readonly AttendanceRecord[],
  userId: string,
  dateKey: string,
): number {
  const uniqueSessions = new Set(
    records
      .filter((r) => r.userId === userId && r.dateKey === dateKey)
      .map((r) => r.sessionId),
  );
  return uniqueSessions.size;
}

export interface AttendanceValidationInput {
  participantName: string;
  participantIdNo: string;
  unit: string;
  notes: string;
}

export function validateAttendanceInput(
  input: AttendanceValidationInput,
): { valid: boolean; errors: Partial<Record<keyof AttendanceValidationInput, string>> } {
  const errors: Partial<Record<keyof AttendanceValidationInput, string>> = {};
  const name = input.participantName.trim();
  const idNo = input.participantIdNo.trim();
  const unit = input.unit.trim();
  const notes = input.notes.trim();

  if (name.length < 3 || name.length > 100) {
    errors.participantName = 'Nama lengkap harus 3–100 karakter.';
  }
  if (idNo.length < 3 || idNo.length > 40) {
    errors.participantIdNo = 'NIP / Nomor Peserta harus 3–40 karakter.';
  }
  if (unit.length < 2 || unit.length > 100) {
    errors.unit = 'Unit / Wilayah tugas harus 2–100 karakter.';
  }
  if (notes.length > 200) {
    errors.notes = 'Catatan maksimal 200 karakter.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function sanitizeLinkCode(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

export function formatIsoInTimezone(
  isoString: string,
  timezone: IndonesianTimezone = 'Asia/Makassar',
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  const parts = getZonedClockParts(date, timezone);
  return `${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)} ${TIMEZONE_META[timezone].abbr}`;
}

