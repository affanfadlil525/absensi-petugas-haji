import type { AttendanceRecord } from '../types/attendance';
import { SESSION_WINDOWS } from './attendanceSchedule';

function escapeCsvCell(value: string): string {
  const cleaned = value.replace(/\r?\n/g, ' ');
  if (cleaned.includes(',') || cleaned.includes('"') || cleaned.includes(';')) {
    return `"${cleaned.replace(/"/g, '""')}"`;
  }
  return cleaned;
}

export function downloadAttendanceCsv(
  records: readonly AttendanceRecord[],
  linkTitle: string,
): void {
  const headers = [
    'Tanggal',
    'Sesi',
    'Jam Sesi',
    'Nama Peserta',
    'NIP / Nomor Peserta',
    'Unit / Wilayah',
    'Email Akun',
    'Waktu Tercatat (ISO)',
    'Sumber Input',
    'Catatan',
  ];

  const rows = records.map((rec) => {
    const sessionMeta = SESSION_WINDOWS.find((s) => s.id === rec.sessionId);
    return [
      rec.dateKey,
      sessionMeta?.label ?? rec.sessionId,
      sessionMeta?.timeRangeLabel ?? '-',
      rec.participantName,
      rec.participantIdNo,
      rec.unit,
      rec.userEmail,
      rec.recordedAtIso,
      rec.entrySource === 'admin_manual'
        ? 'Input Panitia'
        : rec.entrySource === 'simulation'
          ? 'Simulasi'
          : 'Link Peserta',
      rec.notes,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvBody = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const slug = linkTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  anchor.href = url;
  anchor.download = `rekap-absensi-${slug || 'bimtek'}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
