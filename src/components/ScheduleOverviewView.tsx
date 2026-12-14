import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import type { IndonesianTimezone } from '../types/attendance';
import {
  BIMTEK_DATES,
  SESSION_WINDOWS,
  TIMEZONE_META,
  formatIndonesianDate,
} from '../utils/attendanceSchedule';

interface ScheduleOverviewViewProps {
  timezone: IndonesianTimezone;
}

export const ScheduleOverviewView: React.FC<ScheduleOverviewViewProps> = ({ timezone }) => {
  const tzAbbr = TIMEZONE_META[timezone].abbr;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
          Jadwal Resmi Absensi Bimtek Petugas
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Absensi dibuka selama 10 hari penuh (16–25 Desember 2026) sebanyak 3 kali sehari pada jam yang telah ditetapkan.
        </p>
      </div>

      {/* 3 Session Rules */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SESSION_WINDOWS.map((s, idx) => (
          <div key={s.id} className="bg-white border border-stone-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-stone-500">
              <span>Sesi {idx + 1} Harian</span>
              <Clock className="w-4 h-4 text-haji-700" />
            </div>
            <h2 className="text-lg font-semibold text-stone-900">{s.label}</h2>
            <p className="text-xl font-mono font-bold text-haji-800 tabular-nums">
              {s.timeRangeLabel} {tzAbbr}
            </p>
            <p className="text-xs text-stone-600">
              Formulir link peserta terbuka otomatis dan mengunci kembali setelah batas jam sesi berakhir.
            </p>
          </div>
        ))}
      </section>

      {/* 10-Day Complete Table */}
      <section className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-haji-700" />
          <h2 className="text-base font-semibold text-stone-900">
            Rincian Jadwal 16–25 Desember 2026 (30 Sesi)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold text-stone-600">
                <th className="py-3 px-4">Hari</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Sesi Pagi</th>
                <th className="py-3 px-4">Sesi Siang</th>
                <th className="py-3 px-4">Sesi Malam</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {BIMTEK_DATES.map((dateKey, i) => (
                <tr key={dateKey} className="hover:bg-stone-50/70">
                  <td className="py-3 px-4 font-mono font-semibold text-stone-700 tabular-nums">
                    Hari {i + 1}
                  </td>
                  <td className="py-3 px-4 font-medium text-stone-900">
                    {formatIndonesianDate(dateKey)}
                  </td>
                  <td className="py-3 px-4 font-mono text-stone-700 tabular-nums">
                    05.00 – 08.00 {tzAbbr}
                  </td>
                  <td className="py-3 px-4 font-mono text-stone-700 tabular-nums">
                    13.00 – 14.00 {tzAbbr}
                  </td>
                  <td className="py-3 px-4 font-mono text-stone-700 tabular-nums">
                    19.00 – 20.00 {tzAbbr}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
