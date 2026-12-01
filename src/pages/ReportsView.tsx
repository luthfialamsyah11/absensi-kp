import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Code2, Download, FileDown, FileText, Loader2, X } from 'lucide-react';
import {
  downloadAttendanceCsv,
  downloadAttendanceHtml,
  downloadAttendancePdf,
  formatTimeRange,
  preloadPdfLibs,
} from '@/lib/reportExport';
import {
  formatDateID,
  formatDuration,
  getDayNameForDate,
  getStatusMeta,
  getWorkModeShort,
  UNIVERSITY_NAME,
  type AttendanceLog,
  type InternshipSummary,
  type UserProfile,
} from '@/types';

interface ReportsViewProps {
  profile: UserProfile | null;
  summary: InternshipSummary;
  logs: AttendanceLog[];
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  profile,
  summary,
  logs,
  onNotify,
}) => {
  const [showReportModal, setShowReportModal] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingHtml, setExportingHtml] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  // Preload PDF generator silently when user visits Rekap so mobile tap stays synchronous
  useEffect(() => {
    void preloadPdfLibs();
  }, []);

  useEffect(() => {
    if (!showReportModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowReportModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showReportModal]);

  const generatedDateLabel = useMemo(() => {
    return new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, []);

  const orderedLogs = useMemo(() => {
    return [...logs].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.dayNumber - b.dayNumber;
    });
  }, [logs]);

  const handleDownloadCsv = () => {
    if (logs.length === 0 || exportingCsv) return;
    setExportingCsv(true);
    try {
      downloadAttendanceCsv(orderedLogs);
      onNotify?.('success', 'File rekap CSV berhasil diunduh.');
    } catch {
      onNotify?.('error', 'Gagal mengunduh file CSV. Silakan coba lagi.');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await downloadAttendancePdf({
        profile,
        summary,
        orderedLogs,
        generatedDateLabel,
      });
      onNotify?.('success', 'Laporan PDF berhasil diunduh.');
    } catch {
      onNotify?.('error', 'Gagal membuat file PDF. Silakan coba lagi.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDownloadHtml = () => {
    if (exportingHtml) return;
    setExportingHtml(true);
    try {
      downloadAttendanceHtml({
        profile,
        summary,
        orderedLogs,
        generatedDateLabel,
      });
      onNotify?.('success', 'Laporan HTML berhasil diunduh.');
    } catch {
      onNotify?.('error', 'Gagal mengunduh file HTML. Silakan coba lagi.');
    } finally {
      setExportingHtml(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            Rekap &amp; Laporan
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Unduh laporan resmi format PDF A4 atau ekspor data kehadiran ke CSV.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={logs.length === 0 || exportingCsv}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 h-10 sm:h-9 text-xs font-medium rounded-md border border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            {exportingCsv ? (
              <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{exportingCsv ? 'Mengunduh...' : 'Unduh CSV'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 h-10 sm:h-9 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 shrink-0" />
            <span>Unduh Laporan</span>
          </button>
        </div>
      </div>

      {/* Pixel-Perfect 1px Hairline Summary Grid (2x2 HP, 4x1 Tablet & Desktop) */}
      <div className="border border-[var(--border-main)] rounded-lg overflow-hidden bg-[var(--border-main)] grid grid-cols-2 md:grid-cols-4 gap-px">
        <div className="bg-[var(--bg-surface)] p-3.5 sm:p-5 space-y-1 min-w-0">
          <p className="text-xs text-[var(--text-muted)] truncate">Hadir / Target</p>
          <p className="text-base sm:text-lg font-semibold font-mono-num text-[var(--text-primary)]">
            {summary.attendedDays}/{summary.targetDays}
            <span className="text-xs font-sans font-normal text-[var(--text-muted)] ml-1">
              hari
            </span>
          </p>
        </div>
        <div className="bg-[var(--bg-surface)] p-3.5 sm:p-5 space-y-1 min-w-0">
          <p className="text-xs text-[var(--text-muted)] truncate">Total Jam</p>
          <p className="text-base sm:text-lg font-semibold font-mono-num text-[var(--text-primary)] truncate">
            {formatDuration(summary.totalMinutes)}
          </p>
        </div>
        <div className="bg-[var(--bg-surface)] p-3.5 sm:p-5 space-y-1 min-w-0">
          <p className="text-xs text-[var(--text-muted)] truncate">Sebaran Mode</p>
          <p className="text-xs sm:text-sm font-medium font-mono-num text-[var(--text-primary)] pt-1 truncate">
            WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
          </p>
        </div>
        <div className="bg-[var(--bg-surface)] p-3.5 sm:p-5 space-y-1 min-w-0">
          <p className="text-xs text-[var(--text-muted)] truncate">Telat / Izin</p>
          <p className="text-xs sm:text-sm font-medium font-mono-num text-[var(--text-primary)] pt-1 truncate">
            {summary.lateDays} telat · {summary.leaveDays} izin
          </p>
        </div>
      </div>

      {/* Table / Responsive Card List */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden">
        {/* Mobile List */}
        <div className="md:hidden divide-y divide-[var(--border-subtle)]">
          {logs.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-[var(--text-muted)]">
              Belum ada riwayat presensi KP untuk dirangkum.
            </div>
          ) : (
            logs.map((log) => {
              const st = getStatusMeta(log.status);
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
                        {formatTimeRange(log.checkInTime, log.checkOutTime)}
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
                </div>
              );
            })
          )}
        </div>

        {/* Tablet & Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[11px] font-medium text-[var(--text-muted)]">
                <th className="py-2.5 px-3.5 lg:px-4">Tanggal</th>
                <th className="py-2.5 px-3 lg:px-4 text-center">Hari</th>
                <th className="py-2.5 px-3 lg:px-4 text-center">Mode</th>
                <th className="py-2.5 px-3 lg:px-4 text-center">Status</th>
                <th className="py-2.5 px-3 lg:px-4 text-center">Jam</th>
                <th className="py-2.5 px-3 lg:px-4 text-center">Durasi</th>
                <th className="py-2.5 px-3.5 lg:px-4">Catatan Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-[var(--text-muted)]">
                    Belum ada riwayat presensi KP untuk dirangkum.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-2.5 px-3.5 lg:px-4 font-mono-num whitespace-nowrap font-medium text-[var(--text-primary)]">
                      {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                    </td>
                    <td className="py-2.5 px-3 lg:px-4 font-mono-num whitespace-nowrap text-center text-[var(--text-muted)]">
                      #{log.dayNumber}
                    </td>
                    <td className="py-2.5 px-3 lg:px-4 whitespace-nowrap text-center text-[var(--text-secondary)]">
                      {getWorkModeShort(log.workMode)}
                    </td>
                    <td className="py-2.5 px-3 lg:px-4 whitespace-nowrap text-center">
                      <span className={`font-medium ${getStatusMeta(log.status).textClass}`}>
                        {getStatusMeta(log.status).label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 lg:px-4 text-center font-mono-num whitespace-nowrap text-[var(--text-primary)]">
                      {formatTimeRange(log.checkInTime, log.checkOutTime)}
                    </td>
                    <td className="py-2.5 px-3 lg:px-4 text-center font-mono-num whitespace-nowrap text-[var(--text-muted)]">
                      {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                    </td>
                    <td className="py-2.5 px-3.5 lg:px-4 text-[var(--text-secondary)]">
                      {log.activityNote || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Unduh Laporan Modal (PDF & HTML — No Print Dialog) */}
      <AnimatePresence>
        {showReportModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="download-report-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowReportModal(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 4 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-4xl min-w-0 max-h-[86dvh] sm:max-h-[90dvh] bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden flex flex-col"
            >
              {/* Fixed Modal Action Bar */}
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div className="min-w-0 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      id="download-report-title"
                      className="text-sm font-semibold text-[var(--text-primary)]"
                    >
                      Unduh Laporan KP
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Unduh dokumen resmi ukuran A4 dalam format PDF atau HTML.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="sm:hidden w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
                    aria-label="Tutup"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    disabled={exportingHtml}
                    onClick={handleDownloadHtml}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 h-10 sm:h-8 text-xs font-medium rounded-md border border-[var(--border-input)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {exportingHtml ? (
                      <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
                    ) : (
                      <Code2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{exportingHtml ? 'Menyiapkan...' : 'Unduh HTML'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={exportingPdf}
                    onClick={handleDownloadPdf}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 h-10 sm:h-8 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60 text-[var(--btn-primary-text)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {exportingPdf ? (
                      <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{exportingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="hidden sm:inline-flex items-center justify-center gap-1 px-2.5 h-8 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    aria-label="Tutup pratinjau laporan"
                  >
                    <X className="w-4 h-4" />
                    <span>Tutup</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Preview Body */}
              <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3 sm:p-5 bg-[var(--bg-canvas)]">
                {/* A4 White Document Preview */}
                <div className="bg-white text-[#0A0A0A] rounded-lg p-4 sm:p-8 md:p-10 border border-[#E5E5E5] overflow-x-hidden">
                <div className="border-b border-neutral-300 pb-4 mb-5">
                  <h2 className="text-base sm:text-lg font-bold text-[#0A0A0A] leading-snug">
                    Laporan Kehadiran &amp; Logbook Kerja Praktik (KP)
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-neutral-700 mt-1">
                    {UNIVERSITY_NAME}
                  </p>
                  <p className="text-xs sm:text-sm text-neutral-700 mt-2 leading-relaxed">
                    <span className="font-semibold">{profile?.displayName || 'Peserta KP'}</span>
                    {profile?.nim ? ` · NIM ${profile.nim}` : ''}
                    {profile?.instansi ? ` · ${profile.instansi}` : ''}
                    {profile?.divisi ? ` (${profile.divisi})` : ''}
                  </p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-600 mt-1.5">
                    {profile?.pembimbing && (
                      <span>Pembimbing Lapangan: {profile.pembimbing}</span>
                    )}
                    <span>Tanggal Unduh: {generatedDateLabel}</span>
                  </div>
                </div>

                {/* Summary Boxes */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mb-5">
                  <div className="border border-neutral-200 rounded p-2.5 sm:p-3">
                    <p className="text-[11px] text-neutral-500">Hadir / Target</p>
                    <p className="text-xs sm:text-sm font-bold font-mono-num text-[#0A0A0A] mt-0.5">
                      {summary.attendedDays} / {summary.targetDays} hari
                    </p>
                  </div>
                  <div className="border border-neutral-200 rounded p-2.5 sm:p-3">
                    <p className="text-[11px] text-neutral-500">Total Jam Kerja</p>
                    <p className="text-xs sm:text-sm font-bold font-mono-num text-[#0A0A0A] mt-0.5">
                      {formatDuration(summary.totalMinutes)}
                    </p>
                  </div>
                  <div className="border border-neutral-200 rounded p-2.5 sm:p-3">
                    <p className="text-[11px] text-neutral-500">Sebaran Mode</p>
                    <p className="text-[11px] sm:text-xs font-semibold font-mono-num text-[#0A0A0A] mt-1">
                      WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
                    </p>
                  </div>
                  <div className="border border-neutral-200 rounded p-2.5 sm:p-3">
                    <p className="text-[11px] text-neutral-500">Terlambat / Izin</p>
                    <p className="text-[11px] sm:text-xs font-semibold font-mono-num text-[#0A0A0A] mt-1">
                      {summary.lateDays} telat · {summary.leaveDays} izin
                    </p>
                  </div>
                </div>

                {/* Mobile-friendly Log Preview inside A4 Modal */}
                <div className="md:hidden space-y-2.5">
                  <p className="text-[11px] text-neutral-500">
                    Pratinjau ringkas ({orderedLogs.length} entri · PDF &amp; HTML diunduh dalam
                    tabel A4 lengkap):
                  </p>
                  {orderedLogs.length === 0 ? (
                    <div className="border border-neutral-200 rounded p-5 text-center text-xs text-neutral-500">
                      Belum ada riwayat presensi KP.
                    </div>
                  ) : (
                    <div className="border border-neutral-200 rounded-md divide-y divide-neutral-200 overflow-hidden">
                      {orderedLogs.map((log) => (
                        <div key={log.id} className="p-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num font-semibold text-[#0A0A0A] truncate">
                              {getDayNameForDate(log.date)}, {formatDateID(log.date)} · #
                              {log.dayNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-[11px] font-medium text-neutral-700 shrink-0">
                              {getStatusMeta(log.status).label}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-px rounded border border-neutral-200 bg-neutral-200 overflow-hidden text-center">
                            <div className="bg-neutral-50 px-1.5 py-1.5">
                              <p className="text-[10px] text-neutral-500">Mode</p>
                              <p className="text-[11px] font-semibold text-[#0A0A0A] mt-0.5">
                                {getWorkModeShort(log.workMode)}
                              </p>
                            </div>
                            <div className="bg-neutral-50 px-1.5 py-1.5">
                              <p className="text-[10px] text-neutral-500">Jam</p>
                              <p className="text-[11px] font-mono-num font-semibold text-[#0A0A0A] mt-0.5 whitespace-nowrap">
                                {formatTimeRange(log.checkInTime, log.checkOutTime)}
                              </p>
                            </div>
                            <div className="bg-neutral-50 px-1.5 py-1.5">
                              <p className="text-[10px] text-neutral-500">Durasi</p>
                              <p className="text-[11px] font-mono-num font-semibold text-[#0A0A0A] mt-0.5">
                                {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                              </p>
                            </div>
                          </div>

                          {log.activityNote && (
                            <p className="text-xs text-neutral-700 leading-relaxed">
                              {log.activityNote}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tablet & Desktop Full Table Preview */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-neutral-100 text-neutral-700">
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold">
                          Tanggal
                        </th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold text-center">
                          Hari
                        </th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold text-center">
                          Mode
                        </th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold text-center">
                          Status
                        </th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold text-center">
                          Jam
                        </th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold text-center">
                          Durasi
                        </th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold">
                          Catatan Aktivitas
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderedLogs.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="border border-neutral-300 py-6 px-3 text-center text-neutral-500"
                          >
                            Belum ada riwayat presensi KP untuk diunduh.
                          </td>
                        </tr>
                      ) : (
                        orderedLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="border border-neutral-300 py-2 px-2.5 font-mono-num whitespace-nowrap">
                              {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 font-mono-num text-center whitespace-nowrap">
                              #{log.dayNumber}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 text-center whitespace-nowrap">
                              {getWorkModeShort(log.workMode)}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 text-center whitespace-nowrap">
                              {getStatusMeta(log.status).label}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 text-center font-mono-num whitespace-nowrap">
                              {formatTimeRange(log.checkInTime, log.checkOutTime)}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 text-center font-mono-num whitespace-nowrap">
                              {log.durationMinutes > 0
                                ? formatDuration(log.durationMinutes)
                                : '—'}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5">
                              {log.activityNote || '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-4 sm:gap-8 mt-7 sm:mt-10 pt-4 text-[11px] sm:text-xs text-neutral-700 text-center">
                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-medium">Pembimbing Lapangan</p>
                    <div className="mt-12 sm:mt-14 pt-1.5 border-t border-neutral-400 max-w-[180px] sm:max-w-[200px] mx-auto font-semibold text-[#0A0A0A] truncate">
                      {profile?.pembimbing || '................................'}
                    </div>
                  </div>
                  <div>
                    <p>{generatedDateLabel}</p>
                    <p className="font-medium">Peserta Kerja Praktik</p>
                    <div className="mt-12 sm:mt-14 pt-1.5 border-t border-neutral-400 max-w-[180px] sm:max-w-[200px] mx-auto font-semibold text-[#0A0A0A] truncate">
                      {profile?.displayName || '................................'}
                    </div>
                  </div>
                </div>
              </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
