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
  userPhotoUrl?: string | null;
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

const INPUT_CLASS =
  'w-full h-10 px-3 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] placeholder:text-[#9C968E] dark:placeholder:text-[#5E5B55] focus:outline-none focus:bg-white dark:focus:bg-[#141412] focus:border-[#171614] dark:focus:border-[#A19E95]';

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  userPhotoUrl,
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

  const initial = ((profile?.displayName || 'K').trim()[0] || 'K').toUpperCase();

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-[11px] font-mono-num uppercase tracking-[0.1em] text-[#8A847C]">
          Pengaturan Akun
        </p>
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#171614] dark:text-[#F2F1EC]">
          Profil, Info KP &amp; Jadwal Kerja
        </h1>
        <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A19E95]">
          Atur identitas diri, tempat Kerja Praktik, target, serta jadwal masuk KP khusus akun Anda.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Account Summary & Active Schedule */}
        <div className="lg:col-span-4 space-y-5">
          <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
            <div className="flex items-center gap-3.5">
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={profile?.displayName || 'Peserta KP'}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border border-[#E5E2D9] dark:border-[#2A2926] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#171614] dark:bg-[#F2F1EC] text-[#FAF9F6] dark:text-[#141413] text-base font-semibold flex items-center justify-center shrink-0">
                  {initial}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-base font-semibold text-[#171614] dark:text-[#F2F1EC] truncate">
                  {profile?.displayName || 'Peserta KP'}
                </p>
                <p className="text-xs text-[#8A847C] truncate">{profile?.email || ''}</p>
                <p className="text-[11px] font-medium text-[#0F766E] dark:text-[#2DD4BF] mt-0.5 truncate">
                  {UNIVERSITY_NAME}
                </p>
              </div>
            </div>

            <dl className="pt-3 border-t border-[#EFECE4] dark:border-[#22211E] divide-y divide-[#EFECE4] dark:divide-[#22211E] text-xs">
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-[#8A847C]">Instansi</dt>
                <dd className="text-[#171614] dark:text-[#F2F1EC] font-medium truncate text-right">
                  {profile?.instansi || 'Belum diisi'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-[#8A847C]">Divisi</dt>
                <dd className="text-[#171614] dark:text-[#F2F1EC] font-medium truncate text-right">
                  {profile?.divisi || 'Belum diisi'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-[#8A847C]">Target KP</dt>
                <dd className="font-mono-num text-[#171614] dark:text-[#F2F1EC] font-medium">
                  {profile?.targetHariMagang || 60} hari · {profile?.targetJamHarian || 8} jam
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onSwitchAccount}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 h-10 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] hover:bg-[#FAF9F6] dark:hover:bg-[#1E1E1B] transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                <span>Ganti Akun</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 h-10 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-500/40 hover:bg-rose-50/50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Keluar</span>
              </button>
            </div>
          </section>

          <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 space-y-3 shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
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
                className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
              >
                {scheduleConfigured ? 'Ubah' : 'Atur'}
              </button>
            </div>

            {scheduleGroups.length === 0 ? (
              <p className="text-xs text-[#8A847C] leading-relaxed">
                Jadwal masuk KP belum diatur untuk akun ini. Buat jadwal Anda sendiri di panel
                sebelah kanan.
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE4] dark:divide-[#22211E] text-xs">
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
                            ? 'text-[#0F766E] dark:text-[#2DD4BF] font-medium'
                            : 'text-[#57534E] dark:text-[#A19E95]'
                        }
                      >
                        {item.daysLabel}
                      </span>
                      <span className="font-mono-num font-medium text-[#171614] dark:text-[#F2F1EC] whitespace-nowrap">
                        {item.checkIn} – {item.checkOut}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Profile Edit Form + Personal Schedule Editor */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
            <div className="pb-4 mb-5 border-b border-[#EFECE4] dark:border-[#22211E]">
              <h2 className="text-base font-semibold text-[#171614] dark:text-[#F2F1EC]">
                Data Identitas &amp; Target KP
              </h2>
              <p className="text-xs text-[#8A847C] mt-0.5">
                Tampil pada ringkasan Beranda dan kop laporan resmi saat dicetak.
              </p>
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.DISPLAY_NAME_MAX}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    NIM
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.NIM_MAX}
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                    placeholder="Opsional"
                    className={`${INPUT_CLASS} font-mono-num`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Nama Perusahaan / Instansi
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.INSTANSI_MAX}
                    value={instansi}
                    onChange={(e) => setInstansi(e.target.value)}
                    placeholder="Contoh: PT Teknologi Nusantara"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Divisi / Posisi KP
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.DIVISI_MAX}
                    value={divisi}
                    onChange={(e) => setDivisi(e.target.value)}
                    placeholder="Contoh: Frontend Engineering"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Pembimbing Lapangan
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.PEMBIMBING_MAX}
                    value={pembimbing}
                    onChange={(e) => setPembimbing(e.target.value)}
                    placeholder="Opsional"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Target Hari KP
                  </label>
                  <input
                    type="number"
                    min={FIELD_LIMITS.TARGET_DAYS_MIN}
                    max={FIELD_LIMITS.TARGET_DAYS_MAX}
                    value={targetHariMagang}
                    onChange={(e) => setTargetHariMagang(Number(e.target.value))}
                    className={`${INPUT_CLASS} font-mono-num`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Target Jam / Hari
                  </label>
                  <input
                    type="number"
                    min={FIELD_LIMITS.TARGET_HOURS_MIN}
                    max={FIELD_LIMITS.TARGET_HOURS_MAX}
                    value={targetJamHarian}
                    onChange={(e) => setTargetJamHarian(Number(e.target.value))}
                    className={`${INPUT_CLASS} font-mono-num`}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#EFECE4] dark:border-[#22211E] flex items-center justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-5 h-10 text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white disabled:opacity-60 text-[#FAF9F6] dark:text-[#141413] transition-colors cursor-pointer"
                >
                  <span>{savingProfile ? 'Menyimpan...' : 'Simpan Profil'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Personal Work Schedule Section */}
          <section
            ref={scheduleSectionRef}
            className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFECE4] dark:border-[#22211E]">
              <div>
                <h2 className="text-base font-semibold text-[#171614] dark:text-[#F2F1EC] flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                  <span>Jadwal Masuk &amp; Pulang KP</span>
                </h2>
                <p className="text-xs text-[#8A847C] mt-0.5">
                  Jadwal khusus akun Anda sendiri. Dipakai otomatis saat absen masuk, pulang, dan
                  penyesuaian riwayat.
                </p>
              </div>
              {!editingSchedule && scheduleConfigured && (
                <button
                  type="button"
                  onClick={openScheduleEditor}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-[#FAF9F6] dark:bg-[#111110] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Ubah Jadwal</span>
                </button>
              )}
            </div>

            {editingSchedule ? (
              <form onSubmit={handleScheduleSubmit} className="space-y-4">
                {scheduleError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                    {scheduleError}
                  </div>
                )}

                {/* Quick Apply Bar */}
                <div className="p-3.5 rounded-xl bg-[#FAF9F6] dark:bg-[#121210] border border-[#EFECE4] dark:border-[#22211E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#57534E] dark:text-[#A19E95]">
                    <span className="font-semibold text-[#171614] dark:text-[#F2F1EC]">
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
                      className="h-9 px-2.5 text-xs rounded-xl bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num"
                    />
                    <span className="text-xs text-[#8A847C]">–</span>
                    <input
                      type="time"
                      value={quickOut}
                      onChange={(e) => setQuickOut(e.target.value)}
                      aria-label="Jam pulang cepat"
                      className="h-9 px-2.5 text-xs rounded-xl bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num"
                    />
                    <button
                      type="button"
                      onClick={applyQuickTimeToActiveDays}
                      className="inline-flex items-center gap-1 px-3 h-9 text-xs font-medium rounded-xl bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#0F766E]/18 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Terapkan</span>
                    </button>
                  </div>
                </div>

                {/* 7-day Toggle Switch Editor */}
                <div className="divide-y divide-[#EFECE4] dark:divide-[#22211E] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden">
                  {DAY_OF_WEEK_LIST.map((day) => {
                    const entry = scheduleDraft.days[day.key];
                    return (
                      <div
                        key={day.key}
                        className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white dark:bg-[#161614]"
                      >
                        <div className="flex items-center gap-3 min-w-[130px]">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={entry.enabled}
                            aria-label={`Aktifkan hari ${day.label}`}
                            onClick={() => toggleDayEnabled(day.key)}
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                              entry.enabled
                                ? 'justify-end bg-[#0F766E] dark:bg-[#2DD4BF]'
                                : 'justify-start bg-[#DDD9CE] dark:bg-[#2C2B27]'
                            }`}
                          >
                            <motion.span
                              layout
                              transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                              className="inline-block h-4 w-4 rounded-full bg-white dark:bg-[#141413] shadow-xs"
                            />
                          </button>
                          <span
                            className={`text-sm font-medium ${
                              entry.enabled
                                ? 'text-[#171614] dark:text-[#F2F1EC]'
                                : 'text-[#8A847C]'
                            }`}
                          >
                            {day.label}
                          </span>
                        </div>

                        {entry.enabled ? (
                          <div className="flex items-center gap-2 sm:gap-3">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] text-[#8A847C]">Masuk</span>
                              <input
                                type="time"
                                required
                                value={entry.checkIn}
                                onChange={(e) => updateDayTime(day.key, 'checkIn', e.target.value)}
                                className="h-9 px-2.5 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num focus:outline-none focus:border-[#171614]"
                              />
                            </div>
                            <span className="text-[#8A847C] text-xs">–</span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] text-[#8A847C]">Pulang</span>
                              <input
                                type="time"
                                required
                                value={entry.checkOut}
                                onChange={(e) => updateDayTime(day.key, 'checkOut', e.target.value)}
                                className="h-9 px-2.5 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num focus:outline-none focus:border-[#171614]"
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-[#8A847C] sm:text-right">Hari Libur</span>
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
                          <span className="text-xs text-[#8A847C]">Kosongkan jadwal?</span>
                          <button
                            type="button"
                            onClick={() => setConfirmClearSchedule(false)}
                            className="px-2.5 py-1 text-xs rounded-lg border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] cursor-pointer"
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
                            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-rose-600 text-white cursor-pointer"
                          >
                            Ya, Hapus
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearSchedule(true)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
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
                      className="inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>Batal</span>
                    </button>
                    <button
                      type="submit"
                      disabled={savingSchedule}
                      className="inline-flex items-center gap-1.5 px-5 h-10 text-xs sm:text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white disabled:opacity-60 text-[#FAF9F6] dark:text-[#141413] cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingSchedule ? 'Menyimpan...' : 'Simpan Jadwal KP'}</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : !scheduleConfigured ? (
              <div className="py-7 px-4 rounded-xl bg-[#FAF9F6] dark:bg-[#121210] border border-dashed border-[#D6D3CB] dark:border-[#2E2D29] text-center space-y-3">
                <p className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
                  Jadwal Masuk KP Belum Dibuat
                </p>
                <p className="text-xs text-[#8A847C] max-w-md mx-auto leading-relaxed">
                  Buat jadwal hari kerja, jam masuk, dan jam pulang sesuai aturan tempat KP Anda
                  sendiri.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={openScheduleEditor}
                    className="inline-flex items-center gap-1.5 px-4 h-10 text-xs sm:text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white text-[#FAF9F6] dark:text-[#141413] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Buat Jadwal KP Saya</span>
                  </button>

                  {isOwner && (
                    <button
                      type="button"
                      disabled={savingSchedule}
                      onClick={onRestoreOwnerSchedule}
                      className="inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] cursor-pointer"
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
                      className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                        isToday
                          ? 'bg-[#0F766E]/8 dark:bg-[#2DD4BF]/10 border-[#0F766E]/25 dark:border-[#2DD4BF]/30'
                          : 'bg-[#FAF9F6] dark:bg-[#121210] border-[#EFECE4] dark:border-[#22211E]'
                      }`}
                    >
                      <span
                        className={`font-medium ${
                          isToday
                            ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                            : active
                              ? 'text-[#171614] dark:text-[#F2F1EC]'
                              : 'text-[#8A847C]'
                        }`}
                      >
                        {day.label}
                        {isToday ? ' (Hari ini)' : ''}
                      </span>
                      <span
                        className={`font-mono-num ${
                          active
                            ? 'font-medium text-[#171614] dark:text-[#F2F1EC]'
                            : 'text-[#8A847C]'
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
