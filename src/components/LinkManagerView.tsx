import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Plus,
  QrCode,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import type { BimtekLink, IndonesianTimezone } from '../types/attendance';
import { LINK_CODE_PATTERN, sanitizeLinkCode, TIMEZONE_META } from '../utils/attendanceSchedule';
import { QrCodeDisplay } from './QrCodeDisplay';

interface LinkManagerViewProps {
  links: readonly BimtekLink[];
  isAdmin: boolean;
  isSignedIn: boolean;
  onCreateLink: (payload: {
    code: string;
    title: string;
    organizer: string;
    location: string;
    timezone: IndonesianTimezone;
  }) => Promise<void>;
  onToggleLinkActive: (link: BimtekLink) => Promise<void>;
  onOpenParticipantLink: (code: string) => void;
}

export const LinkManagerView: React.FC<LinkManagerViewProps> = ({
  links,
  isAdmin,
  isSignedIn,
  onCreateLink,
  onToggleLinkActive,
  onOpenParticipantLink,
}) => {
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [organizer, setOrganizer] = useState('Panitia Pelaksana Bimtek');
  const [location, setLocation] = useState('');
  const [timezone, setTimezone] = useState<IndonesianTimezone>('Asia/Makassar');
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrOpenId, setQrOpenId] = useState<string | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!code) {
      const suggested = sanitizeLinkCode(val);
      if (suggested.length >= 4) {
        setCode(suggested);
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = sanitizeLinkCode(code);
    if (title.trim().length < 3) {
      setFormError('Judul kegiatan minimal 3 karakter.');
      return;
    }
    if (!LINK_CODE_PATTERN.test(cleanCode)) {
      setFormError('Kode link harus 4–32 karakter (huruf, angka, tanda hubung, atau garis bawah).');
      return;
    }
    if (organizer.trim().length < 2) {
      setFormError('Nama penyelenggara minimal 2 karakter.');
      return;
    }
    if (links.some((l) => l.linkId === cleanCode)) {
      setFormError(`Kode link "${cleanCode}" sudah digunakan. Gunakan kode lain.`);
      return;
    }

    setFormError(null);
    setCreating(true);
    try {
      await onCreateLink({
        code: cleanCode,
        title: title.trim(),
        organizer: organizer.trim(),
        location: location.trim(),
        timezone,
      });
      setTitle('');
      setCode('');
      setLocation('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal membuat link absensi.');
    } finally {
      setCreating(false);
    }
  };

  const copyUrl = async (linkCode: string, linkId: string) => {
    const url = `${window.location.origin}/?link=${encodeURIComponent(linkCode)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(linkId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-stone-900 tracking-tight">
            Kelola Link Absensi Peserta
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            Buat dan bagikan link absensi resmi untuk peserta Bimtek Petugas periode 16–25 Desember 2026.
          </p>
        </div>
      </div>

      {isSignedIn && !isAdmin && (
        <div className="bg-stone-100 border border-stone-200 rounded-xl p-4 text-sm text-stone-700">
          Akun Anda masuk sebagai peserta. Hanya akun Panitia yang dapat membuat atau mengubah link absensi di database.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create Link Form */}
        <section className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <Plus className="w-4 h-4 text-haji-700" />
            <h2 className="text-base font-semibold text-stone-900">Buat Link Absensi Baru</h2>
          </div>

          <form onSubmit={handleCreate} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="link-title" className="block text-xs font-medium text-stone-700">
                Judul Kegiatan Bimtek
              </label>
              <input
                id="link-title"
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Contoh: Bimtek Petugas Gelombang II"
                maxLength={120}
                className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-haji-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="link-code" className="block text-xs font-medium text-stone-700">
                Kode URL Unik
              </label>
              <input
                id="link-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="bimtek-petugas-gel-2"
                maxLength={32}
                className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-haji-700"
              />
              <p className="text-[11px] text-stone-500 font-mono truncate">
                Pratinjau: {window.location.origin}/?link={sanitizeLinkCode(code) || 'kode-link'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="link-organizer"
                  className="block text-xs font-medium text-stone-700"
                >
                  Penyelenggara
                </label>
                <input
                  id="link-organizer"
                  type="text"
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  maxLength={100}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-haji-700"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="link-tz" className="block text-xs font-medium text-stone-700">
                  Zona Waktu Absensi
                </label>
                <select
                  id="link-tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value as IndonesianTimezone)}
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-haji-700"
                >
                  {Object.entries(TIMEZONE_META).map(([tzKey, meta]) => (
                    <option key={tzKey} value={tzKey}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="link-location" className="block text-xs font-medium text-stone-700">
                Lokasi / Wilayah (Opsional)
              </label>
              <input
                id="link-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Contoh: Balai Diklat Regional I"
                maxLength={120}
                className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-haji-700"
              />
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-lg p-3 text-xs text-stone-600 space-y-1">
              <div className="font-medium text-stone-800">Ketentuan Jadwal Otomatis:</div>
              <div>Periode: 16 – 25 Desember 2026 (10 hari)</div>
              <div>Sesi: Pagi (05.00–08.00) · Siang (13.00–14.00) · Malam (19.00–20.00)</div>
            </div>

            {formError && <p className="text-xs text-rose-700">{formError}</p>}

            <button
              type="submit"
              disabled={creating || (isSignedIn && !isAdmin)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-haji-700 hover:bg-haji-800 disabled:opacity-50 rounded-lg transition-colors min-h-[42px]"
            >
              <Link2 className="w-4 h-4" />
              <span>{creating ? 'Menyimpan Link...' : 'Terbitkan Link Absensi'}</span>
            </button>
          </form>
        </section>

        {/* Active Links List */}
        <section className="lg:col-span-7 space-y-4">
          {links.map((link) => {
            const shareUrl = `${window.location.origin}/?link=${encodeURIComponent(link.code)}`;
            const isQrOpen = qrOpenId === link.linkId;

            return (
              <div
                key={link.linkId}
                className="bg-white border border-stone-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-haji-800">{link.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-stone-500">
                        {TIMEZONE_META[link.timezone]?.abbr || 'WITA'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          link.isActive
                            ? 'text-emerald-700 font-medium'
                            : 'text-rose-700 font-medium'
                        }
                      >
                        {link.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-stone-900">{link.title}</h3>
                    <p className="text-xs text-stone-600">
                      {link.organizer}
                      {link.location ? ` · ${link.location}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(!isSignedIn || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => onToggleLinkActive(link)}
                        aria-label={`${link.isActive ? 'Nonaktifkan' : 'Aktifkan'} link ${link.title}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {link.isActive ? (
                          <ToggleRight className="w-4 h-4 text-emerald-700" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-stone-400" />
                        )}
                        <span>{link.isActive ? 'Nonaktifkan' : 'Aktifkan'}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2">
                  <code className="text-xs font-mono text-stone-700 truncate">{shareUrl}</code>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyUrl(link.code, link.linkId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-stone-700 bg-white border border-stone-200 hover:bg-stone-100 rounded transition-colors whitespace-nowrap"
                    >
                      {copiedId === link.linkId ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrOpenId(isQrOpen ? null : link.linkId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-stone-700 bg-white border border-stone-200 hover:bg-stone-100 rounded transition-colors whitespace-nowrap"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>{isQrOpen ? 'Tutup QR' : 'QR Code'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenParticipantLink(link.code)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-haji-700 hover:bg-haji-800 rounded transition-colors whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Buka Link</span>
                    </button>
                  </div>
                </div>

                {isQrOpen && (
                  <div className="pt-2 border-t border-stone-100 flex justify-center">
                    <QrCodeDisplay url={shareUrl} code={link.code} />
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
};
