import React, { useMemo, useState } from 'react';
import { Download, Search, UserPlus } from 'lucide-react';
import type {
  AttendanceRecord,
  BimtekLink,
  IndonesianTimezone,
  SessionId,
} from '../types/attendance';
import {
  BIMTEK_DATES,
  SESSION_WINDOWS,
  formatIsoInTimezone,
  formatShortIndonesianDate,
} from '../utils/attendanceSchedule';
import { downloadAttendanceCsv } from '../utils/csvExport';

interface AttendanceRecapViewProps {
  activeLink: BimtekLink;
  allLinks: readonly BimtekLink[];
  onSelectLinkCode: (code: string) => void;
  timezone: IndonesianTimezone;
  records: readonly AttendanceRecord[];
  isAdmin: boolean;
  onAdminManualAdd?: (payload: {
    dateKey: string;
    sessionId: SessionId;
    participantName: string;
    participantIdNo: string;
    unit: string;
    notes: string;
  }) => Promise<void>;
}

export const AttendanceRecapView: React.FC<AttendanceRecapViewProps> = ({
  activeLink,
  allLinks,
  onSelectLinkCode,
  timezone,
  records,
  isAdmin,
  onAdminManualAdd,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [sessionFilter, setSessionFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'log' | 'matrix'>('log');

  // Admin Manual Entry modal state
  const [manualOpen, setManualOpen] = useState(false);
  const [manualDate, setManualDate] = useState('2026-12-16');
  const [manualSession, setManualSession] = useState<SessionId>('pagi');
  const [manualName, setManualName] = useState('');
  const [manualIdNo, setManualIdNo] = useState('');
  const [manualUnit, setManualUnit] = useState('');
  const [manualNotes, setManualNotes] = useState('Input manual panitia');
  const [manualSaving, setManualSaving] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (dateFilter !== 'all' && rec.dateKey !== dateFilter) return false;
      if (sessionFilter !== 'all' && rec.sessionId !== sessionFilter) return false;
      if (!q) return true;
      return (
        rec.participantName.toLowerCase().includes(q) ||
        rec.participantIdNo.toLowerCase().includes(q) ||
        rec.unit.toLowerCase().includes(q) ||
        rec.userEmail.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, dateFilter, sessionFilter]);

  const participantsMatrix = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        idNo: string;
        unit: string;
        sessionsByDate: Record<string, Set<SessionId>>;
        totalCount: number;
      }
    >();

    for (const rec of records) {
      const pKey = `${rec.participantIdNo.toLowerCase()}_${rec.userId}`;
      const existing = map.get(pKey);
      if (!existing) {
        map.set(pKey, {
          key: pKey,
          name: rec.participantName,
          idNo: rec.participantIdNo,
          unit: rec.unit,
          sessionsByDate: { [rec.dateKey]: new Set([rec.sessionId]) },
          totalCount: 1,
        });
      } else {
        if (!existing.sessionsByDate[rec.dateKey]) {
          existing.sessionsByDate[rec.dateKey] = new Set();
        }
        if (!existing.sessionsByDate[rec.dateKey].has(rec.sessionId)) {
          existing.sessionsByDate[rec.dateKey].add(rec.sessionId);
          existing.totalCount += 1;
        }
      }
    }

    const q = searchQuery.trim().toLowerCase();
    return Array.from(map.values()).filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.idNo.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery]);

  const stats = useMemo(() => {
    const uniqueParticipants = new Set(records.map((r) => r.userId)).size;
    const pagiCount = records.filter((r) => r.sessionId === 'pagi').length;
    const siangCount = records.filter((r) => r.sessionId === 'siang').length;
    const malamCount = records.filter((r) => r.sessionId === 'malam').length;
    return {
      uniqueParticipants,
      totalCheckins: records.length,
      pagiCount,
      siangCount,
      malamCount,
    };
  }, [records]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAdminManualAdd) return;
    if (manualName.trim().length < 3 || manualIdNo.trim().length < 3 || manualUnit.trim().length < 2) {
      setManualError('Lengkapi nama peserta, NIP/Nomor Petugas, dan unit dengan benar.');
      return;
    }
    setManualError(null);
    setManualSaving(true);
    try {
      await onAdminManualAdd({
        dateKey: manualDate,
        sessionId: manualSession,
        participantName: manualName.trim(),
        participantIdNo: manualIdNo.trim(),
        unit: manualUnit.trim(),
        notes: manualNotes.trim(),
      });
      setManualName('');
      setManualIdNo('');
      setManualUnit('');
      setManualOpen(false);
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Gagal menyimpan data manual.');
    } finally {
      setManualSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-stone-900 tracking-tight">
            Rekap Kehadiran Peserta
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            Pemantauan presensi harian (Pagi, Siang, Malam) periode 16–25 Desember 2026.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allLinks.length > 1 && (
            <select
              aria-label="Pilih link Bimtek"
              value={activeLink.code}
              onChange={(e) => onSelectLinkCode(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-stone-200 rounded-lg text-stone-700"
            >
              {allLinks.map((lnk) => (
                <option key={lnk.linkId} value={lnk.code}>
                  {lnk.title}
                </option>
              ))}
            </select>
          )}
          {isAdmin && onAdminManualAdd && (
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-200 hover:bg-stone-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Input Manual Panitia</span>
            </button>
          )}
          <button
            type="button"
            disabled={filteredRecords.length === 0}
            onClick={() => downloadAttendanceCsv(filteredRecords, activeLink.title)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-haji-700 hover:bg-haji-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Rekap CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <div className="text-xs text-stone-500">Total Peserta Tercatat</div>
          <div className="text-2xl font-bold font-mono text-stone-900 mt-1 tabular-nums">
            {stats.uniqueParticipants}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <div className="text-xs text-stone-500">Total Catatan Absensi</div>
          <div className="text-2xl font-bold font-mono text-stone-900 mt-1 tabular-nums">
            {stats.totalCheckins}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <div className="text-xs text-stone-500">Sesi Pagi / Siang</div>
          <div className="text-2xl font-bold font-mono text-stone-900 mt-1 tabular-nums">
            {stats.pagiCount} / {stats.siangCount}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <div className="text-xs text-stone-500">Sesi Malam</div>
          <div className="text-2xl font-bold font-mono text-stone-900 mt-1 tabular-nums">
            {stats.malamCount}
          </div>
        </div>
      </section>

      {/* Filter & View Toggle Toolbar */}
      <section className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Cari peserta"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, NIP, atau unit..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-haji-700"
            />
          </div>

          <select
            aria-label="Filter tanggal"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-700 font-mono"
          >
            <option value="all">Semua Tanggal (16–25 Des)</option>
            {BIMTEK_DATES.map((d) => (
              <option key={d} value={d}>
                {formatShortIndonesianDate(d)} 2026
              </option>
            ))}
          </select>

          <select
            aria-label="Filter sesi"
            value={sessionFilter}
            onChange={(e) => setSessionFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-700"
          >
            <option value="all">Semua Sesi (3x/hari)</option>
            {SESSION_WINDOWS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} ({s.timeRangeLabel})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('log')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'log'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Log Absensi
          </button>
          <button
            type="button"
            onClick={() => setViewMode('matrix')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'matrix'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Matriks 10 Hari
          </button>
        </div>
      </section>

      {/* Table Content */}
      {viewMode === 'log' ? (
        <section className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          {filteredRecords.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-sm font-semibold text-stone-900">
                Belum Ada Catatan Kehadiran
              </p>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Catatan absensi peserta yang masuk melalui link akan tampil secara otomatis di sini pada periode 16–25 Desember 2026.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold text-stone-600">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Sesi</th>
                    <th className="py-3 px-4">Nama Peserta</th>
                    <th className="py-3 px-4">NIP / ID</th>
                    <th className="py-3 px-4">Unit / Wilayah</th>
                    <th className="py-3 px-4">Waktu Input</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs">
                  {filteredRecords.map((rec) => {
                    const sess = SESSION_WINDOWS.find((s) => s.id === rec.sessionId);
                    return (
                      <tr key={rec.attendanceId} className="hover:bg-stone-50/70">
                        <td className="py-3 px-4 font-mono text-stone-700 tabular-nums whitespace-nowrap">
                          {rec.dateKey}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-medium text-haji-800">{sess?.label}</span>
                          <span className="text-stone-400 ml-1.5 font-mono tabular-nums">
                            {sess?.timeRangeLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-stone-900">
                          {rec.participantName}
                        </td>
                        <td className="py-3 px-4 font-mono text-stone-700 tabular-nums">
                          {rec.participantIdNo}
                        </td>
                        <td className="py-3 px-4 text-stone-600">{rec.unit}</td>
                        <td className="py-3 px-4 font-mono text-stone-500 tabular-nums whitespace-nowrap">
                          {formatIsoInTimezone(rec.recordedAtIso, timezone)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          {participantsMatrix.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-sm font-semibold text-stone-900">
                Matriks Kehadiran Masih Kosong
              </p>
              <p className="text-xs text-stone-500">
                Rekap per peserta (3 sesi × 10 hari) akan muncul setelah ada presensi masuk.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold text-stone-600">
                    <th className="py-3 px-4">Peserta</th>
                    <th className="py-3 px-4">Unit</th>
                    {BIMTEK_DATES.map((d) => (
                      <th key={d} className="py-3 px-2 text-center font-mono tabular-nums">
                        {formatShortIndonesianDate(d)}
                      </th>
                    ))}
                    <th className="py-3 px-4 text-right font-mono">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs">
                  {participantsMatrix.map((row) => (
                    <tr key={row.key} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4">
                        <div className="font-medium text-stone-900">{row.name}</div>
                        <div className="text-[11px] font-mono text-stone-500 tabular-nums">
                          {row.idNo}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-stone-600">{row.unit}</td>
                      {BIMTEK_DATES.map((d) => {
                        const set = row.sessionsByDate[d];
                        const count = set ? set.size : 0;
                        return (
                          <td
                            key={d}
                            className={`py-3 px-2 text-center font-mono tabular-nums ${
                              count === 3
                                ? 'text-emerald-700 font-semibold'
                                : count > 0
                                  ? 'text-amber-700 font-medium'
                                  : 'text-stone-300'
                            }`}
                          >
                            {count}/3
                          </td>
                        );
                      })}
                      <td className="py-3 px-4 text-right font-mono font-semibold text-stone-900 tabular-nums">
                        {row.totalCount}/30
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Admin Manual Input Modal */}
      {manualOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-modal-title"
          className="fixed inset-0 z-50 bg-stone-900/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-stone-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h2 id="manual-modal-title" className="text-lg font-semibold text-stone-900">
              Input Absensi Manual (Panitia)
            </h2>
            <form onSubmit={handleManualSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="m-date" className="block text-xs font-medium text-stone-700 mb-1">
                    Tanggal
                  </label>
                  <select
                    id="m-date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg font-mono"
                  >
                    {BIMTEK_DATES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="m-sess" className="block text-xs font-medium text-stone-700 mb-1">
                    Sesi
                  </label>
                  <select
                    id="m-sess"
                    value={manualSession}
                    onChange={(e) => setManualSession(e.target.value as SessionId)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
                  >
                    {SESSION_WINDOWS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} ({s.timeRangeLabel})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="m-name" className="block text-xs font-medium text-stone-700 mb-1">
                  Nama Peserta
                </label>
                <input
                  id="m-name"
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="m-id" className="block text-xs font-medium text-stone-700 mb-1">
                  NIP / Nomor Petugas
                </label>
                <input
                  id="m-id"
                  type="text"
                  value={manualIdNo}
                  onChange={(e) => setManualIdNo(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="m-unit" className="block text-xs font-medium text-stone-700 mb-1">
                  Unit / Wilayah
                </label>
                <input
                  id="m-unit"
                  type="text"
                  value={manualUnit}
                  onChange={(e) => setManualUnit(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="m-notes" className="block text-xs font-medium text-stone-700 mb-1">
                  Catatan
                </label>
                <input
                  id="m-notes"
                  type="text"
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                />
              </div>
              {manualError && <p className="text-xs text-rose-700">{manualError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={manualSaving}
                  className="px-4 py-2 text-xs font-medium text-white bg-haji-700 hover:bg-haji-800 rounded-lg"
                >
                  {manualSaving ? 'Menyimpan...' : 'Simpan Absensi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
