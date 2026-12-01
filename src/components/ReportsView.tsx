import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, FileText, Printer, X } from 'lucide-react';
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
      getDayNameForDate(l.date),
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
      orderedLogs.length === 0
        ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">Belum ada riwayat absensi KP.</td></tr>`
        : orderedLogs
            .map(
              (log) => `
          <tr>
            <td style="white-space:nowrap;font-family:monospace;">${escapeHtml(
              `${getDayNameForDate(log.date)}, ${formatDateID(log.date)}`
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
    body { font-family: system-ui, -apple-system, sans-serif; color: #171614; background: #f6f5f0; margin: 0; padding: 24px; line-height: 1.5; }
    .toolbar { max-width: 900px; margin: 0 auto 16px; display: flex; justify-content: flex-end; gap: 8px; }
    .btn { background: #171614; color: #fff; border: 0; padding: 10px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; }
    .sheet { max-width: 900px; margin: 0 auto; background: #fff; border: 1px solid #d6d3cb; border-radius: 10px; padding: 36px; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .meta { font-size: 13px; color: #57534e; margin: 0 0 20px; padding-bottom: 14px; border-bottom: 1px solid #e5e2d9; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
    .stat { border: 1px solid #e5e2d9; border-radius: 8px; padding: 10px 12px; }
    .stat-label { font-size: 11px; color: #78716c; }
    .stat-value { font-size: 15px; font-weight: 700; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #d6d3cb; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f6f5f0; font-weight: 600; color: #44403c; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 36px; font-size: 12px; text-align: center; }
    .sign-line { margin-top: 56px; border-top: 1px solid #78716c; padding-top: 6px; font-weight: 600; }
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
    <p style="font-size:13px;font-weight:600;color:#44403c;margin:0 0 12px;">${escapeHtml(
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
      {/* Formal Print Header (when printing directly) */}
      {!showPrintPreview && (
        <div className="hidden print:block border-b border-stone-300 pb-4 mb-6">
          <h1 className="text-xl font-bold">Laporan Kehadiran &amp; Logbook Kerja Praktik (KP)</h1>
          <p className="text-sm font-medium text-stone-700 mt-0.5">{UNIVERSITY_NAME}</p>
          <p className="text-sm mt-1">
            {profile?.displayName}
            {profile?.nim ? ` · NIM ${profile.nim}` : ''}
            {profile?.instansi ? ` · ${profile.instansi}` : ''}
            {profile?.divisi ? ` (${profile.divisi})` : ''}
          </p>
          {profile?.pembimbing && (
            <p className="text-xs mt-1 text-stone-600">Pembimbing Lapangan: {profile.pembimbing}</p>
          )}
        </div>
      )}

      <div className={showPrintPreview ? 'space-y-6 no-print' : 'space-y-6'}>
        {/* Header & Actions */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
          <div className="space-y-1">
            <p className="text-[11px] font-mono-num uppercase tracking-[0.1em] text-[#8A847C] dark:text-[#78746C]">
              Dokumen Laporan
            </p>
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#171614] dark:text-[#F2F1EC]">
              Rekap &amp; Ekspor Laporan KP
            </h1>
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A19E95]">
              Unduh rekap rapi ke CSV atau buka lembar pratinjau cetak siap tanda tangan pembimbing.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => setShowPrintPreview(true)}
              className="inline-flex items-center justify-center gap-2 px-4 h-10 text-xs sm:text-sm font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-white dark:bg-[#161614] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] hover:border-[#CFCBC0] dark:hover:border-[#3A3833] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Cetak Laporan</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={logs.length === 0}
              className="inline-flex items-center justify-center gap-2 px-4 h-10 text-xs sm:text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white disabled:opacity-50 text-[#FAF9F6] dark:text-[#141413] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Unduh CSV</span>
            </button>
          </div>
        </header>

        {/* Unified Hairline Summary Bar */}
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none print-only-light">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#EFECE4] dark:divide-[#22211E]">
            <div className="p-4 sm:p-5 space-y-1">
              <p className="text-xs text-[#8A847C] dark:text-[#78746C]">Hadir / Target</p>
              <p className="text-lg sm:text-xl font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC] print:text-stone-900">
                {summary.attendedDays}{' '}
                <span className="text-sm font-normal text-[#8A847C]">/ {summary.targetDays} hari</span>
              </p>
            </div>
            <div className="p-4 sm:p-5 space-y-1">
              <p className="text-xs text-[#8A847C] dark:text-[#78746C]">Total Jam Kerja</p>
              <p className="text-lg sm:text-xl font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC] print:text-stone-900 truncate">
                {formatDuration(summary.totalMinutes)}
              </p>
            </div>
            <div className="p-4 sm:p-5 space-y-1">
              <p className="text-xs text-[#8A847C] dark:text-[#78746C]">Sebaran Mode</p>
              <p className="text-sm sm:text-base font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC] print:text-stone-900 truncate pt-1">
                WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
              </p>
            </div>
            <div className="p-4 sm:p-5 space-y-1">
              <p className="text-xs text-[#8A847C] dark:text-[#78746C]">Terlambat / Izin</p>
              <p className="text-sm sm:text-base font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC] print:text-stone-900 truncate pt-1">
                {summary.lateDays} terlambat · {summary.leaveDays} izin
              </p>
            </div>
          </div>
        </section>

        {/* Ledger Preview Table */}
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none print-only-light">
          {/* Mobile List */}
          <div className="md:hidden print:hidden divide-y divide-[#EFECE4] dark:divide-[#22211E]">
            {logs.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-[#8A847C]">
                Belum ada riwayat absensi KP untuk dirangkum.
              </div>
            ) : (
              logs.map((log) => {
                const st = getStatusMeta(log.status);
                return (
                  <div key={log.id} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono-num text-xs font-medium text-[#171614] dark:text-[#F2F1EC]">
                        {getDayNameForDate(log.date)}, {formatDateID(log.date)} · #{log.dayNumber}
                      </span>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${st.textClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                        {st.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num text-[#8A847C]">
                      <span>
                        {getWorkModeShort(log.workMode)} ·{' '}
                        {log.checkInTime ? `${log.checkInTime}–${log.checkOutTime || '...'}` : '—'}
                      </span>
                      <span>
                        {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                      </span>
                    </div>
                    {log.activityNote && (
                      <p className="text-xs text-[#57534E] dark:text-[#A19E95] leading-relaxed pt-0.5">
                        {log.activityNote}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block print:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFECE4] dark:border-[#22211E] bg-[#FAF9F6] dark:bg-[#121210] print:bg-stone-100 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A847C] dark:text-[#78746C] print:text-stone-700">
                  <th className="py-3 px-5">Tanggal</th>
                  <th className="py-3 px-4">Hari</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Jam</th>
                  <th className="py-3 px-4 text-right">Durasi</th>
                  <th className="py-3 px-5">Catatan Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] dark:divide-[#22211E] text-xs text-[#57534E] dark:text-[#A19E95]">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 px-4 text-center text-[#8A847C]">
                      Belum ada riwayat absensi KP untuk dirangkum.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const st = getStatusMeta(log.status);
                    return (
                      <tr
                        key={log.id}
                        className="hover:bg-[#FAF9F6] dark:hover:bg-[#1B1B18] transition-colors"
                      >
                        <td className="py-3 px-5 font-mono-num whitespace-nowrap text-[#171614] dark:text-[#F2F1EC]">
                          {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                        </td>
                        <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                          #{log.dayNumber}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {getWorkModeShort(log.workMode)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 font-medium ${st.textClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                            {st.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num whitespace-nowrap text-[#171614] dark:text-[#F2F1EC]">
                          {log.checkInTime ? `${log.checkInTime}–${log.checkOutTime || '...'}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num whitespace-nowrap">
                          {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                        </td>
                        <td className="py-3 px-5">{log.activityNote || '—'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Print Preview Modal */}
      <AnimatePresence>
        {showPrintPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 bg-[#171614]/60 dark:bg-black/80 backdrop-blur-[2px] overflow-y-auto p-3 sm:p-6 print:static print:bg-white print:p-0"
          >
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-4xl mx-auto space-y-4 print:max-w-none"
            >
              {/* Modal Toolbar */}
              <div className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#2A2926] shadow-xl rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
                    Pratinjau Cetak Laporan KP
                  </p>
                  {isInIframe && (
                    <p className="text-xs text-[#8A847C] mt-0.5">
                      Pratinjau iframe membatasi dialog print langsung; gunakan Unduh HTML Siap
                      Cetak atau buka di tab browser penuh.
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadPrintableHtml}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white text-[#FAF9F6] dark:text-[#141413] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>Unduh HTML Siap Cetak</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span>Print / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrintPreview(false)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 h-9 text-xs font-medium rounded-xl text-[#8A847C] hover:text-[#171614] dark:hover:text-[#F2F1EC] hover:bg-[#F6F5F0] dark:hover:bg-[#1E1E1B] transition-colors cursor-pointer"
                    aria-label="Tutup pratinjau cetak"
                  >
                    <X className="w-4 h-4" />
                    <span>Tutup</span>
                  </button>
                </div>
              </div>

              {/* Paper Sheet Preview */}
              <div className="bg-white text-[#171614] rounded-2xl p-5 sm:p-10 shadow-2xl border border-[#E5E2D9] print:shadow-none print:border-0 print:rounded-none print:p-0">
                <div className="border-b border-stone-300 pb-4 mb-6">
                  <h2 className="text-xl font-bold text-stone-900">
                    Laporan Kehadiran &amp; Logbook Kerja Praktik (KP)
                  </h2>
                  <p className="text-sm font-medium text-stone-600 mt-0.5">{UNIVERSITY_NAME}</p>
                  <p className="text-sm text-stone-800 mt-2">
                    <span className="font-semibold">{profile?.displayName || 'Peserta KP'}</span>
                    {profile?.nim ? ` · NIM ${profile.nim}` : ''}
                    {profile?.instansi ? ` · ${profile.instansi}` : ''}
                    {profile?.divisi ? ` (${profile.divisi})` : ''}
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-stone-500 mt-1.5">
                    {profile?.pembimbing && (
                      <span>Pembimbing Lapangan: {profile.pembimbing}</span>
                    )}
                    <span>Tanggal Cetak: {generatedDateLabel}</span>
                  </div>
                </div>

                {/* Paper Summary Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                  <div className="border border-stone-200 rounded-lg p-3">
                    <p className="text-[11px] text-stone-500">Hadir / Target</p>
                    <p className="text-sm font-bold font-mono-num text-stone-900 mt-0.5">
                      {summary.attendedDays} / {summary.targetDays} hari
                    </p>
                  </div>
                  <div className="border border-stone-200 rounded-lg p-3">
                    <p className="text-[11px] text-stone-500">Total Jam Kerja</p>
                    <p className="text-sm font-bold font-mono-num text-stone-900 mt-0.5">
                      {formatDuration(summary.totalMinutes)}
                    </p>
                  </div>
                  <div className="border border-stone-200 rounded-lg p-3">
                    <p className="text-[11px] text-stone-500">Sebaran Mode</p>
                    <p className="text-xs font-semibold font-mono-num text-stone-900 mt-1">
                      WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
                    </p>
                  </div>
                  <div className="border border-stone-200 rounded-lg p-3">
                    <p className="text-[11px] text-stone-500">Terlambat / Izin</p>
                    <p className="text-xs font-semibold font-mono-num text-stone-900 mt-1">
                      {summary.lateDays} terlambat · {summary.leaveDays} izin/sakit
                    </p>
                  </div>
                </div>

                {/* Paper Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-stone-100 text-stone-700">
                        <th className="border border-stone-300 py-2 px-2.5 font-semibold">
                          Tanggal
                        </th>
                        <th className="border border-stone-300 py-2 px-2.5 font-semibold">Hari</th>
                        <th className="border border-stone-300 py-2 px-2.5 font-semibold">Mode</th>
                        <th className="border border-stone-300 py-2 px-2.5 font-semibold">
                          Status
                        </th>
                        <th className="border border-stone-300 py-2 px-2.5 font-semibold text-right">
                          Jam
                        </th>
                        <th className="border border-stone-300 py-2 px-2.5 font-semibold text-right">
                          Durasi
                        </th>
                        <th className="border border-stone-300 py-2 px-2.5 font-semibold">
                          Catatan Aktivitas
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderedLogs.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="border border-stone-300 py-6 px-3 text-center text-stone-500"
                          >
                            Belum ada riwayat absensi KP untuk dicetak.
                          </td>
                        </tr>
                      ) : (
                        orderedLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="border border-stone-300 py-2 px-2.5 font-mono-num whitespace-nowrap">
                              {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                            </td>
                            <td className="border border-stone-300 py-2 px-2.5 font-mono-num whitespace-nowrap">
                              #{log.dayNumber}
                            </td>
                            <td className="border border-stone-300 py-2 px-2.5 whitespace-nowrap">
                              {getWorkModeShort(log.workMode)}
                            </td>
                            <td className="border border-stone-300 py-2 px-2.5 whitespace-nowrap">
                              {getStatusMeta(log.status).label}
                            </td>
                            <td className="border border-stone-300 py-2 px-2.5 text-right font-mono-num whitespace-nowrap">
                              {log.checkInTime
                                ? `${log.checkInTime}–${log.checkOutTime || '...'}`
                                : '—'}
                            </td>
                            <td className="border border-stone-300 py-2 px-2.5 text-right font-mono-num whitespace-nowrap">
                              {log.durationMinutes > 0
                                ? formatDuration(log.durationMinutes)
                                : '—'}
                            </td>
                            <td className="border border-stone-300 py-2 px-2.5">
                              {log.activityNote || '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Signature Footer */}
                <div className="grid grid-cols-2 gap-4 sm:gap-8 mt-8 sm:mt-10 pt-4 text-xs text-stone-700 text-center">
                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-medium">Pembimbing Lapangan</p>
                    <div className="mt-14 pt-1.5 border-t border-stone-400 max-w-[200px] mx-auto font-semibold text-stone-900">
                      {profile?.pembimbing || '................................'}
                    </div>
                  </div>
                  <div>
                    <p>{generatedDateLabel}</p>
                    <p className="font-medium">Peserta Kerja Praktik</p>
                    <div className="mt-14 pt-1.5 border-t border-stone-400 max-w-[200px] mx-auto font-semibold text-stone-900">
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
