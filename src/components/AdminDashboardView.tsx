import React, { useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  Link2,
  Lock,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AttendanceRecord,
  BimtekLink,
  IndonesianTimezone,
  SessionId,
} from '../types/attendance';
import { LinkManagerView } from './LinkManagerView';
import { AttendanceRecapView } from './AttendanceRecapView';
import { ScheduleSimulatorBar } from './ScheduleSimulatorBar';

export type AdminSubTab = 'links' | 'recap' | 'simulation';

interface AdminDashboardViewProps {
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  onBackToPortal: () => void;
  links: readonly BimtekLink[];
  activeLink: BimtekLink;
  onSelectLinkCode: (code: string) => void;
  timezone: IndonesianTimezone;
  records: readonly AttendanceRecord[];
  simulatedUtc: Date | null;
  onChangeSimulatedUtc: (date: Date | null) => void;
  onCreateLink: (payload: {
    code: string;
    title: string;
    organizer: string;
    location: string;
    timezone: IndonesianTimezone;
  }) => Promise<void>;
  onToggleLinkActive: (link: BimtekLink) => Promise<void>;
  onOpenParticipantLink: (code: string) => void;
  onAdminManualAdd: (payload: {
    dateKey: string;
    sessionId: SessionId;
    participantName: string;
    participantIdNo: string;
    unit: string;
    notes: string;
  }) => Promise<void>;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  user,
  isAdmin,
  onSignIn,
  onBackToPortal,
  links,
  activeLink,
  onSelectLinkCode,
  timezone,
  records,
  simulatedUtc,
  onChangeSimulatedUtc,
  onCreateLink,
  onToggleLinkActive,
  onOpenParticipantLink,
  onAdminManualAdd,
}) => {
  const [subTab, setSubTab] = useState<AdminSubTab>('links');

  // Gate 1: Signed-in non-admin participant cannot access Admin Dashboard
  if (user && !isAdmin) {
    return (
      <section className="max-w-lg mx-auto bg-white border border-stone-200 rounded-xl p-6 sm:p-8 text-center space-y-4">
        <Lock className="w-9 h-9 text-rose-700 mx-auto" />
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-stone-900">Akses Khusus Admin Panitia</h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            Akun <span className="font-medium text-stone-900">{user.email}</span> terdaftar sebagai
            peserta. Menu Kelola Link dan Rekap Kehadiran hanya dapat diakses oleh panitia/admin.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToPortal}
          className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-haji-700 hover:bg-haji-800 rounded-lg transition-colors whitespace-nowrap"
        >
          Kembali ke Portal Absensi
        </button>
      </section>
    );
  }

  // Gate 2: Unauthenticated visitor must sign in as Panitia
  if (!user) {
    return (
      <section className="max-w-lg mx-auto bg-white border border-stone-200 rounded-xl p-6 sm:p-8 text-center space-y-5">
        <ShieldCheck className="w-10 h-10 text-haji-700 mx-auto" />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Dashboard Admin Panitia
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            Masuk dengan akun Google Panitia untuk mengelola link absensi peserta, melihat rekap
            kehadiran 10 hari, input manual, dan mengunduh laporan CSV.
          </p>
        </div>
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-haji-700 hover:bg-haji-800 rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>Masuk Google Panitia</span>
          </button>
        </div>
      </section>
    );
  }

  const activeLinksCount = links.filter((l) => l.isActive).length;
  const uniqueParticipants = new Set(records.map((r) => r.userId)).size;

  return (
    <div className="space-y-6">
      {/* Admin Header & Sub-Navigation */}
      <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-stone-500">
              Panitia Terverifikasi · {user.email}
            </div>
            <h1 className="text-2xl font-bold text-stone-900 tracking-tight mt-0.5">
              Dashboard Admin Bimtek Petugas
            </h1>
          </div>
        </div>

        {/* Quick Admin Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-stone-100">
          <div className="bg-stone-50 border border-stone-200/80 rounded-lg px-4 py-3">
            <div className="text-xs text-stone-500">Link Absensi Aktif</div>
            <div className="text-xl font-bold font-mono text-stone-900 tabular-nums mt-0.5">
              {activeLinksCount} / {links.length}
            </div>
          </div>
          <div className="bg-stone-50 border border-stone-200/80 rounded-lg px-4 py-3">
            <div className="text-xs text-stone-500">Peserta Tercatat ({activeLink.code})</div>
            <div className="text-xl font-bold font-mono text-stone-900 tabular-nums mt-0.5">
              {uniqueParticipants}
            </div>
          </div>
          <div className="bg-stone-50 border border-stone-200/80 rounded-lg px-4 py-3">
            <div className="text-xs text-stone-500">Total Presensi Masuk</div>
            <div className="text-xl font-bold font-mono text-stone-900 tabular-nums mt-0.5">
              {records.length}
            </div>
          </div>
        </div>

        {/* Admin Sub-Tabs */}
        <div
          role="tablist"
          aria-label="Menu Dashboard Admin"
          className="flex flex-wrap items-center gap-2 pt-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'links'}
            onClick={() => setSubTab('links')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
              subTab === 'links'
                ? 'bg-haji-700 text-white border-haji-700'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Link2 className="w-4 h-4 shrink-0" />
            <span>Kelola Link</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'recap'}
            onClick={() => setSubTab('recap')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
              subTab === 'recap'
                ? 'bg-haji-700 text-white border-haji-700'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Rekap Kehadiran</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'simulation'}
            onClick={() => setSubTab('simulation')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
              subTab === 'simulation'
                ? 'bg-haji-700 text-white border-haji-700'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <CalendarClock className="w-4 h-4 shrink-0" />
            <span>Simulasi Jadwal</span>
          </button>
        </div>
      </section>

      {/* Active Admin Sub-View */}
      {subTab === 'links' && (
        <LinkManagerView
          links={links}
          isAdmin={isAdmin}
          isSignedIn={Boolean(user)}
          onCreateLink={onCreateLink}
          onToggleLinkActive={onToggleLinkActive}
          onOpenParticipantLink={onOpenParticipantLink}
        />
      )}

      {subTab === 'recap' && (
        <AttendanceRecapView
          activeLink={activeLink}
          allLinks={links}
          onSelectLinkCode={onSelectLinkCode}
          timezone={timezone}
          records={records}
          isAdmin={isAdmin}
          onAdminManualAdd={onAdminManualAdd}
        />
      )}

      {subTab === 'simulation' && (
        <div className="space-y-4">
          <ScheduleSimulatorBar
            timezone={timezone}
            simulatedUtc={simulatedUtc}
            onChangeSimulatedUtc={onChangeSimulatedUtc}
            defaultExpanded
          />
          <div className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-stone-900">
                Uji Tampilan Portal Peserta
              </h2>
              <p className="text-xs text-stone-600">
                Pilih preset waktu di atas lalu buka Portal Absensi untuk melihat kondisi form terbuka atau terkunci.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToPortal}
              className="px-4 py-2 text-xs font-medium text-white bg-haji-700 hover:bg-haji-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Buka Portal Absensi
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
