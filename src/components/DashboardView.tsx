import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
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
  getWorkModeLabel,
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
} from '../types';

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
  }, [activeSession?.id, activeSession?.date, todaySchedule.enabled, todaySchedule.checkIn, workSchedule]);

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
        setLocError('Akses lokasi ditolak atau gagal memperoleh sinyal GPS.');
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
        <div className="h-48 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 animate-pulse"
            />
          ))}
        </div>
        <div className="h-44 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Hero Workspace: Live Clock + Check-In / Active Session */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-5 sm:p-6 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeSession ? (
            <motion.div
              key="active-session"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-emerald-700 dark:text-[#4ADE80]">
                    Sedang Bertugas · Hari ke-{activeSession.dayNumber} ·{' '}
                    {getWorkModeShort(activeSession.workMode)}
                  </p>
                  <h1 className="text-xl sm:text-2xl font-semibold font-display text-slate-900 dark:text-white">
                    {profile?.instansi ? `KP di ${profile.instansi}` : 'Sesi KP Berjalan'}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                    <span>
                      Masuk pukul {activeSession.checkInTime || '--:--'} ·{' '}
                      {formatDateID(activeSession.date)}
                      {activeSession.locationLabel ? ` · ${activeSession.locationLabel}` : ''}
                    </span>
                    {activeSessionSchedule.enabled &&
                      activeSession.checkInTime !== activeSessionSchedule.checkIn && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() =>
                            onUpdateSessionCheckIn(activeSession, activeSessionSchedule.checkIn)
                          }
                          className="font-sans text-blue-600 dark:text-[#60A5FA] hover:text-blue-700 dark:hover:text-[#93C5FD] underline-offset-2 hover:underline cursor-pointer"
                        >
                          Sesuaikan ke {activeSessionSchedule.checkIn}
                        </button>
                      )}
                  </div>
                </div>
                <div className="sm:text-right shrink-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeSessionSchedule.enabled
                      ? `Jadwal ${activeSessionSchedule.dayName}: ${activeSessionSchedule.checkIn} – ${activeSessionSchedule.checkOut}`
                      : `Hari ${activeSessionSchedule.dayName}`}
                  </p>
                  <p className="text-2xl sm:text-3xl font-semibold font-mono-num text-slate-900 dark:text-white mt-0.5 whitespace-nowrap">
                    {formatDuration(activeElapsedMins)}
                  </p>
                  <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
                    Sekarang {timeString}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="checkout-logbook"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Logbook Aktivitas KP Hari Ini
                  </label>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    {checkoutNote.length}/{FIELD_LIMITS.NOTE_MAX}
                  </span>
                </div>
                <textarea
                  id="checkout-logbook"
                  rows={3}
                  maxLength={FIELD_LIMITS.NOTE_MAX}
                  value={checkoutNote}
                  onChange={(e) => setCheckoutNote(e.target.value)}
                  placeholder="Tuliskan pekerjaan, fitur, atau progres KP yang diselesaikan hari ini sebelum absen pulang..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#090D16] focus:border-blue-600 dark:focus:border-[#3B82F6] resize-none transition-colors"
                />
              </div>

              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                  <label htmlFor="checkout-time-input" className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span>Jam pulang:</span>
                  </label>
                  <input
                    id="checkout-time-input"
                    type="time"
                    value={checkoutTime}
                    onChange={(e) => setCheckoutTime(e.target.value)}
                    className="h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                  {activeSessionSchedule.enabled && (
                    <>
                      <button
                        type="button"
                        onClick={() => setCheckoutTime(activeSessionSchedule.checkOut)}
                        className={`text-xs font-medium cursor-pointer transition-colors ${
                          checkoutTime === activeSessionSchedule.checkOut
                            ? 'text-blue-600 dark:text-[#60A5FA]'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        Jadwal ({activeSessionSchedule.checkOut})
                      </button>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        ·
                      </span>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setCheckoutTime(getCurrentTimeHHMM())}
                    className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Sekarang
                  </button>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  disabled={submitting}
                  onClick={() =>
                    onCheckOut({
                      log: activeSession,
                      checkOutTime: checkoutTime || getCurrentTimeHHMM(),
                      activityNote: clampString(checkoutNote, FIELD_LIMITS.NOTE_MAX),
                      locationLabel: activeSession.locationLabel || locationLabel,
                    })
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-[#22C55E] dark:hover:bg-[#16A34A] disabled:opacity-60 text-white dark:text-[#052E16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOutIcon className="w-4 h-4" />
                  <span>{submitting ? 'Menyimpan...' : 'Selesai & Absen Pulang'}</span>
                </motion.button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="checkin-form"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              <div className="lg:col-span-5 lg:pr-6 lg:border-r lg:border-slate-200 dark:lg:border-slate-800/80 space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">{dateString}</p>
                <p className="text-3xl sm:text-4xl font-semibold font-mono-num tracking-tight text-slate-900 dark:text-white">
                  {timeString}
                </p>
                <div className="pt-1.5 space-y-1">
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Hari KP ke-
                    <span className="font-mono-num font-medium text-slate-900 dark:text-white">
                      {logs.length + 1}
                    </span>
                    {profile?.instansi ? ` · ${profile.instansi}` : ''}
                  </p>
                  {todaySchedule.configured ? (
                    todaySchedule.enabled ? (
                      <p className="text-xs text-blue-600 dark:text-[#60A5FA] font-mono-num">
                        Jadwal {todaySchedule.dayName}: {todaySchedule.checkIn} –{' '}
                        {todaySchedule.checkOut}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Hari {todaySchedule.dayName}: Libur (di luar jadwal KP)
                      </p>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={onNavigateToSchedule}
                      className="text-xs text-blue-600 dark:text-[#60A5FA] hover:underline cursor-pointer text-left"
                    >
                      Jadwal masuk KP belum diatur · Atur jadwal Anda
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Mode Kerja
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800">
                      {WORK_MODES.map((m) => {
                        const selected = workMode === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setWorkMode(m)}
                            className={`relative py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                              selected
                                ? 'text-blue-700 dark:text-[#60A5FA]'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {selected && (
                              <motion.span
                                layoutId="workmode-pill"
                                transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                                className="absolute inset-0 rounded-md bg-white dark:bg-[#3B82F6]/15 shadow-xs dark:shadow-none border border-slate-200/80 dark:border-transparent"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{getWorkModeShort(m)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Status Masuk
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setQuickStatus('hadir')}
                        className={`relative py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          quickStatus === 'hadir'
                            ? 'text-emerald-700 dark:text-[#4ADE80]'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {quickStatus === 'hadir' && (
                          <motion.span
                            layoutId="status-pill"
                            transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                            className="absolute inset-0 rounded-md bg-white dark:bg-[#22C55E]/15 shadow-xs dark:shadow-none border border-emerald-200/80 dark:border-transparent"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10">Hadir</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickStatus('terlambat')}
                        className={`relative py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          quickStatus === 'terlambat'
                            ? 'text-amber-700 dark:text-[#FBBF24]'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {quickStatus === 'terlambat' && (
                          <motion.span
                            layoutId="status-pill"
                            transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                            className="absolute inset-0 rounded-md bg-white dark:bg-[#F59E0B]/15 shadow-xs dark:shadow-none border border-amber-200/80 dark:border-transparent"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10">Terlambat</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5 min-h-[18px]">
                      <label
                        htmlFor="quick-checkin-time"
                        className="text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Jam Masuk
                      </label>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        {todaySchedule.enabled && (
                          <>
                            <button
                              type="button"
                              onClick={() => setQuickCheckInTime(todaySchedule.checkIn)}
                              className={`font-medium cursor-pointer transition-colors ${
                                quickCheckInTime === todaySchedule.checkIn
                                  ? 'text-blue-600 dark:text-[#60A5FA]'
                                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {todaySchedule.checkIn}
                            </button>
                            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setQuickCheckInTime(getCurrentTimeHHMM())}
                          className="font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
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
                      className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 min-h-[18px]">
                      Lokasi GPS (Opsional)
                    </label>
                    <button
                      type="button"
                      onClick={captureGPS}
                      disabled={locLoading}
                      className="w-full h-10 inline-flex items-center justify-center gap-2 px-3 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:border-slate-600 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-[#60A5FA] shrink-0" />
                      <span className="truncate">
                        {locLoading
                          ? 'Mengambil GPS...'
                          : locationLabel
                            ? locationLabel
                            : 'Sematkan Lokasi GPS'}
                      </span>
                    </button>
                  </div>
                </div>

                {locError && (
                  <p className="text-xs text-red-600 dark:text-[#FCA5A5]">{locError}</p>
                )}

                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                  <button
                    type="button"
                    onClick={onOpenManualAttendance}
                    className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors py-1.5 sm:py-0 text-center sm:text-left cursor-pointer"
                  >
                    Catat Izin / Entri Manual
                  </button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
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
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{submitting ? 'Mencatat...' : 'Absen Masuk Sekarang'}</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 4 KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Total Hari Hadir',
            value: `${summary.attendedDays}/${summary.targetDays}`,
            sub: `Sisa target ${summary.remainingDays} hari`,
          },
          {
            label: 'Total Jam KP',
            value: formatDuration(summary.totalMinutes),
            sub: `WFO ${summary.wfoDays} · WFH ${summary.wfhDays} · Lap ${summary.fieldDays}`,
          },
          {
            label: 'Rata-Rata Jam / Hari',
            value: summary.avgMinutesPerDay > 0 ? formatDuration(summary.avgMinutesPerDay) : '—',
            sub: `Target ${profile?.targetJamHarian || 8} jam/hari`,
          },
          {
            label: 'Progres KP',
            value: `${summary.progressPct}%`,
            sub: `${summary.leaveDays} hari izin/sakit`,
          },
        ].map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-5 flex flex-col justify-between min-h-[104px]"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{kpi.label}</p>
            <p className="text-lg sm:text-xl font-semibold font-mono-num text-slate-900 dark:text-white mt-2 leading-snug truncate">
              {kpi.value}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate">
              {kpi.sub}
            </p>
          </motion.div>
        ))}
      </section>

      {/* Target Progress & Internship Identity Card */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <Briefcase className="w-4 h-4 text-blue-600 dark:text-[#60A5FA] shrink-0 mt-1" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
                {profile?.instansi
                  ? `${profile.instansi}${profile.divisi ? ` · ${profile.divisi}` : ''}`
                  : 'Informasi Tempat KP Belum Diisi'}
              </h2>
              <p className="text-xs font-medium text-blue-600 dark:text-[#60A5FA] mt-0.5">
                {UNIVERSITY_NAME}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {profile?.pembimbing
                  ? `Pembimbing: ${profile.pembimbing} · Target ${summary.targetDays} hari kerja`
                  : `Target ${summary.targetDays} hari kerja (${profile?.targetJamHarian || 8} jam/hari)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateToProfile}
            className="text-xs font-medium text-blue-600 dark:text-[#60A5FA] hover:text-blue-700 dark:hover:text-[#93C5FD] transition-colors self-start sm:self-center shrink-0 cursor-pointer"
          >
            {profile?.instansi ? 'Ubah Info KP' : 'Lengkapi Info KP'}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Capaian hari KP</span>
            <span className="font-mono-num text-slate-700 dark:text-slate-200">
              {summary.attendedDays} dari {summary.targetDays} hari ({summary.progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: summary.progressPct / 100 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left' }}
              className="h-full w-full rounded-full bg-[#2563EB] dark:bg-[#3B82F6]"
            />
          </div>
        </div>

        {/* Personal Weekly Work Schedule Strip */}
        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80">
          {scheduleGroups.length === 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-1">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <CalendarClock className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                <span>
                  Jadwal masuk KP belum diatur — buat jadwal kerja Anda sendiri agar jam otomatis
                  terisi.
                </span>
              </div>
              <button
                type="button"
                onClick={onNavigateToSchedule}
                className="text-xs font-medium text-blue-600 dark:text-[#60A5FA] hover:underline shrink-0 self-start sm:self-center cursor-pointer"
              >
                Atur Jadwal KP
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Jadwal Kerja KP Anda
                </span>
                <button
                  type="button"
                  onClick={onNavigateToSchedule}
                  className="text-[11px] font-medium text-blue-600 dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Ubah Jadwal
                </button>
              </div>
              <div
                className={`grid grid-cols-1 ${
                  scheduleGroups.length > 1 ? 'sm:grid-cols-2' : ''
                } gap-x-6 gap-y-2`}
              >
                {scheduleGroups.map((item) => {
                  const isTodayGroup = item.dayKeys.includes(todaySchedule.dayKey);
                  return (
                    <div
                      key={`${item.daysLabel}-${item.checkIn}`}
                      className="py-1.5 flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/60 last:border-b-0 sm:border-b-0"
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-medium ${
                            isTodayGroup
                              ? 'text-blue-600 dark:text-[#60A5FA]'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {item.daysLabel}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isTodayGroup ? `Jadwal hari ini (${todaySchedule.dayName})` : 'Jam kerja KP'}
                        </p>
                      </div>
                      <p className="text-xs font-semibold font-mono-num text-slate-800 dark:text-slate-100 whitespace-nowrap">
                        {item.checkIn} – {item.checkOut}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold font-display text-slate-900 dark:text-white">
            Logbook KP Terbaru
          </h2>
          <button
            type="button"
            onClick={onNavigateToHistory}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-[#60A5FA] hover:text-blue-700 dark:hover:text-[#93C5FD] transition-colors cursor-pointer"
          >
            <span>Lihat Semua Riwayat</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {logs.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
            Belum ada catatan absensi KP. Klik Absen Masuk Sekarang di panel atas untuk memulai
            hari pertama Anda.
          </div>
        ) : (
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl overflow-hidden divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {logs.slice(0, 6).map((log) => {
              const st = getStatusMeta(log.status);
              return (
                <div
                  key={log.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-num text-slate-800 dark:text-slate-200">
                        {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">Hari ke-{log.dayNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getWorkModeLabel(log.workMode)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${st.textClass}`}>{st.label}</span>
                    </div>
                    {log.activityNote ? (
                      <p className="text-sm text-slate-700 dark:text-slate-200 line-clamp-1">
                        {log.activityNote}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        Belum ada catatan aktivitas.
                      </p>
                    )}
                  </div>
                  <div className="text-xs font-mono-num text-slate-700 dark:text-slate-300 shrink-0 sm:text-right">
                    {log.checkInTime ? (
                      <>
                        <span>
                          {log.checkInTime} – {log.checkOutTime || 'Aktif'}
                        </span>
                        {log.durationMinutes > 0 && (
                          <span className="text-slate-500 dark:text-slate-400 ml-2">
                            ({formatDuration(log.durationMinutes)})
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-slate-500 inline-flex items-center gap-1">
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
    </div>
  );
};
