import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Clock,
  LogIn,
  LogOut as LogOutIcon,
  MapPin,
} from 'lucide-react';
import {
  calculateDurationMinutes,
  clampString,
  FIELD_LIMITS,
  formatDateID,
  formatDuration,
  getCurrentTimeHHMM,
  getDayNameForDate,
  getStatusMeta,
  getTodayDateISO,
  getWorkModeShort,
  getWorkScheduleForDate,
  summarizeWorkSchedule,
  UNIVERSITY_NAME,
  WORK_MODES,
  type AttendanceLog,
  type InternshipSummary,
  type UserProfile,
  type WorkMode,
  type WorkSchedule,
} from '@/types';

interface DashboardViewProps {
  loading: boolean;
  profile: UserProfile | null;
  summary: InternshipSummary;
  logs: AttendanceLog[];
  activeSession: AttendanceLog | null;
  workSchedule: WorkSchedule | null;
  submitting: boolean;
  onQuickCheckIn: (payload: {
    workMode: WorkMode;
    status: 'hadir' | 'terlambat';
    checkInTime: string;
    locationLabel: string;
  }) => Promise<void>;
  onCheckOut: (payload: {
    log: AttendanceLog;
    checkOutTime: string;
    activityNote: string;
    locationLabel: string;
  }) => Promise<void>;
  onUpdateSessionCheckIn: (log: AttendanceLog, checkInTime: string) => Promise<void>;
  onOpenManualAttendance: () => void;
  onNavigateToHistory: () => void;
  onNavigateToProfile: () => void;
  onNavigateToSchedule: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  loading,
  profile,
  summary,
  logs,
  activeSession,
  workSchedule,
  submitting,
  onQuickCheckIn,
  onCheckOut,
  onUpdateSessionCheckIn,
  onOpenManualAttendance,
  onNavigateToHistory,
  onNavigateToProfile,
  onNavigateToSchedule,
}) => {
  const [now, setNow] = useState(() => new Date());
  const todayISO = getTodayDateISO();
  const todaySchedule = getWorkScheduleForDate(todayISO, workSchedule);
  const scheduleGroups = useMemo(() => summarizeWorkSchedule(workSchedule), [workSchedule]);

  const [workMode, setWorkMode] = useState<WorkMode>('wfo');
  const [quickStatus, setQuickStatus] = useState<'hadir' | 'terlambat'>('hadir');
  const [quickCheckInTime, setQuickCheckInTime] = useState<string>(
    todaySchedule.enabled ? todaySchedule.checkIn : getCurrentTimeHHMM()
  );
  const [checkoutTime, setCheckoutTime] = useState<string>(
    todaySchedule.enabled ? todaySchedule.checkOut : getCurrentTimeHHMM()
  );
  const [locationLabel, setLocationLabel] = useState('');
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [checkoutNote, setCheckoutNote] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (activeSession) {
      const sessionSchedule = getWorkScheduleForDate(activeSession.date, workSchedule);
      setCheckoutNote(activeSession.activityNote || '');
      setCheckoutTime(sessionSchedule.enabled ? sessionSchedule.checkOut : getCurrentTimeHHMM());
    } else {
      setCheckoutNote('');
      setQuickCheckInTime(todaySchedule.enabled ? todaySchedule.checkIn : getCurrentTimeHHMM());
    }
  }, [
    activeSession?.id,
    activeSession?.date,
    todaySchedule.enabled,
    todaySchedule.checkIn,
    workSchedule,
  ]);

  const timeString = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const dateString = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const captureGPS = () => {
    if (!navigator.geolocation) {
      setLocError('Browser ini tidak mendukung pengambilan koordinat GPS.');
      return;
    }
    setLocLoading(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        const acc = Math.round(pos.coords.accuracy);
        setLocationLabel(clampString(`${lat}, ${lng} (±${acc}m)`, FIELD_LIMITS.LOCATION_MAX));
        setLocLoading(false);
      },
      () => {
        setLocError('Akses lokasi ditolak atau sinyal GPS tidak tersedia.');
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const currentHHMM = getCurrentTimeHHMM();
  const activeSessionSchedule = activeSession
    ? getWorkScheduleForDate(activeSession.date, workSchedule)
    : todaySchedule;
  const activeElapsedMins = activeSession
    ? calculateDurationMinutes(activeSession.checkInTime, checkoutTime || currentHHMM)
    : 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-60 rounded-md bg-neutral-200 dark:bg-[#191919] animate-pulse" />
        <div className="h-52 rounded-lg bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] animate-pulse" />
        <div className="h-24 rounded-lg bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0A0A0A] dark:text-white">
            Hari KP ke-{activeSession ? activeSession.dayNumber : logs.length + 1}
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            {dateString}
            {profile?.instansi ? ` · ${profile.instansi}` : ''}
          </p>
        </div>

        <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1.5 shrink-0">
          <p className="text-2xl font-semibold font-mono-num text-[#0A0A0A] dark:text-white leading-none">
            {timeString}
          </p>
          {todaySchedule.configured ? (
            todaySchedule.enabled ? (
              <p className="text-xs font-mono-num text-neutral-500">
                Jadwal {todaySchedule.dayName}: {todaySchedule.checkIn}–{todaySchedule.checkOut}
              </p>
            ) : (
              <p className="text-xs text-neutral-500">{todaySchedule.dayName} · Libur</p>
            )
          ) : (
            <button
              type="button"
              onClick={onNavigateToSchedule}
              className="text-xs text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Atur jadwal masuk KP
            </button>
          )}
        </div>
      </div>

      {/* Primary Attendance Workbench */}
      <section className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden">
        <AnimatePresence mode="wait">
          {activeSession ? (
            <motion.div
              key="active-session"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
            >
              <div className="px-5 py-4 bg-[#FAFAFA] dark:bg-[#141414] border-b border-[#EAEAEA] dark:border-[#1F1F1F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0A0A0A] dark:text-white">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>
                      Sesi Aktif · Hari ke-{activeSession.dayNumber} ·{' '}
                      {getWorkModeShort(activeSession.workMode)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 font-mono-num">
                    <span>
                      Masuk {activeSession.checkInTime || '--:--'} ·{' '}
                      {formatDateID(activeSession.date)}
                    </span>
                    {activeSession.locationLabel && (
                      <span className="truncate max-w-[220px]">· {activeSession.locationLabel}</span>
                    )}
                    {activeSessionSchedule.enabled &&
                      activeSession.checkInTime !== activeSessionSchedule.checkIn && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() =>
                            onUpdateSessionCheckIn(activeSession, activeSessionSchedule.checkIn)
                          }
                          className="font-sans text-[#0A0A0A] dark:text-white underline underline-offset-2 cursor-pointer"
                        >
                          Sesuaikan ke {activeSessionSchedule.checkIn}
                        </button>
                      )}
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  <p className="text-xl font-semibold font-mono-num text-[#0A0A0A] dark:text-white">
                    {formatDuration(activeElapsedMins)}
                  </p>
                  <p className="text-[11px] font-mono-num text-neutral-500 mt-0.5">
                    {activeSessionSchedule.enabled
                      ? `Jadwal ${activeSessionSchedule.checkIn}–${activeSessionSchedule.checkOut}`
                      : `Sekarang ${timeString}`}
                  </p>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="checkout-logbook"
                      className="text-xs font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      Logbook Aktivitas Hari Ini
                    </label>
                    <span className="text-[11px] font-mono-num text-neutral-500">
                      {checkoutNote.length}/{FIELD_LIMITS.NOTE_MAX}
                    </span>
                  </div>
                  <textarea
                    id="checkout-logbook"
                    rows={3}
                    maxLength={FIELD_LIMITS.NOTE_MAX}
                    value={checkoutNote}
                    onChange={(e) => setCheckoutNote(e.target.value)}
                    placeholder="Catat pekerjaan atau progres KP yang diselesaikan hari ini..."
                    className="w-full px-3 py-2.5 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400 resize-none transition-colors"
                  />
                </div>

                <div className="pt-4 border-t border-[#EAEAEA] dark:border-[#1F1F1F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                    <label htmlFor="checkout-time-input" className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Jam pulang:</span>
                    </label>
                    <input
                      id="checkout-time-input"
                      type="time"
                      value={checkoutTime}
                      onChange={(e) => setCheckoutTime(e.target.value)}
                      className="h-9 px-2.5 text-xs rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white font-mono-num focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400"
                    />
                    {activeSessionSchedule.enabled && (
                      <button
                        type="button"
                        onClick={() => setCheckoutTime(activeSessionSchedule.checkOut)}
                        className={`px-2.5 h-7 rounded text-[11px] font-mono-num transition-colors cursor-pointer ${
                          checkoutTime === activeSessionSchedule.checkOut
                            ? 'bg-[#0A0A0A] dark:bg-white text-white dark:text-[#0A0A0A] font-medium'
                            : 'bg-neutral-100 dark:bg-[#1A1A1A] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
                        }`}
                      >
                        Jadwal {activeSessionSchedule.checkOut}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCheckoutTime(getCurrentTimeHHMM())}
                      className="px-2.5 h-7 rounded text-[11px] bg-neutral-100 dark:bg-[#1A1A1A] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
                    >
                      Sekarang
                    </button>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    disabled={submitting}
                    onClick={() =>
                      onCheckOut({
                        log: activeSession,
                        checkOutTime: checkoutTime || getCurrentTimeHHMM(),
                        activityNote: clampString(checkoutNote, FIELD_LIMITS.NOTE_MAX),
                        locationLabel: activeSession.locationLabel || locationLabel,
                      })
                    }
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 h-9 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOutIcon className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Menyimpan...' : 'Selesai & Absen Pulang'}</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="checkin-form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
            >
              <div className="p-5 space-y-4">
                {/* Clean Balanced 2x2 Grid with Uniform h-10 Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Mode Kerja */}
                  <div>
                    <div className="h-5 flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                        Mode Kerja
                      </label>
                    </div>
                    <div className="h-10 grid grid-cols-3 gap-1 p-1 rounded-md bg-neutral-100 dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424]">
                      {WORK_MODES.map((m) => {
                        const selected = workMode === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setWorkMode(m)}
                            className={`relative h-full text-xs font-medium rounded transition-colors cursor-pointer ${
                              selected
                                ? 'text-[#0A0A0A] dark:text-white'
                                : 'text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-neutral-200'
                            }`}
                          >
                            {selected && (
                              <motion.span
                                layoutId="workmode-pill"
                                transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                                className="absolute inset-0 rounded bg-white dark:bg-[#1E1E1E] border border-[#E5E5E5] dark:border-[#2E2E2E]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{getWorkModeShort(m)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Status Masuk */}
                  <div>
                    <div className="h-5 flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                        Status Kehadiran
                      </label>
                    </div>
                    <div className="h-10 grid grid-cols-2 gap-1 p-1 rounded-md bg-neutral-100 dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424]">
                      <button
                        type="button"
                        onClick={() => setQuickStatus('hadir')}
                        className={`relative h-full text-xs font-medium rounded transition-colors cursor-pointer ${
                          quickStatus === 'hadir'
                            ? 'text-[#0A0A0A] dark:text-white'
                            : 'text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-neutral-200'
                        }`}
                      >
                        {quickStatus === 'hadir' && (
                          <motion.span
                            layoutId="status-pill"
                            transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                            className="absolute inset-0 rounded bg-white dark:bg-[#1E1E1E] border border-[#E5E5E5] dark:border-[#2E2E2E]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span>Hadir</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickStatus('terlambat')}
                        className={`relative h-full text-xs font-medium rounded transition-colors cursor-pointer ${
                          quickStatus === 'terlambat'
                            ? 'text-[#0A0A0A] dark:text-white'
                            : 'text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-neutral-200'
                        }`}
                      >
                        {quickStatus === 'terlambat' && (
                          <motion.span
                            layoutId="status-pill"
                            transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                            className="absolute inset-0 rounded bg-white dark:bg-[#1E1E1E] border border-[#E5E5E5] dark:border-[#2E2E2E]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span>Terlambat</span>
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Jam Masuk */}
                  <div>
                    <div className="h-5 flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="quick-checkin-time"
                        className="text-xs font-medium text-neutral-600 dark:text-neutral-400"
                      >
                        Jam Masuk
                      </label>
                      <div className="flex items-center gap-2 text-[11px]">
                        {todaySchedule.enabled && (
                          <button
                            type="button"
                            onClick={() => setQuickCheckInTime(todaySchedule.checkIn)}
                            className={`font-mono-num cursor-pointer transition-colors ${
                              quickCheckInTime === todaySchedule.checkIn
                                ? 'text-[#0A0A0A] dark:text-white font-medium'
                                : 'text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white'
                            }`}
                          >
                            Jadwal ({todaySchedule.checkIn})
                          </button>
                        )}
                        {todaySchedule.enabled && (
                          <span className="text-neutral-300 dark:text-neutral-700">·</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setQuickCheckInTime(getCurrentTimeHHMM())}
                          className="text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white transition-colors cursor-pointer"
                        >
                          Sekarang
                        </button>
                      </div>
                    </div>
                    <input
                      id="quick-checkin-time"
                      type="time"
                      value={quickCheckInTime}
                      onChange={(e) => setQuickCheckInTime(e.target.value)}
                      className="w-full h-10 px-3 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white font-mono-num focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400"
                    />
                  </div>

                  {/* Lokasi GPS */}
                  <div>
                    <div className="h-5 flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                        Lokasi GPS (Opsional)
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={captureGPS}
                      disabled={locLoading}
                      className="w-full h-10 inline-flex items-center justify-center gap-2 px-3 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#0A0A0A] text-neutral-600 dark:text-neutral-400 hover:text-[#0A0A0A] dark:hover:text-white hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate font-mono-num">
                        {locLoading
                          ? 'Mengambil koordinat...'
                          : locationLabel || 'Sematkan Lokasi GPS'}
                      </span>
                    </button>
                  </div>
                </div>

                {locError && <p className="text-xs text-red-600 dark:text-red-400">{locError}</p>}
              </div>

              {/* Action Footer Bar */}
              <div className="px-5 py-3.5 bg-[#FAFAFA] dark:bg-[#0D0D0D] border-t border-[#EAEAEA] dark:border-[#1F1F1F] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={onOpenManualAttendance}
                  className="text-xs text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white transition-colors py-1 text-center sm:text-left cursor-pointer"
                >
                  Catat Izin / Sakit / Entri Manual
                </button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  disabled={submitting}
                  onClick={() =>
                    onQuickCheckIn({
                      workMode,
                      status: quickStatus,
                      checkInTime:
                        quickCheckInTime ||
                        (todaySchedule.enabled ? todaySchedule.checkIn : getCurrentTimeHHMM()),
                      locationLabel,
                    })
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 h-9 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Mencatat...' : 'Absen Masuk'}</span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Pixel-Perfect 1px Hairline Metric Grid (2x2 mobile, 4x1 desktop) */}
      <section className="border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden bg-[#EAEAEA] dark:bg-[#222222] grid grid-cols-2 lg:grid-cols-4 gap-px">
        <div className="bg-white dark:bg-[#111111] p-4 sm:p-5 space-y-1">
          <p className="text-xs text-neutral-500">Kehadiran</p>
          <p className="text-lg sm:text-xl font-semibold font-mono-num text-[#0A0A0A] dark:text-white">
            {summary.attendedDays}
            <span className="text-sm font-normal text-neutral-500">/{summary.targetDays}</span>
          </p>
          <p className="text-[11px] text-neutral-500">Sisa {summary.remainingDays} hari</p>
        </div>

        <div className="bg-white dark:bg-[#111111] p-4 sm:p-5 space-y-1">
          <p className="text-xs text-neutral-500">Total Jam</p>
          <p className="text-lg sm:text-xl font-semibold font-mono-num text-[#0A0A0A] dark:text-white truncate">
            {formatDuration(summary.totalMinutes)}
          </p>
          <p className="text-[11px] text-neutral-500 truncate">
            WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111111] p-4 sm:p-5 space-y-1">
          <p className="text-xs text-neutral-500">Rata-Rata / Hari</p>
          <p className="text-lg sm:text-xl font-semibold font-mono-num text-[#0A0A0A] dark:text-white truncate">
            {summary.avgMinutesPerDay > 0 ? formatDuration(summary.avgMinutesPerDay) : '—'}
          </p>
          <p className="text-[11px] text-neutral-500">
            Target {profile?.targetJamHarian || 8} jam/hari
          </p>
        </div>

        <div className="bg-white dark:bg-[#111111] p-4 sm:p-5 space-y-1">
          <p className="text-xs text-neutral-500">Terlambat &amp; Izin</p>
          <p className="text-lg sm:text-xl font-semibold font-mono-num text-[#0A0A0A] dark:text-white">
            {summary.lateDays}
            <span className="text-xs font-sans font-normal text-neutral-500 ml-1">telat</span>
          </p>
          <p className="text-[11px] text-neutral-500">{summary.leaveDays} hari izin/sakit</p>
        </div>
      </section>

      {/* Two-Column Lower Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Logs */}
        <section className="lg:col-span-7 bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden">
          <div className="h-11 px-5 border-b border-[#EAEAEA] dark:border-[#1F1F1F] flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
              Logbook Terbaru
            </h2>
            <button
              type="button"
              onClick={onNavigateToHistory}
              className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white transition-colors cursor-pointer"
            >
              <span>Lihat semua</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {logs.length === 0 ? (
            <div className="p-6 text-xs text-neutral-500 leading-relaxed">
              Belum ada catatan absensi. Klik <strong className="text-[#0A0A0A] dark:text-white">Absen Masuk</strong> di atas untuk memulai.
            </div>
          ) : (
            <div className="divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F]">
              {logs.slice(0, 6).map((log) => {
                const st = getStatusMeta(log.status);
                return (
                  <div
                    key={log.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FAFAFA] dark:hover:bg-[#151515] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${st.dotClass}`} />
                        <span className="font-mono-num font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                          {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                        </span>
                        <span className="text-neutral-400 dark:text-neutral-600 font-mono-num">
                          #{log.dayNumber}
                        </span>
                        <span className="text-[11px] text-neutral-500">
                          {getWorkModeShort(log.workMode)}
                        </span>
                        <span className={`text-[11px] ${st.textClass}`}>{st.label}</span>
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1 pl-3.5">
                        {log.activityNote || 'Tanpa catatan aktivitas'}
                      </p>
                    </div>
                    <div className="text-xs font-mono-num text-neutral-600 dark:text-neutral-400 shrink-0 pl-3.5 sm:pl-0">
                      {log.checkInTime ? (
                        <span>
                          {log.checkInTime}–{log.checkOutTime || '...'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-neutral-500">
                          <Check className="w-3 h-3" /> Tercatat
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Internship & Schedule Info */}
        <section className="lg:col-span-5 bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F]">
          <div>
            <div className="h-11 px-5 border-b border-[#EAEAEA] dark:border-[#1F1F1F] flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#0A0A0A] dark:text-white">Info KP</h2>
              <button
                type="button"
                onClick={onNavigateToProfile}
                className="text-xs text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
              >
                {profile?.instansi ? 'Ubah' : 'Lengkapi'}
              </button>
            </div>

            <div className="p-5 space-y-4">
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-neutral-500 shrink-0">Instansi</dt>
                  <dd className="text-[#0A0A0A] dark:text-[#EDEDED] font-medium truncate text-right">
                    {profile?.instansi || 'Belum diisi'}
                  </dd>
                </div>
                {profile?.divisi && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 shrink-0">Divisi</dt>
                    <dd className="text-[#0A0A0A] dark:text-[#EDEDED] truncate text-right">
                      {profile.divisi}
                    </dd>
                  </div>
                )}
                {profile?.pembimbing && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 shrink-0">Pembimbing</dt>
                    <dd className="text-[#0A0A0A] dark:text-[#EDEDED] truncate text-right">
                      {profile.pembimbing}
                    </dd>
                  </div>
                )}
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-neutral-500 shrink-0">Kampus</dt>
                  <dd className="text-neutral-600 dark:text-neutral-400 leading-snug text-right">
                    {UNIVERSITY_NAME}
                  </dd>
                </div>
              </dl>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-neutral-500">
                  <span>Progres target</span>
                  <span className="font-mono-num text-[#0A0A0A] dark:text-white">
                    {summary.attendedDays}/{summary.targetDays} ({summary.progressPct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-[#222222] overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: summary.progressPct / 100 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformOrigin: 'left' }}
                    className="h-full w-full bg-[#0A0A0A] dark:bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
                Jadwal Masuk KP
              </h2>
              <button
                type="button"
                onClick={onNavigateToSchedule}
                className="text-xs text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
              >
                {scheduleGroups.length > 0 ? 'Ubah' : 'Atur'}
              </button>
            </div>

            {scheduleGroups.length === 0 ? (
              <p className="text-xs text-neutral-500 leading-relaxed">
                Jadwal belum diatur. Buat jadwal kerja sendiri agar jam masuk &amp; pulang terisi
                otomatis.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {scheduleGroups.map((item) => {
                  const isToday = item.dayKeys.includes(todaySchedule.dayKey);
                  return (
                    <div
                      key={`${item.daysLabel}-${item.checkIn}`}
                      className="flex items-center justify-between gap-3"
                    >
                      <span
                        className={
                          isToday
                            ? 'text-[#0A0A0A] dark:text-white font-medium'
                            : 'text-neutral-500'
                        }
                      >
                        {item.daysLabel}
                      </span>
                      <span className="font-mono-num text-[#0A0A0A] dark:text-[#EDEDED]">
                        {item.checkIn} – {item.checkOut}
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
  );
};
