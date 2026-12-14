import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import type {
  AttendanceRecord,
  BimtekLink,
  IndonesianTimezone,
  ScheduleEvaluation,
  SessionId,
} from './types/attendance';
import {
  BIMTEK_END_DATE,
  BIMTEK_START_DATE,
  buildAttendanceDocId,
  sanitizeLinkCode,
  zonedDateTimeToUtc,
} from './utils/attendanceSchedule';
import { TopBar, type AppTab } from './components/TopBar';
import { ParticipantPortal } from './components/ParticipantPortal';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ScheduleOverviewView } from './components/ScheduleOverviewView';
import { ScheduleSimulatorBar } from './components/ScheduleSimulatorBar';

const BOOTSTRAP_ADMIN_EMAIL = 'affanfadlil525@gmail.com';

const DEFAULT_BIMTEK_LINK: BimtekLink = {
  linkId: 'bimtek-petugas-2026',
  code: 'bimtek-petugas-2026',
  title: 'Absensi Peserta Bimtek Petugas 2026',
  organizer: 'Panitia Pelaksana Bimtek Petugas',
  location: 'Pusat Pelatihan & Wilayah Tugas',
  startDate: BIMTEK_START_DATE,
  endDate: BIMTEK_END_DATE,
  timezone: 'Asia/Makassar',
  isActive: true,
  createdBy: 'system',
};

function parseInitialParams(): {
  linkCode: string;
  simUtc: Date | null;
} {
  const params = new URLSearchParams(window.location.search);
  const rawLink = params.get('link') || params.get('kode') || '';
  const linkCode = sanitizeLinkCode(rawLink) || DEFAULT_BIMTEK_LINK.code;

  const rawSim = params.get('simTime');
  let simUtc: Date | null = null;
  if (rawSim && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(rawSim)) {
    const [dPart, tPart] = rawSim.split('T');
    const [hr, mn] = tPart.split(':').map(Number);
    simUtc = zonedDateTimeToUtc(dPart, hr, mn, 0, 'Asia/Makassar');
  }

  return { linkCode, simUtc };
}

