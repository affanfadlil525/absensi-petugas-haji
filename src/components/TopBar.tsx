import React from 'react';
import { LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
import { BrandIcon } from './BrandIcon';

export type AppTab = 'portal' | 'schedule' | 'admin';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string; mobileLabel: string }[] = [
  { id: 'portal', label: 'Portal Absensi', mobileLabel: 'Absensi' },
  { id: 'schedule', label: 'Jadwal Bimtek', mobileLabel: 'Jadwal' },
  { id: 'admin', label: 'Dashboard Admin', mobileLabel: 'Admin' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}) => {
  return (
    <header className="bg-white border-b border-stone-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Brand icon + wordmark */}
          <a
            href="?"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('portal');
            }}
            className="inline-flex items-center gap-2.5 text-sm sm:text-lg font-bold tracking-tight text-stone-900 font-display whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-haji-700 rounded"
          >
            <BrandIcon className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-lg shadow-xs" />
            <span>Absensi Bimtek Petugas Haji</span>
          </a>

          {/* Zone 2: 3 concise single-line nav links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-haji-700 ${
                    isActive
                      ? 'border-haji-700 text-haji-800 font-semibold'
                      : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                aria-label={`Keluar dari akun ${user.displayName || user.email || ''}`}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <span className="max-w-[140px] truncate">{user.displayName || user.email}</span>
                <LogOut className="w-4 h-4 text-stone-500 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-haji-700 hover:bg-haji-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Masuk Google</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Navigasi seluler"
          className="grid grid-cols-3 md:hidden gap-1.5 pb-2"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors text-center whitespace-nowrap min-h-[36px] ${
                  isActive
                    ? 'bg-haji-700 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {item.mobileLabel}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
