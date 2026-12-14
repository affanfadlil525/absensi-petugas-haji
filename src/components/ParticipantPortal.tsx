import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Lock,
  LogIn,
  MapPin,
  ShieldCheck,
  UserCheck,
  AlertCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AttendanceRecord,
  BimtekLink,
  IndonesianTimezone,
  ScheduleEvaluation,
  SessionId,
} from '../types/attendance';
import {
  BIMTEK_DATES,
  SESSION_WINDOWS,
  TIMEZONE_META,
  countDailyAttendances,
  evaluateAttendanceSchedule,
  formatDurationCountdown,
  formatShortIndonesianDate,
  hasSubmittedSession,
  validateAttendanceInput,
} from '../utils/attendanceSchedule';

interface ParticipantPortalProps {
  activeLink: BimtekLink;
  allLinks: readonly BimtekLink[];
  onSelectLinkCode: (code: string) => void;
  timezone: IndonesianTimezone;
  onChangeTimezone: (tz: IndonesianTimezone) => void;
  nowUtc: Date;
  isSimulationMode: boolean;
  user: User | null;
  onSignIn: () => void;
  records: readonly AttendanceRecord[];
  onSubmitAttendance: (payload: {
    participantName: string;
    participantIdNo: string;
    unit: string;
    notes: string;
    schedule: ScheduleEvaluation;
  }) => Promise<void>;
  submitting: boolean;
  submitFeedback: { type: 'success' | 'error'; message: string } | null;
}

