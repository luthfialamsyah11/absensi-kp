import React, { useMemo, useState } from 'react';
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
} from '@/types';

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

const FILTER_INPUT_CLASS =
  'w-full h-9 px-3 text-xs rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400 transition-colors';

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
        const hay =
          `${log.activityNote || ''} ${log.locationLabel || ''} hari ${log.dayNumber}`.toLowerCase();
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-[#0A0A0A] dark:text-white">
              Riwayat &amp; Logbook
            </h1>
            {!loading && (
              <span className="px-1.5 py-0.5 rounded text-[11px] font-mono-num bg-neutral-100 dark:bg-[#1A1A1A] border border-[#EAEAEA] dark:border-[#262626] text-neutral-600 dark:text-neutral-400">
                {logs.length}
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">
            Catatan kehadiran harian dan aktivitas KP Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
          {onBulkApplySchedule && hasAttendedLogs && hasActiveWorkSchedule(workSchedule) && (
            <button
              type="button"
              disabled={updatingBulk}
              onClick={onBulkApplySchedule}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 h-9 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#111111] text-[#0A0A0A] dark:text-[#EDEDED] hover:bg-neutral-50 dark:hover:bg-[#1A1A1A] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{updatingBulk ? 'Memperbarui...' : 'Sesuaikan Jadwal'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAddManual}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Catat Absen</span>
          </button>
        </div>
      </div>

      {/* Compact Filter Toolbar */}
      <div className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari logbook..."
            className={`${FILTER_INPUT_CLASS} pl-8`}
          />
        </div>

        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value as 'all' | WorkMode)}
          aria-label="Filter mode kerja"
          className={FILTER_INPUT_CLASS}
        >
          <option value="all">Semua Mode</option>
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
          className={FILTER_INPUT_CLASS}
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
            className={`${FILTER_INPUT_CLASS} font-mono-num`}
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 px-2.5 text-xs rounded-md border border-[#E5E5E5] dark:border-[#262626] text-neutral-500 hover:text-black dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="h-56 rounded-lg bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] animate-pulse" />
      ) : filteredLogs.length === 0 ? (
        <div className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-10 text-center space-y-3">
          <ClipboardList className="w-5 h-5 text-neutral-400 mx-auto" />
          <p className="text-xs text-neutral-500">
            {logs.length === 0
              ? 'Belum ada catatan absensi KP.'
              : 'Tidak ada catatan yang cocok dengan filter.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3.5 h-8 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white cursor-pointer"
            >
              Reset Filter
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddManual}
              className="px-3.5 h-8 text-xs font-medium rounded-md bg-[#0A0A0A] dark:bg-white text-white dark:text-[#0A0A0A] cursor-pointer"
            >
              Catat Absen Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden">
          {/* Mobile List */}
          <div className="md:hidden divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F]">
            {filteredLogs.map((log) => {
              const st = getStatusMeta(log.status);
              const isConfirming = confirmDeleteId === log.id;
              return (
                <div key={log.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono-num text-xs font-medium text-[#0A0A0A] dark:text-white">
                        {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                      </p>
                      <p className="font-mono-num text-[11px] text-neutral-500 mt-0.5">
                        Hari #{log.dayNumber} · {getWorkModeShort(log.workMode)}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 text-xs shrink-0 ${st.textClass}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                      {st.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs font-mono-num text-neutral-600 dark:text-neutral-300">
                    <span>
                      {log.checkInTime
                        ? `${log.checkInTime} – ${log.checkOutTime || 'Aktif'}`
                        : '—'}
                    </span>
                    <span className="text-neutral-500">
                      {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                    </span>
                  </div>

                  {log.activityNote && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {log.activityNote}
                    </p>
                  )}

                  {log.locationLabel && (
                    <p className="text-[11px] font-mono-num text-neutral-500 truncate">
                      GPS: {log.locationLabel}
                    </p>
                  )}

                  <div className="pt-2 border-t border-[#EAEAEA] dark:border-[#1F1F1F] flex items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 h-8 text-xs rounded-md border border-[#E5E5E5] dark:border-[#262626] text-neutral-600 dark:text-neutral-400 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === log.id}
                          onClick={() => handleConfirmDelete(log)}
                          className="px-2.5 h-8 text-xs font-medium rounded-md bg-red-600 text-white cursor-pointer"
                        >
                          {deletingId === log.id ? 'Menghapus...' : 'Hapus'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditLog(log)}
                          className="inline-flex items-center gap-1 px-2.5 h-8 text-xs rounded-md border border-[#E5E5E5] dark:border-[#262626] text-neutral-600 dark:text-neutral-300 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(log.id)}
                          className="inline-flex items-center gap-1 px-2.5 h-8 text-xs rounded-md border border-[#E5E5E5] dark:border-[#262626] text-neutral-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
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
                <tr className="border-b border-[#EAEAEA] dark:border-[#1F1F1F] bg-[#FAFAFA] dark:bg-[#141414] text-[11px] font-medium text-neutral-500">
                  <th className="py-2.5 px-4">Tanggal</th>
                  <th className="py-2.5 px-4">Mode</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Jam</th>
                  <th className="py-2.5 px-4 text-right">Durasi</th>
                  <th className="py-2.5 px-4">Logbook</th>
                  <th className="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F] text-xs">
                {filteredLogs.map((log) => {
                  const st = getStatusMeta(log.status);
                  const isConfirming = confirmDeleteId === log.id;
                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-[#FAFAFA] dark:hover:bg-[#151515] transition-colors align-top"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono-num font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                          {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                        </div>
                        <div className="font-mono-num text-[11px] text-neutral-500">
                          Hari #{log.dayNumber}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-neutral-100 dark:bg-[#1A1A1A] border border-[#EAEAEA] dark:border-[#262626] text-neutral-600 dark:text-neutral-300">
                          {getWorkModeShort(log.workMode)}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 font-medium ${st.textClass}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                          {st.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#0A0A0A] dark:text-[#EDEDED] whitespace-nowrap">
                        {log.checkInTime
                          ? `${log.checkInTime} – ${log.checkOutTime || 'Aktif'}`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-neutral-500 whitespace-nowrap">
                        {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                      </td>
                      <td className="py-3 px-4 max-w-sm">
                        <p className="text-neutral-700 dark:text-neutral-300 line-clamp-2 leading-relaxed">
                          {log.activityNote || <span className="text-neutral-400">—</span>}
                        </p>
                        {log.locationLabel && (
                          <p className="text-[11px] font-mono-num text-neutral-500 mt-0.5 truncate max-w-[240px]">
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
                              className="px-2 py-1 text-[11px] rounded border border-[#E5E5E5] dark:border-[#262626] text-neutral-500 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === log.id}
                              onClick={() => handleConfirmDelete(log)}
                              className="px-2 py-1 text-[11px] font-medium rounded bg-red-600 text-white cursor-pointer"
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
                              className="p-1.5 rounded text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1F1F1F] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(log.id)}
                              aria-label="Hapus catatan"
                              className="p-1.5 rounded text-neutral-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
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
