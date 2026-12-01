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
  isOwnerAccount,
  OWNER_DEFAULT_PROJECT,
  OWNER_DEFAULT_SCHEDULE,
} from './defaults';
import {
  calculateDurationMinutes,
  clampInt,
  clampString,
  computeInternshipSummary,
  FIELD_LIMITS,
  getCurrentTimeHHMM,
  getTodayDateISO,
  getWorkScheduleForDate,
  hasActiveWorkSchedule,
  type ActiveTab,
  type AttendanceLog,
  type AttendanceStatus,
  type UserProfile,
  type UserProject,
  type WorkMode,
  type WorkSchedule,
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

type StoredSettingEnvelope<T> = { empty: true } | { data: T };

function getLocalSettingKey(uid: string, kind: 'project' | 'schedule'): string {
  return `absensi-kp:${kind}:${uid}`;
}

function readLocalSetting<T>(uid: string, kind: 'project' | 'schedule'): StoredSettingEnvelope<T> | null {
  try {
    const raw = window.localStorage.getItem(getLocalSettingKey(uid, kind));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSettingEnvelope<T>;
    if (parsed && typeof parsed === 'object') {
      if ('empty' in parsed && parsed.empty === true) return { empty: true };
      if ('data' in parsed && parsed.data && typeof parsed.data === 'object') {
        return { data: parsed.data };
      }
    }
    return null;
  } catch {
    return null;
  }
}

function writeLocalSetting<T>(uid: string, kind: 'project' | 'schedule', envelope: StoredSettingEnvelope<T>): void {
  try {
    window.localStorage.setItem(getLocalSettingKey(uid, kind), JSON.stringify(envelope));
  } catch {
    // ignore storage errors
  }
}

function removeLocalSetting(uid: string, kind: 'project' | 'schedule'): void {
  try {
    window.localStorage.removeItem(getLocalSettingKey(uid, kind));
  } catch {
    // ignore storage errors
  }
}

function parseEnvelopePayload<T>(raw: string): StoredSettingEnvelope<T> | null {
  try {
    const parsed = JSON.parse(raw) as StoredSettingEnvelope<T>;
    if (parsed && typeof parsed === 'object') {
      if ('empty' in parsed && parsed.empty === true) return { empty: true };
      if ('data' in parsed && parsed.data && typeof parsed.data === 'object') {
        return { data: parsed.data };
      }
    }
    return null;
  } catch {
    return null;
  }
}

function resolveSettingValue<T>(
  envelope: StoredSettingEnvelope<T> | null,
  ownerFallback: T | null
): T | null {
  if (!envelope) return ownerFallback;
  if ('empty' in envelope && envelope.empty) return null;
  return 'data' in envelope ? envelope.data : ownerFallback;
}

function isPermissionDeniedError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err);
  return code === 'permission-denied' || msg.toLowerCase().includes('permission');
}

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem('absensi-kp-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [project, setProject] = useState<UserProject | null>(null);
  const [workSchedule, setWorkSchedule] = useState<WorkSchedule | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('beranda');
  const [submitting, setSubmitting] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [updatingBulk, setUpdatingBulk] = useState(false);
  const [openScheduleEditorSignal, setOpenScheduleEditorSignal] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<AttendanceLog | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastSeqRef = useRef(1);

  const pushToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = toastSeqRef.current++;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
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
        setProject(null);
        setWorkSchedule(null);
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
    const ownerAccount = isOwnerAccount(user.email);
    const ownerDefaultProject = ownerAccount ? OWNER_DEFAULT_PROJECT : null;
    const ownerDefaultSchedule = ownerAccount ? OWNER_DEFAULT_SCHEDULE : null;

    // Immediately hydrate from per-UID localStorage cache (isolated per Google account)
    setProject(resolveSettingValue(readLocalSetting<UserProject>(uid, 'project'), ownerDefaultProject));
    setWorkSchedule(
      resolveSettingValue(readLocalSetting<WorkSchedule>(uid, 'schedule'), ownerDefaultSchedule)
    );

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

    const projectSettingRef = doc(db, 'users', uid, 'settings', 'project');
    const unsubProject = onSnapshot(
      projectSettingRef,
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          const d = snap.data();
          if (typeof d.payload === 'string') {
            const env = parseEnvelopePayload<UserProject>(d.payload);
            if (env) {
              writeLocalSetting(uid, 'project', env);
              setProject(resolveSettingValue(env, ownerDefaultProject));
              return;
            }
          }
        }
        // Keep per-UID local setting if present, otherwise owner default / null
        const localEnv = readLocalSetting<UserProject>(uid, 'project');
        setProject(resolveSettingValue(localEnv, ownerDefaultProject));
      },
      (err) => {
        if (!active) return;
        if (!isPermissionDeniedError(err)) {
          console.warn('Gagal memuat pengaturan proyek dari Firestore:', err);
        }
      }
    );

    const scheduleSettingRef = doc(db, 'users', uid, 'settings', 'schedule');
    const unsubSchedule = onSnapshot(
      scheduleSettingRef,
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          const d = snap.data();
          if (typeof d.payload === 'string') {
            const env = parseEnvelopePayload<WorkSchedule>(d.payload);
            if (env) {
              writeLocalSetting(uid, 'schedule', env);
              setWorkSchedule(resolveSettingValue(env, ownerDefaultSchedule));
              return;
            }
          }
        }
        const localEnv = readLocalSetting<WorkSchedule>(uid, 'schedule');
        setWorkSchedule(resolveSettingValue(localEnv, ownerDefaultSchedule));
      },
      (err) => {
        if (!active) return;
        if (!isPermissionDeniedError(err)) {
          console.warn('Gagal memuat jadwal kerja dari Firestore:', err);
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
      unsubProject();
      unsubSchedule();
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
        checkInTime: payload.checkInTime || getCurrentTimeHHMM(),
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

  const handleBulkApplySchedule = async () => {
    if (!user || updatingBulk) return;
    if (!hasActiveWorkSchedule(workSchedule)) {
      pushToast('error', 'Atur jadwal kerja KP Anda terlebih dahulu di menu Profil.');
      return;
    }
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
        const schedule = getWorkScheduleForDate(log.date, workSchedule);
        if (!schedule.enabled || !schedule.checkIn || !schedule.checkOut) continue;

        const nextIn = schedule.checkIn;
        const nextOut = log.checkOutTime || log.date !== todayISO ? schedule.checkOut : '';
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
        pushToast('success', 'Seluruh catatan kehadiran sudah sesuai jadwal KP Anda.');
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

      pushToast('success', `${updates.length} catatan disesuaikan dengan jadwal KP Anda.`);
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

  const handleSaveProject = async (nextProject: UserProject) => {
    if (!user) return;
    setSavingProject(true);
    const stamped: UserProject = {
      ...nextProject,
      updatedAt: new Date().toISOString(),
    };
    const envelope: StoredSettingEnvelope<UserProject> = { data: stamped };
    const payload = JSON.stringify(envelope);

    // Save locally per-UID immediately
    writeLocalSetting(user.uid, 'project', envelope);
    setProject(stamped);

    try {
      if (payload.length > 48000) {
        pushToast('error', 'Data proyek terlalu panjang. Ringkas sebagian deskripsi.');
        return;
      }
      await setDoc(doc(db, 'users', user.uid, 'settings', 'project'), {
        userId: user.uid,
        payload,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'Proyek KP Anda berhasil disimpan.');
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        pushToast(
          'success',
          'Proyek KP tersimpan di perangkat ini. Deploy firestore.rules terbaru agar sinkron ke cloud.'
        );
      } else {
        pushToast('error', 'Tersimpan lokal, namun gagal sinkron ke cloud.');
      }
    } finally {
      setSavingProject(false);
    }
  };

  const handleClearProject = async () => {
    if (!user) return;
    setSavingProject(true);
    const envelope: StoredSettingEnvelope<UserProject> = { empty: true };
    writeLocalSetting(user.uid, 'project', envelope);
    setProject(null);
    try {
      await setDoc(doc(db, 'users', user.uid, 'settings', 'project'), {
        userId: user.uid,
        payload: JSON.stringify(envelope),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'Data Proyek KP berhasil dihapus.');
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        pushToast('success', 'Data Proyek KP dihapus di perangkat ini.');
      } else {
        pushToast('error', 'Gagal menyinkronkan penghapusan ke cloud.');
      }
    } finally {
      setSavingProject(false);
    }
  };

  const handleRestoreOwnerProject = async () => {
    if (!user || !isOwnerAccount(user.email)) return;
    setSavingProject(true);
    removeLocalSetting(user.uid, 'project');
    setProject(OWNER_DEFAULT_PROJECT);
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'settings', 'project'));
      pushToast('success', 'Proyek KP bawaan akun Anda dipulihkan.');
    } catch {
      pushToast('success', 'Proyek KP bawaan akun Anda dipulihkan.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleSaveSchedule = async (nextSchedule: WorkSchedule) => {
    if (!user) return;
    setSavingSchedule(true);
    const stamped: WorkSchedule = {
      ...nextSchedule,
      updatedAt: new Date().toISOString(),
    };
    const envelope: StoredSettingEnvelope<WorkSchedule> = { data: stamped };
    const payload = JSON.stringify(envelope);

    writeLocalSetting(user.uid, 'schedule', envelope);
    setWorkSchedule(stamped);

    try {
      await setDoc(doc(db, 'users', user.uid, 'settings', 'schedule'), {
        userId: user.uid,
        payload,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'Jadwal masuk KP Anda berhasil disimpan.');
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        pushToast(
          'success',
          'Jadwal KP tersimpan di perangkat ini. Deploy firestore.rules terbaru agar sinkron ke cloud.'
        );
      } else {
        pushToast('error', 'Tersimpan lokal, namun gagal sinkron ke cloud.');
      }
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleClearSchedule = async () => {
    if (!user) return;
    setSavingSchedule(true);
    const envelope: StoredSettingEnvelope<WorkSchedule> = { empty: true };
    writeLocalSetting(user.uid, 'schedule', envelope);
    setWorkSchedule(null);
    try {
      await setDoc(doc(db, 'users', user.uid, 'settings', 'schedule'), {
        userId: user.uid,
        payload: JSON.stringify(envelope),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'Jadwal masuk KP dikosongkan.');
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        pushToast('success', 'Jadwal masuk KP dikosongkan di perangkat ini.');
      } else {
        pushToast('error', 'Gagal menyinkronkan penghapusan jadwal ke cloud.');
      }
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleRestoreOwnerSchedule = async () => {
    if (!user || !isOwnerAccount(user.email)) return;
    setSavingSchedule(true);
    removeLocalSetting(user.uid, 'schedule');
    setWorkSchedule(OWNER_DEFAULT_SCHEDULE);
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'settings', 'schedule'));
      pushToast('success', 'Jadwal KP bawaan akun Anda dipulihkan.');
    } catch {
      pushToast('success', 'Jadwal KP bawaan akun Anda dipulihkan.');
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleNavigateToSchedule = () => {
    setActiveTab('profil');
    setOpenScheduleEditorSignal((s) => s + 1);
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
      <div className="min-h-screen bg-[#F7F6F3] dark:bg-[#10100F] text-[#141413] dark:text-[#F2F1EC] flex items-center justify-center p-6 transition-colors duration-150">
        <div className="flex flex-col items-center gap-3">
          <div className="w-6 h-6 rounded-full border-2 border-[#D6D2C9] dark:border-[#2E2D29] border-t-[#141413] dark:border-t-[#F2F1EC] animate-spin" />
          <p className="text-xs text-[#8A867E] dark:text-[#706C65]">Menyiapkan ruang kerja...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate theme={theme} onToggleTheme={toggleTheme} />;
  }

  const displayName = profile?.displayName || user.displayName || user.email || 'Peserta KP';
  const ownerAccount = isOwnerAccount(user.email);

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        userName={displayName}
        userEmail={profile?.email || user.email || ''}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenNewAttendance={openNewAttendanceModal}
        onSignOut={handleSignOut}
        hasActiveSession={Boolean(activeSession)}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'beranda' && (
              <DashboardView
                loading={dataLoading}
                profile={profile}
                summary={summary}
                logs={logs}
                activeSession={activeSession}
                workSchedule={workSchedule}
                submitting={submitting}
                onQuickCheckIn={handleQuickCheckIn}
                onCheckOut={handleCheckOut}
                onUpdateSessionCheckIn={handleUpdateSessionCheckIn}
                onOpenManualAttendance={openNewAttendanceModal}
                onNavigateToHistory={() => setActiveTab('riwayat')}
                onNavigateToProfile={() => setActiveTab('profil')}
                onNavigateToSchedule={handleNavigateToSchedule}
              />
            )}

            {activeTab === 'riwayat' && (
              <HistoryView
                loading={dataLoading}
                logs={logs}
                workSchedule={workSchedule}
                updatingBulk={updatingBulk}
                onAddManual={openNewAttendanceModal}
                onEditLog={openEditAttendanceModal}
                onDeleteLog={handleDeleteLog}
                onBulkApplySchedule={handleBulkApplySchedule}
              />
            )}

            {activeTab === 'proyek' && (
              <ProjectView
                project={project}
                saving={savingProject}
                isOwner={ownerAccount}
                onSaveProject={handleSaveProject}
                onClearProject={handleClearProject}
                onRestoreOwnerDefault={handleRestoreOwnerProject}
              />
            )}

            {activeTab === 'rekap' && (
              <ReportsView profile={profile} summary={summary} logs={logs} />
            )}

            {activeTab === 'profil' && (
              <ProfileView
                profile={profile}
                userPhotoUrl={user.photoURL}
                workSchedule={workSchedule}
                savingProfile={savingProfile}
                savingSchedule={savingSchedule}
                isOwner={ownerAccount}
                openScheduleEditorSignal={openScheduleEditorSignal}
                onSaveProfile={handleSaveProfile}
                onSaveSchedule={handleSaveSchedule}
                onClearSchedule={handleClearSchedule}
                onRestoreOwnerSchedule={handleRestoreOwnerSchedule}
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
        workSchedule={workSchedule}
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