export const ParticipantPortal: React.FC<ParticipantPortalProps> = ({
  activeLink,
  allLinks,
  onSelectLinkCode,
  timezone,
  onChangeTimezone,
  nowUtc,
  isSimulationMode,
  user,
  onSignIn,
  records,
  onSubmitAttendance,
  submitting,
  submitFeedback,
}) => {
  const schedule = evaluateAttendanceSchedule(nowUtc, timezone);
  const effectiveUserId = user?.uid || (isSimulationMode ? 'sim-peserta' : '');
  const todayRecordsCount = effectiveUserId
    ? countDailyAttendances(records, effectiveUserId, schedule.dateKey)
    : 0;

  const activeSessionSubmitted =
    Boolean(schedule.activeSession && effectiveUserId) &&
    hasSubmittedSession(records, effectiveUserId, schedule.dateKey, schedule.activeSession!.id);

  const [participantName, setParticipantName] = useState(user?.displayName || '');
  const [participantIdNo, setParticipantIdNo] = useState('');
  const [unit, setUnit] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (user?.displayName && !participantName) {
      setParticipantName(user.displayName);
    }
  }, [user?.displayName, participantName]);

  const shareUrl = `${window.location.origin}/?link=${encodeURIComponent(activeLink.code)}`;

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAttendanceInput({
      participantName,
      participantIdNo,
      unit,
      notes,
    });
    if (!validation.valid) {
      setFieldErrors(validation.errors as Record<string, string>);
      return;
    }
    setFieldErrors({});
    await onSubmitAttendance({
      participantName: participantName.trim(),
      participantIdNo: participantIdNo.trim(),
      unit: unit.trim(),
      notes: notes.trim(),
      schedule,
    });
    setNotes('');
  };

  const getSessionCardState = (sessionId: SessionId) => {
    const isSubmitted =
      Boolean(effectiveUserId) &&
      hasSubmittedSession(records, effectiveUserId, schedule.dateKey, sessionId);
    const isCurrentActive = schedule.isAttendanceOpen && schedule.activeSession?.id === sessionId;

    if (isSubmitted) {
      return {
        badge: 'Sudah Absen',
        containerClass: 'border-emerald-200 bg-emerald-50/50',
        badgeClass: 'text-emerald-800',
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />,
      };
    }
    if (isCurrentActive) {
      return {
        badge: 'Sesi Dibuka',
        containerClass: 'border-haji-700 bg-haji-50/40',
        badgeClass: 'text-haji-800 font-semibold',
        icon: <Clock className="w-4 h-4 text-haji-700 shrink-0" />,
      };
    }
    return {
      badge: 'Tutup',
      containerClass: 'border-stone-200 bg-white',
      badgeClass: 'text-stone-500',
      icon: <Lock className="w-4 h-4 text-stone-400 shrink-0" />,
    };
  };

  const canFillForm =
    activeLink.isActive &&
    schedule.isAttendanceOpen &&
    !activeSessionSubmitted &&
    (isSimulationMode || Boolean(user));

  return (
    <div className="space-y-6">
      {/* Link Header & Live Clock */}
      <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
              <span className="font-mono font-medium text-haji-800">
                Kode: {activeLink.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>Periode 16–25 Desember 2026</span>
              <span aria-hidden="true">·</span>
              <span>3 Sesi per Hari</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight text-balance">
              {activeLink.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-600">
              <span>{activeLink.organizer}</span>
              {activeLink.location && (
                <span className="inline-flex items-center gap-1 text-stone-500">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{activeLink.location}</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="bg-stone-50 border border-stone-200 rounded-lg px-4 py-2.5 text-left sm:text-right">
              <div className="text-xs text-stone-500">{schedule.formattedDate}</div>
              <div className="text-xl font-semibold font-mono text-stone-900 tabular-nums">
                {schedule.formattedTime}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="portal-tz" className="sr-only">
                Zona Waktu
              </label>
              <select
                id="portal-tz"
                value={timezone}
                onChange={(e) => onChangeTimezone(e.target.value as IndonesianTimezone)}
                className="px-3 py-2 text-xs font-medium bg-white border border-stone-200 rounded-lg text-stone-700 min-h-[36px]"
              >
                {Object.entries(TIMEZONE_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
              {allLinks.length > 1 && (
                <>
                  <label htmlFor="portal-link-select" className="sr-only">
                    Pilih Link Bimtek
                  </label>
                  <select
                    id="portal-link-select"
                    value={activeLink.code}
                    onChange={(e) => onSelectLinkCode(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white border border-stone-200 rounded-lg text-stone-700 max-w-[200px] truncate"
                  >
                    {allLinks.map((lnk) => (
                      <option key={lnk.linkId} value={lnk.code}>
                        {lnk.title}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs text-stone-500 shrink-0">Link Absensi:</span>
            <code className="text-xs font-mono text-stone-700 bg-stone-50 border border-stone-200 rounded px-2.5 py-1 truncate">
              {shareUrl}
            </code>
          </div>
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                <span>Link Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Link</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Main Split: Status & 3 Daily Sessions + Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Current Status & 3 Daily Session Cards */}
        <div className="lg:col-span-5 space-y-5">
          {/* Status Banner */}
          <section
            data-testid="schedule-status-banner"
            className={`border rounded-xl p-5 space-y-3 ${
              !activeLink.isActive
                ? 'bg-rose-50 border-rose-200'
                : schedule.isAttendanceOpen
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-white border-stone-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!activeLink.isActive || !schedule.isAttendanceOpen ? (
                    <Lock className="w-4 h-4 text-stone-700 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  )}
                  <h2 className="text-base font-semibold text-stone-900">
                    {!activeLink.isActive
                      ? 'Link Absensi Dinonaktifkan'
                      : schedule.isAttendanceOpen
                        ? `${schedule.activeSession!.label} Sedang Dibuka`
                        : schedule.periodStatus === 'before_period'
                          ? 'Periode Bimtek Belum Dimulai'
                          : schedule.periodStatus === 'after_period'
                            ? 'Periode Bimtek Telah Berakhir'
                            : 'Di Luar Jam Absensi'}
                  </h2>
                </div>
                <p className="text-sm text-stone-600 leading-relaxed">
                  {!activeLink.isActive
                    ? 'Panitia sedang menonaktifkan link absensi ini sementara waktu.'
                    : schedule.isAttendanceOpen
                      ? `Silakan isi formulir kehadiran sebelum pukul ${schedule.activeSession!.timeRangeLabel.split(' – ')[1]} ${schedule.timezoneLabel}.`
                      : schedule.periodStatus === 'before_period'
                        ? 'Absensi peserta hanya dapat diakses mulai 16 hingga 25 Desember 2026.'
                        : schedule.periodStatus === 'after_period'
                          ? 'Periode absensi Bimtek Petugas (16–25 Desember 2026) telah selesai.'
                          : 'Saat ini tidak ada sesi absensi yang aktif. Absensi hanya dibuka pada sesi Pagi, Siang, dan Malam.'}
                </p>
              </div>
            </div>

            {activeLink.isActive && schedule.isAttendanceOpen && schedule.secondsUntilClose !== null && (
              <div className="pt-2 border-t border-emerald-200/70 flex items-center justify-between text-xs">
                <span className="text-emerald-900 font-medium">Sisa waktu sesi ini</span>
                <span className="font-mono font-semibold text-emerald-900 tabular-nums">
                  {formatDurationCountdown(schedule.secondsUntilClose)}
                </span>
              </div>
            )}

            {activeLink.isActive && !schedule.isAttendanceOpen && schedule.nextOpeningInfo && (
              <div className="pt-2 border-t border-stone-200 flex flex-col gap-1 text-xs">
                <span className="text-stone-500">Jadwal buka berikutnya:</span>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-stone-800">{schedule.nextOpeningInfo.label}</span>
                  <span className="font-mono font-semibold text-haji-800 tabular-nums shrink-0">
                    {formatDurationCountdown(schedule.nextOpeningInfo.secondsRemaining)}
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* 3 Daily Sessions List */}
          <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-stone-900">
                Jadwal 3 Sesi Harian
              </h2>
              <span
                data-testid="daily-count-indicator"
                className="text-xs font-mono font-medium text-stone-700 tabular-nums"
              >
                Hari ini: {todayRecordsCount}/3
              </span>
            </div>

            <div className="space-y-2.5">
              {SESSION_WINDOWS.map((session) => {
                const state = getSessionCardState(session.id);
                return (
                  <div
                    key={session.id}
                    className={`flex items-center justify-between gap-3 p-3.5 border rounded-lg transition-colors ${state.containerClass}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {state.icon}
                      <div>
                        <div className="text-sm font-semibold text-stone-900">{session.label}</div>
                        <div className="text-xs font-mono text-stone-600 tabular-nums">
                          Pukul {session.timeRangeLabel} {schedule.timezoneLabel}
                        </div>
                      </div>
                    </div>
                    <span className={`text-xs whitespace-nowrap ${state.badgeClass}`}>
                      {state.badge}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Attendance Form */}
        <div className="lg:col-span-7">
          <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-stone-900">
                  Formulir Absensi Peserta
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  {schedule.dayIndex
                    ? `Hari ke-${schedule.dayIndex} dari 10 · ${schedule.formattedDate}`
                    : 'Periode aktif: 16–25 Desember 2026'}
                </p>
              </div>
              {isSimulationMode && (
                <span className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1">
                  Mode Simulasi
                </span>
              )}
            </div>

            {submitFeedback && (
              <div
                role="status"
                className={`p-3.5 rounded-lg border text-sm flex items-start gap-2.5 ${
                  submitFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {submitFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                )}
                <span>{submitFeedback.message}</span>
              </div>
            )}

            {!activeLink.isActive ? (
              <div className="py-10 text-center space-y-2">
                <Lock className="w-8 h-8 text-stone-400 mx-auto" />
                <p className="text-sm font-medium text-stone-800">
                  Formulir Absensi Tidak Aktif
                </p>
                <p className="text-xs text-stone-500 max-w-md mx-auto">
                  Link absensi ini sedang dinonaktifkan oleh panitia pelaksana.
                </p>
              </div>
            ) : !schedule.isAttendanceOpen ? (
              <div className="py-10 text-center space-y-3" data-testid="form-locked-state">
                <Lock className="w-8 h-8 text-stone-400 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-stone-900">
                    Formulir Absensi Sedang Terkunci
                  </p>
                  <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                    Absensi hanya dapat diakses pada tanggal 16–25 Desember 2026 di jam sesi
                    Pagi (05.00–08.00), Siang (13.00–14.00), dan Malam (19.00–20.00).
                  </p>
                </div>
              </div>
            ) : activeSessionSubmitted ? (
              <div className="py-10 text-center space-y-3" data-testid="session-completed-state">
                <CheckCircle2 className="w-9 h-9 text-emerald-700 mx-auto" />
                <div className="space-y-1">
                  <p className="text-base font-semibold text-stone-900">
                    Absensi {schedule.activeSession?.label} Sudah Tercatat
                  </p>
                  <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                    Anda sudah melakukan presensi untuk sesi ini hari ini ({todayRecordsCount}/3
                    sesi selesai). Silakan kembali pada jadwal sesi berikutnya.
                  </p>
                </div>
              </div>
            ) : !user && !isSimulationMode ? (
              <div className="py-8 text-center space-y-4">
                <ShieldCheck className="w-9 h-9 text-haji-700 mx-auto" />
                <div className="space-y-1">
                  <p className="text-base font-semibold text-stone-900">
                    {schedule.activeSession?.label} Sedang Terbuka
                  </p>
                  <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                    Masuk dengan akun Google Anda untuk memverifikasi identitas peserta dan
                    mencatat kehadiran 1x per sesi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-haji-700 hover:bg-haji-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Masuk dengan Google untuk Absen</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="input-nama"
                      className="block text-xs font-medium text-stone-700"
                    >
                      Nama Lengkap Peserta
                    </label>
                    <input
                      id="input-nama"
                      type="text"
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      maxLength={100}
                      required
                      disabled={!canFillForm || submitting}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-haji-700 focus:border-haji-700"
                    />
                    {fieldErrors.participantName && (
                      <p className="text-xs text-rose-700">{fieldErrors.participantName}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="input-nip"
                      className="block text-xs font-medium text-stone-700"
                    >
                      NIP / Nomor Petugas
                    </label>
                    <input
                      id="input-nip"
                      type="text"
                      value={participantIdNo}
                      onChange={(e) => setParticipantIdNo(e.target.value)}
                      placeholder="Contoh: PTG-2026-041"
                      maxLength={40}
                      required
                      disabled={!canFillForm || submitting}
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-haji-700 focus:border-haji-700"
                    />
                    {fieldErrors.participantIdNo && (
                      <p className="text-xs text-rose-700">{fieldErrors.participantIdNo}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="input-unit"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Unit Kerja / Wilayah Tugas
                  </label>
                  <input
                    id="input-unit"
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Contoh: Kecamatan Menteng / Regu II"
                    maxLength={100}
                    required
                    disabled={!canFillForm || submitting}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-haji-700 focus:border-haji-700"
                  />
                  {fieldErrors.unit && (
                    <p className="text-xs text-rose-700">{fieldErrors.unit}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="input-notes"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Catatan Kehadiran (Opsional)
                  </label>
                  <input
                    id="input-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Hadir di Aula Utama"
                    maxLength={200}
                    disabled={!canFillForm || submitting}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-haji-700 focus:border-haji-700"
                  />
                  {fieldErrors.notes && (
                    <p className="text-xs text-rose-700">{fieldErrors.notes}</p>
                  )}
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-stone-500">
                    Tercatat untuk <span className="font-medium text-stone-800">{schedule.activeSession?.label}</span> ({schedule.formattedDate})
                  </div>
                  <button
                    type="submit"
                    disabled={!canFillForm || submitting}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-haji-700 hover:bg-haji-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
                  >
                    <UserCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {submitting
                        ? 'Menyimpan...'
                        : `Kirim Absensi ${schedule.activeSession?.label ?? ''}`}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>

      {/* 10-Day Participant Progress Grid */}
      <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Kartu Kehadiran 10 Hari (16–25 Desember 2026)
            </h2>
            <p className="text-xs text-stone-500">
              Setiap hari membutuhkan 3 kali absensi: Pagi (05.00–08.00), Siang (13.00–14.00), dan Malam (19.00–20.00).
            </p>
          </div>
          {effectiveUserId && (
            <span className="text-xs font-mono text-stone-600 tabular-nums">
              Total hadir Anda: {records.filter((r) => r.userId === effectiveUserId).length}/30 sesi
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {BIMTEK_DATES.map((dateKey, idx) => {
            const isToday = schedule.dateKey === dateKey;
            const pagiOk =
              Boolean(effectiveUserId) &&
              hasSubmittedSession(records, effectiveUserId, dateKey, 'pagi');
            const siangOk =
              Boolean(effectiveUserId) &&
              hasSubmittedSession(records, effectiveUserId, dateKey, 'siang');
            const malamOk =
              Boolean(effectiveUserId) &&
              hasSubmittedSession(records, effectiveUserId, dateKey, 'malam');
            const totalDay = [pagiOk, siangOk, malamOk].filter(Boolean).length;

            return (
              <div
                key={dateKey}
                className={`p-3 rounded-lg border text-left space-y-2 ${
                  isToday ? 'border-haji-700 bg-haji-50/30' : 'border-stone-200 bg-stone-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-stone-900 tabular-nums">
                    {formatShortIndonesianDate(dateKey)}
                  </span>
                  <span className="text-[11px] font-mono text-stone-500 tabular-nums">
                    H{idx + 1}
                  </span>
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600">Pagi</span>
                    <span className={pagiOk ? 'text-emerald-700 font-semibold' : 'text-stone-400'}>
                      {pagiOk ? 'Hadir' : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600">Siang</span>
                    <span className={siangOk ? 'text-emerald-700 font-semibold' : 'text-stone-400'}>
                      {siangOk ? 'Hadir' : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600">Malam</span>
                    <span className={malamOk ? 'text-emerald-700 font-semibold' : 'text-stone-400'}>
                      {malamOk ? 'Hadir' : '—'}
                    </span>
                  </div>
                </div>
                <div className="pt-1 border-t border-stone-200/70 text-[11px] font-mono text-stone-700 tabular-nums">
                  {totalDay}/3 sesi
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
