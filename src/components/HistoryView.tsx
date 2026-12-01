import React, { useMemo, useState } from 'react';
import { ClipboardList, Clock, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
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
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-mono-num uppercase tracking-[0.1em] text-[#8A847C] dark:text-[#78746C]">
            Buku Hadir · {logs.length} catatan
          </p>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#171614] dark:text-[#F2F1EC]">
            Riwayat &amp; Logbook KP
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A19E95]">
            Telusuri, saring, dan kelola seluruh catatan kehadiran serta aktivitas KP Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
          {onBulkApplySchedule && hasAttendedLogs && hasActiveWorkSchedule(workSchedule) && (
            <button
              type="button"
              disabled={updatingBulk}
              onClick={onBulkApplySchedule}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-white dark:bg-[#161614] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] hover:border-[#CFCBC0] dark:hover:border-[#3A3833] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
              <span>{updatingBulk ? 'Memperbarui...' : 'Sesuaikan Jadwal'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAddManual}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 h-10 text-xs sm:text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white text-[#FAF9F6] dark:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Catat Absen</span>
          </button>
        </div>
      </header>

      {/* Streamlined Filter Bar */}
      <div className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
        <div className="relative lg:col-span-5">
          <Search className="w-4 h-4 text-[#8A847C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari catatan logbook atau lokasi..."
            className="w-full h-9 pl-9 pr-3 text-xs sm:text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] placeholder:text-[#9C968E] dark:placeholder:text-[#5E5B55] focus:outline-none focus:bg-white dark:focus:bg-[#141412] focus:border-[#171614] dark:focus:border-[#A19E95]"
          />
        </div>

        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value as 'all' | WorkMode)}
          aria-label="Filter mode kerja"
          className="lg:col-span-2 h-9 px-3 text-xs sm:text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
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
          className="lg:col-span-2 h-9 px-3 text-xs sm:text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
        >
          <option value="all">Semua Status</option>
          {ATTENDANCE_STATUSES.map((st) => (
            <option key={st} value={st}>
              {getStatusMeta(st).label}
            </option>
          ))}
        </select>

        <div className="lg:col-span-3 flex items-center gap-2">
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter bulan"
            className="w-full h-9 px-3 text-xs sm:text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] font-mono-num focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]"
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              aria-label="Reset filter"
              className="h-9 px-2.5 inline-flex items-center gap-1 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] hover:bg-[#F6F5F0] dark:hover:bg-[#1E1E1B] shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {!loading && logs.length > 0 && (
        <div className="flex items-center justify-between text-xs text-[#8A847C] dark:text-[#78746C] px-0.5">
          <span>
            Menampilkan{' '}
            <span className="font-mono-num font-medium text-[#171614] dark:text-[#F2F1EC]">
              {filteredLogs.length}
            </span>{' '}
            dari{' '}
            <span className="font-mono-num font-medium text-[#171614] dark:text-[#F2F1EC]">
              {logs.length}
            </span>{' '}
            catatan
          </span>
        </div>
      )}

      {/* Ledger Content */}
      {loading ? (
        <div className="h-64 rounded-2xl bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] animate-pulse" />
      ) : filteredLogs.length === 0 ? (
        <div className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-10 text-center space-y-3">
          <ClipboardList className="w-6 h-6 text-[#8A847C] mx-auto" />
          <p className="text-sm text-[#57534E] dark:text-[#A19E95]">
            {logs.length === 0
              ? 'Belum ada catatan absensi KP yang tersimpan.'
              : 'Tidak ada catatan yang cocok dengan filter saat ini.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 h-9 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] hover:bg-[#F6F5F0] dark:hover:bg-[#1E1E1B] cursor-pointer"
            >
              Hapus Semua Filter
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddManual}
              className="px-4 h-9 text-xs font-medium rounded-xl bg-[#171614] dark:bg-[#F2F1EC] text-[#FAF9F6] dark:text-[#141413] cursor-pointer"
            >
              Catat Absen Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
          {/* Mobile Stacked Ledger */}
          <div className="md:hidden divide-y divide-[#EFECE4] dark:divide-[#22211E]">
            {filteredLogs.map((log) => {
              const st = getStatusMeta(log.status);
              const isConfirming = confirmDeleteId === log.id;
              return (
                <div key={log.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono-num text-xs font-medium text-[#171614] dark:text-[#F2F1EC]">
                        {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#8A847C] mt-0.5">
                        Hari #{log.dayNumber} · {getWorkModeShort(log.workMode)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${st.textClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                      <span>{st.label}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-[#57534E] dark:text-[#A19E95]">
                    <span>
                      {log.checkInTime
                        ? `${log.checkInTime} – ${log.checkOutTime || 'Aktif'}`
                        : 'Tanpa jam kerja'}
                    </span>
                    <span className="text-[#8A847C]">
                      {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                    </span>
                  </div>

                  {log.activityNote && (
                    <p className="text-xs text-[#57534E] dark:text-[#A19E95] leading-relaxed">
                      {log.activityNote}
                    </p>
                  )}

                  {log.locationLabel && (
                    <p className="text-[11px] font-mono-num text-[#8A847C] truncate">
                      GPS: {log.locationLabel}
                    </p>
                  )}

                  <div className="pt-2 border-t border-[#EFECE4] dark:border-[#22211E] flex items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === log.id}
                          onClick={() => handleConfirmDelete(log)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-600 text-white cursor-pointer"
                        >
                          {deletingId === log.id ? 'Menghapus...' : 'Ya, Hapus'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditLog(log)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(log.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E5E2D9] dark:border-[#2A2926] text-[#8A847C] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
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

          {/* Desktop Precision Ledger Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFECE4] dark:border-[#22211E] bg-[#FAF9F6] dark:bg-[#121210] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A847C] dark:text-[#78746C]">
                  <th className="py-3 px-5">Tanggal &amp; Hari</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Masuk – Pulang</th>
                  <th className="py-3 px-4 text-right">Durasi</th>
                  <th className="py-3 px-4">Logbook Kegiatan</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] dark:divide-[#22211E] text-sm">
                {filteredLogs.map((log) => {
                  const st = getStatusMeta(log.status);
                  const isConfirming = confirmDeleteId === log.id;
                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-[#FAF9F6] dark:hover:bg-[#1B1B18] transition-colors align-top"
                    >
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="font-mono-num text-xs font-medium text-[#171614] dark:text-[#F2F1EC]">
                          {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                        </div>
                        <div className="font-mono-num text-[11px] text-[#8A847C] mt-0.5">
                          Hari ke-{log.dayNumber}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#F4F3EE] dark:bg-[#1E1E1B] text-[#57534E] dark:text-[#A19E95]">
                          {getWorkModeShort(log.workMode)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${st.textClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                          <span>{st.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-xs text-[#171614] dark:text-[#F2F1EC] whitespace-nowrap">
                        {log.checkInTime
                          ? `${log.checkInTime} – ${log.checkOutTime || 'Aktif'}`
                          : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-xs text-[#57534E] dark:text-[#A19E95] whitespace-nowrap">
                        {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                      </td>
                      <td className="py-3.5 px-4 max-w-sm">
                        <p className="text-xs text-[#57534E] dark:text-[#A19E95] line-clamp-2 leading-relaxed">
                          {log.activityNote || <span className="text-[#BDB9B0]">—</span>}
                        </p>
                        {log.locationLabel && (
                          <p className="text-[11px] font-mono-num text-[#8A847C] mt-0.5 truncate max-w-[240px]">
                            {log.locationLabel}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-[11px] rounded-lg border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === log.id}
                              onClick={() => handleConfirmDelete(log)}
                              className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-rose-600 text-white cursor-pointer"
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
                              className="p-2 rounded-lg text-[#8A847C] hover:text-[#171614] dark:hover:text-[#F2F1EC] hover:bg-[#F4F3EE] dark:hover:bg-[#22211E] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(log.id)}
                              aria-label="Hapus catatan"
                              className="p-2 rounded-lg text-[#8A847C] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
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
