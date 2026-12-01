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
        <div className="h-12 w-60 rounded-md bg-[var(--bg-subtle)] animate-pulse" />
        <div className="h-52 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-main)] animate-pulse" />
        <div className="h-24 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-main)] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            Hari KP ke-{activeSession ? activeSession.dayNumber : logs.length + 1}
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {dateString}
            {profile?.instansi ? ` · ${profile.instansi}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-col items-baseline sm:items-end justify-between gap-x-3 gap-y-1 shrink-0">
          <p className="text-xl sm:text-2xl font-semibold font-mono-num text-[var(--text-primary)] leading-none">
            {timeString}
          </p>
          {todaySchedule.configured ? (
            todaySchedule.enabled ? (
              <p className="text-xs font-mono-num text-[var(--text-muted)]">
                Jadwal {todaySchedule.dayName}: {todaySchedule.checkIn}–{todaySchedule.checkOut}
              </p>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">{todaySchedule.dayName} · Libur</p>
            )
          ) : (
            <button
              type="button"
              onClick={onNavigateToSchedule}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] underline underline-offset-2 cursor-pointer"
            >
              Atur jadwal masuk KP
            </button>
          )}
        </div>
      </div>

      {/* Primary Attendance Workbench */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden">
        <AnimatePresence mode="wait">
          {activeSession ? (
            <motion.div
              key="active-session"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
            >
              <div className="px-5 py-4 bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>
                      Sesi Aktif · Hari ke-{activeSession.dayNumber} ·{' '}
                      {getWorkModeShort(activeSession.workMode)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)] font-mono-num">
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
                          className="font-sans text-[var(--text-primary)] underline underline-offset-2 cursor-pointer"
                        >
                          Sesuaikan ke {activeSessionSchedule.checkIn}
                        </button>
                      )}
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  <p className="text-xl font-semibold font-mono-num text-[var(--text-primary)]">
                    {formatDuration(activeElapsedMins)}
                  </p>
                  <p className="text-[11px] font-mono-num text-[var(--text-muted)] mt-0.5">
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
                      className="text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Logbook Aktivitas Hari Ini
                    </label>
                    <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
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
                    className="w-full px-3 py-2.5 text-sm rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] resize-none transition-colors"
                  />
                </div>

                <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 text-xs text-[var(--text-muted)]">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="checkout-time-input"
                        className="inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Jam pulang:</span>
                      </label>
                      <input
                        id="checkout-time-input"
                        type="time"
                        value={checkoutTime}
                        onChange={(e) => setCheckoutTime(e.target.value)}
                        className="h-9 min-w-0 flex-1 sm:flex-initial px-2.5 text-xs rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] font-mono-num focus:outline-none focus:border-[var(--progress-fill)]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeSessionSchedule.enabled && (
                        <button
                          type="button"
                          onClick={() => setCheckoutTime(activeSessionSchedule.checkOut)}
                          className={`px-2.5 h-7 rounded text-[11px] font-mono-num transition-colors cursor-pointer ${
                            checkoutTime === activeSessionSchedule.checkOut
                              ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] font-medium'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          Jadwal {activeSessionSchedule.checkOut}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCheckoutTime(getCurrentTimeHHMM())}
                        className="px-2.5 h-7 rounded text-[11px] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        Sekarang
                      </button>
                    </div>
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
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 h-9 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOutIcon className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Menyimpan...' : 'Selesai & Presensi Pulang'}</span>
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
                      <label className="text-xs font-medium text-[var(--text-secondary)]">
                        Mode Kerja
                      </label>
                    </div>
                    <div className="h-10 grid grid-cols-3 gap-1 p-1 rounded-md bg-[var(--bg-input)] border border-[var(--border-input)]">
                      {WORK_MODES.map((m) => {
                        const selected = workMode === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setWorkMode(m)}
                            className={`relative h-full text-xs font-medium rounded transition-colors cursor-pointer ${
                              selected
                                ? 'text-[var(--nav-active-text)]'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {selected && (
                              <motion.span
                                layoutId="workmode-pill"
                                transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                                className="absolute inset-0 rounded bg-[var(--nav-active-bg)] border border-[var(--nav-active-border)]"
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
                      <label className="text-xs font-medium text-[var(--text-secondary)]">
                        Status Kehadiran
                      </label>
                    </div>
                    <div className="h-10 grid grid-cols-2 gap-1 p-1 rounded-md bg-[var(--bg-input)] border border-[var(--border-input)]">
                      <button
                        type="button"
                        onClick={() => setQuickStatus('hadir')}
                        className={`relative h-full text-xs font-medium rounded transition-colors cursor-pointer ${
                          quickStatus === 'hadir'
                            ? 'text-[var(--nav-active-text)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {quickStatus === 'hadir' && (
                          <motion.span
                            layoutId="status-pill"
                            transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                            className="absolute inset-0 rounded bg-[var(--nav-active-bg)] border border-[var(--nav-active-border)]"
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
                            ? 'text-[var(--nav-active-text)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {quickStatus === 'terlambat' && (
                          <motion.span
                            layoutId="status-pill"
                            transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                            className="absolute inset-0 rounded bg-[var(--nav-active-bg)] border border-[var(--nav-active-border)]"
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
                        className="text-xs font-medium text-[var(--text-secondary)]"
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
                                ? 'text-[var(--text-primary)] font-medium'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            Jadwal ({todaySchedule.checkIn})
                          </button>
                        )}
                        {todaySchedule.enabled && (
                          <span className="text-[var(--border-input)]">·</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setQuickCheckInTime(getCurrentTimeHHMM())}
                          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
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
                      className="w-full h-10 px-3 text-sm rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] font-mono-num focus:outline-none focus:border-[var(--progress-fill)]"
                    />
                  </div>

                  {/* Lokasi GPS */}
                  <div>
                    <div className="h-5 flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-[var(--text-secondary)]">
                        Lokasi GPS (Opsional)
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={captureGPS}
                      disabled={locLoading}
                      className="w-full h-10 inline-flex items-center justify-center gap-2 px-3 text-xs font-medium rounded-md border border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--progress-fill)] transition-colors cursor-pointer"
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
              <div className="px-5 py-3.5 bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={onOpenManualAttendance}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors py-1 text-center sm:text-left cursor-pointer"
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
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 h-9 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Mencatat...' : 'Presensi Masuk'}</span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Pixel-Perfect 1px Hairline Metric Grid (2x2 HP, 4x1 Tablet & Desktop) */}
      <section className="border border-[var(--border-main)] rounded-lg overflow-hidden bg-[var(--border-main)] grid grid-cols-2 md:grid-cols-4 gap-px">
        <div className="bg-[var(--bg-surface)] p-3.5 sm:p-5 space-y-1 min-w-0">
          <p className="text-xs text-[var(--text-muted)] truncate">Kehadiran</p>
          <p className="text-base sm:text-xl font-semibold font-mono-num text-[var(--text-primary)]">
            {summary.attendedDays}
            <span className="text-xs sm:text-sm font-normal text-[var(--text-muted)]">/{summary.targetDays}</span>
          </p>
          <p className="text-[11px] text-[var(--text-muted)] truncate">Sisa {summary.remainingDays} hari</p>
        </div>

        <div className="bg-[var(--bg-surface)] p-3.5 sm:p-5 space-y-1 min-w-0">
          <p className="text-xs text-[var(--text-muted)] truncate">Total Jam</p>
          <p className="text-base sm:text-xl font-semibold font-mono-num text-[var(--text-primary)] truncate">
            {formatDuration(summary.totalMinutes)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] truncate">
            WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
          </p>
        </div>

        <div className="bg-[var(--bg-surface)] p-3.5 sm:p-5 space-y-1 min-w-0">
          <p className="text-xs text-[var(--text-muted)] truncate">Rata-Rata / Hari</p>
          <p className="text-base sm:text-xl font-semibold font-mono-num text-[var(--text-primary)] truncate">
            {summary.avgMinutesPerDay > 0 ? formatDuration(summary.avgMinutesPerDay) : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] truncate">
            Target {profile?.targetJamHarian || 8} jam/hari
          </p>
        </div>

        <div className="bg-[var(--bg-surface)] p-3.5 sm:p-5 space-y-1 min-w-0">
          <p className="text-xs text-[var(--text-muted)] truncate">Terlambat &amp; Izin</p>
          <p className="text-base sm:text-xl font-semibold font-mono-num text-[var(--text-primary)]">
            {summary.lateDays}
            <span className="text-xs font-sans font-normal text-[var(--text-muted)] ml-1">telat</span>
          </p>
          <p className="text-[11px] text-[var(--text-muted)] truncate">{summary.leaveDays} hari izin/sakit</p>
        </div>
      </section>

      {/* Two-Column Lower Workspace (Stacked HP, 2-Column Tablet & Desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Recent Logs */}
        <section className="md:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden">
          <div className="h-11 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold text-[var(--text-primary)]">
              Logbook Terbaru
            </h2>
            <button
              type="button"
              onClick={onNavigateToHistory}
              className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <span>Lihat semua</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {logs.length === 0 ? (
            <div className="p-6 text-xs text-[var(--text-muted)] leading-relaxed">
              Belum ada catatan presensi. Klik <strong className="text-[var(--text-primary)]">Presensi Masuk</strong> di atas untuk memulai.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {logs.slice(0, 6).map((log) => {
                const st = getStatusMeta(log.status);
                return (
                  <div
                    key={log.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${st.dotClass}`} />
                        <span className="font-mono-num font-medium text-[var(--text-primary)]">
                          {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                        </span>
                        <span className="text-[var(--text-muted)] font-mono-num">
                          #{log.dayNumber}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {getWorkModeShort(log.workMode)}
                        </span>
                        <span className={`text-[11px] ${st.textClass}`}>{st.label}</span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-1 pl-3.5">
                        {log.activityNote || 'Tanpa catatan aktivitas'}
                      </p>
                    </div>
                    <div className="text-xs font-mono-num text-[var(--text-secondary)] shrink-0 pl-3.5 sm:pl-0">
                      {log.checkInTime ? (
                        <span>
                          {log.checkInTime} – {log.checkOutTime || '...'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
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
        <section className="md:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden divide-y divide-[var(--border-subtle)]">
          <div>
            <div className="h-11 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[var(--text-primary)]">Info KP</h2>
              <button
                type="button"
                onClick={onNavigateToProfile}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {profile?.instansi ? 'Ubah' : 'Lengkapi'}
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs font-medium text-[var(--text-primary)] text-center pb-3 border-b border-[var(--border-subtle)]">
                {UNIVERSITY_NAME}
              </p>

              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--text-muted)] shrink-0">Instansi</dt>
                  <dd className="text-[var(--text-primary)] font-medium truncate text-right">
                    {profile?.instansi || 'Belum diisi'}
                  </dd>
                </div>
                {profile?.divisi && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)] shrink-0">Divisi</dt>
                    <dd className="text-[var(--text-primary)] truncate text-right">
                      {profile.divisi}
                    </dd>
                  </div>
                )}
                {profile?.pembimbing && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)] shrink-0">Pembimbing</dt>
                    <dd className="text-[var(--text-primary)] truncate text-right">
                      {profile.pembimbing}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>Progres target</span>
                  <span className="font-mono-num text-[var(--text-primary)]">
                    {summary.attendedDays}/{summary.targetDays} ({summary.progressPct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: summary.progressPct / 100 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformOrigin: 'left' }}
                    className="h-full w-full bg-[var(--progress-fill)]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                Jadwal Masuk KP
              </h2>
              <button
                type="button"
                onClick={onNavigateToSchedule}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {scheduleGroups.length > 0 ? 'Ubah' : 'Atur'}
              </button>
            </div>

            {scheduleGroups.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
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
          </div>
        </section>
      </div>
    </div>
  );
};
