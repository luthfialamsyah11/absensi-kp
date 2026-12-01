import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, FileText, Printer, X } from 'lucide-react';
import {
  formatDateID,
  formatDuration,
  getStatusMeta,
  getWorkModeShort,
  getWorkScheduleForDate,
  UNIVERSITY_NAME,
  type AttendanceLog,
  type InternshipSummary,
  type UserProfile,
} from '../types';

interface ReportsViewProps {
  profile: UserProfile | null;
  summary: InternshipSummary;
  logs: AttendanceLog[];
}

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '').replace(/\r?\n+/g, ' ').trim();
  if (/[;"\n\r,]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeHtml(value: string | number | undefined | null): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const ReportsView: React.FC<ReportsViewProps> = ({ profile, summary, logs }) => {
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  useEffect(() => {
    if (!showPrintPreview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPrintPreview(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPrintPreview]);

  const isInIframe = useMemo(() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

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
    const header = [
      'No',
      'Hari KP',
      'Tanggal',
      'Hari',
      'Mode Kerja',
      'Status',
      'Jam Masuk',
      'Jam Pulang',
      'Durasi',
      'Durasi (Menit)',
      'Lokasi GPS',
      'Logbook Aktivitas',
    ];
    const rows = orderedLogs.map((l, idx) => [
      idx + 1,
      `Hari ke-${l.dayNumber}`,
      formatDateID(l.date),
      getWorkScheduleForDate(l.date).dayName,
      getWorkModeShort(l.workMode),
      getStatusMeta(l.status).label,
      l.checkInTime || '-',
      l.checkOutTime || '-',
      l.durationMinutes > 0 ? formatDuration(l.durationMinutes) : '-',
      l.durationMinutes || 0,
      l.locationLabel || '-',
      l.activityNote || '-',
    ]);

    const csvContent =
      '\uFEFF' +
      [header, ...rows].map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-absensi-kp-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadPrintableHtml = () => {
    const rowsHtml =
      logs.length === 0
        ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">Belum ada riwayat absensi KP.</td></tr>`
        : logs
            .map(
              (log) => `
          <tr>
            <td style="white-space:nowrap;font-family:monospace;">${escapeHtml(
              `${getWorkScheduleForDate(log.date).dayName}, ${formatDateID(log.date)}`
            )}</td>
            <td style="white-space:nowrap;font-family:monospace;">#${escapeHtml(log.dayNumber)}</td>
            <td style="white-space:nowrap;">${escapeHtml(getWorkModeShort(log.workMode))}</td>
            <td style="white-space:nowrap;">${escapeHtml(getStatusMeta(log.status).label)}</td>
            <td style="white-space:nowrap;text-align:right;font-family:monospace;">${escapeHtml(
              log.checkInTime ? `${log.checkInTime}–${log.checkOutTime || '...'}` : '—'
            )}</td>
            <td style="white-space:nowrap;text-align:right;font-family:monospace;">${escapeHtml(
              log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'
            )}</td>
            <td>${escapeHtml(log.activityNote || '—')}</td>
          </tr>`
            )
            .join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Absensi KP - ${escapeHtml(profile?.displayName || 'Peserta KP')}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 24px; line-height: 1.5; }
    .toolbar { max-width: 900px; margin: 0 auto 16px; display: flex; justify-content: flex-end; gap: 8px; }
    .btn { background: #2563eb; color: #fff; border: 0; padding: 10px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; }
    .sheet { max-width: 900px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 32px; }
    h1 { font-size: 20px; margin: 0 0 6px; }
    .meta { font-size: 13px; color: #475569; margin: 0 0 20px; padding-bottom: 14px; border-bottom: 1px solid #e2e8f0; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
    .stat { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; }
    .stat-label { font-size: 11px; color: #64748b; }
    .stat-value { font-size: 15px; font-weight: 700; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 600; color: #334155; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 36px; font-size: 12px; text-align: center; }
    .sign-line { margin-top: 56px; border-top: 1px solid #64748b; padding-top: 6px; font-weight: 600; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .sheet { border: 0; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">Cetak / Simpan PDF</button>
  </div>
  <div class="sheet">
    <h1>Laporan Kehadiran &amp; Logbook Kerja Praktik (KP)</h1>
    <p style="font-size:13px;font-weight:600;color:#1e293b;margin:0 0 12px;">${escapeHtml(
      UNIVERSITY_NAME
    )}</p>
    <p class="meta">
      <strong>${escapeHtml(profile?.displayName || 'Peserta KP')}</strong>
      ${profile?.nim ? ` &middot; NIM: ${escapeHtml(profile.nim)}` : ''}
      ${profile?.instansi ? ` &middot; Instansi: ${escapeHtml(profile.instansi)}` : ''}
      ${profile?.divisi ? ` (${escapeHtml(profile.divisi)})` : ''}
      ${profile?.pembimbing ? `<br/>Pembimbing Lapangan: ${escapeHtml(profile.pembimbing)}` : ''}
      <br/>Dicetak pada: ${escapeHtml(generatedDateLabel)}
    </p>
    <div class="stats">
      <div class="stat"><div class="stat-label">Hadir / Target</div><div class="stat-value">${escapeHtml(summary.attendedDays)} / ${escapeHtml(summary.targetDays)} hari</div></div>
      <div class="stat"><div class="stat-label">Total Jam Kerja</div><div class="stat-value">${escapeHtml(formatDuration(summary.totalMinutes))}</div></div>
      <div class="stat"><div class="stat-label">Sebaran Mode</div><div class="stat-value">WFO ${escapeHtml(summary.wfoDays)} &middot; WFH ${escapeHtml(summary.wfhDays)} &middot; Lap ${escapeHtml(summary.fieldDays)}</div></div>
      <div class="stat"><div class="stat-label">Terlambat / Izin</div><div class="stat-value">${escapeHtml(summary.lateDays)} terlambat &middot; ${escapeHtml(summary.leaveDays)} izin/sakit</div></div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Tanggal</th>
          <th>Hari</th>
          <th>Mode</th>
          <th>Status</th>
          <th style="text-align:right;">Jam</th>
          <th style="text-align:right;">Durasi</th>
          <th>Catatan Aktivitas</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="signatures">
      <div>
        <div>Mengetahui,<br/>Pembimbing Lapangan</div>
        <div class="sign-line">${escapeHtml(profile?.pembimbing || '........................................')}</div>
      </div>
      <div>
        <div>${escapeHtml(generatedDateLabel)}<br/>Peserta Kerja Praktik</div>
        <div class="sign-line">${escapeHtml(profile?.displayName || '........................................')}</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-absensi-kp-${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      {/* Formal Print Header (only when printing main view directly) */}
      {!showPrintPreview && (
        <div className="hidden print:block border-b border-slate-300 pb-4 mb-6">
          <h1 className="text-xl font-bold">Laporan Kehadiran & Logbook Kerja Praktik (KP)</h1>
          <p className="text-sm font-medium text-slate-700 mt-0.5">{UNIVERSITY_NAME}</p>
          <p className="text-sm mt-1">
            {profile?.displayName}
            {profile?.nim ? ` · NIM ${profile.nim}` : ''}
            {profile?.instansi ? ` · ${profile.instansi}` : ''}
            {profile?.divisi ? ` (${profile.divisi})` : ''}
          </p>
          {profile?.pembimbing && (
            <p className="text-xs mt-1 text-slate-600">Pembimbing Lapangan: {profile.pembimbing}</p>
          )}
        </div>
      )}

      {/* Main Content */}
      <div className={showPrintPreview ? 'space-y-6 no-print' : 'space-y-6'}>
        {/* Header & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
          <div>
            <h1 className="text-xl font-semibold font-display text-slate-900 dark:text-white">
              Rekap KP & Ekspor Laporan
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Unduh rekap rapi ke CSV maupun buka pratinjau cetak laporan resmi KP.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 w-full sm:w-auto shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowPrintPreview(true)}
              className="inline-flex items-center justify-center gap-2 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Cetak Laporan</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleDownloadCsv}
              disabled={logs.length === 0}
              className="inline-flex items-center justify-center gap-2 px-4 h-10 text-xs sm:text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-50 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Unduh CSV</span>
            </motion.button>
          </div>
        </div>

        {/* Summary Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-5 flex flex-col justify-between min-h-[92px] print-only-light">
            <p className="text-xs text-slate-500 dark:text-slate-400">Hadir / Target</p>
            <p className="text-lg sm:text-xl font-semibold font-mono-num text-slate-900 dark:text-white print:text-slate-900 mt-2 leading-snug truncate">
              {summary.attendedDays} / {summary.targetDays} hari
            </p>
          </div>
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-5 flex flex-col justify-between min-h-[92px] print-only-light">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Jam Kerja</p>
            <p className="text-lg sm:text-xl font-semibold font-mono-num text-slate-900 dark:text-white print:text-slate-900 mt-2 leading-snug truncate">
              {formatDuration(summary.totalMinutes)}
            </p>
          </div>
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-5 flex flex-col justify-between min-h-[92px] print-only-light">
            <p className="text-xs text-slate-500 dark:text-slate-400">Sebaran Mode</p>
            <p className="text-sm sm:text-base font-semibold font-mono-num text-slate-900 dark:text-white print:text-slate-900 mt-2 leading-snug truncate">
              WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
            </p>
          </div>
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-5 flex flex-col justify-between min-h-[92px] print-only-light">
            <p className="text-xs text-slate-500 dark:text-slate-400">Terlambat / Izin</p>
            <p className="text-sm sm:text-base font-semibold font-mono-num text-slate-900 dark:text-white print:text-slate-900 mt-2 leading-snug truncate">
              {summary.lateDays} terlambat · {summary.leaveDays} izin
            </p>
          </div>
        </div>

        {/* Printable Table + Mobile Logbook Summary */}
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl overflow-hidden print-only-light">
          {/* Mobile List */}
          <div className="md:hidden print:hidden divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {logs.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada riwayat absensi KP untuk dirangkum.
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-num text-xs font-medium text-slate-900 dark:text-white">
                      {getWorkScheduleForDate(log.date).dayName}, {formatDateID(log.date)} · #
                      {log.dayNumber}
                    </span>
                    <span className={`text-xs font-medium shrink-0 ${getStatusMeta(log.status).textClass}`}>
                      {getStatusMeta(log.status).label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    <span>
                      {getWorkModeShort(log.workMode)} ·{' '}
                      {log.checkInTime ? `${log.checkInTime}–${log.checkOutTime || '...'}` : '—'}
                    </span>
                    <span>{log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}</span>
                  </div>
                  {log.activityNote && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-0.5">
                      {log.activityNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block print:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1320]/60 print:bg-slate-100 text-[11px] font-medium text-slate-500 dark:text-slate-400 print:text-slate-700">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Hari</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Jam</th>
                  <th className="py-3 px-4 text-right">Durasi</th>
                  <th className="py-3 px-4">Catatan Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs text-slate-700 dark:text-slate-200">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 px-4 text-center text-slate-500 dark:text-slate-400">
                      Belum ada riwayat absensi KP untuk dirangkum.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 px-4 font-mono-num whitespace-nowrap text-slate-900 dark:text-white">
                        {getWorkScheduleForDate(log.date).dayName}, {formatDateID(log.date)}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num whitespace-nowrap">
                        #{log.dayNumber}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {getWorkModeShort(log.workMode)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className={`font-medium ${getStatusMeta(log.status).textClass}`}>
                          {getStatusMeta(log.status).label}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num whitespace-nowrap">
                        {log.checkInTime ? `${log.checkInTime}–${log.checkOutTime || '...'}` : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num whitespace-nowrap">
                        {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                      </td>
                      <td className="py-2.5 px-4">{log.activityNote || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Print Preview Modal */}
      <AnimatePresence>
        {showPrintPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 print:static print:bg-white print:p-0"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-4xl mx-auto space-y-4 print:max-w-none"
            >
              {/* Modal Toolbar */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-none rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Pratinjau Cetak Laporan KP
                  </p>
                  {isInIframe && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Pratinjau iframe membatasi dialog print langsung; gunakan Unduh HTML Siap Cetak
                      atau buka di tab browser penuh untuk Cetak/PDF.
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadPrintableHtml}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>Unduh HTML Siap Cetak</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span>Print / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrintPreview(false)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 min-h-[38px] text-xs font-medium rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label="Tutup pratinjau cetak"
                  >
                    <X className="w-4 h-4" />
                    <span>Tutup</span>
                  </button>
                </div>
              </div>

              {/* Paper Sheet Preview */}
              <div className="bg-white text-slate-900 rounded-xl p-4 sm:p-10 shadow-2xl border border-slate-200 print:shadow-none print:border-0 print:rounded-none print:p-0">
                <div className="border-b border-slate-300 pb-4 mb-6">
                  <h2 className="text-xl font-bold font-display text-slate-900">
                    Laporan Kehadiran & Logbook Kerja Praktik (KP)
                  </h2>
                  <p className="text-sm font-medium text-slate-700 mt-0.5">{UNIVERSITY_NAME}</p>
                  <p className="text-sm text-slate-700 mt-2">
                    <span className="font-semibold">{profile?.displayName || 'Peserta KP'}</span>
                    {profile?.nim ? ` · NIM ${profile.nim}` : ''}
                    {profile?.instansi ? ` · ${profile.instansi}` : ''}
                    {profile?.divisi ? ` (${profile.divisi})` : ''}
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 mt-1.5">
                    {profile?.pembimbing && (
                      <span>Pembimbing Lapangan: {profile.pembimbing}</span>
                    )}
                    <span>Tanggal Cetak: {generatedDateLabel}</span>
                  </div>
                </div>

                {/* Paper Summary Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                  <div className="border border-slate-200 rounded-lg p-3">
                    <p className="text-[11px] text-slate-500">Hadir / Target</p>
                    <p className="text-sm font-bold font-mono-num text-slate-900 mt-0.5">
                      {summary.attendedDays} / {summary.targetDays} hari
                    </p>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-3">
                    <p className="text-[11px] text-slate-500">Total Jam Kerja</p>
                    <p className="text-sm font-bold font-mono-num text-slate-900 mt-0.5">
                      {formatDuration(summary.totalMinutes)}
                    </p>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-3">
                    <p className="text-[11px] text-slate-500">Sebaran Mode</p>
                    <p className="text-xs font-semibold font-mono-num text-slate-900 mt-1">
                      WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
                    </p>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-3">
                    <p className="text-[11px] text-slate-500">Terlambat / Izin</p>
                    <p className="text-xs font-semibold font-mono-num text-slate-900 mt-1">
                      {summary.lateDays} terlambat · {summary.leaveDays} izin/sakit
                    </p>
                  </div>
                </div>

                {/* Paper Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="border border-slate-300 py-2 px-2.5 font-semibold">
                          Tanggal
                        </th>
                        <th className="border border-slate-300 py-2 px-2.5 font-semibold">Hari</th>
                        <th className="border border-slate-300 py-2 px-2.5 font-semibold">Mode</th>
                        <th className="border border-slate-300 py-2 px-2.5 font-semibold">
                          Status
                        </th>
                        <th className="border border-slate-300 py-2 px-2.5 font-semibold text-right">
                          Jam
                        </th>
                        <th className="border border-slate-300 py-2 px-2.5 font-semibold text-right">
                          Durasi
                        </th>
                        <th className="border border-slate-300 py-2 px-2.5 font-semibold">
                          Catatan Aktivitas
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="border border-slate-300 py-6 px-3 text-center text-slate-500"
                          >
                            Belum ada riwayat absensi KP untuk dicetak.
                          </td>
                        </tr>
                      ) : (
                        logs.map((log) => (
                          <tr key={log.id}>
                            <td className="border border-slate-300 py-2 px-2.5 font-mono-num whitespace-nowrap">
                              {getWorkScheduleForDate(log.date).dayName}, {formatDateID(log.date)}
                            </td>
                            <td className="border border-slate-300 py-2 px-2.5 font-mono-num whitespace-nowrap">
                              #{log.dayNumber}
                            </td>
                            <td className="border border-slate-300 py-2 px-2.5 whitespace-nowrap">
                              {getWorkModeShort(log.workMode)}
                            </td>
                            <td className="border border-slate-300 py-2 px-2.5 whitespace-nowrap">
                              {getStatusMeta(log.status).label}
                            </td>
                            <td className="border border-slate-300 py-2 px-2.5 text-right font-mono-num whitespace-nowrap">
                              {log.checkInTime
                                ? `${log.checkInTime}–${log.checkOutTime || '...'}`
                                : '—'}
                            </td>
                            <td className="border border-slate-300 py-2 px-2.5 text-right font-mono-num whitespace-nowrap">
                              {log.durationMinutes > 0
                                ? formatDuration(log.durationMinutes)
                                : '—'}
                            </td>
                            <td className="border border-slate-300 py-2 px-2.5">
                              {log.activityNote || '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Signature Footer */}
                <div className="grid grid-cols-2 gap-4 sm:gap-8 mt-8 sm:mt-10 pt-4 text-xs text-slate-700 text-center">
                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-medium">Pembimbing Lapangan</p>
                    <div className="mt-14 pt-1.5 border-t border-slate-400 max-w-[200px] mx-auto font-semibold text-slate-900">
                      {profile?.pembimbing || '................................'}
                    </div>
                  </div>
                  <div>
                    <p>{generatedDateLabel}</p>
                    <p className="font-medium">Peserta Kerja Praktik</p>
                    <div className="mt-14 pt-1.5 border-t border-slate-400 max-w-[200px] mx-auto font-semibold text-slate-900">
                      {profile?.displayName || '................................'}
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
