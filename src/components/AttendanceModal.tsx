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
} from '../types';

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
      setFormError('Perangkat atau browser ini tidak mendukung Geolocation.');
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
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attendance-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700/80 shadow-xl dark:shadow-none rounded-xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <h2
                id="attendance-modal-title"
                className="text-base font-semibold font-display text-slate-900 dark:text-white"
              >
                {editingLog ? 'Ubah Catatan Absensi KP' : 'Catat Absensi / Izin Manual'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors p-2 -mr-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-[#EF4444]/10 border border-red-200 dark:border-[#EF4444]/30 text-xs text-red-700 dark:text-[#FCA5A5]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono-num">
                    {scheduleForSelectedDate.configured
                      ? scheduleForSelectedDate.enabled
                        ? `Jadwal ${scheduleForSelectedDate.dayName}: ${scheduleForSelectedDate.checkIn} – ${scheduleForSelectedDate.checkOut}`
                        : `Hari ${scheduleForSelectedDate.dayName}: Libur`
                      : `Hari ${scheduleForSelectedDate.dayName}`}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Hari KP Ke-
                  </label>
                  <input
                    type="number"
                    min={FIELD_LIMITS.DAY_NUMBER_MIN}
                    max={FIELD_LIMITS.DAY_NUMBER_MAX}
                    value={dayNumber}
                    onChange={(e) => setDayNumber(Number(e.target.value))}
                    className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Status Kehadiran
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ATTENDANCE_STATUSES.map((st) => {
                      const meta = getStatusMeta(st);
                      const selected = status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatus(st)}
                          className={`px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            selected
                              ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass}`
                              : 'bg-slate-50 dark:bg-[#090D16] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
                          className={`px-2 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-blue-50 dark:bg-[#3B82F6]/15 border-blue-200 dark:border-[#3B82F6]/40 text-blue-700 dark:text-[#60A5FA]'
                              : 'bg-slate-50 dark:bg-[#090D16] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Jam Kehadiran
                    </span>
                    <div className="flex items-center gap-2">
                      {scheduleForSelectedDate.enabled ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setCheckInTime(scheduleForSelectedDate.checkIn)}
                            className="text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline-offset-2 hover:underline cursor-pointer"
                          >
                            Masuk {scheduleForSelectedDate.checkIn}
                          </button>
                          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setCheckInTime(scheduleForSelectedDate.checkIn);
                              setCheckOutTime(scheduleForSelectedDate.checkOut);
                            }}
                            className="text-[11px] font-medium text-blue-600 dark:text-[#60A5FA] hover:text-blue-700 dark:hover:text-[#93C5FD] cursor-pointer"
                          >
                            Isi Sesuai Jadwal ({scheduleForSelectedDate.checkIn}–
                            {scheduleForSelectedDate.checkOut})
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCheckInTime(getCurrentTimeHHMM())}
                          className="text-[11px] font-medium text-blue-600 dark:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          Jam Masuk Sekarang
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                        Jam Masuk
                      </label>
                      <input
                        type="time"
                        value={checkInTime}
                        onChange={(e) => setCheckInTime(e.target.value)}
                        className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                        Jam Pulang (opsional)
                      </label>
                      <input
                        type="time"
                        value={checkOutTime}
                        onChange={(e) => setCheckOutTime(e.target.value)}
                        className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAbsentStatus ? 'Alasan Izin / Keterangan Sakit' : 'Logbook Kegiatan KP'}
                </label>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.NOTE_MAX}
                  value={activityNote}
                  onChange={(e) => setActivityNote(e.target.value)}
                  placeholder={
                    isAbsentStatus
                      ? 'Tuliskan alasan izin atau keterangan sakit...'
                      : 'Catat pekerjaan, tugas, atau progres KP hari ini...'
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6] resize-none"
                />
                <p className="text-[11px] text-slate-500 mt-1 text-right font-mono-num">
                  {activityNote.length}/{FIELD_LIMITS.NOTE_MAX}
                </p>
              </div>

              {!isAbsentStatus && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Koordinat Lokasi (opsional)
                    </label>
                    <button
                      type="button"
                      onClick={handleCaptureLocation}
                      disabled={locLoading}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-[#60A5FA] hover:text-blue-700 dark:hover:text-[#93C5FD] transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{locLoading ? 'Mengambil GPS...' : 'Ambil Koordinat Saat Ini'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.LOCATION_MAX}
                    value={locationLabel}
                    onChange={(e) => setLocationLabel(e.target.value)}
                    placeholder="Belum disematkan"
                    className="w-full h-10 px-3 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono-num placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 h-10 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  disabled={saving}
                  className="px-4 h-10 text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white transition-colors cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : editingLog ? 'Simpan Perubahan' : 'Simpan Absen'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
