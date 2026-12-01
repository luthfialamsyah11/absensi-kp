import type { jsPDF as JsPDFType } from 'jspdf';
import type { autoTable as AutoTableFn } from 'jspdf-autotable';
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

type PdfLibs = {
  jsPDF: typeof JsPDFType;
  autoTable: typeof AutoTableFn;
};

let cachedPdfLibs: PdfLibs | null = null;
let pdfLibsPromise: Promise<PdfLibs> | null = null;

/**
 * Preload jsPDF + jspdf-autotable ahead of user tap so PDF generation
 * can execute synchronously inside the mobile user-gesture window.
 */
export function preloadPdfLibs(): Promise<PdfLibs> {
  if (cachedPdfLibs) return Promise.resolve(cachedPdfLibs);
  if (!pdfLibsPromise) {
    pdfLibsPromise = Promise.all([import('jspdf'), import('jspdf-autotable')]).then(
      ([jspdfMod, autoTableMod]) => {
        const libs: PdfLibs = {
          jsPDF: jspdfMod.jsPDF,
          autoTable: autoTableMod.autoTable ?? autoTableMod.default,
        };
        cachedPdfLibs = libs;
        return libs;
      }
    );
  }
  return pdfLibsPromise;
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

export function formatTimeRange(checkInTime: string, checkOutTime: string): string {
  if (!checkInTime) return '—';
  return `${checkInTime} – ${checkOutTime || '...'}`;
}

/**
 * Synchronous cross-device file download helper for Desktop, Android Chrome,
 * iOS Safari, and Tablets. Triggers <a download> immediately inside the click
 * gesture and keeps the Object URL alive for 60s so mobile download managers
 * finish reading without aborting.
 */
export function downloadBlobSync(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';

  const supportsDownload = typeof a.download === 'string';
  if (!supportsDownload) {
    a.target = '_blank';
  }

  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

export function downloadAttendanceCsv(orderedLogs: AttendanceLog[]): string {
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
    '\uFEFF' + [header, ...rows].map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');

  const filename = `rekap-presensi-kp-${new Date().toISOString().slice(0, 10)}.csv`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlobSync(blob, filename);
  return filename;
}

function buildPdfBlob(
  libs: PdfLibs,
  params: {
    profile: UserProfile | null;
    summary: InternshipSummary;
    orderedLogs: AttendanceLog[];
    generatedDateLabel: string;
  }
): Blob {
  const { profile, summary, orderedLogs, generatedDateLabel } = params;
  const { jsPDF, autoTable } = libs;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  // Document Header
  let y = 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('Laporan Kehadiran & Logbook Kerja Praktik (KP)', marginX, y);

  y += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.text(UNIVERSITY_NAME, marginX, y);

  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);

  const identityParts = [
    profile?.displayName || 'Peserta KP',
    profile?.nim ? `NIM ${profile.nim}` : '',
    profile?.instansi || '',
    profile?.divisi ? `(${profile.divisi})` : '',
  ].filter(Boolean);

  const identityLines = doc.splitTextToSize(identityParts.join('  ·  '), contentWidth) as string[];
  doc.text(identityLines, marginX, y);
  y += identityLines.length * 4.2;

  const subMetaParts = [
    profile?.pembimbing ? `Pembimbing Lapangan: ${profile.pembimbing}` : '',
    `Tanggal Unduh: ${generatedDateLabel}`,
  ].filter(Boolean);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(subMetaParts.join('   |   '), marginX, y);
  y += 3.5;

  // Header Divider
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 5;

  // 4-Box Summary Strip
  const boxGap = 3;
  const boxWidth = (contentWidth - boxGap * 3) / 4;
  const boxHeight = 14.5;
  const summaryBoxes = [
    {
      label: 'Hadir / Target',
      value: `${summary.attendedDays} / ${summary.targetDays} hari`,
    },
    {
      label: 'Total Jam Kerja',
      value: formatDuration(summary.totalMinutes),
    },
    {
      label: 'Sebaran Mode',
      value: `WFO ${summary.wfoDays} · WFH ${summary.wfhDays} · Lap ${summary.fieldDays}`,
    },
    {
      label: 'Terlambat / Izin',
      value: `${summary.lateDays} telat · ${summary.leaveDays} izin`,
    },
  ];

  summaryBoxes.forEach((box, idx) => {
    const x = marginX + idx * (boxWidth + boxGap);
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, y, boxWidth, boxHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(box.label, x + 2.8, y + 4.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const valText = doc.splitTextToSize(box.value, boxWidth - 5.6)[0] || box.value;
    doc.text(valText, x + 2.8, y + 10.8);
  });

  y += boxHeight + 5.5;

  // Attendance Table
  const tableRows =
    orderedLogs.length === 0
      ? [['—', '—', '—', '—', '—', '—', 'Belum ada riwayat presensi KP.']]
      : orderedLogs.map((log) => [
          `${getDayNameForDate(log.date)}, ${formatDateID(log.date)}`,
          `#${log.dayNumber}`,
          getWorkModeShort(log.workMode),
          getStatusMeta(log.status).label,
          log.checkInTime ? `${log.checkInTime} – ${log.checkOutTime || '...'}` : '-',
          log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '-',
          log.activityNote || '-',
        ]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, bottom: 16 },
    head: [
      [
        { content: 'Tanggal', styles: { halign: 'left' } },
        { content: 'Hari', styles: { halign: 'center' } },
        { content: 'Mode', styles: { halign: 'center' } },
        { content: 'Status', styles: { halign: 'center' } },
        { content: 'Jam', styles: { halign: 'center' } },
        { content: 'Durasi', styles: { halign: 'center' } },
        { content: 'Catatan Aktivitas', styles: { halign: 'left' } },
      ],
    ],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: { top: 2.5, right: 2.5, bottom: 2.5, left: 2.5 },
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      overflow: 'linebreak',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8,
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [250, 251, 252],
    },
    columnStyles: {
      0: { cellWidth: 35, halign: 'left' },
      1: { cellWidth: 12, halign: 'center' },
      2: { cellWidth: 17, halign: 'center' },
      3: { cellWidth: 19, halign: 'center' },
      4: { cellWidth: 27, halign: 'center' },
      5: { cellWidth: 20, halign: 'center' },
      6: { cellWidth: 'auto', halign: 'left' },
    },
  });

  const lastTableY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 20;
  let signY = lastTableY + 14;

  // Ensure signature block fits on page without splitting
  if (signY + 32 > pageHeight - 12) {
    doc.addPage();
    signY = 24;
  }

  const leftCenterX = marginX + contentWidth * 0.25;
  const rightCenterX = marginX + contentWidth * 0.75;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);

  doc.text('Mengetahui,', leftCenterX, signY, { align: 'center' });
  doc.text('Pembimbing Lapangan', leftCenterX, signY + 4.5, { align: 'center' });

  doc.text(generatedDateLabel, rightCenterX, signY, { align: 'center' });
  doc.text('Peserta Kerja Praktik', rightCenterX, signY + 4.5, { align: 'center' });

  const lineY = signY + 23;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(leftCenterX - 28, lineY, leftCenterX + 28, lineY);
  doc.line(rightCenterX - 28, lineY, rightCenterX + 28, lineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(profile?.pembimbing || '................................', leftCenterX, lineY + 4.5, {
    align: 'center',
  });
  doc.text(profile?.displayName || '................................', rightCenterX, lineY + 4.5, {
    align: 'center',
  });

  // Page Numbers Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`Presensi KP · ${UNIVERSITY_NAME}`, marginX, pageHeight - 8);
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: 'right',
    });
  }

  return doc.output('blob');
}

