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
} from '@/types';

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
        ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:#71717a;">Belum ada riwayat absensi KP.</td></tr>`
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
    body { font-family: system-ui, -apple-system, sans-serif; color: #0a0a0a; background: #fafafa; margin: 0; padding: 24px; line-height: 1.5; }
    .toolbar { max-width: 900px; margin: 0 auto 16px; display: flex; justify-content: flex-end; gap: 8px; }
    .btn { background: #0a0a0a; color: #fff; border: 0; padding: 9px 14px; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer; }
    .sheet { max-width: 900px; margin: 0 auto; background: #fff; border: 1px solid #e5e5e5; border-radius: 8px; padding: 32px; }
    h1 { font-size: 19px; margin: 0 0 6px; }
    .meta { font-size: 13px; color: #52525b; margin: 0 0 20px; padding-bottom: 14px; border-bottom: 1px solid #e5e5e5; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .stat { border: 1px solid #e5e5e5; border-radius: 6px; padding: 10px 12px; }
    .stat-label { font-size: 11px; color: #71717a; }
    .stat-value { font-size: 14px; font-weight: 600; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #d4d4d8; padding: 7px 9px; text-align: left; vertical-align: top; }
    th { background: #f4f4f5; font-weight: 600; color: #27272a; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 36px; font-size: 12px; text-align: center; }
    .sign-line { margin-top: 56px; border-top: 1px solid #71717a; padding-top: 6px; font-weight: 600; }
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
    <p style="font-size:13px;font-weight:600;color:#0a0a0a;margin:0 0 12px;">${escapeHtml(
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
      <div class="stat"><div class="stat-label">Terlambat / Izin</div><div class="stat-value">${escapeHtml(summary.lateDays)} telat &middot; ${escapeHtml(summary.leaveDays)} izin/sakit</div></div>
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
    <div className="space-y-5">
      {!showPrintPreview && (
        <div className="hidden print:block border-b border-neutral-300 pb-4 mb-6">
          <h1 className="text-xl font-bold">Laporan Kehadiran &amp; Logbook Kerja Praktik (KP)</h1>
          <p className="text-sm font-medium text-neutral-700 mt-0.5">{UNIVERSITY_NAME}</p>
          <p className="text-sm mt-1">
            {profile?.displayName}
            {profile?.nim ? ` · NIM ${profile.nim}` : ''}
            {profile?.instansi ? ` · ${profile.instansi}` : ''}
            {profile?.divisi ? ` (${profile.divisi})` : ''}
          </p>
          {profile?.pembimbing && (
            <p className="text-xs mt-1 text-neutral-600">
              Pembimbing Lapangan: {profile.pembimbing}
            </p>
          )}
        </div>
      )}

      <div className={showPrintPreview ? 'space-y-5 no-print' : 'space-y-5'}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 no-print">
          <div>
            <h1 className="text-xl font-semibold text-[#0A0A0A] dark:text-white">
              Rekap &amp; Ekspor Laporan
            </h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              Unduh CSV atau buka pratinjau cetak laporan resmi ukuran A4.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => setShowPrintPreview(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#111111] text-[#0A0A0A] dark:text-[#EDEDED] hover:bg-neutral-50 dark:hover:bg-[#1A1A1A] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>Pratinjau Cetak</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={logs.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] disabled:opacity-50 text-white dark:text-[#0A0A0A] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Unduh CSV</span>
            </button>
          </div>
        </div>

        {/* Pixel-Perfect 1px Hairline Summary Grid */}
        <div className="border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden bg-[#EAEAEA] dark:bg-[#222222] grid grid-cols-2 lg:grid-cols-4 gap-px print-only-light">
          <div className="bg-white dark:bg-[#111111] p-4 sm:p-5 space-y-1">
            <p className="text-xs text-neutral-500">Hadir / Target</p>
            <p className="text-lg font-semibold font-mono-num text-[#0A0A0A] dark:text-white print:text-black">
              {summary.attendedDays}/{summary.targetDays}
              <span className="text-xs font-sans font-normal text-neutral-500 ml-1">hari</span>
            </p>
          </div>
          <div className="bg-white dark:bg-[#111111] p-4 sm:p-5 space-y-1">
            <p className="text-xs text-neutral-500">Total Jam</p>
            <p className="text-lg font-semibold font-mono-num text-[#0A0A0A] dark:text-white print:text-black truncate">
              {formatDuration(summary.totalMinutes)}
            </p>
          </div>
          <div className="bg-white dark:bg-[#111111] p-4 sm:p-5 space-y-1">
            <p className="text-xs text-neutral-500">Sebaran Mode</p>
            <p className="text-sm font-medium font-mono-num text-[#0A0A0A] dark:text-white print:text-black pt-1 truncate">
              WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
            </p>
          </div>
          <div className="bg-white dark:bg-[#111111] p-4 sm:p-5 space-y-1">
            <p className="text-xs text-neutral-500">Telat / Izin</p>
            <p className="text-sm font-medium font-mono-num text-[#0A0A0A] dark:text-white print:text-black pt-1 truncate">
              {summary.lateDays} telat · {summary.leaveDays} izin
            </p>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden print-only-light">
          <div className="md:hidden print:hidden divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F]">
            {logs.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-neutral-500">
                Belum ada riwayat absensi KP untuk dirangkum.
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="p-4 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-num text-xs font-medium text-[#0A0A0A] dark:text-white">
                      {getDayNameForDate(log.date)}, {formatDateID(log.date)} · #{log.dayNumber}
                    </span>
                    <span className={`text-xs ${getStatusMeta(log.status).textClass}`}>
                      {getStatusMeta(log.status).label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num text-neutral-500">
                    <span>
                      {getWorkModeShort(log.workMode)} ·{' '}
                      {log.checkInTime ? `${log.checkInTime}–${log.checkOutTime || '...'}` : '—'}
                    </span>
                    <span>
                      {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                    </span>
                  </div>
                  {log.activityNote && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 pt-0.5">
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
                <tr className="border-b border-[#EAEAEA] dark:border-[#1F1F1F] bg-[#FAFAFA] dark:bg-[#141414] print:bg-neutral-100 text-[11px] font-medium text-neutral-500 print:text-neutral-700">
                  <th className="py-2.5 px-4">Tanggal</th>
                  <th className="py-2.5 px-4">Hari</th>
                  <th className="py-2.5 px-4">Mode</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Jam</th>
                  <th className="py-2.5 px-4 text-right">Durasi</th>
                  <th className="py-2.5 px-4">Catatan Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F] text-xs">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 px-4 text-center text-neutral-500">
                      Belum ada riwayat absensi KP untuk dirangkum.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-[#FAFAFA] dark:hover:bg-[#151515] transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono-num whitespace-nowrap font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                        {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num whitespace-nowrap text-neutral-500">
                        #{log.dayNumber}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap text-neutral-600 dark:text-neutral-400">
                        {getWorkModeShort(log.workMode)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className={`font-medium ${getStatusMeta(log.status).textClass}`}>
                          {getStatusMeta(log.status).label}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num whitespace-nowrap text-[#0A0A0A] dark:text-[#EDEDED]">
                        {log.checkInTime ? `${log.checkInTime}–${log.checkOutTime || '...'}` : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num whitespace-nowrap text-neutral-500">
                        {log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-neutral-600 dark:text-neutral-400">
                        {log.activityNote || '—'}
                      </td>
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
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] overflow-y-auto p-3 sm:p-6 print:static print:bg-white print:p-0"
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-4xl mx-auto space-y-4 print:max-w-none"
            >
              <div className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#262626] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
                    Pratinjau Cetak Laporan KP
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Cetak langsung ke PDF atau unduh berkas HTML siap cetak.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadPrintableHtml}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>Unduh HTML</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white hover:bg-neutral-50 dark:hover:bg-[#1A1A1A] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span>Print / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrintPreview(false)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 h-8 text-xs text-neutral-500 hover:text-black dark:hover:text-white cursor-pointer"
                    aria-label="Tutup pratinjau cetak"
                  >
                    <X className="w-4 h-4" />
                    <span>Tutup</span>
                  </button>
                </div>
              </div>

              <div className="bg-white text-[#0A0A0A] rounded-lg p-5 sm:p-10 border border-[#E5E5E5] print:border-0 print:rounded-none print:p-0">
                <div className="border-b border-neutral-300 pb-4 mb-6">
                  <h2 className="text-lg font-bold text-[#0A0A0A]">
                    Laporan Kehadiran &amp; Logbook Kerja Praktik (KP)
                  </h2>
                  <p className="text-sm font-medium text-neutral-700 mt-0.5">{UNIVERSITY_NAME}</p>
                  <p className="text-sm text-neutral-700 mt-2">
                    <span className="font-semibold">{profile?.displayName || 'Peserta KP'}</span>
                    {profile?.nim ? ` · NIM ${profile.nim}` : ''}
                    {profile?.instansi ? ` · ${profile.instansi}` : ''}
                    {profile?.divisi ? ` (${profile.divisi})` : ''}
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-neutral-600 mt-1.5">
                    {profile?.pembimbing && (
                      <span>Pembimbing Lapangan: {profile.pembimbing}</span>
                    )}
                    <span>Tanggal Cetak: {generatedDateLabel}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                  <div className="border border-neutral-200 rounded p-3">
                    <p className="text-[11px] text-neutral-500">Hadir / Target</p>
                    <p className="text-sm font-bold font-mono-num text-[#0A0A0A] mt-0.5">
                      {summary.attendedDays} / {summary.targetDays} hari
                    </p>
                  </div>
                  <div className="border border-neutral-200 rounded p-3">
                    <p className="text-[11px] text-neutral-500">Total Jam Kerja</p>
                    <p className="text-sm font-bold font-mono-num text-[#0A0A0A] mt-0.5">
                      {formatDuration(summary.totalMinutes)}
                    </p>
                  </div>
                  <div className="border border-neutral-200 rounded p-3">
                    <p className="text-[11px] text-neutral-500">Sebaran Mode</p>
                    <p className="text-xs font-semibold font-mono-num text-[#0A0A0A] mt-1">
                      WFO {summary.wfoDays} · WFH {summary.wfhDays} · Lap {summary.fieldDays}
                    </p>
                  </div>
                  <div className="border border-neutral-200 rounded p-3">
                    <p className="text-[11px] text-neutral-500">Terlambat / Izin</p>
                    <p className="text-xs font-semibold font-mono-num text-[#0A0A0A] mt-1">
                      {summary.lateDays} telat · {summary.leaveDays} izin/sakit
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-neutral-100 text-neutral-700">
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold">
                          Tanggal
                        </th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold">Hari</th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold">Mode</th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold">
                          Status
                        </th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold text-right">
                          Jam
                        </th>
                        <th className="border border-neutral-300 py-2 px-2.5 font-semibold text-right">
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
                            Belum ada riwayat absensi KP untuk dicetak.
                          </td>
                        </tr>
                      ) : (
                        orderedLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="border border-neutral-300 py-2 px-2.5 font-mono-num whitespace-nowrap">
                              {getDayNameForDate(log.date)}, {formatDateID(log.date)}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 font-mono-num whitespace-nowrap">
                              #{log.dayNumber}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 whitespace-nowrap">
                              {getWorkModeShort(log.workMode)}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 whitespace-nowrap">
                              {getStatusMeta(log.status).label}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 text-right font-mono-num whitespace-nowrap">
                              {log.checkInTime
                                ? `${log.checkInTime}–${log.checkOutTime || '...'}`
                                : '—'}
                            </td>
                            <td className="border border-neutral-300 py-2 px-2.5 text-right font-mono-num whitespace-nowrap">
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

                <div className="grid grid-cols-2 gap-4 sm:gap-8 mt-8 sm:mt-10 pt-4 text-xs text-neutral-700 text-center">
                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-medium">Pembimbing Lapangan</p>
                    <div className="mt-14 pt-1.5 border-t border-neutral-400 max-w-[200px] mx-auto font-semibold text-[#0A0A0A]">
                      {profile?.pembimbing || '................................'}
                    </div>
                  </div>
                  <div>
                    <p>{generatedDateLabel}</p>
                    <p className="font-medium">Peserta Kerja Praktik</p>
                    <div className="mt-14 pt-1.5 border-t border-neutral-400 max-w-[200px] mx-auto font-semibold text-[#0A0A0A]">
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
