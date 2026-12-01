import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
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

function getGreeting(hour: number): string {
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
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

  const firstName = (profile?.displayName || 'Peserta KP').trim().split(/\s+/)[0];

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
        <div className="h-14 w-2/3 rounded-xl bg-[#ECEAE2] dark:bg-[#1A1A18] animate-pulse" />
        <div className="h-52 rounded-2xl bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] animate-pulse" />
        <div className="h-24 rounded-2xl bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Editorial Greeting & Live Clock Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div className="space-y-1">
          <p className="text-[11px] font-mono-num uppercase tracking-[0.12em] text-[#8A847C] dark:text-[#78746C]">
            {dateString} · Hari KP ke-{activeSession ? activeSession.dayNumber : logs.length + 1}
          </p>
          <h1 className="text-2xl sm:text-[30px] font-semibold tracking-[-0.025em] text-[#171614] dark:text-[#F2F1EC] leading-tight">
            {getGreeting(now.getHours())},{' '}
            <span className="font-editorial italic font-normal text-[1.12em]">{firstName}</span>.
          </h1>
        </div>

        <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-2 shrink-0">
          <p className="text-2xl sm:text-[28px] font-semibold font-mono-num tracking-tight text-[#171614] dark:text-[#F2F1EC]">
            {timeString}
          </p>
          {todaySchedule.configured ? (
            todaySchedule.enabled ? (
              <p className="text-xs font-mono-num text-[#0F766E] dark:text-[#2DD4BF]">
                Jadwal {todaySchedule.dayName}: {todaySchedule.checkIn}–{todaySchedule.checkOut}
              </p>
            ) : (
              <p className="text-xs text-[#8A847C] dark:text-[#78746C]">
                {todaySchedule.dayName} · Hari libur
              </p>
            )
          ) : (
            <button
              type="button"
              onClick={onNavigateToSchedule}
              className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
            >
              Atur jadwal masuk KP →
            </button>
          )}
        </div>
      </header>

      {/* Primary Attendance Workbench */}
      <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl shadow-[0_1px_2px_rgba(23,22,20,0.04)] dark:shadow-none overflow-hidden">
        <AnimatePresence mode="wait">
          {activeSession ? (
            <motion.div
              key="active-session"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Status Strip */}
              <div className="px-5 sm:px-6 py-4 bg-[#FAF9F6] dark:bg-[#121210] border-b border-[#EFECE4] dark:border-[#22211E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
                    <span className="w-2 h-2 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] animate-pulse" />
                    <span>
                      Sedang Bertugas · Hari ke-{activeSession.dayNumber} ·{' '}
                      {getWorkModeShort(activeSession.workMode)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#57534E] dark:text-[#A19E95] font-mono-num">
                    <span>
                      Masuk {activeSession.checkInTime || '--:--'} ·{' '}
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
                          className="font-sans text-[#0F766E] dark:text-[#2DD4BF] font-medium hover:underline cursor-pointer"
                        >
                          Sesuaikan ke {activeSessionSchedule.checkIn}
                        </button>
                      )}
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  <p className="text-[11px] uppercase tracking-wider text-[#8A847C] dark:text-[#78746C]">
                    Estimasi Durasi
                  </p>
                  <p className="text-xl sm:text-2xl font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC]">
                    {formatDuration(activeElapsedMins)}
                  </p>
                </div>
              </div>

              {/* Logbook & Check-Out Controls */}
              <div className="p-5 sm:p-6 space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="checkout-logbook"
                      className="text-xs font-medium text-[#171614] dark:text-[#F2F1EC]"
                    >
                      Logbook Aktivitas Hari Ini
                    </label>
                    <span className="text-[11px] font-mono-num text-[#8A847C]">
                      {checkoutNote.length}/{FIELD_LIMITS.NOTE_MAX}
                    </span>
                  </div>
                  <textarea
                    id="checkout-logbook"
                    rows={3}
                    maxLength={FIELD_LIMITS.NOTE_MAX}
                    value={checkoutNote}
                    onChange={(e) => setCheckoutNote(e.target.value)}
                    placeholder="Catat tugas, fitur, atau progres KP yang Anda selesaikan hari ini sebelum absen pulang..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] placeholder:text-[#9C968E] dark:placeholder:text-[#5E5B55] focus:outline-none focus:bg-white dark:focus:bg-[#141412] focus:border-[#171614] dark:focus:border-[#A19E95] resize-none transition-colors"
                  />
                </div>

                <div className="pt-4 border-t border-[#EFECE4] dark:border-[#22211E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#57534E] dark:text-[#A19E95]">
                    <label
                      htmlFor="checkout-time-input"
                      className="inline-flex items-center gap-1.5 font-medium"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#8A847C]" />
                      <span>Jam Pulang</span>
                    </label>
                    <input
                      id="checkout-time-input"
                      type="time"
                      value={checkoutTime}
                      onChange={(e) => setCheckoutTime(e.target.value)}
                      className="h-9 px-2.5 text-xs rounded-lg bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
                    />
                    {activeSessionSchedule.enabled && (
                      <>
                        <button
                          type="button"
                          onClick={() => setCheckoutTime(activeSessionSchedule.checkOut)}
                          className={`text-xs font-medium cursor-pointer transition-colors ${
                            checkoutTime === activeSessionSchedule.checkOut
                              ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                              : 'text-[#8A847C] hover:text-[#171614] dark:hover:text-[#F2F1EC]'
                          }`}
                        >
                          Jadwal ({activeSessionSchedule.checkOut})
                        </button>
                        <span className="text-[#D6D3CB] dark:text-[#33322E]" aria-hidden="true">
                          ·
                        </span>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setCheckoutTime(getCurrentTimeHHMM())}
                      className="text-xs font-medium text-[#8A847C] hover:text-[#171614] dark:hover:text-[#F2F1EC] transition-colors cursor-pointer"
                    >
                      Sekarang
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      onCheckOut({
                        log: activeSession,
                        checkOutTime: checkoutTime || getCurrentTimeHHMM(),
                        activityNote: clampString(checkoutNote, FIELD_LIMITS.NOTE_MAX),
                        locationLabel: activeSession.locationLabel || locationLabel,
                      })
                    }
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 h-10 text-xs sm:text-sm font-medium rounded-xl bg-[#0F766E] hover:bg-[#0D625B] dark:bg-[#2DD4BF] dark:hover:bg-[#14B8A6] disabled:opacity-60 text-white dark:text-[#082F2C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOutIcon className="w-4 h-4" />
                    <span>{submitting ? 'Menyimpan...' : 'Selesai & Absen Pulang'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="checkin-form"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EFECE4] dark:border-[#22211E]">
                <div>
                  <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
                    Mulai Absensi Hari Ini
                  </h2>
                  <p className="text-xs text-[#8A847C] dark:text-[#78746C] mt-0.5">
                    Pilih mode kerja, status kehadiran, dan jam masuk untuk membuka sesi KP hari
                    ini.
                  </p>
                </div>
                {profile?.instansi && (
                  <span className="text-xs font-medium text-[#57534E] dark:text-[#A19E95] px-2.5 py-1 rounded-lg bg-[#F6F5F0] dark:bg-[#1E1E1B] border border-[#E6E3DA] dark:border-[#2A2926] self-start sm:self-center truncate max-w-[240px]">
                    {profile.instansi}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Mode Kerja */}
                <div className="md:col-span-4">
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Mode Kerja
                  </label>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F4F3EE] dark:bg-[#111110] border border-[#E6E3DA] dark:border-[#262522]">
                    {WORK_MODES.map((m) => {
                      const selected = workMode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setWorkMode(m)}
                          className={`relative py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                            selected
                              ? 'text-[#171614] dark:text-[#F2F1EC]'
                              : 'text-[#8A847C] hover:text-[#171614] dark:hover:text-[#F2F1EC]'
                          }`}
                        >
                          {selected && (
                            <motion.span
                              layoutId="workmode-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                              className="absolute inset-0 rounded-lg bg-white dark:bg-[#22211E] shadow-[0_1px_2px_rgba(23,22,20,0.06)]"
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
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Status
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F4F3EE] dark:bg-[#111110] border border-[#E6E3DA] dark:border-[#262522]">
                    <button
                      type="button"
                      onClick={() => setQuickStatus('hadir')}
                      className={`relative py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        quickStatus === 'hadir'
                          ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                          : 'text-[#8A847C] hover:text-[#171614] dark:hover:text-[#F2F1EC]'
                      }`}
                    >
                      {quickStatus === 'hadir' && (
                        <motion.span
                          layoutId="status-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute inset-0 rounded-lg bg-white dark:bg-[#22211E] shadow-[0_1px_2px_rgba(23,22,20,0.06)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">Hadir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickStatus('terlambat')}
                      className={`relative py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        quickStatus === 'terlambat'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-[#8A847C] hover:text-[#171614] dark:hover:text-[#F2F1EC]'
                      }`}
                    >
                      {quickStatus === 'terlambat' && (
                        <motion.span
                          layoutId="status-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute inset-0 rounded-lg bg-white dark:bg-[#22211E] shadow-[0_1px_2px_rgba(23,22,20,0.06)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">Terlambat</span>
                    </button>
                  </div>
                </div>

                {/* Jam Masuk */}
                <div className="md:col-span-2">
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <label
                      htmlFor="quick-checkin-time"
                      className="text-xs font-medium text-[#57534E] dark:text-[#A19E95]"
                    >
                      Jam Masuk
                    </label>
                    <div className="flex items-center gap-1 text-[11px]">
                      {todaySchedule.enabled && (
                        <>
                          <button
                            type="button"
                            onClick={() => setQuickCheckInTime(todaySchedule.checkIn)}
                            className={`font-mono-num cursor-pointer ${
                              quickCheckInTime === todaySchedule.checkIn
                                ? 'text-[#0F766E] dark:text-[#2DD4BF] font-medium'
                                : 'text-[#8A847C] hover:text-[#171614] dark:hover:text-white'
                            }`}
                          >
                            {todaySchedule.checkIn}
                          </button>
                          <span className="text-[#D6D3CB] dark:text-[#33322E]">·</span>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setQuickCheckInTime(getCurrentTimeHHMM())}
                        className="text-[#8A847C] hover:text-[#171614] dark:hover:text-white cursor-pointer"
                      >
                        Kini
                      </button>
                    </div>
                  </div>
                  <input
                    id="quick-checkin-time"
                    type="time"
                    value={quickCheckInTime}
                    onChange={(e) => setQuickCheckInTime(e.target.value)}
                    className="w-full h-[42px] px-3 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
                  />
                </div>

                {/* Lokasi GPS */}
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Lokasi GPS (Opsional)
                  </label>
                  <button
                    type="button"
                    onClick={captureGPS}
                    disabled={locLoading}
                    className="w-full h-[42px] inline-flex items-center justify-center gap-2 px-3 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-[#FAF9F6] dark:bg-[#111110] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] hover:border-[#CFCBC0] dark:hover:border-[#3A3833] transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
                    <span className="truncate font-mono-num">
                      {locLoading
                        ? 'Mengambil GPS...'
                        : locationLabel
                          ? locationLabel
                          : 'Sematkan GPS'}
                    </span>
                  </button>
                </div>
              </div>

              {locError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{locError}</p>
              )}

              <div className="pt-4 border-t border-[#EFECE4] dark:border-[#22211E] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onOpenManualAttendance}
                  className="text-xs font-medium text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] transition-colors py-1 sm:py-0 text-center sm:text-left cursor-pointer"
                >
                  Catat Izin, Sakit, atau Entri Manual →
                </button>

                <button
                  type="button"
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
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 h-10 text-xs sm:text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white disabled:opacity-60 text-[#FAF9F6] dark:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{submitting ? 'Mencatat...' : 'Absen Masuk Sekarang'}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Unified Hairline-Divided Metric Bar (Replaces 4 generic floating boxes) */}
      <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#EFECE4] dark:divide-[#22211E]">
          <div className="p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#8A847C] dark:text-[#78746C]">
              <span>Hari Hadir</span>
              <span className="font-mono-num text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                {summary.progressPct}%
              </span>
            </div>
            <p className="text-xl font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC]">
              {summary.attendedDays}
              <span className="text-sm font-normal text-[#8A847C]">/{summary.targetDays}</span>
            </p>
            <div className="h-1 w-full rounded-full bg-[#EFECE4] dark:bg-[#262522] overflow-hidden">
              <div
                style={{ width: `${summary.progressPct}%` }}
                className="h-full rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] transition-all duration-300"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-1.5">
            <p className="text-xs text-[#8A847C] dark:text-[#78746C]">Total Jam KP</p>
            <p className="text-xl font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC] truncate">
              {formatDuration(summary.totalMinutes)}
            </p>
            <p className="text-[11px] font-mono-num text-[#8A847C] dark:text-[#78746C] truncate">
              WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
            </p>
          </div>

          <div className="p-4 sm:p-5 space-y-1.5">
            <p className="text-xs text-[#8A847C] dark:text-[#78746C]">Rata-rata / Hari</p>
            <p className="text-xl font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC] truncate">
              {summary.avgMinutesPerDay > 0 ? formatDuration(summary.avgMinutesPerDay) : '—'}
            </p>
            <p className="text-[11px] text-[#8A847C] dark:text-[#78746C]">
              Target {profile?.targetJamHarian || 8} jam/hari
            </p>
          </div>

          <div className="p-4 sm:p-5 space-y-1.5">
            <p className="text-xs text-[#8A847C] dark:text-[#78746C]">Sisa Target</p>
            <p className="text-xl font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC]">
              {summary.remainingDays}{' '}
              <span className="text-sm font-normal text-[#8A847C]">hari</span>
            </p>
            <p className="text-[11px] text-[#8A847C] dark:text-[#78746C]">
              {summary.lateDays} terlambat · {summary.leaveDays} izin/sakit
            </p>
          </div>
        </div>
      </section>

      {/* Two-Column Lower Workspace: Recent Ledger (7) + Internship Identity & Schedule (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Logbook Ledger */}
        <section className="lg:col-span-7 bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
          <div className="px-5 py-4 border-b border-[#EFECE4] dark:border-[#22211E] flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
              Logbook Terbaru
            </h2>
            <button
              type="button"
              onClick={onNavigateToHistory}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] transition-colors cursor-pointer"
            >
              <span>Semua riwayat</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {logs.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <p className="text-sm font-medium text-[#171614] dark:text-[#F2F1EC]">
                Belum ada catatan absensi
              </p>
              <p className="text-xs text-[#8A847C] dark:text-[#78746C] max-w-xs mx-auto">
                Klik &ldquo;Absen Masuk Sekarang&rdquo; di panel atas untuk mencatat hari pertama
                Kerja Praktik Anda.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE4] dark:divide-[#22211E]">
              {logs.slice(0, 6).map((log) => {
                const st = getStatusMeta(log.status);
                return (
                  <div
                    key={log.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 hover:bg-[#FAF9F6] dark:hover:bg-[#1B1B18] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${st.dotClass}`} />
                        <span className="font-mono-num font-medium text-[#171614] dark:text-[#F2F1EC]">
                          {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#8A847C]">
                          #{log.dayNumber}
                        </span>
                        <span className="text-[11px] text-[#8A847C]">
                          · {getWorkModeShort(log.workMode)}
                        </span>
                        <span className={`text-[11px] font-medium ${st.textClass}`}>
                          · {st.label}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E] dark:text-[#A19E95] line-clamp-1 pl-3.5">
                        {log.activityNote || 'Belum ada catatan aktivitas.'}
                      </p>
                    </div>

                    <div className="text-xs font-mono-num text-[#57534E] dark:text-[#A19E95] shrink-0 sm:text-right pl-3.5 sm:pl-0">
                      {log.checkInTime ? (
                        <div>
                          <span className="text-[#171614] dark:text-[#F2F1EC]">
                            {log.checkInTime}–{log.checkOutTime || 'Aktif'}
                          </span>
                          {log.durationMinutes > 0 && (
                            <span className="block text-[11px] text-[#8A847C]">
                              {formatDuration(log.durationMinutes)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#8A847C]">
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

        {/* Right Column: Internship Identity + Personal Schedule */}
        <section className="lg:col-span-5 bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none divide-y divide-[#EFECE4] dark:divide-[#22211E]">
          {/* Instansi */}
          <div className="p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Briefcase className="w-4 h-4 text-[#8A847C] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs text-[#8A847C] dark:text-[#78746C]">Tempat KP</p>
                  <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC] mt-0.5 leading-snug">
                    {profile?.instansi || 'Belum diisi'}
                  </h2>
                  {profile?.divisi && (
                    <p className="text-xs text-[#57534E] dark:text-[#A19E95] mt-0.5">
                      {profile.divisi}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onNavigateToProfile}
                className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline shrink-0 cursor-pointer"
              >
                {profile?.instansi ? 'Ubah' : 'Lengkapi'}
              </button>
            </div>

            <dl className="pt-2 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#8A847C]">Kampus</dt>
                <dd className="text-[#171614] dark:text-[#F2F1EC] font-medium text-right truncate">
                  {UNIVERSITY_NAME}
                </dd>
              </div>
              {profile?.pembimbing && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#8A847C]">Pembimbing</dt>
                  <dd className="text-[#171614] dark:text-[#F2F1EC] font-medium text-right truncate">
                    {profile.pembimbing}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Personal Schedule */}
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#8A847C]" />
                <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#8A847C] dark:text-[#78746C]">
                  Jadwal Kerja Anda
                </h3>
              </div>
              <button
                type="button"
                onClick={onNavigateToSchedule}
                className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
              >
                {scheduleGroups.length > 0 ? 'Ubah' : 'Atur'}
              </button>
            </div>

            {scheduleGroups.length === 0 ? (
              <p className="text-xs text-[#8A847C] dark:text-[#78746C] leading-relaxed">
                Jadwal masuk KP belum dibuat. Atur jam masuk &amp; pulang sesuai tempat KP Anda
                sendiri agar pengisian absen lebih cepat.
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE4] dark:divide-[#22211E] text-xs">
                {scheduleGroups.map((item) => {
                  const isTodayGroup = item.dayKeys.includes(todaySchedule.dayKey);
                  return (
                    <div
                      key={`${item.daysLabel}-${item.checkIn}`}
                      className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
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
          </div>
        </section>
      </div>
    </div>
  );
};