export async function downloadAttendancePdf(params: {
  profile: UserProfile | null;
  summary: InternshipSummary;
  orderedLogs: AttendanceLog[];
  generatedDateLabel: string;
}): Promise<string> {
  const filename = `laporan-presensi-kp-${new Date().toISOString().slice(0, 10)}.pdf`;
  // Fast synchronous path when preloaded (preserves mobile user-gesture token)
  if (cachedPdfLibs) {
    const pdfBlob = buildPdfBlob(cachedPdfLibs, params);
    downloadBlobSync(pdfBlob, filename);
    return filename;
  }

  const libs = await preloadPdfLibs();
  const pdfBlob = buildPdfBlob(libs, params);
  downloadBlobSync(pdfBlob, filename);
  return filename;
}

export function downloadAttendanceHtml(params: {
  profile: UserProfile | null;
  summary: InternshipSummary;
  orderedLogs: AttendanceLog[];
  generatedDateLabel: string;
}): string {
  const { profile, summary, orderedLogs, generatedDateLabel } = params;

  const rowsHtml =
    orderedLogs.length === 0
      ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:#71717a;">Belum ada riwayat presensi KP.</td></tr>`
      : orderedLogs
          .map(
            (log) => `
          <tr>
            <td style="white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${escapeHtml(
              `${getDayNameForDate(log.date)}, ${formatDateID(log.date)}`
            )}</td>
            <td style="white-space:nowrap;text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">#${escapeHtml(
              log.dayNumber
            )}</td>
            <td style="white-space:nowrap;text-align:center;">${escapeHtml(
              getWorkModeShort(log.workMode)
            )}</td>
            <td style="white-space:nowrap;text-align:center;">${escapeHtml(
              getStatusMeta(log.status).label
            )}</td>
            <td style="white-space:nowrap;text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;">${escapeHtml(
              formatTimeRange(log.checkInTime, log.checkOutTime)
            )}</td>
            <td style="white-space:nowrap;text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;">${escapeHtml(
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
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Laporan Presensi KP - ${escapeHtml(profile?.displayName || 'Peserta KP')}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #0a0a0a; background: #fafafa; margin: 0; padding: 20px; line-height: 1.5; }
    .sheet { max-width: 900px; margin: 0 auto; background: #fff; border: 1px solid #e5e5e5; border-radius: 8px; padding: 28px; }
    h1 { font-size: 19px; margin: 0 0 4px; }
    .univ { font-size: 13px; font-weight: 600; color: #334155; margin: 0 0 12px; }
    .meta { font-size: 13px; color: #52525b; margin: 0 0 20px; padding-bottom: 14px; border-bottom: 1px solid #e5e5e5; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .stat { border: 1px solid #e5e5e5; border-radius: 6px; padding: 10px 12px; }
    .stat-label { font-size: 11px; color: #71717a; }
    .stat-value { font-size: 13px; font-weight: 600; margin-top: 2px; }
    .table-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
    table { width: 100%; min-width: 620px; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #d4d4d8; padding: 8px 10px; text-align: left; vertical-align: middle; }
    th { background: #f4f4f5; font-weight: 600; color: #27272a; }
    .c { text-align: center; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 36px; font-size: 12px; text-align: center; }
    .sign-line { margin-top: 56px; border-top: 1px solid #71717a; padding-top: 6px; font-weight: 600; }
    @media (max-width: 640px) {
      body { padding: 10px; }
      .sheet { padding: 16px; }
      .stats { grid-template-columns: repeat(2, 1fr); }
    }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { border: 0; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <h1>Laporan Kehadiran &amp; Logbook Kerja Praktik (KP)</h1>
    <p class="univ">${escapeHtml(UNIVERSITY_NAME)}</p>
    <p class="meta">
      <strong>${escapeHtml(profile?.displayName || 'Peserta KP')}</strong>
      ${profile?.nim ? ` &middot; NIM: ${escapeHtml(profile.nim)}` : ''}
      ${profile?.instansi ? ` &middot; Instansi: ${escapeHtml(profile.instansi)}` : ''}
      ${profile?.divisi ? ` (${escapeHtml(profile.divisi)})` : ''}
      ${profile?.pembimbing ? `<br/>Pembimbing Lapangan: ${escapeHtml(profile.pembimbing)}` : ''}
      <br/>Tanggal Unduh: ${escapeHtml(generatedDateLabel)}
    </p>
    <div class="stats">
      <div class="stat"><div class="stat-label">Hadir / Target</div><div class="stat-value">${escapeHtml(summary.attendedDays)} / ${escapeHtml(summary.targetDays)} hari</div></div>
      <div class="stat"><div class="stat-label">Total Jam Kerja</div><div class="stat-value">${escapeHtml(formatDuration(summary.totalMinutes))}</div></div>
      <div class="stat"><div class="stat-label">Sebaran Mode</div><div class="stat-value">WFO ${escapeHtml(summary.wfoDays)} &middot; WFH ${escapeHtml(summary.wfhDays)} &middot; Lap ${escapeHtml(summary.fieldDays)}</div></div>
      <div class="stat"><div class="stat-label">Terlambat / Izin</div><div class="stat-value">${escapeHtml(summary.lateDays)} telat &middot; ${escapeHtml(summary.leaveDays)} izin</div></div>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Tanggal</th>
            <th class="c">Hari</th>
            <th class="c">Mode</th>
            <th class="c">Status</th>
            <th class="c">Jam</th>
            <th class="c">Durasi</th>
            <th>Catatan Aktivitas</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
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

  const filename = `laporan-presensi-kp-${new Date().toISOString().slice(0, 10)}.html`;
  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8;' });
  downloadBlobSync(blob, filename);
  return filename;
}
