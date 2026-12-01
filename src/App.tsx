import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  calculateDurationMinutes,
  clampInt,
  clampString,
  computeInternshipSummary,
  DEFAULT_CHECK_IN_TIME,
  FIELD_LIMITS,
  getTodayDateISO,
  getWorkScheduleForDate,
  type ActiveTab,
  type AttendanceLog,
  type AttendanceStatus,
  type UserProfile,
  type WorkMode,
} from './types';
import { AppShell } from './components/AppShell';
import { AttendanceModal, type AttendanceFormValues } from './components/AttendanceModal';
import { AuthGate } from './components/AuthGate';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HistoryView } from './components/HistoryView';
import { ProfileView } from './components/ProfileView';
import { ProjectView } from './components/ProjectView';
import { ReportsView } from './components/ReportsView';
import { ToastContainer, type ToastItem } from './components/Toast';

function isValidWorkMode(v: unknown): v is WorkMode {
  return v === 'wfo' || v === 'wfh' || v === 'lapangan';
}

function isValidStatus(v: unknown): v is AttendanceStatus {
  return v === 'hadir' || v === 'terlambat' || v === 'izin' || v === 'sakit';
}

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem('absensi-kp-theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('beranda');
  const [submitting, setSubmitting] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [updatingBulk, setUpdatingBulk] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<AttendanceLog | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastSeqRef = useRef(1);

  const pushToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = toastSeqRef.current++;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('absensi-kp-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setLogs([]);
        setDataLoading(false);
        setFatalError(null);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setDataLoading(true);
    setFatalError(null);

    const uid = user.uid;
    const profilePath = `users/${uid}`;
    const attendancePath = `users/${uid}/attendance`;
    const userRef = doc(db, 'users', uid);

    const ensureProfileExists = async () => {
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const fallbackName =
            clampString(
              user.displayName || user.email?.split('@')[0] || 'Peserta KP',
              FIELD_LIMITS.DISPLAY_NAME_MAX
            ) || 'Peserta KP';
          const safeEmail = clampString(
            user.email || 'peserta@example.com',
            FIELD_LIMITS.EMAIL_MAX
          );
          await setDoc(userRef, {
            uid,
            displayName: fallbackName,
            email: safeEmail,
            nim: '',
            instansi: '',
            divisi: '',
            pembimbing: '',
            targetHariMagang: 60,
            targetJamHarian: 8,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        if (!active) return;
        try {
          handleFirestoreError(err, OperationType.WRITE, profilePath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    };

    void ensureProfileExists();

    const unsubProfile = onSnapshot(
      userRef,
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          const d = snap.data();
          setProfile({
            uid: typeof d.uid === 'string' ? d.uid : uid,
            displayName: typeof d.displayName === 'string' ? d.displayName : user.displayName || 'Peserta KP',
            email: typeof d.email === 'string' ? d.email : user.email || '',
            nim: typeof d.nim === 'string' ? d.nim : '',
            instansi: typeof d.instansi === 'string' ? d.instansi : '',
            divisi: typeof d.divisi === 'string' ? d.divisi : '',
            pembimbing: typeof d.pembimbing === 'string' ? d.pembimbing : '',
            targetHariMagang:
              typeof d.targetHariMagang === 'number' ? d.targetHariMagang : 60,
            targetJamHarian:
              typeof d.targetJamHarian === 'number' ? d.targetJamHarian : 8,
            createdAt: (d.createdAt as Timestamp | null) ?? null,
            updatedAt: (d.updatedAt as Timestamp | null) ?? null,
          });
        }
      },
      (err) => {
        if (!active) return;
        try {
          handleFirestoreError(err, OperationType.GET, profilePath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    const attendanceQuery = query(
      collection(db, 'users', uid, 'attendance'),
      where('userId', '==', uid)
    );

    const unsubAttendance = onSnapshot(
      attendanceQuery,
      (snap) => {
        if (!active) return;
        const parsed: AttendanceLog[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: typeof d.userId === 'string' ? d.userId : uid,
            date: typeof d.date === 'string' ? d.date : getTodayDateISO(),
            dayNumber: typeof d.dayNumber === 'number' ? d.dayNumber : 1,
            workMode: isValidWorkMode(d.workMode) ? d.workMode : 'wfo',
            status: isValidStatus(d.status) ? d.status : 'hadir',
            checkInTime: typeof d.checkInTime === 'string' ? d.checkInTime : '',
            checkOutTime: typeof d.checkOutTime === 'string' ? d.checkOutTime : '',
            durationMinutes: typeof d.durationMinutes === 'number' ? d.durationMinutes : 0,
            activityNote: typeof d.activityNote === 'string' ? d.activityNote : '',
            locationLabel: typeof d.locationLabel === 'string' ? d.locationLabel : '',
            createdAt: (d.createdAt as Timestamp | null) ?? null,
            updatedAt: (d.updatedAt as Timestamp | null) ?? null,
          };
        });
        parsed.sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return b.dayNumber - a.dayNumber;
        });
        setLogs(parsed);
        setDataLoading(false);
      },
      (err) => {
        if (!active) return;
        setDataLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, attendancePath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return () => {
      active = false;
      unsubProfile();
      unsubAttendance();
    };
  }, [user]);

  const summary = useMemo(() => computeInternshipSummary(logs, profile), [logs, profile]);

  const activeSession = useMemo(() => {
    return (
      logs.find(
        (l) =>
          (l.status === 'hadir' || l.status === 'terlambat') &&
          Boolean(l.checkInTime) &&
          !l.checkOutTime
      ) ?? null
    );
  }, [logs]);

  if (fatalError) {
    throw fatalError;
  }

  const handleQuickCheckIn = async (payload: {
    workMode: WorkMode;
    status: 'hadir' | 'terlambat';
    checkInTime: string;
    locationLabel: string;
  }) => {
    if (!user) return;
    setSubmitting(true);
    const attendancePath = `users/${user.uid}/attendance`;
    try {
      const nextDay = clampInt(
        logs.length + 1,
        FIELD_LIMITS.DAY_NUMBER_MIN,
        FIELD_LIMITS.DAY_NUMBER_MAX
      );
      await addDoc(collection(db, 'users', user.uid, 'attendance'), {
        userId: user.uid,
        date: getTodayDateISO(),
        dayNumber: nextDay,
        workMode: payload.workMode,
        status: payload.status,
        checkInTime: payload.checkInTime || DEFAULT_CHECK_IN_TIME,
        checkOutTime: '',
        durationMinutes: 0,
        activityNote: '',
        locationLabel: clampString(payload.locationLabel, FIELD_LIMITS.LOCATION_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `Absen masuk Hari ke-${nextDay} berhasil dicatat.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, attendancePath);
      } catch {
        pushToast('error', 'Gagal mencatat absen masuk. Coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async (payload: {
    log: AttendanceLog;
    checkOutTime: string;
    activityNote: string;
    locationLabel: string;
  }) => {
    if (!user) return;
    const cleanOut = payload.checkOutTime.trim();
    if (!/^\d{2}:\d{2}$/.test(cleanOut)) {
      pushToast('error', 'Format jam pulang tidak valid.');
      return;
    }
    if (payload.log.checkInTime && cleanOut < payload.log.checkInTime) {
      pushToast('error', 'Jam pulang tidak boleh lebih awal dari jam masuk.');
      return;
    }
    setSubmitting(true);
    const logPath = `users/${user.uid}/attendance/${payload.log.id}`;
    try {
      const durationMinutes = calculateDurationMinutes(payload.log.checkInTime, cleanOut);
      await updateDoc(doc(db, 'users', user.uid, 'attendance', payload.log.id), {
        checkOutTime: cleanOut,
        durationMinutes,
        activityNote: clampString(payload.activityNote, FIELD_LIMITS.NOTE_MAX),
        locationLabel: clampString(payload.locationLabel, FIELD_LIMITS.LOCATION_MAX),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'Absen pulang dan logbook hari ini tersimpan.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, logPath);
      } catch {
        pushToast('error', 'Gagal menyimpan absen pulang.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSessionCheckIn = async (log: AttendanceLog, checkInTime: string) => {
    if (!user) return;
    setSubmitting(true);
    const logPath = `users/${user.uid}/attendance/${log.id}`;
    try {
      const durationMinutes = log.checkOutTime
        ? calculateDurationMinutes(checkInTime, log.checkOutTime)
        : 0;
      await updateDoc(doc(db, 'users', user.uid, 'attendance', log.id), {
        checkInTime,
        durationMinutes,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `Jam masuk diperbarui ke ${checkInTime}.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, logPath);
      } catch {
        pushToast('error', 'Gagal mengubah jam masuk sesi aktif.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleModalSubmit = async (values: AttendanceFormValues) => {
    if (!user) return;
    setSubmitting(true);
    try {
      if (editingLog) {
        const logPath = `users/${user.uid}/attendance/${editingLog.id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'attendance', editingLog.id), {
            date: values.date,
            dayNumber: values.dayNumber,
            workMode: values.workMode,
            status: values.status,
            checkInTime: values.checkInTime,
            checkOutTime: values.checkOutTime,
            durationMinutes: values.durationMinutes,
            activityNote: values.activityNote,
            locationLabel: values.locationLabel,
            updatedAt: serverTimestamp(),
          });
          pushToast('success', 'Perubahan catatan absensi berhasil disimpan.');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, logPath);
        }
      } else {
        const colPath = `users/${user.uid}/attendance`;
        try {
          await addDoc(collection(db, 'users', user.uid, 'attendance'), {
            userId: user.uid,
            date: values.date,
            dayNumber: values.dayNumber,
            workMode: values.workMode,
            status: values.status,
            checkInTime: values.checkInTime,
            checkOutTime: values.checkOutTime,
            durationMinutes: values.durationMinutes,
            activityNote: values.activityNote,
            locationLabel: values.locationLabel,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          pushToast('success', `Catatan absensi Hari ke-${values.dayNumber} berhasil disimpan.`);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, colPath);
        }
      }
      setModalOpen(false);
      setEditingLog(null);
    } catch {
      pushToast('error', 'Gagal menyimpan catatan absensi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (log: AttendanceLog) => {
    if (!user) return;
    const logPath = `users/${user.uid}/attendance/${log.id}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'attendance', log.id));
      pushToast('success', `Catatan Hari ke-${log.dayNumber} dihapus.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, logPath);
      } catch {
        pushToast('error', 'Gagal menghapus catatan absensi.');
      }
    }
  };

  const handleBulkApplyTime = async (mode: '07:30' | 'jadwal') => {
    if (!user || updatingBulk) return;
    const attended = logs.filter((l) => l.status === 'hadir' || l.status === 'terlambat');
    if (attended.length === 0) return;

    setUpdatingBulk(true);
    const todayISO = getTodayDateISO();
    const colPath = `users/${user.uid}/attendance`;
    try {
      const updates: {
        id: string;
        checkInTime: string;
        checkOutTime: string;
        durationMinutes: number;
      }[] = [];

      for (const log of attended) {
        const schedule = getWorkScheduleForDate(log.date);
        const nextIn = mode === '07:30' ? DEFAULT_CHECK_IN_TIME : schedule.checkIn;
        const nextOut =
          mode === '07:30'
            ? log.checkOutTime || ''
            : log.checkOutTime || log.date !== todayISO
              ? schedule.checkOut
              : '';
        const nextDuration = calculateDurationMinutes(nextIn, nextOut);

        if (
          log.checkInTime !== nextIn ||
          (log.checkOutTime || '') !== nextOut ||
          log.durationMinutes !== nextDuration
        ) {
          updates.push({
            id: log.id,
            checkInTime: nextIn,
            checkOutTime: nextOut,
            durationMinutes: nextDuration,
          });
        }
      }

      if (updates.length === 0) {
        pushToast('success', 'Seluruh catatan kehadiran sudah sesuai jadwal.');
        return;
      }

      const chunkSize = 400;
      for (let i = 0; i < updates.length; i += chunkSize) {
        const batch = writeBatch(db);
        const slice = updates.slice(i, i + chunkSize);
        for (const item of slice) {
          batch.update(doc(db, 'users', user.uid, 'attendance', item.id), {
            checkInTime: item.checkInTime,
            checkOutTime: item.checkOutTime,
            durationMinutes: item.durationMinutes,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }

      pushToast(
        'success',
        mode === '07:30'
          ? `${updates.length} catatan jam masuk diperbarui ke 07:30.`
          : `${updates.length} catatan disesuaikan dengan jadwal KP.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, colPath);
      } catch {
        pushToast('error', 'Gagal memperbarui jam secara massal.');
      }
    } finally {
      setUpdatingBulk(false);
    }
  };

  const handleSaveProfile = async (values: {
    displayName: string;
    nim: string;
    instansi: string;
    divisi: string;
    pembimbing: string;
    targetHariMagang: number;
    targetJamHarian: number;
  }) => {
    if (!user) return;
    setSavingProfile(true);
    const profilePath = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: values.displayName,
        nim: values.nim,
        instansi: values.instansi,
        divisi: values.divisi,
        pembimbing: values.pembimbing,
        targetHariMagang: values.targetHariMagang,
        targetJamHarian: values.targetJamHarian,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'Profil dan target KP berhasil diperbarui.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, profilePath);
      } catch {
        pushToast('error', 'Gagal menyimpan perubahan profil.');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSwitchAccount = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('success', 'Akun Google berhasil diganti.');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') return;
      if (code === 'auth/unauthorized-domain') {
        pushToast(
          'error',
          `Domain ${window.location.hostname} belum terdaftar di Authorized domains Firebase.`
        );
      } else {
        pushToast('error', 'Gagal mengganti akun Google.');
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      pushToast('error', 'Gagal keluar dari akun.');
    }
  };

  const openNewAttendanceModal = () => {
    setEditingLog(null);
    setModalOpen(true);
  };

  const openEditAttendanceModal = (log: AttendanceLog) => {
    setEditingLog(log);
    setModalOpen(true);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-[#F8FAFC] flex items-center justify-center p-6 transition-colors duration-200">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-blue-600 dark:border-t-[#3B82F6] animate-spin" />
          <p className="text-xs text-slate-500 dark:text-slate-400">Menyiapkan Absensi KP...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate theme={theme} onToggleTheme={toggleTheme} />;
  }

  const displayName = profile?.displayName || user.displayName || user.email || 'Peserta KP';

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        userName={displayName}
        onOpenNewAttendance={openNewAttendanceModal}
        onSignOut={handleSignOut}
        hasActiveSession={Boolean(activeSession)}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'beranda' && (
              <DashboardView
                loading={dataLoading}
                profile={profile}
                summary={summary}
                logs={logs}
                activeSession={activeSession}
                submitting={submitting}
                onQuickCheckIn={handleQuickCheckIn}
                onCheckOut={handleCheckOut}
                onUpdateSessionCheckIn={handleUpdateSessionCheckIn}
                onOpenManualAttendance={openNewAttendanceModal}
                onNavigateToHistory={() => setActiveTab('riwayat')}
                onNavigateToProfile={() => setActiveTab('profil')}
              />
            )}

            {activeTab === 'riwayat' && (
              <HistoryView
                loading={dataLoading}
                logs={logs}
                updatingBulk={updatingBulk}
                onAddManual={openNewAttendanceModal}
                onEditLog={openEditAttendanceModal}
                onDeleteLog={handleDeleteLog}
                onBulkApplyTime={handleBulkApplyTime}
              />
            )}

            {activeTab === 'proyek' && <ProjectView />}

            {activeTab === 'rekap' && (
              <ReportsView profile={profile} summary={summary} logs={logs} />
            )}

            {activeTab === 'profil' && (
              <ProfileView
                profile={profile}
                savingProfile={savingProfile}
                onSaveProfile={handleSaveProfile}
                onSwitchAccount={handleSwitchAccount}
                onSignOut={handleSignOut}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>

      <AttendanceModal
        isOpen={modalOpen}
        logs={logs}
        editingLog={editingLog}
        saving={submitting}
        onClose={() => {
          setModalOpen(false);
          setEditingLog(null);
        }}
        onSubmit={handleModalSubmit}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
