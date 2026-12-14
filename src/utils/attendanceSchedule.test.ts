import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIMTEK_DATES,
  buildAttendanceDocId,
  countDailyAttendances,
  evaluateAttendanceSchedule,
  formatIsoInTimezone,
  getSessionForTime,
  hasSubmittedSession,
  isDateInBimtekPeriod,
  sanitizeLinkCode,
  validateAttendanceInput,
  zonedDateTimeToUtc,
} from './attendanceSchedule';
import type { AttendanceRecord } from '../types/attendance';

test('BIMTEK_DATES covers exact 10-day period 16-25 Dec 2026', () => {
  assert.equal(BIMTEK_DATES.length, 10);
  assert.equal(BIMTEK_DATES[0], '2026-12-16');
  assert.equal(BIMTEK_DATES[9], '2026-12-25');
  assert.equal(isDateInBimtekPeriod('2026-12-15'), false);
  assert.equal(isDateInBimtekPeriod('2026-12-16'), true);
  assert.equal(isDateInBimtekPeriod('2026-12-25'), true);
  assert.equal(isDateInBimtekPeriod('2026-12-26'), false);
});

test('Session windows strictly enforce Pagi (5-8), Siang (13-14), Malam (19-20)', () => {
  // Pagi: 05:00 - 08:00
  assert.equal(getSessionForTime(4, 59), null);
  assert.equal(getSessionForTime(5, 0)?.id, 'pagi');
  assert.equal(getSessionForTime(7, 30)?.id, 'pagi');
  assert.equal(getSessionForTime(8, 0)?.id, 'pagi');
  assert.equal(getSessionForTime(8, 1), null);

  // Siang: 13:00 - 14:00
  assert.equal(getSessionForTime(12, 59), null);
  assert.equal(getSessionForTime(13, 0)?.id, 'siang');
  assert.equal(getSessionForTime(13, 45)?.id, 'siang');
  assert.equal(getSessionForTime(14, 0)?.id, 'siang');
  assert.equal(getSessionForTime(14, 1), null);

  // Malam: 19:00 - 20:00
  assert.equal(getSessionForTime(18, 59), null);
  assert.equal(getSessionForTime(19, 0)?.id, 'malam');
  assert.equal(getSessionForTime(19, 30)?.id, 'malam');
  assert.equal(getSessionForTime(20, 0)?.id, 'malam');
  assert.equal(getSessionForTime(20, 1), null);
});

test('evaluateAttendanceSchedule locks outside Dec 16-25 2026 even during session hours', () => {
  const dec14Morning = zonedDateTimeToUtc('2026-12-14', 6, 30, 0, 'Asia/Jakarta');
  const evalBefore = evaluateAttendanceSchedule(dec14Morning, 'Asia/Jakarta');
  assert.equal(evalBefore.isWithinDatePeriod, false);
  assert.equal(evalBefore.periodStatus, 'before_period');
  assert.equal(evalBefore.isAttendanceOpen, false);
  assert.equal(evalBefore.activeSession, null);
  assert.equal(evalBefore.nextOpeningInfo?.dateKey, '2026-12-16');
  assert.equal(evalBefore.nextOpeningInfo?.session.id, 'pagi');

  const dec26Siang = zonedDateTimeToUtc('2026-12-26', 13, 30, 0, 'Asia/Jakarta');
  const evalAfter = evaluateAttendanceSchedule(dec26Siang, 'Asia/Jakarta');
  assert.equal(evalAfter.isWithinDatePeriod, false);
  assert.equal(evalAfter.periodStatus, 'after_period');
  assert.equal(evalAfter.isAttendanceOpen, false);
  assert.equal(evalAfter.nextOpeningInfo, null);
});