export default function App() {
  const initial = useMemo(() => parseInitialParams(), []);

  const [activeTab, setActiveTab] = useState<AppTab>('portal');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [links, setLinks] = useState<BimtekLink[]>([DEFAULT_BIMTEK_LINK]);
  const [selectedCode, setSelectedCode] = useState<string>(initial.linkCode);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [simRecords, setSimRecords] = useState<AttendanceRecord[]>([]);

  const [liveNowUtc, setLiveNowUtc] = useState<Date>(() => new Date());
  const [simulatedUtc, setSimulatedUtc] = useState<Date | null>(initial.simUtc);
  const [timezoneOverride, setTimezoneOverride] = useState<IndonesianTimezone | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const seededDefaultLinkRef = useRef(false);

  // Live 1-second clock tick when not simulating
  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveNowUtc(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if (nextUser.emailVerified && nextUser.email === BOOTSTRAP_ADMIN_EMAIL) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch (err) {
        console.error('Admin check failed:', err);
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });

    return unsub;
  }, []);

  // Load links from Firestore when authenticated
  useEffect(() => {
    if (!authReady || !user) {
      return;
    }

    if (isAdmin) {
      const linksQuery = query(collection(db, 'bimtekLinks'), limit(50));
      const unsub = onSnapshot(
        linksQuery,
        async (snapshot) => {
          if (snapshot.empty && !seededDefaultLinkRef.current) {
            seededDefaultLinkRef.current = true;
            try {
              await setDoc(doc(db, 'bimtekLinks', DEFAULT_BIMTEK_LINK.linkId), {
                ...DEFAULT_BIMTEK_LINK,
                createdBy: user.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `bimtekLinks/${DEFAULT_BIMTEK_LINK.linkId}`);
            }
            return;
          }

          const fetched = snapshot.docs.map((d) => d.data() as BimtekLink);
          if (fetched.length > 0) {
            setLinks(fetched);
          }
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'bimtekLinks');
        },
      );
      return unsub;
    }

    // Regular participant: only fetch the target link document by code
    const fetchParticipantLink = async () => {
      const targetId = sanitizeLinkCode(selectedCode) || DEFAULT_BIMTEK_LINK.linkId;
      try {
        const snap = await getDoc(doc(db, 'bimtekLinks', targetId));
        if (snap.exists()) {
          const linkData = snap.data() as BimtekLink;
          setLinks((prev) => {
            const without = prev.filter((l) => l.linkId !== linkData.linkId);
            return [linkData, ...without];
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `bimtekLinks/${targetId}`);
      }
    };

    void fetchParticipantLink();
  }, [authReady, user, isAdmin, selectedCode]);

  const activeLink = useMemo(() => {
    return (
      links.find((l) => l.code === selectedCode || l.linkId === selectedCode) ||
      links[0] ||
      DEFAULT_BIMTEK_LINK
    );
  }, [links, selectedCode]);

  const effectiveTimezone: IndonesianTimezone = timezoneOverride ?? activeLink.timezone;
  const effectiveNowUtc = simulatedUtc ?? liveNowUtc;
  const isSimulationMode = simulatedUtc !== null;

  // Load attendance records for the active link when authenticated
  useEffect(() => {
    if (!authReady || !user || !activeLink?.linkId) {
      setRecords([]);
      return;
    }

    const colPath = `bimtekLinks/${activeLink.linkId}/attendances`;
    const attQuery = isAdmin
      ? query(collection(db, colPath), orderBy('recordedAt', 'desc'), limit(200))
      : query(collection(db, colPath), where('userId', '==', user.uid), limit(50));

    const unsub = onSnapshot(
      attQuery,
      (snapshot) => {
        const fetched = snapshot.docs.map((d) => d.data() as AttendanceRecord);
        setRecords(fetched);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, colPath);
      },
    );

    return unsub;
  }, [authReady, user, isAdmin, activeLink?.linkId]);

  const displayedRecords = useMemo(() => {
    if (isSimulationMode) {
      return [...simRecords, ...records];
    }
    return records;
  }, [isSimulationMode, simRecords, records]);

  const handleSelectLinkCode = (code: string) => {
    const clean = sanitizeLinkCode(code);
    if (!clean) return;
    setSelectedCode(clean);
    setSubmitFeedback(null);
    const url = new URL(window.location.href);
    url.searchParams.set('link', clean);
    window.history.replaceState({}, '', url.toString());
  };

  const handleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Gagal masuk dengan Google. Silakan coba lagi.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setRecords([]);
    setSubmitFeedback(null);
  };

  const handleSubmitAttendance = async (payload: {
    participantName: string;
    participantIdNo: string;
    unit: string;
    notes: string;
    schedule: ScheduleEvaluation;
  }) => {
    setSubmitFeedback(null);
    if (!payload.schedule.isAttendanceOpen || !payload.schedule.activeSession) {
      setSubmitFeedback({
        type: 'error',
        message: 'Absensi hanya dapat dikirim saat sesi Pagi, Siang, atau Malam sedang dibuka.',
      });
      return;
    }

    const session = payload.schedule.activeSession;
    const dateKey = payload.schedule.dateKey;

    if (isSimulationMode) {
      const simUid = user?.uid || 'sim-peserta';
      const docId = buildAttendanceDocId(dateKey, session.id, simUid);
      const newRec: AttendanceRecord = {
        attendanceId: docId,
        linkId: activeLink.linkId,
        dateKey,
        sessionId: session.id,
        userId: simUid,
        userEmail: user?.email || 'peserta.simulasi@bimtek.id',
        participantName: payload.participantName,
        participantIdNo: payload.participantIdNo,
        unit: payload.unit,
        notes: payload.notes,
        entrySource: 'simulation',
        recordedAtIso: effectiveNowUtc.toISOString(),
      };
      setSimRecords((prev) => [newRec, ...prev.filter((r) => r.attendanceId !== docId)]);
      setSubmitFeedback({
        type: 'success',
        message: `Simulasi absensi ${session.label} (${dateKey}) berhasil dicatat untuk ${payload.participantName}.`,
      });
      return;
    }

    if (!user) {
      setSubmitFeedback({
        type: 'error',
        message: 'Silakan masuk dengan akun Google terlebih dahulu.',
      });
      return;
    }

    setSubmitting(true);
    const docId = buildAttendanceDocId(dateKey, session.id, user.uid);
    const docPath = `bimtekLinks/${activeLink.linkId}/attendances/${docId}`;
    try {
      await setDoc(doc(db, docPath), {
        attendanceId: docId,
        linkId: activeLink.linkId,
        dateKey,
        sessionId: session.id,
        userId: user.uid,
        userEmail: user.email || '',
        participantName: payload.participantName,
        participantIdNo: payload.participantIdNo,
        unit: payload.unit,
        notes: payload.notes,
        entrySource: 'participant_link',
        recordedAt: serverTimestamp(),
        recordedAtIso: new Date().toISOString(),
      });
      setSubmitFeedback({
        type: 'success',
        message: `Kehadiran ${session.label} pada ${payload.schedule.formattedDate} berhasil disimpan.`,
      });
    } catch (err) {
      setSubmitFeedback({
        type: 'error',
        message:
          'Gagal menyimpan absensi ke server. Pastikan waktu perangkat sesuai jadwal 16–25 Desember 2026 dan sesi sedang dibuka.',
      });
      handleFirestoreError(err, OperationType.CREATE, docPath);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateLink = async (payload: {
    code: string;
    title: string;
    organizer: string;
    location: string;
    timezone: IndonesianTimezone;
  }) => {
    if (!user || !isAdmin) {
      throw new Error('Hanya akun Panitia terverifikasi yang dapat menerbitkan link absensi.');
    }

    const newLink: BimtekLink = {
      linkId: payload.code,
      code: payload.code,
      title: payload.title,
      organizer: payload.organizer,
      location: payload.location,
      startDate: BIMTEK_START_DATE,
      endDate: BIMTEK_END_DATE,
      timezone: payload.timezone,
      isActive: true,
      createdBy: user.uid,
    };

    const path = `bimtekLinks/${newLink.linkId}`;
    try {
      await setDoc(doc(db, path), {
        ...newLink,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      handleSelectLinkCode(newLink.code);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleToggleLinkActive = async (link: BimtekLink) => {
    if (!user || !isAdmin) {
      return;
    }

    const path = `bimtekLinks/${link.linkId}`;
    try {
      await updateDoc(doc(db, path), {
        isActive: !link.isActive,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleAdminManualAdd = async (payload: {
    dateKey: string;
    sessionId: SessionId;
    participantName: string;
    participantIdNo: string;
    unit: string;
    notes: string;
  }) => {
    if (!user || !isAdmin) return;
    const manualUid = `manual_${sanitizeLinkCode(payload.participantIdNo)}`;
    const docId = buildAttendanceDocId(payload.dateKey, payload.sessionId, manualUid);
    const path = `bimtekLinks/${activeLink.linkId}/attendances/${docId}`;
    try {
      await setDoc(doc(db, path), {
        attendanceId: docId,
        linkId: activeLink.linkId,
        dateKey: payload.dateKey,
        sessionId: payload.sessionId,
        userId: manualUid,
        userEmail: user.email || BOOTSTRAP_ADMIN_EMAIL,
        participantName: payload.participantName,
        participantIdNo: payload.participantIdNo,
        unit: payload.unit,
        notes: payload.notes,
        entrySource: 'admin_manual',
        recordedAt: serverTimestamp(),
        recordedAtIso: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#faf8f5] text-stone-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {authError && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800"
          >
            {authError}
          </div>
        )}

        {activeTab === 'portal' && (
          <>
            {(isSimulationMode || isAdmin) && (
              <ScheduleSimulatorBar
                timezone={effectiveTimezone}
                simulatedUtc={simulatedUtc}
                onChangeSimulatedUtc={(d) => {
                  setSimulatedUtc(d);
                  setSubmitFeedback(null);
                }}
              />
            )}
            <ParticipantPortal
              activeLink={activeLink}
              allLinks={links}
              onSelectLinkCode={handleSelectLinkCode}
              timezone={effectiveTimezone}
              onChangeTimezone={setTimezoneOverride}
              nowUtc={effectiveNowUtc}
              isSimulationMode={isSimulationMode}
              user={user}
              onSignIn={handleSignIn}
              records={displayedRecords}
              onSubmitAttendance={handleSubmitAttendance}
              submitting={submitting}
              submitFeedback={submitFeedback}
            />
          </>
        )}

        {activeTab === 'admin' && (
          <AdminDashboardView
            user={user}
            isAdmin={isAdmin}
            onSignIn={handleSignIn}
            onBackToPortal={() => setActiveTab('portal')}
            links={links}
            activeLink={activeLink}
            onSelectLinkCode={handleSelectLinkCode}
            timezone={effectiveTimezone}
            records={displayedRecords}
            simulatedUtc={simulatedUtc}
            onChangeSimulatedUtc={(d) => {
              setSimulatedUtc(d);
              setSubmitFeedback(null);
            }}
            onCreateLink={handleCreateLink}
            onToggleLinkActive={handleToggleLinkActive}
            onOpenParticipantLink={(code) => {
              handleSelectLinkCode(code);
              setActiveTab('portal');
            }}
            onAdminManualAdd={handleAdminManualAdd}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleOverviewView timezone={effectiveTimezone} />
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>Absensi Bimtek Petugas · Periode 16–25 Desember 2026</span>
          <span className="font-mono">
            Sesi Harian: Pagi 05.00–08.00 · Siang 13.00–14.00 · Malam 19.00–20.00
          </span>
        </div>
      </footer>
    </div>
  );
}
