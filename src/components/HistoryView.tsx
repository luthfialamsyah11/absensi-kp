import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ClipboardList, Clock, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  ATTENDANCE_STATUSES,
  formatDateID,
  formatDuration,
  getDayNameForDate,
  getStatusMeta,
  getWorkModeShort,
  hasActiveWorkSchedule,
  WORK_MODES,
  type AttendanceLog,
  type AttendanceStatus,
  type WorkMode,
  type WorkSchedule,
} from '../types';

interface HistoryViewProps {
  loading: boolean;
  logs: AttendanceLog[];
  workSchedule: WorkSchedule | null;
  updatingBulk?: boolean;
  onAddManual: () => void;
  onEditLog: (log: AttendanceLog) => void;
  onDeleteLog: (log: AttendanceLog) => Promise<void>;
  onBulkApplySchedule?: () => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  loading,
  logs,
  workSchedule,
  updatingBulk = false,
  onAddManual,
  onEditLog,
  onDeleteLog,
  onBulkApplySchedule,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | WorkMode>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [monthFilter, setMonthFilter] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (modeFilter !== 'all' && log.workMode !== modeFilter) return false;
      if (statusFilter !== 'all' && log.status !== statusFilter) return false;
      if (monthFilter && !log.date.startsWith(monthFilter)) return false;
      if (q) {
        const hay = `${log.activityNote || ''} ${log.locationLabel || ''} hari ${log.dayNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, modeFilter, statusFilter, monthFilter, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    modeFilter !== 'all' ||
    statusFilter !== 'all' ||
    monthFilter !== '';

  const resetFilters = () => {
    setSearchQuery('');
    setModeFilter('all');
    setStatusFilter('all');
    setMonthFilter('');
  };

  const handleConfirmDelete = async (log: AttendanceLog) => {
    setDeletingId(log.id);
    try {
      await onDeleteLog(log);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const hasAttendedLogs = useMemo(
    () => logs.some((l) => l.status === 'hadir' || l.status === 'terlambat'),
    [logs]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold font-display text-slate-900 dark:text-white">
            Riwayat &amp; Logbook KP
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Telusuri, saring, dan perbarui catatan absensi harian serta aktivitas KP Anda.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto shrink-0">
          {onBulkApplySchedule && hasAttendedLogs && hasActiveWorkSchedule(workSchedule) && (
            <button
              type="button"
              disabled={updatingBulk}
              onClick={onBulkApplySchedule}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-4 h-4 text-blue-600 dark:text-[#60A5FA] shrink-0" />
              <span>{updatingBulk ? 'Memperbarui...' : 'Sesuaikan Jadwal'}</span>
            </button>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onAddManual}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 h-10 text-xs sm:text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Catat Absen</span>
          </motion.button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari catatan logbook..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
          />
        </div>

        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value as 'all' | WorkMode)}
          aria-label="Filter mode kerja"
          className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
        >
          <option value="all">Semua Mode Kerja</option>
          {WORK_MODES.map((m) => (
            <option key={m} value={m}>
              {getWorkModeShort(m)}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | AttendanceStatus)}
          aria-label="Filter status"
          className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
        >
          <option value="all">Semua Status</option>
          {ATTENDANCE_STATUSES.map((st) => (
            <option key={st} value={st}>
              {getStatusMeta(st).label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter bulan"
            className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-10 px-3 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {!loading && logs.length > 0 && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-0.5">
          <span>
            Menampilkan{' '}
            <span className="font-mono-num font-medium text-slate-800 dark:text-slate-200">
              {filteredLogs.length}
            </span>{' '}
            dari{' '}
            <span className="font-mono-num font-medium text-slate-800 dark:text-slate-200">
              {logs.length}
            </span>{' '}
            catatan
          </span>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="h-64 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 animate-pulse" />
      ) : filteredLogs.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-10 text-center space-y-3">
          <ClipboardList className="w-7 h-7 text-slate-400 dark:text-slate-500 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {logs.length === 0
              ? 'Belum ada catatan absensi KP yang tersimpan.'
              : 'Tidak ada catatan yang cocok dengan filter saat ini.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Hapus Semua Filter
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddManual}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white cursor-pointer"
            >
              Catat Absen Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl overflow-hidden">
          {/* Mobile Stacked List */}
          <div className="md:hidden divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {filteredLogs.map((log) => {
              const st = getStatusMeta(log.status);
              const isConfirming = confirmDeleteId === log.id;
              return (
                <div key={log.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono-num text-xs font-medium text-slate-900 dark:text-white">
                        {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                      </p>
                      <p className="font-mono-num text-[11px] text-slate-500 mt-0.5">
                        Hari ke-{log.dayNumber} · {getWorkModeShort(log.workMode)}
                      </p>
                    </div>
                    <span className={`text-xs font-medium shrink-0 ${st.textClass}`}>
                      {st.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-slate-700 dark:text-slate-300">
                    <span>
                      {log.checkInTime
                        ? `${log.checkInTime} – ${log.checkOutTime || 'Aktif'}`
                        : 'Tanpa jam kerja'}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                    </span>
                  </div>

                  {log.activityNote && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {log.activityNote}
                    </p>
                  )}

                  {log.locationLabel && (
                    <p className="text-[11px] font-mono-num text-slate-500 truncate">
                      GPS: {log.locationLabel}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/60 flex items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === log.id}
                          onClick={() => handleConfirmDelete(log)}
                          className="px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg bg-[#EF4444] text-white cursor-pointer"
                        >
                          {deletingId === log.id ? 'Menghapus...' : 'Ya, Hapus'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditLog(log)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(log.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-[#F87171] hover:bg-red-50 dark:hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1320]/60 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Tanggal &amp; Hari</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Masuk – Pulang</th>
                  <th className="py-3 px-4 text-right">Durasi</th>
                  <th className="py-3 px-4">Logbook Kegiatan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
                {filteredLogs.map((log) => {
                  const st = getStatusMeta(log.status);
                  const isConfirming = confirmDeleteId === log.id;
                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/35 transition-colors align-top"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono-num text-xs font-medium text-slate-900 dark:text-white">
                          {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                        </div>
                        <div className="font-mono-num text-[11px] text-slate-500">
                          Hari ke-{log.dayNumber}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                        {getWorkModeShort(log.workMode)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-xs font-medium ${st.textClass}`}>{st.label}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {log.checkInTime
                          ? `${log.checkInTime} – ${log.checkOutTime || 'Aktif'}`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                      </td>
                      <td className="py-3 px-4 max-w-sm">
                        <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {log.activityNote || (
                            <span className="text-slate-400 dark:text-slate-600">—</span>
                          )}
                        </p>
                        {log.locationLabel && (
                          <p className="text-[11px] font-mono-num text-slate-500 mt-0.5 truncate max-w-[240px]">
                            {log.locationLabel}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === log.id}
                              onClick={() => handleConfirmDelete(log)}
                              className="px-2 py-1 text-[11px] rounded bg-[#EF4444] text-white cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditLog(log)}
                              aria-label="Ubah catatan"
                              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(log.id)}
                              aria-label="Hapus catatan"
                              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-[#F87171] hover:bg-red-50 dark:hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
