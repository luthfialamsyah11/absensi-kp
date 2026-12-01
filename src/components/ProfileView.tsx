import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  CalendarClock,
  Check,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  clampInt,
  clampString,
  createBlankWorkScheduleDraft,
  DAY_OF_WEEK_LIST,
  FIELD_LIMITS,
  getDayKeyForDate,
  getTodayDateISO,
  hasActiveWorkSchedule,
  isValidTimeHHMM,
  summarizeWorkSchedule,
  UNIVERSITY_NAME,
  type DayOfWeekKey,
  type UserProfile,
  type WorkSchedule,
} from '../types';

interface ProfileViewProps {
  profile: UserProfile | null;
  workSchedule: WorkSchedule | null;
  savingProfile: boolean;
  savingSchedule: boolean;
  isOwner: boolean;
  openScheduleEditorSignal: number;
  onSaveProfile: (values: {
    displayName: string;
    nim: string;
    instansi: string;
    divisi: string;
    pembimbing: string;
    targetHariMagang: number;
    targetJamHarian: number;
  }) => Promise<void>;
  onSaveSchedule: (schedule: WorkSchedule) => Promise<void>;
  onClearSchedule: () => Promise<void>;
  onRestoreOwnerSchedule: () => Promise<void>;
  onSwitchAccount: () => void;
  onSignOut: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  workSchedule,
  savingProfile,
  savingSchedule,
  isOwner,
  openScheduleEditorSignal,
  onSaveProfile,
  onSaveSchedule,
  onClearSchedule,
  onRestoreOwnerSchedule,
  onSwitchAccount,
  onSignOut,
}) => {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [nim, setNim] = useState(profile?.nim || '');
  const [instansi, setInstansi] = useState(profile?.instansi || '');
  const [divisi, setDivisi] = useState(profile?.divisi || '');
  const [pembimbing, setPembimbing] = useState(profile?.pembimbing || '');
  const [targetHariMagang, setTargetHariMagang] = useState(profile?.targetHariMagang || 60);
  const [targetJamHarian, setTargetJamHarian] = useState(profile?.targetJamHarian || 8);

  const [editingSchedule, setEditingSchedule] = useState(false);
  const [scheduleDraft, setScheduleDraft] = useState<WorkSchedule>(() =>
    workSchedule ? JSON.parse(JSON.stringify(workSchedule)) : createBlankWorkScheduleDraft()
  );
  const [quickIn, setQuickIn] = useState('08:00');
  const [quickOut, setQuickOut] = useState('17:00');
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [confirmClearSchedule, setConfirmClearSchedule] = useState(false);
  const scheduleSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setNim(profile.nim || '');
      setInstansi(profile.instansi || '');
      setDivisi(profile.divisi || '');
      setPembimbing(profile.pembimbing || '');
      setTargetHariMagang(profile.targetHariMagang || 60);
      setTargetJamHarian(profile.targetJamHarian || 8);
    }
  }, [profile]);

  useEffect(() => {
    if (openScheduleEditorSignal > 0) {
      setScheduleDraft(
        workSchedule
          ? (JSON.parse(JSON.stringify(workSchedule)) as WorkSchedule)
          : createBlankWorkScheduleDraft()
      );
      setScheduleError(null);
      setConfirmClearSchedule(false);
      setEditingSchedule(true);
      window.setTimeout(() => {
        scheduleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [openScheduleEditorSignal]);

  const todayKey = getDayKeyForDate(getTodayDateISO());
  const scheduleConfigured = hasActiveWorkSchedule(workSchedule);
  const scheduleGroups = useMemo(() => summarizeWorkSchedule(workSchedule), [workSchedule]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = clampString(displayName, FIELD_LIMITS.DISPLAY_NAME_MAX);
    if (!cleanName) return;
    await onSaveProfile({
      displayName: cleanName,
      nim: clampString(nim, FIELD_LIMITS.NIM_MAX),
      instansi: clampString(instansi, FIELD_LIMITS.INSTANSI_MAX),
      divisi: clampString(divisi, FIELD_LIMITS.DIVISI_MAX),
      pembimbing: clampString(pembimbing, FIELD_LIMITS.PEMBIMBING_MAX),
      targetHariMagang: clampInt(
        targetHariMagang,
        FIELD_LIMITS.TARGET_DAYS_MIN,
        FIELD_LIMITS.TARGET_DAYS_MAX
      ),
      targetJamHarian: clampInt(
        targetJamHarian,
        FIELD_LIMITS.TARGET_HOURS_MIN,
        FIELD_LIMITS.TARGET_HOURS_MAX
      ),
    });
  };

  const openScheduleEditor = () => {
    setScheduleDraft(
      workSchedule
        ? (JSON.parse(JSON.stringify(workSchedule)) as WorkSchedule)
        : createBlankWorkScheduleDraft()
    );
    setScheduleError(null);
    setConfirmClearSchedule(false);
    setEditingSchedule(true);
  };

  const toggleDayEnabled = (dayKey: DayOfWeekKey) => {
    setScheduleDraft((prev) => {
      const current = prev.days[dayKey];
      const nextEnabled = !current.enabled;
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayKey]: {
            enabled: nextEnabled,
            checkIn: nextEnabled ? current.checkIn || quickIn || '08:00' : '',
            checkOut: nextEnabled ? current.checkOut || quickOut || '17:00' : '',
          },
        },
      };
    });
  };

  const updateDayTime = (dayKey: DayOfWeekKey, field: 'checkIn' | 'checkOut', value: string) => {
    setScheduleDraft((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [dayKey]: {
          ...prev.days[dayKey],
          [field]: value,
        },
      },
    }));
  };

  const applyQuickTimeToActiveDays = () => {
    setScheduleError(null);
    if (!isValidTimeHHMM(quickIn) || !isValidTimeHHMM(quickOut)) {
      setScheduleError('Isi jam masuk dan jam pulang yang valid sebelum menerapkan.');
      return;
    }
    if (quickOut <= quickIn) {
      setScheduleError('Jam pulang harus lebih akhir daripada jam masuk.');
      return;
    }
    setScheduleDraft((prev) => {
      const nextDays = { ...prev.days };
      for (const d of DAY_OF_WEEK_LIST) {
        if (nextDays[d.key].enabled) {
          nextDays[d.key] = {
            ...nextDays[d.key],
            checkIn: quickIn,
            checkOut: quickOut,
          };
        }
      }
      return { ...prev, days: nextDays };
    });
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setScheduleError(null);

    let activeCount = 0;
    for (const d of DAY_OF_WEEK_LIST) {
      const entry = scheduleDraft.days[d.key];
      if (!entry.enabled) continue;
      activeCount += 1;
      if (!isValidTimeHHMM(entry.checkIn) || !isValidTimeHHMM(entry.checkOut)) {
        setScheduleError(`Lengkapi jam masuk dan jam pulang untuk hari ${d.label}.`);
        return;
      }
      if (entry.checkOut <= entry.checkIn) {
        setScheduleError(`Jam pulang hari ${d.label} harus lebih akhir daripada jam masuk.`);
        return;
      }
    }

    if (activeCount === 0) {
      setScheduleError('Pilih minimal 1 hari kerja aktif untuk menyimpan jadwal KP.');
      return;
    }

    await onSaveSchedule(scheduleDraft);
    setEditingSchedule(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold font-display text-slate-900 dark:text-white">
          Profil Pribadi, Info &amp; Jadwal KP
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Atur identitas diri, instansi tempat Kerja Praktik, target, serta jadwal masuk KP Anda
          sendiri.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Account Summary & Weekly KP Schedule Summary */}
        <div className="lg:col-span-4 space-y-4">
          <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">Akun Google Terhubung</p>
              <p className="text-base font-semibold font-display text-slate-900 dark:text-white truncate">
                {profile?.displayName || 'Peserta KP'}
              </p>
              <p className="text-xs font-medium text-blue-600 dark:text-[#60A5FA]">
                {UNIVERSITY_NAME}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {profile?.email || ''}
              </p>
            </div>

            <dl className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 divide-y divide-slate-200/70 dark:divide-slate-800/60 text-xs">
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Instansi</dt>
                <dd className="text-slate-800 dark:text-slate-200 font-medium truncate text-right">
                  {profile?.instansi || 'Belum diisi'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Divisi</dt>
                <dd className="text-slate-800 dark:text-slate-200 font-medium truncate text-right">
                  {profile?.divisi || 'Belum diisi'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Target KP</dt>
                <dd className="font-mono-num text-slate-800 dark:text-slate-200 font-medium">
                  {profile?.targetHariMagang || 60} hari · {profile?.targetJamHarian || 8} jam/hari
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onSwitchAccount}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-[#60A5FA] hover:border-blue-300 dark:hover:border-[#3B82F6]/40 hover:bg-blue-50/50 dark:hover:bg-transparent transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                <span>Ganti Akun</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-[#F87171] hover:border-red-300 dark:hover:border-[#EF4444]/40 hover:bg-red-50/60 dark:hover:bg-transparent transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </section>

          <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-blue-600 dark:text-[#60A5FA]" />
                <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
                  Ringkasan Jadwal KP
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  openScheduleEditor();
                  window.setTimeout(() => {
                    scheduleSectionRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }, 80);
                }}
                className="text-xs font-medium text-blue-600 dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                {scheduleConfigured ? 'Ubah' : 'Atur'}
              </button>
            </div>

            {scheduleGroups.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Jadwal masuk KP belum diatur untuk akun ini. Buat jadwal Anda sendiri di panel
                sebelah kanan.
              </p>
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
                {scheduleGroups.map((item) => {
                  const isTodayGroup = item.dayKeys.includes(todayKey);
                  return (
                    <div
                      key={`${item.daysLabel}-${item.checkIn}`}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <span
                        className={
                          isTodayGroup
                            ? 'text-blue-600 dark:text-[#60A5FA] font-medium'
                            : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {item.daysLabel}
                      </span>
                      <span className="font-mono-num font-medium text-slate-900 dark:text-white whitespace-nowrap">
                        {item.checkIn} – {item.checkOut}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Profile Form + Personal Schedule Editor */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-6">
            <div className="pb-4 mb-5 border-b border-slate-200/80 dark:border-slate-800/80">
              <h2 className="text-base font-semibold font-display text-slate-900 dark:text-white">
                Data Identitas &amp; Target KP
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Informasi ini tampil pada ringkasan Beranda dan header laporan resmi saat dicetak.
              </p>
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.DISPLAY_NAME_MAX}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    NIM
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.NIM_MAX}
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                    placeholder="Opsional"
                    className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Nama Perusahaan / Instansi
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.INSTANSI_MAX}
                    value={instansi}
                    onChange={(e) => setInstansi(e.target.value)}
                    placeholder="Contoh: PT Teknologi Nusantara"
                    className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Divisi / Posisi KP
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.DIVISI_MAX}
                    value={divisi}
                    onChange={(e) => setDivisi(e.target.value)}
                    placeholder="Contoh: Frontend Engineering"
                    className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Pembimbing Lapangan
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.PEMBIMBING_MAX}
                    value={pembimbing}
                    onChange={(e) => setPembimbing(e.target.value)}
                    placeholder="Opsional"
                    className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Hari KP
                  </label>
                  <input
                    type="number"
                    min={FIELD_LIMITS.TARGET_DAYS_MIN}
                    max={FIELD_LIMITS.TARGET_DAYS_MAX}
                    value={targetHariMagang}
                    onChange={(e) => setTargetHariMagang(Number(e.target.value))}
                    className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Jam / Hari
                  </label>
                  <input
                    type="number"
                    min={FIELD_LIMITS.TARGET_HOURS_MIN}
                    max={FIELD_LIMITS.TARGET_HOURS_MAX}
                    value={targetJamHarian}
                    onChange={(e) => setTargetJamHarian(Number(e.target.value))}
                    className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-end">
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  disabled={savingProfile}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-5 h-10 text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white transition-colors cursor-pointer"
                >
                  <span>{savingProfile ? 'Menyimpan...' : 'Simpan Profil'}</span>
                </motion.button>
              </div>
            </form>
          </section>

          {/* Personal Work Schedule Section */}
          <section
            ref={scheduleSectionRef}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
              <div>
                <h2 className="text-base font-semibold font-display text-slate-900 dark:text-white flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-blue-600 dark:text-[#60A5FA]" />
                  <span>Jadwal Masuk &amp; Pulang KP</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Jadwal khusus akun Anda sendiri. Dipakai sebagai acuan otomatis saat absen masuk,
                  absen pulang, dan penyesuaian riwayat.
                </p>
              </div>
              {!editingSchedule && scheduleConfigured && (
                <button
                  type="button"
                  onClick={openScheduleEditor}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Ubah Jadwal</span>
                </button>
              )}
            </div>

            {editingSchedule ? (
              <form onSubmit={handleScheduleSubmit} className="space-y-4">
                {scheduleError && (
                  <div className="p-3 rounded-lg bg-red-50 dark:bg-[#EF4444]/10 border border-red-200 dark:border-[#EF4444]/30 text-xs text-red-700 dark:text-[#FCA5A5]">
                    {scheduleError}
                  </div>
                )}

                {/* Quick Apply Bar */}
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0D1320]/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-medium text-slate-900 dark:text-white">
                      Isi Cepat:
                    </span>{' '}
                    Samakan jam ke semua hari kerja aktif
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      value={quickIn}
                      onChange={(e) => setQuickIn(e.target.value)}
                      aria-label="Jam masuk cepat"
                      className="h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num"
                    />
                    <span className="text-xs text-slate-400">–</span>
                    <input
                      type="time"
                      value={quickOut}
                      onChange={(e) => setQuickOut(e.target.value)}
                      aria-label="Jam pulang cepat"
                      className="h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num"
                    />
                    <button
                      type="button"
                      onClick={applyQuickTimeToActiveDays}
                      className="inline-flex items-center gap-1 px-3 h-9 text-xs font-medium rounded-lg border border-blue-200 dark:border-[#3B82F6]/40 bg-blue-50 dark:bg-[#3B82F6]/15 text-blue-700 dark:text-[#60A5FA] hover:bg-blue-100 dark:hover:bg-[#3B82F6]/25 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Terapkan</span>
                    </button>
                  </div>
                </div>

                {/* 7-day editor */}
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {DAY_OF_WEEK_LIST.map((day) => {
                    const entry = scheduleDraft.days[day.key];
                    return (
                      <div
                        key={day.key}
                        className="px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white dark:bg-[#111827]"
                      >
                        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-w-[110px]">
                          <input
                            type="checkbox"
                            checked={entry.enabled}
                            onChange={() => toggleDayEnabled(day.key)}
                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                          <span
                            className={`text-sm font-medium ${
                              entry.enabled
                                ? 'text-slate-900 dark:text-white'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {day.label}
                          </span>
                        </label>

                        {entry.enabled ? (
                          <div className="flex items-center gap-2 sm:gap-3">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                Masuk
                              </span>
                              <input
                                type="time"
                                required
                                value={entry.checkIn}
                                onChange={(e) => updateDayTime(day.key, 'checkIn', e.target.value)}
                                className="h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600"
                              />
                            </div>
                            <span className="text-slate-400 text-xs">–</span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                Pulang
                              </span>
                              <input
                                type="time"
                                required
                                value={entry.checkOut}
                                onChange={(e) => updateDayTime(day.key, 'checkOut', e.target.value)}
                                className="h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600"
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500 sm:text-right">
                            Hari Libur
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Form Actions */}
                <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    {scheduleConfigured &&
                      (confirmClearSchedule ? (
                        <div className="inline-flex items-center gap-2">
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Kosongkan jadwal?
                          </span>
                          <button
                            type="button"
                            onClick={() => setConfirmClearSchedule(false)}
                            className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={savingSchedule}
                            onClick={async () => {
                              await onClearSchedule();
                              setConfirmClearSchedule(false);
                              setEditingSchedule(false);
                            }}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-[#EF4444] text-white cursor-pointer"
                          >
                            Ya, Hapus
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearSchedule(true)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-[#F87171] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Jadwal</span>
                        </button>
                      ))}
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSchedule(false);
                        setScheduleError(null);
                        setConfirmClearSchedule(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>Batal</span>
                    </button>
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      disabled={savingSchedule}
                      className="inline-flex items-center gap-1.5 px-5 h-10 text-xs sm:text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white transition-colors cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingSchedule ? 'Menyimpan...' : 'Simpan Jadwal KP'}</span>
                    </motion.button>
                  </div>
                </div>
              </form>
            ) : !scheduleConfigured ? (
              <div className="py-6 px-4 rounded-xl bg-slate-50 dark:bg-[#0D1320]/60 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Jadwal Masuk KP Belum Dibuat
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Buat jadwal hari kerja, jam masuk, dan jam pulang sesuai aturan tempat KP Anda
                  sendiri.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={openScheduleEditor}
                    className="inline-flex items-center gap-1.5 px-4 h-10 text-xs sm:text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Buat Jadwal KP Saya</span>
                  </motion.button>

                  {isOwner && (
                    <button
                      type="button"
                      disabled={savingSchedule}
                      onClick={onRestoreOwnerSchedule}
                      className="inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Pulihkan Jadwal Bawaan</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DAY_OF_WEEK_LIST.map((day) => {
                  const entry = workSchedule?.days[day.key];
                  const isToday = day.key === todayKey;
                  const active = Boolean(entry?.enabled && entry.checkIn && entry.checkOut);
                  return (
                    <div
                      key={day.key}
                      className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between gap-3 text-xs ${
                        isToday
                          ? 'bg-blue-50/70 dark:bg-[#3B82F6]/10 border-blue-200 dark:border-[#3B82F6]/30'
                          : 'bg-slate-50/60 dark:bg-[#0D1320]/40 border-slate-200/80 dark:border-slate-800/80'
                      }`}
                    >
                      <span
                        className={`font-medium ${
                          isToday
                            ? 'text-blue-700 dark:text-[#60A5FA]'
                            : active
                              ? 'text-slate-800 dark:text-slate-200'
                              : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {day.label}
                        {isToday ? ' (Hari ini)' : ''}
                      </span>
                      <span
                        className={`font-mono-num ${
                          active
                            ? 'font-medium text-slate-900 dark:text-white'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {active ? `${entry!.checkIn} – ${entry!.checkOut}` : 'Libur'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
