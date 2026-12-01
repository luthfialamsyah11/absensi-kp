import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, X } from 'lucide-react';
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
  'w-full h-9 px-3 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400 transition-colors';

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

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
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
            className="w-full max-w-lg bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#262626] rounded-lg overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-3.5 border-b border-[#EAEAEA] dark:border-[#222222] flex items-center justify-between shrink-0">
              <h2
                id="attendance-modal-title"
                className="text-sm font-semibold text-[#0A0A0A] dark:text-white"
              >
                {editingLog ? 'Ubah Catatan Absensi' : 'Catat Absensi Manual'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="w-7 h-7 rounded-md inline-flex items-center justify-center text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1D1D1D] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-md bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs text-neutral-500 mb-1.5">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`${INPUT_CLASS} font-mono-num`}
                  />
                  <p className="text-[11px] text-neutral-500 mt-1 font-mono-num">
                    {scheduleForSelectedDate.configured
                      ? scheduleForSelectedDate.enabled
                        ? `Jadwal ${scheduleForSelectedDate.dayName}: ${scheduleForSelectedDate.checkIn}–${scheduleForSelectedDate.checkOut}`
                        : `Hari ${scheduleForSelectedDate.dayName}: Libur`
                      : `Hari ${scheduleForSelectedDate.dayName}`}
                  </p>
                </div>

                <div>
                  <label className="block text-xs text-neutral-500 mb-1.5">Hari KP Ke-</label>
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
                <div>
                  <label className="block text-xs text-neutral-500 mb-1.5">Status</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ATTENDANCE_STATUSES.map((st) => {
                      const meta = getStatusMeta(st);
                      const selected = status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatus(st)}
                          className={`h-8 px-2.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#0A0A0A] dark:bg-white border-[#0A0A0A] dark:border-white text-white dark:text-[#0A0A0A]'
                              : 'bg-[#FAFAFA] dark:bg-[#0A0A0A] border-[#E5E5E5] dark:border-[#262626] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-neutral-500 mb-1.5">Mode Kerja</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {WORK_MODES.map((m) => {
                      const selected = workMode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setWorkMode(m)}
                          className={`h-8 px-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#0A0A0A] dark:bg-white border-[#0A0A0A] dark:border-white text-white dark:text-[#0A0A0A]'
                              : 'bg-[#FAFAFA] dark:bg-[#0A0A0A] border-[#E5E5E5] dark:border-[#262626] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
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
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-neutral-500">Jam Kehadiran</span>
                    <div className="flex items-center gap-2 text-[11px]">
                      {scheduleForSelectedDate.enabled ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setCheckInTime(scheduleForSelectedDate.checkIn)}
                            className="text-neutral-500 hover:text-black dark:hover:text-white cursor-pointer"
                          >
                            Masuk {scheduleForSelectedDate.checkIn}
                          </button>
                          <span className="text-neutral-300 dark:text-neutral-700">·</span>
                          <button
                            type="button"
                            onClick={() => {
                              setCheckInTime(scheduleForSelectedDate.checkIn);
                              setCheckOutTime(scheduleForSelectedDate.checkOut);
                            }}
                            className="text-[#0A0A0A] dark:text-white underline underline-offset-2 cursor-pointer"
                          >
                            Isi Jadwal ({scheduleForSelectedDate.checkIn}–
                            {scheduleForSelectedDate.checkOut})
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCheckInTime(getCurrentTimeHHMM())}
                          className="text-[#0A0A0A] dark:text-white underline underline-offset-2 cursor-pointer"
                        >
                          Jam Sekarang
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-neutral-500 mb-1">Jam Masuk</label>
                      <input
                        type="time"
                        value={checkInTime}
                        onChange={(e) => setCheckInTime(e.target.value)}
                        className={`${INPUT_CLASS} font-mono-num`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-neutral-500 mb-1">
                        Jam Pulang (opsional)
                      </label>
                      <input
                        type="time"
                        value={checkOutTime}
                        onChange={(e) => setCheckOutTime(e.target.value)}
                        className={`${INPUT_CLASS} font-mono-num`}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-neutral-500">
                    {isAbsentStatus ? 'Alasan Izin / Keterangan Sakit' : 'Logbook Kegiatan'}
                  </label>
                  <span className="text-[11px] font-mono-num text-neutral-500">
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
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400 resize-none"
                />
              </div>

              {!isAbsentStatus && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs text-neutral-500">Koordinat GPS (opsional)</label>
                    <button
                      type="button"
                      onClick={handleCaptureLocation}
                      disabled={locLoading}
                      className="inline-flex items-center gap-1 text-[11px] text-[#0A0A0A] dark:text-white underline underline-offset-2 cursor-pointer"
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

              <div className="pt-3.5 border-t border-[#EAEAEA] dark:border-[#222222] grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 h-9 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-transparent text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-[#191919] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 h-9 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : editingLog ? 'Simpan Perubahan' : 'Simpan Absen'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
