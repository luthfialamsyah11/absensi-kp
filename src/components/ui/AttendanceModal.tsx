import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, X } from 'lucide-react';
import { DateTimeInput } from '@/components/ui/DateTimeInput';
import {
  ATTENDANCE_STATUSES,
  calculateDurationMinutes,
  clampInt,
  clampString,
  FIELD_LIMITS,
  getCurrentTimeHHMM,
  getStatusMeta,
  getTodayDateISO,
  getWorkModeShort,
  getWorkScheduleForDate,
  WORK_MODES,
  type AttendanceLog,
  type AttendanceStatus,
  type WorkMode,
  type WorkSchedule,
} from '@/types';

export interface AttendanceFormValues {
  date: string;
  dayNumber: number;
  workMode: WorkMode;
  status: AttendanceStatus;
  checkInTime: string;
  checkOutTime: string;
  durationMinutes: number;
  activityNote: string;
  locationLabel: string;
}

interface AttendanceModalProps {
  isOpen: boolean;
  logs: AttendanceLog[];
  editingLog: AttendanceLog | null;
  workSchedule: WorkSchedule | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: AttendanceFormValues) => Promise<void>;
}

const INPUT_CLASS =
  'block w-full min-w-0 max-w-full h-10 sm:h-9 px-3 text-sm rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] transition-colors';