test('evaluateAttendanceSchedule opens inside Dec 16-25 2026 at exact session hours', () => {
  const dec16Siang = zonedDateTimeToUtc('2026-12-16', 13, 15, 0, 'Asia/Jakarta');
  const evalOpen = evaluateAttendanceSchedule(dec16Siang, 'Asia/Jakarta');
  assert.equal(evalOpen.isWithinDatePeriod, true);
  assert.equal(evalOpen.dayIndex, 1);
  assert.equal(evalOpen.isAttendanceOpen, true);
  assert.equal(evalOpen.activeSession?.id, 'siang');
  assert.ok((evalOpen.secondsUntilClose ?? 0) > 0);

  const dec16Closed = zonedDateTimeToUtc('2026-12-16', 10, 0, 0, 'Asia/Jakarta');
  const evalClosed = evaluateAttendanceSchedule(dec16Closed, 'Asia/Jakarta');
  assert.equal(evalClosed.isWithinDatePeriod, true);
  assert.equal(evalClosed.isAttendanceOpen, false);
  assert.equal(evalClosed.nextOpeningInfo?.session.id, 'siang');
  assert.equal(evalClosed.nextOpeningInfo?.dateKey, '2026-12-16');
});

test('evaluateAttendanceSchedule wraps to next day pagi after 20:00', () => {
  const dec16NightClosed = zonedDateTimeToUtc('2026-12-16', 21, 0, 0, 'Asia/Jakarta');
  const evalClosed = evaluateAttendanceSchedule(dec16NightClosed, 'Asia/Jakarta');
  assert.equal(evalClosed.isAttendanceOpen, false);
  assert.equal(evalClosed.nextOpeningInfo?.dateKey, '2026-12-17');
  assert.equal(evalClosed.nextOpeningInfo?.session.id, 'pagi');
});

test('Daily 3x limit and duplicate session detection work accurately', () => {
  const records: AttendanceRecord[] = [
    {
      attendanceId: buildAttendanceDocId('2026-12-16', 'pagi', 'u1'),
      linkId: 'bimtek-2026',
      dateKey: '2026-12-16',
      sessionId: 'pagi',
      userId: 'u1',
      userEmail: 'u1@example.com',
      participantName: 'Budi Santoso',
      participantIdNo: '19900101',
      unit: 'Kecamatan A',
      notes: '',
      entrySource: 'participant_link',
      recordedAtIso: '2026-12-16T06:00:00+07:00',
    },
    {
      attendanceId: buildAttendanceDocId('2026-12-16', 'siang', 'u1'),
      linkId: 'bimtek-2026',
      dateKey: '2026-12-16',
      sessionId: 'siang',
      userId: 'u1',
      userEmail: 'u1@example.com',
      participantName: 'Budi Santoso',
      participantIdNo: '19900101',
      unit: 'Kecamatan A',
      notes: '',
      entrySource: 'participant_link',
      recordedAtIso: '2026-12-16T13:20:00+07:00',
    },
  ];

  assert.equal(hasSubmittedSession(records, 'u1', '2026-12-16', 'pagi'), true);
  assert.equal(hasSubmittedSession(records, 'u1', '2026-12-16', 'malam'), false);
  assert.equal(countDailyAttendances(records, 'u1', '2026-12-16'), 2);
  assert.equal(countDailyAttendances(records, 'u1', '2026-12-17'), 0);
});

test('validateAttendanceInput rejects empty/short inputs and accepts valid data', () => {
  const bad = validateAttendanceInput({
    participantName: 'A',
    participantIdNo: '',
    unit: 'X',
    notes: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.participantName);
  assert.ok(bad.errors.participantIdNo);
  assert.ok(bad.errors.unit);

  const good = validateAttendanceInput({
    participantName: 'Siti Aminah',
    participantIdNo: 'PTG-042',
    unit: 'Kelurahan Menteng',
    notes: 'Hadir tepat waktu',
  });
  assert.equal(good.valid, true);
  assert.equal(sanitizeLinkCode('  Bimtek Petugas 2026! '), 'bimtek-petugas-2026');
});

test('formatIsoInTimezone converts UTC ISO string to WIB/WITA accurately and defaults to WITA', () => {
  const utcIso = '2026-12-15T23:30:00.000Z';
  assert.equal(formatIsoInTimezone(utcIso, 'Asia/Jakarta'), '06:30:00 WIB');
  assert.equal(formatIsoInTimezone(utcIso, 'Asia/Makassar'), '07:30:00 WITA');
  assert.equal(formatIsoInTimezone(utcIso), '07:30:00 WITA');
  const evalDefault = evaluateAttendanceSchedule(new Date(utcIso));
  assert.equal(evalDefault.timezoneLabel, 'WITA');
  assert.equal(evalDefault.dateKey, '2026-12-16');
  assert.equal(evalDefault.activeSession?.id, 'pagi');
});

