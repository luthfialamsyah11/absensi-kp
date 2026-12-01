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
  Trash2,
} from 'lucide-react';
import { DateTimeInput } from '@/components/ui/DateTimeInput';
import {
  clampInt,
  clampString,
  createBlankWorkScheduleDraft,
  DAY_OF_WEEK_LIST,
  FIELD_LIMITS,
  getDayKeyForDate,
  getTodayDateISO,
  getUserInitials,
  hasActiveWorkSchedule,
  isValidTimeHHMM,
  summarizeWorkSchedule,
  UNIVERSITY_NAME,
  type DayOfWeekKey,
  type UserProfile,
  type WorkSchedule,
} from '@/types';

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

const INPUT_CLASS =
  'block w-full min-w-0 max-w-full h-10 sm:h-9 px-3 text-sm rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] transition-colors';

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
      setScheduleError('Isi jam masuk dan jam pulang yang valid.');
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
        setScheduleError(`Lengkapi jam masuk dan jam pulang hari ${d.label}.`);
        return;
      }
      if (entry.checkOut <= entry.checkIn) {
        setScheduleError(`Jam pulang hari ${d.label} harus lebih akhir daripada jam masuk.`);
        return;
      }
    }

    if (activeCount === 0) {
      setScheduleError('Aktifkan minimal 1 hari kerja.');
      return;
    }

    await onSaveSchedule(scheduleDraft);
    setEditingSchedule(false);
  };

  const initials = getUserInitials(displayName || profile?.displayName);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">Pengaturan</h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Identitas peserta KP, target hari, dan jadwal kerja akun Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left Column: Account & Compact Schedule */}
        <div className="md:col-span-5 lg:col-span-4 space-y-5">
          <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[var(--avatar-bg)] text-[var(--avatar-text)] text-xs font-semibold tracking-tight flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {profile?.displayName || 'Peserta KP'}
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">{profile?.email || ''}</p>
              </div>
            </div>

            <div className="py-2.5 border-y border-[var(--border-subtle)] text-center">
              <p className="text-xs font-medium text-[var(--text-primary)] leading-snug">
                {UNIVERSITY_NAME}
              </p>
            </div>

            <dl className="divide-y divide-[var(--border-subtle)] text-xs">
              <div className="py-2.5 first:pt-0 flex items-center justify-between gap-3">
                <dt className="text-[var(--text-muted)] shrink-0">Instansi</dt>
                <dd className="text-[var(--text-primary)] font-medium truncate text-right">
                  {profile?.instansi || 'Belum diisi'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[var(--text-muted)] shrink-0">Divisi</dt>
                <dd className="text-[var(--text-primary)] truncate text-right">
                  {profile?.divisi || 'Belum diisi'}
                </dd>
              </div>
              <div className="py-2.5 last:pb-0 flex items-center justify-between gap-3">
                <dt className="text-[var(--text-muted)] shrink-0">Target KP</dt>
                <dd className="font-mono-num text-[var(--text-primary)]">
                  {profile?.targetHariMagang || 60} hr · {profile?.targetJamHarian || 8} jam/hr
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onSwitchAccount}
                className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-[var(--border-input)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                <span>Ganti Akun</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-[var(--border-input)] text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-500/30 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Keluar</span>
              </button>
            </div>
          </section>

          <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span>Ringkasan Jadwal</span>
              </h2>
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
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {scheduleConfigured ? 'Ubah' : 'Atur'}
              </button>
            </div>

            {scheduleGroups.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Jadwal masuk KP belum diatur untuk akun ini.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] text-xs">
                {scheduleGroups.map((item) => {
                  const isToday = item.dayKeys.includes(todayKey);
                  return (
                    <div
                      key={`${item.daysLabel}-${item.checkIn}`}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <span
                        className={
                          isToday
                            ? 'text-[var(--text-primary)] font-medium'
                            : 'text-[var(--text-muted)]'
                        }
                      >
                        {item.daysLabel}
                      </span>
                      <span className="font-mono-num text-[var(--text-primary)]">
                        {item.checkIn} – {item.checkOut}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Settings Cards */}
        <div className="md:col-span-7 lg:col-span-8 space-y-5">
          {/* Card 1: Profile Form */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden">
            <form onSubmit={handleProfileSubmit}>
              <div className="p-5 space-y-4">
                <div className="border-b border-[var(--border-subtle)] pb-3">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Identitas &amp; Target KP
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Digunakan pada ringkasan beranda dan kop laporan cetak.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">Nama Lengkap</label>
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
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">NIM</label>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">
                      Perusahaan / Instansi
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
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">Divisi / Posisi</label>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2 lg:col-span-1 min-w-0">
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">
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

                  <div className="min-w-0">
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">
                      Target Hari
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

                  <div className="min-w-0">
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">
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
              </div>

              <div className="px-5 py-3 bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)] flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 h-8 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60 text-[var(--btn-primary-text)] transition-colors cursor-pointer"
                >
                  {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
                </button>
              </div>
            </form>
          </section>

          {/* Card 2: Personal Schedule Editor */}
          <section
            ref={scheduleSectionRef}
            className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden"
          >
            <div className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Jadwal Masuk &amp; Pulang KP
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Jadwal khusus akun Anda sendiri sebagai acuan otomatis saat presensi.
                  </p>
                </div>
                {!editingSchedule && scheduleConfigured && (
                  <button
                    type="button"
                    onClick={openScheduleEditor}
                    className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md border border-[var(--border-input)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0 self-start sm:self-center"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Ubah Jadwal</span>
                  </button>
                )}
              </div>

              {editingSchedule ? (
                <form onSubmit={handleScheduleSubmit} className="space-y-4">
                  {scheduleError && (
                    <div className="p-3 rounded-md bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-xs text-red-700 dark:text-red-300">
                      {scheduleError}
                    </div>
                  )}

                  {/* Quick Apply Bar */}
                  <div className="p-3 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-main)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <span className="text-xs text-[var(--text-muted)]">
                      Samakan jam ke semua hari aktif:
                    </span>
                    <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                      <DateTimeInput
                        type="time"
                        value={quickIn}
                        onChange={(e) => setQuickIn(e.target.value)}
                        aria-label="Jam masuk cepat"
                        heightClass="h-9 sm:h-8"
                        wrapperClassName="sm:w-28"
                      />
                      <span className="hidden sm:inline text-xs text-[var(--text-muted)]">–</span>
                      <DateTimeInput
                        type="time"
                        value={quickOut}
                        onChange={(e) => setQuickOut(e.target.value)}
                        aria-label="Jam pulang cepat"
                        heightClass="h-9 sm:h-8"
                        wrapperClassName="sm:w-28"
                      />
                      <button
                        type="button"
                        onClick={applyQuickTimeToActiveDays}
                        className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 px-2.5 h-9 sm:h-8 text-xs font-medium rounded-md border border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Terapkan</span>
                      </button>
                    </div>
                  </div>

                  {/* 7-day Toggle Switch List */}
                  <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-main)] rounded-md overflow-hidden">
                    {DAY_OF_WEEK_LIST.map((day) => {
                      const entry = scheduleDraft.days[day.key];
                      return (
                        <div
                          key={day.key}
                          className="px-3.5 py-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 bg-[var(--bg-surface)]"
                        >
                          <div className="flex items-center gap-3 min-w-[120px]">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={entry.enabled}
                              aria-label={`Aktifkan hari ${day.label}`}
                              onClick={() => toggleDayEnabled(day.key)}
                              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                                entry.enabled
                                  ? 'justify-end bg-[var(--switch-on-bg)]'
                                  : 'justify-start bg-[var(--border-input)]'
                              }`}
                            >
                              <motion.span
                                layout
                                transition={{ type: 'spring', stiffness: 520, damping: 36 }}
                                className={`inline-block h-4 w-4 rounded-full ${
                                  entry.enabled
                                    ? 'bg-[var(--switch-on-knob)]'
                                    : 'bg-[var(--bg-surface)]'
                                }`}
                              />
                            </button>
                            <span
                              className={`text-xs font-medium ${
                                entry.enabled
                                  ? 'text-[var(--text-primary)]'
                                  : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {day.label}
                            </span>
                          </div>

                          {entry.enabled ? (
                            <div className="grid grid-cols-2 xl:flex xl:items-center gap-2 sm:gap-2.5">
                              <div className="space-y-1 xl:space-y-0 xl:flex xl:items-center xl:gap-1.5 min-w-0">
                                <span className="block xl:inline text-[11px] text-[var(--text-muted)] shrink-0">
                                  Masuk
                                </span>
                                <DateTimeInput
                                  type="time"
                                  required
                                  value={entry.checkIn}
                                  onChange={(e) => updateDayTime(day.key, 'checkIn', e.target.value)}
                                  heightClass="h-9 sm:h-8"
                                  wrapperClassName="xl:w-28"
                                />
                              </div>
                              <span className="hidden xl:inline text-[var(--text-muted)] text-xs">
                                –
                              </span>
                              <div className="space-y-1 xl:space-y-0 xl:flex xl:items-center xl:gap-1.5 min-w-0">
                                <span className="block xl:inline text-[11px] text-[var(--text-muted)] shrink-0">
                                  Pulang
                                </span>
                                <DateTimeInput
                                  type="time"
                                  required
                                  value={entry.checkOut}
                                  onChange={(e) =>
                                    updateDayTime(day.key, 'checkOut', e.target.value)
                                  }
                                  heightClass="h-9 sm:h-8"
                                  wrapperClassName="xl:w-28"
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-[var(--text-muted)]">Libur</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Schedule Actions */}
                  <div className="pt-1 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      {scheduleConfigured &&
                        (confirmClearSchedule ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="text-xs text-[var(--text-muted)]">Hapus jadwal?</span>
                            <button
                              type="button"
                              onClick={() => setConfirmClearSchedule(false)}
                              className="px-2.5 h-7 text-xs rounded border border-[var(--border-input)] text-[var(--text-muted)] cursor-pointer"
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
                              className="px-2.5 h-7 text-xs font-medium rounded bg-red-600 text-white cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmClearSchedule(true)}
                            className="inline-flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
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
                        className="px-3.5 h-8 text-xs font-medium rounded-md border border-[var(--border-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={savingSchedule}
                        className="px-4 h-8 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60 text-[var(--btn-primary-text)] cursor-pointer"
                      >
                        {savingSchedule ? 'Menyimpan...' : 'Simpan Jadwal'}
                      </button>
                    </div>
                  </div>
                </form>
              ) : !scheduleConfigured ? (
                <div className="py-7 px-4 rounded-md bg-[var(--bg-subtle)] border border-dashed border-[var(--border-input)] text-center space-y-3">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Jadwal Masuk KP Belum Diatur
                  </p>
                  <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                    Atur hari kerja, jam masuk, dan jam pulang sesuai tempat KP Anda sendiri.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={openScheduleEditor}
                      className="inline-flex items-center gap-1.5 px-3.5 h-8 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Buat Jadwal KP</span>
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        disabled={savingSchedule}
                        onClick={onRestoreOwnerSchedule}
                        className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md border border-[var(--border-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Pulihkan Bawaan</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DAY_OF_WEEK_LIST.map((day) => {
                    const entry = workSchedule?.days[day.key];
                    const isToday = day.key === todayKey;
                    const active = Boolean(entry?.enabled && entry.checkIn && entry.checkOut);
                    return (
                      <div
                        key={day.key}
                        className={`px-3 py-2 rounded-md border flex items-center justify-between gap-3 text-xs ${
                          isToday
                            ? 'bg-[var(--nav-active-bg)] border-[var(--nav-active-border)]'
                            : 'bg-[var(--bg-subtle)] border-[var(--border-main)]'
                        }`}
                      >
                        <span
                          className={
                            isToday
                              ? 'font-medium text-[var(--nav-active-text)]'
                              : active
                                ? 'text-[var(--text-secondary)]'
                                : 'text-[var(--text-muted)]'
                          }
                        >
                          {day.label}
                        </span>
                        <span
                          className={`font-mono-num ${
                            active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {active ? `${entry!.checkIn} – ${entry!.checkOut}` : 'Libur'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