export const AttendanceModal: React.FC<AttendanceModalProps> = ({
  isOpen,
  logs,
  editingLog,
  workSchedule,
  saving,
  onClose,
  onSubmit,
}) => {
  const [date, setDate] = useState(getTodayDateISO());
  const [dayNumber, setDayNumber] = useState(1);
  const [workMode, setWorkMode] = useState<WorkMode>('wfo');
  const [status, setStatus] = useState<AttendanceStatus>('hadir');
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [activityNote, setActivityNote] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [locLoading, setLocLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingLog) {
      setDate(editingLog.date);
      setDayNumber(editingLog.dayNumber);
      setWorkMode(editingLog.workMode);
      setStatus(editingLog.status);
      setCheckInTime(editingLog.checkInTime || '');
      setCheckOutTime(editingLog.checkOutTime || '');
      setActivityNote(editingLog.activityNote || '');
      setLocationLabel(editingLog.locationLabel || '');
    } else {
      const todayISO = getTodayDateISO();
      const todaySched = getWorkScheduleForDate(todayISO, workSchedule);
      const nextDay = clampInt(logs.length + 1, 1, FIELD_LIMITS.DAY_NUMBER_MAX);
      setDate(todayISO);
      setDayNumber(nextDay);
      setWorkMode('wfo');
      setStatus('hadir');
      setCheckInTime(todaySched.enabled ? todaySched.checkIn : getCurrentTimeHHMM());
      setCheckOutTime('');
      setActivityNote('');
      setLocationLabel('');
    }
  }, [isOpen, editingLog, logs.length, workSchedule]);

  // Lock background page scroll while modal is open (prevents iOS shift/rubber-band)
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const isAbsentStatus = status === 'izin' || status === 'sakit';
  const scheduleForSelectedDate = getWorkScheduleForDate(date, workSchedule);

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      setFormError('Browser ini tidak mendukung Geolocation.');
      return;
    }
    setLocLoading(true);
    setFormError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        const acc = Math.round(pos.coords.accuracy);
        setLocationLabel(clampString(`${lat}, ${lng} (±${acc}m)`, FIELD_LIMITS.LOCATION_MAX));
        setLocLoading(false);
      },
      () => {
        setFormError('Izin lokasi ditolak atau koordinat tidak tersedia.');
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError('Format tanggal tidak valid.');
      return;
    }

    const cleanIn = isAbsentStatus ? '' : checkInTime.trim();
    const cleanOut = isAbsentStatus ? '' : checkOutTime.trim();
    const timeRegex = /^(|\d{2}:\d{2})$/;
    if (!timeRegex.test(cleanIn) || !timeRegex.test(cleanOut)) {
      setFormError('Format jam harus JJ:MM atau dikosongkan.');
      return;
    }

    if (cleanIn && cleanOut && cleanOut < cleanIn) {
      setFormError('Jam pulang tidak boleh lebih awal dari jam masuk.');
      return;
    }

    const durationMinutes = isAbsentStatus ? 0 : calculateDurationMinutes(cleanIn, cleanOut);

    await onSubmit({
      date,
      dayNumber: clampInt(dayNumber, FIELD_LIMITS.DAY_NUMBER_MIN, FIELD_LIMITS.DAY_NUMBER_MAX),
      workMode,
      status,
      checkInTime: cleanIn,
      checkOutTime: cleanOut,
      durationMinutes,
      activityNote: clampString(activityNote, FIELD_LIMITS.NOTE_MAX),
      locationLabel: clampString(locationLabel, FIELD_LIMITS.LOCATION_MAX),
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attendance-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg min-w-0 bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden max-h-[85dvh] sm:max-h-[90dvh] flex flex-col"
          >
            {/* Fixed Modal Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
              <h2
                id="attendance-modal-title"
                className="text-sm font-semibold text-[var(--text-primary)] truncate"
              >
                {editingLog ? 'Ubah Catatan Presensi' : 'Catat Presensi Manual'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Wrapper: Scrollable Body + Fixed Footer */}
            <form
              onSubmit={handleSubmit}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-4 sm:p-5 space-y-4">
                {formError && (
                  <div className="p-3 rounded-md bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-xs text-red-700 dark:text-red-300">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="min-w-0">
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">Tanggal</label>
                    <DateTimeInput
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                    <p className="text-[11px] text-[var(--text-muted)] mt-1 font-mono-num truncate">
                      {scheduleForSelectedDate.configured
                        ? scheduleForSelectedDate.enabled
                          ? `Jadwal ${scheduleForSelectedDate.dayName}: ${scheduleForSelectedDate.checkIn} – ${scheduleForSelectedDate.checkOut}`
                          : `Hari ${scheduleForSelectedDate.dayName}: Libur`
                        : `Hari ${scheduleForSelectedDate.dayName}`}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">
                      Hari KP Ke-
                    </label>
                    <input
                      type="number"
                      min={FIELD_LIMITS.DAY_NUMBER_MIN}
                      max={FIELD_LIMITS.DAY_NUMBER_MAX}
                      value={dayNumber}
                      onChange={(e) => setDayNumber(Number(e.target.value))}
                      className={`${INPUT_CLASS} font-mono-num`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="min-w-0">
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">Status</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ATTENDANCE_STATUSES.map((st) => {
                        const meta = getStatusMeta(st);
                        const selected = status === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatus(st)}
                            className={`h-9 sm:h-8 px-2.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[var(--btn-primary-bg)] border-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                                : 'bg-[var(--bg-input)] border-[var(--border-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {meta.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label className="block text-xs text-[var(--text-muted)] mb-1.5">
                      Mode Kerja
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {WORK_MODES.map((m) => {
                        const selected = workMode === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setWorkMode(m)}
                            className={`h-9 sm:h-8 px-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[var(--btn-primary-bg)] border-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                                : 'bg-[var(--bg-input)] border-[var(--border-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {getWorkModeShort(m)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {!isAbsentStatus && (
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[var(--text-muted)]">Jam Kehadiran</span>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        {scheduleForSelectedDate.enabled ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setCheckInTime(scheduleForSelectedDate.checkIn)}
                              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              Masuk {scheduleForSelectedDate.checkIn}
                            </button>
                            <span className="text-[var(--border-input)]">·</span>
                            <button
                              type="button"
                              onClick={() => {
                                setCheckInTime(scheduleForSelectedDate.checkIn);
                                setCheckOutTime(scheduleForSelectedDate.checkOut);
                              }}
                              className="text-[var(--text-primary)] underline underline-offset-2 cursor-pointer"
                            >
                              Isi Jadwal ({scheduleForSelectedDate.checkIn} –{' '}
                              {scheduleForSelectedDate.checkOut})
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCheckInTime(getCurrentTimeHHMM())}
                            className="text-[var(--text-primary)] underline underline-offset-2 cursor-pointer"
                          >
                            Jam Sekarang
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="min-w-0">
                        <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                          Jam Masuk
                        </label>
                        <DateTimeInput
                          type="time"
                          value={checkInTime}
                          onChange={(e) => setCheckInTime(e.target.value)}
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                          Jam Pulang (opsional)
                        </label>
                        <DateTimeInput
                          type="time"
                          value={checkOutTime}
                          onChange={(e) => setCheckOutTime(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs text-[var(--text-muted)]">
                      {isAbsentStatus ? 'Alasan Izin / Keterangan Sakit' : 'Logbook Kegiatan'}
                    </label>
                    <span className="text-[11px] font-mono-num text-[var(--text-muted)] shrink-0">
                      {activityNote.length}/{FIELD_LIMITS.NOTE_MAX}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={FIELD_LIMITS.NOTE_MAX}
                    value={activityNote}
                    onChange={(e) => setActivityNote(e.target.value)}
                    placeholder={
                      isAbsentStatus
                        ? 'Tuliskan alasan izin atau keterangan sakit...'
                        : 'Catat pekerjaan atau progres KP hari ini...'
                    }
                    className="block w-full min-w-0 px-3 py-2 text-sm leading-relaxed rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] resize-none"
                  />
                </div>

                {!isAbsentStatus && (
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="text-xs text-[var(--text-muted)]">
                        Koordinat GPS (opsional)
                      </label>
                      <button
                        type="button"
                        onClick={handleCaptureLocation}
                        disabled={locLoading}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--text-primary)] underline underline-offset-2 shrink-0 cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>{locLoading ? 'Mengambil...' : 'Ambil Koordinat'}</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.LOCATION_MAX}
                      value={locationLabel}
                      onChange={(e) => setLocationLabel(e.target.value)}
                      placeholder="Belum disematkan"
                      className={`${INPUT_CLASS} text-xs font-mono-num`}
                    />
                  </div>
                )}
              </div>

              {/* Fixed Modal Footer */}
              <div className="px-4 sm:px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 h-10 sm:h-9 text-xs font-medium rounded-md border border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 h-10 sm:h-9 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : editingLog ? 'Simpan Perubahan' : 'Simpan Presensi'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
