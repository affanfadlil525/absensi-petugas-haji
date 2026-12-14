import React, { useState } from 'react';
import { CalendarClock, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { BIMTEK_DATES, zonedDateTimeToUtc } from '../utils/attendanceSchedule';
import type { IndonesianTimezone } from '../types/attendance';

interface ScheduleSimulatorBarProps {
  timezone: IndonesianTimezone;
  simulatedUtc: Date | null;
  onChangeSimulatedUtc: (date: Date | null) => void;
  defaultExpanded?: boolean;
}

export const ScheduleSimulatorBar: React.FC<ScheduleSimulatorBarProps> = ({
  timezone,
  simulatedUtc,
  onChangeSimulatedUtc,
  defaultExpanded = false,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded || simulatedUtc !== null);
  const [customDate, setCustomDate] = useState('2026-12-16');
  const [customTime, setCustomTime] = useState('06:30');

  const presets = [
    {
      id: 'pagi',
      label: '16 Des · Pagi (06.30 WITA)',
      date: zonedDateTimeToUtc('2026-12-16', 6, 30, 0, timezone),
    },
    {
      id: 'siang',
      label: '16 Des · Siang (13.30 WITA)',
      date: zonedDateTimeToUtc('2026-12-16', 13, 30, 0, timezone),
    },
    {
      id: 'malam',
      label: '16 Des · Malam (19.30 WITA)',
      date: zonedDateTimeToUtc('2026-12-16', 19, 30, 0, timezone),
    },
    {
      id: 'closed',
      label: '16 Des · Tutup (10.00 WITA)',
      date: zonedDateTimeToUtc('2026-12-16', 10, 0, 0, timezone),
    },
  ];

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const [hr, mn] = customTime.split(':').map(Number);
    if (!Number.isFinite(hr) || !Number.isFinite(mn)) return;
    onChangeSimulatedUtc(zonedDateTimeToUtc(customDate, hr, mn, 0, timezone));
  };

  return (
    <section
      aria-label="Pratinjau Simulasi Jadwal Panitia"
      className="bg-white border border-stone-200 rounded-xl px-4 py-3 sm:px-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <CalendarClock className="w-4 h-4 text-haji-700 shrink-0" />
          <div className="min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-stone-900">
              Simulasi Jadwal (WITA)
            </span>
            {simulatedUtc && (
              <span className="ml-2 text-xs text-amber-800 font-medium">
                · Aktif
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {simulatedUtc && (
            <button
              type="button"
              onClick={() => onChangeSimulatedUtc(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Kembali ke Waktu Asli</span>
            </button>
          )}
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-haji-800 bg-haji-50 hover:bg-haji-100 border border-haji-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>{expanded ? 'Tutup Simulasi' : 'Uji Jadwal'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeSimulatedUtc(null)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              simulatedUtc === null
                ? 'bg-haji-700 text-white border-haji-700'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
            }`}
          >
            Waktu Asli (Live)
          </button>
          {presets.map((preset) => {
            const isSelected =
              simulatedUtc !== null && simulatedUtc.getTime() === preset.date.getTime();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeSimulatedUtc(preset.date)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-haji-700 text-white border-haji-700'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}

          <form onSubmit={handleApplyCustom} className="flex flex-wrap items-center gap-2 ml-auto">
            <label htmlFor="sim-date" className="sr-only">
              Tanggal Simulasi
            </label>
            <select
              id="sim-date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-700 font-mono"
            >
              <option value="2026-12-14">14 Des 2026 (Pra-Bimtek)</option>
              {BIMTEK_DATES.map((d) => (
                <option key={d} value={d}>
                  {d.slice(8)} Des 2026
                </option>
              ))}
              <option value="2026-12-26">26 Des 2026 (Pasca-Bimtek)</option>
            </select>
            <label htmlFor="sim-time" className="sr-only">
              Jam Simulasi
            </label>
            <input
              id="sim-time"
              type="time"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-700 font-mono"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium text-haji-800 bg-haji-50 hover:bg-haji-100 border border-haji-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Terapkan Waktu
            </button>
          </form>
        </div>
      )}
    </section>
  );
};
