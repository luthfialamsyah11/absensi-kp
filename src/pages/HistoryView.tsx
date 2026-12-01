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
  'block w-full min-w-0 max-w-full h-10 sm:h-9 px-3 text-xs rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] transition-colors';

function formatMonthLabelID(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return ym;
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
    new Date(y, m - 1, 1)
  );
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

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    const now = new Date();
    set.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    for (const log of logs) {
      if (log.date && log.date.length >= 7) {
        set.add(log.date.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [logs]);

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
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">
              Riwayat &amp; Logbook
            </h1>
            {!loading && (
              <span className="px-1.5 py-0.5 rounded text-[11px] font-mono-num bg-[var(--bg-subtle)] border border-[var(--border-main)] text-[var(--text-secondary)]">
                {logs.length}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Catatan kehadiran harian dan aktivitas KP Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
          {onBulkApplySchedule && hasAttendedLogs && hasActiveWorkSchedule(workSchedule) && (
            <button
              type="button"
              disabled={updatingBulk}
              onClick={onBulkApplySchedule}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 h-9 text-xs font-medium rounded-md border border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{updatingBulk ? 'Memperbarui...' : 'Sesuaikan Jadwal'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAddManual}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Catat Presensi</span>
          </button>
        </div>
      </div>

      {/* Compact Filter Toolbar */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative min-w-0">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari logbook..."
            className={`${FILTER_INPUT_CLASS} pl-9`}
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

        <div className="flex items-center gap-2 min-w-0">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter bulan"
            className={`${FILTER_INPUT_CLASS} flex-1`}
          >
            <option value="">Semua Bulan</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabelID(ym)}
              </option>
            ))}
          </select>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-10 sm:h-9 px-2.5 text-xs rounded-md border border-[var(--border-input)] text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="h-56 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-main)] animate-pulse" />
      ) : filteredLogs.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-10 text-center space-y-3">
          <ClipboardList className="w-5 h-5 text-[var(--text-muted)] mx-auto" />
          <p className="text-xs text-[var(--text-muted)]">
            {logs.length === 0
              ? 'Belum ada catatan presensi KP.'
              : 'Tidak ada catatan yang cocok dengan filter.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3.5 h-8 text-xs font-medium rounded-md border border-[var(--border-input)] text-[var(--text-primary)] cursor-pointer"
            >
              Reset Filter
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddManual}
              className="px-3.5 h-8 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] cursor-pointer"
            >
              Catat Presensi Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden">
          {/* Mobile List */}
          <div className="md:hidden divide-y divide-[var(--border-subtle)]">
            {filteredLogs.map((log) => {
              const st = getStatusMeta(log.status);
              const isConfirming = confirmDeleteId === log.id;
              return (
                <div key={log.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono-num text-xs font-medium text-[var(--text-primary)] truncate">
                        {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                      </p>
                      <p className="font-mono-num text-[11px] text-[var(--text-muted)] mt-0.5">
                        Hari #{log.dayNumber}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--bg-subtle)] border border-[var(--border-main)] shrink-0 ${st.textClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                      {st.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-px rounded-md overflow-hidden border border-[var(--border-subtle)] bg-[var(--border-subtle)] text-center">
                    <div className="bg-[var(--bg-subtle)] px-2 py-1.5">
                      <p className="text-[10px] text-[var(--text-muted)]">Mode</p>
                      <p className="text-[11px] font-medium text-[var(--text-primary)] mt-0.5">
                        {getWorkModeShort(log.workMode)}
                      </p>
                    </div>
                    <div className="bg-[var(--bg-subtle)] px-2 py-1.5">
                      <p className="text-[10px] text-[var(--text-muted)]">Jam</p>
                      <p className="text-[11px] font-mono-num font-medium text-[var(--text-primary)] mt-0.5 whitespace-nowrap">
                        {log.checkInTime
                          ? `${log.checkInTime} – ${log.checkOutTime || 'Aktif'}`
                          : '—'}
                      </p>
                    </div>
                    <div className="bg-[var(--bg-subtle)] px-2 py-1.5">
                      <p className="text-[10px] text-[var(--text-muted)]">Durasi</p>
                      <p className="text-[11px] font-mono-num font-medium text-[var(--text-primary)] mt-0.5">
                        {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                      </p>
                    </div>
                  </div>

                  {log.activityNote && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {log.activityNote}
                    </p>
                  )}

                  {log.locationLabel && (
                    <p className="text-[11px] font-mono-num text-[var(--text-muted)] truncate">
                      GPS: {log.locationLabel}
                    </p>
                  )}

                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 h-8 text-xs rounded-md border border-[var(--border-input)] text-[var(--text-secondary)] cursor-pointer"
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
                          className="inline-flex items-center gap-1 px-2.5 h-8 text-xs rounded-md border border-[var(--border-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(log.id)}
                          className="inline-flex items-center gap-1 px-2.5 h-8 text-xs rounded-md border border-[var(--border-input)] text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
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

          {/* Tablet & Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[11px] font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 px-3.5 lg:px-4">Tanggal</th>
                  <th className="py-2.5 px-3 lg:px-4 text-center">Mode</th>
                  <th className="py-2.5 px-3 lg:px-4 text-center">Status</th>
                  <th className="py-2.5 px-3 lg:px-4 text-center">Jam</th>
                  <th className="py-2.5 px-3 lg:px-4 text-center">Durasi</th>
                  <th className="py-2.5 px-3 lg:px-4">Logbook</th>
                  <th className="py-2.5 px-3.5 lg:px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {filteredLogs.map((log) => {
                  const st = getStatusMeta(log.status);
                  const isConfirming = confirmDeleteId === log.id;
                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-[var(--bg-hover)] transition-colors align-top"
                    >
                      <td className="py-3 px-3.5 lg:px-4 whitespace-nowrap">
                        <div className="font-mono-num font-medium text-[var(--text-primary)]">
                          {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                        </div>
                        <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                          Hari #{log.dayNumber}
                        </div>
                      </td>
                      <td className="py-3 px-3 lg:px-4 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--bg-subtle)] border border-[var(--border-main)] text-[var(--text-secondary)]">
                          {getWorkModeShort(log.workMode)}
                        </span>
                      </td>
                      <td className="py-3 px-3 lg:px-4 text-center whitespace-nowrap">
                        <span className={`inline-flex items-center justify-center gap-1.5 font-medium ${st.textClass}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                          {st.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 lg:px-4 text-center font-mono-num text-[var(--text-primary)] whitespace-nowrap">
                        {log.checkInTime
                          ? `${log.checkInTime} – ${log.checkOutTime || 'Aktif'}`
                          : '—'}
                      </td>
                      <td className="py-3 px-3 lg:px-4 text-center font-mono-num text-[var(--text-muted)] whitespace-nowrap">
                        {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                      </td>
                      <td className="py-3 px-4 max-w-sm">
                        <p className="text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                          {log.activityNote || <span className="text-[var(--text-muted)]">—</span>}
                        </p>
                        {log.locationLabel && (
                          <p className="text-[11px] font-mono-num text-[var(--text-muted)] mt-0.5 truncate max-w-[240px]">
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
                              className="px-2 py-1 text-[11px] rounded border border-[var(--border-input)] text-[var(--text-muted)] cursor-pointer"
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
                              className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(log.id)}
                              aria-label="Hapus catatan"
                              className="p-1.5 rounded text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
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
