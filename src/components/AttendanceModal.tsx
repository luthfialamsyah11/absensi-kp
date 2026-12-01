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
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 bg-[#171614]/45 dark:bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attendance-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#2A2926] shadow-[0_24px_60px_rgba(0,0,0,0.2)] rounded-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-[#EFECE4] dark:border-[#22211E] flex items-center justify-between shrink-0">
              <h2
                id="attendance-modal-title"
                className="text-[15px] font-semibold text-[#171614] dark:text-[#F2F1EC]"
              >
                {editingLog ? 'Ubah Catatan Absensi' : 'Catat Absensi / Izin Manual'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#8A847C] hover:text-[#171614] dark:hover:text-[#F2F1EC] hover:bg-[#F4F3EE] dark:hover:bg-[#22211E] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-xs text-rose-700 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-10 px-3 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
                  />
                  <p className="text-[11px] text-[#8A847C] mt-1 font-mono-num">
                    {scheduleForSelectedDate.configured
                      ? scheduleForSelectedDate.enabled
                        ? `Jadwal ${scheduleForSelectedDate.dayName}: ${scheduleForSelectedDate.checkIn}–${scheduleForSelectedDate.checkOut}`
                        : `Hari ${scheduleForSelectedDate.dayName}: Libur`
                      : `Hari ${scheduleForSelectedDate.dayName}`}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                    Hari KP Ke-
                  </label>
                  <input
                    type="number"
                    min={FIELD_LIMITS.DAY_NUMBER_MIN}
                    max={FIELD_LIMITS.DAY_NUMBER_MAX}
                    value={dayNumber}
                    onChange={(e) => setDayNumber(Number(e.target.value))}
                    className="w-full h-10 px-3 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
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
                          className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                            selected
                              ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass}`
                              : 'bg-[#FAF9F6] dark:bg-[#111110] border-[#E5E2D9] dark:border-[#262522] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC]'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                          <span>{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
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
                          className={`px-2 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#171614] dark:bg-[#F2F1EC] border-[#171614] dark:border-[#F2F1EC] text-[#FAF9F6] dark:text-[#141413]'
                              : 'bg-[#FAF9F6] dark:bg-[#111110] border-[#E5E2D9] dark:border-[#262522] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC]'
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
                    <span className="text-xs font-medium text-[#57534E] dark:text-[#A19E95]">
                      Jam Kehadiran
                    </span>
                    <div className="flex items-center gap-2 text-[11px]">
                      {scheduleForSelectedDate.enabled ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setCheckInTime(scheduleForSelectedDate.checkIn)}
                            className="font-medium text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-white hover:underline cursor-pointer"
                          >
                            Masuk {scheduleForSelectedDate.checkIn}
                          </button>
                          <span className="text-[#D6D3CB] dark:text-[#33322E]">·</span>
                          <button
                            type="button"
                            onClick={() => {
                              setCheckInTime(scheduleForSelectedDate.checkIn);
                              setCheckOutTime(scheduleForSelectedDate.checkOut);
                            }}
                            className="font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                          >
                            Isi Sesuai Jadwal ({scheduleForSelectedDate.checkIn}–
                            {scheduleForSelectedDate.checkOut})
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCheckInTime(getCurrentTimeHHMM())}
                          className="font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                        >
                          Jam Masuk Sekarang
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] text-[#8A847C] mb-1">Jam Masuk</label>
                      <input
                        type="time"
                        value={checkInTime}
                        onChange={(e) => setCheckInTime(e.target.value)}
                        className="w-full h-10 px-3 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#8A847C] mb-1">
                        Jam Pulang (opsional)
                      </label>
                      <input
                        type="time"
                        value={checkOutTime}
                        onChange={(e) => setCheckOutTime(e.target.value)}
                        className="w-full h-10 px-3 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#57534E] dark:text-[#A19E95]">
                    {isAbsentStatus ? 'Alasan Izin / Keterangan Sakit' : 'Logbook Kegiatan KP'}
                  </label>
                  <span className="text-[11px] text-[#8A847C] font-mono-num">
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
                      : 'Catat pekerjaan, tugas, atau progres KP hari ini...'
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] placeholder:text-[#9C968E] dark:placeholder:text-[#5E5B55] focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95] resize-none"
                />
              </div>

              {!isAbsentStatus && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#57534E] dark:text-[#A19E95]">
                      Koordinat Lokasi (opsional)
                    </label>
                    <button
                      type="button"
                      onClick={handleCaptureLocation}
                      disabled={locLoading}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{locLoading ? 'Mengambil GPS...' : 'Ambil Koordinat'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.LOCATION_MAX}
                    value={locationLabel}
                    onChange={(e) => setLocationLabel(e.target.value)}
                    placeholder="Belum disematkan"
                    className="w-full h-10 px-3 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] font-mono-num placeholder:text-[#9C968E] dark:placeholder:text-[#5E5B55] focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
                  />
                </div>
              )}

              <div className="pt-4 border-t border-[#EFECE4] dark:border-[#22211E] grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 h-10 text-xs sm:text-sm font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-white dark:bg-transparent text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] hover:bg-[#F6F5F0] dark:hover:bg-[#1E1E1B] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 h-10 text-xs sm:text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white disabled:opacity-60 text-[#FAF9F6] dark:text-[#141413] transition-colors cursor-pointer"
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
