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

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '').replace(/\r?\n+/g, ' ').trim();
  if (/[;"\n\r,]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Cross-device file download helper supporting Desktop, Android Chrome,
 * iOS Safari, and Tablet browsers. Keeps the Object URL alive long enough
 * for asynchronous mobile downloads to complete.
 */
export async function downloadBlob(blob: Blob, filename: string): Promise<void> {
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  // Detect environments where <a download> is unsupported (e.g. legacy iOS webviews)
  const testLink = document.createElement('a');
  const supportsDownloadAttr = typeof testLink.download === 'string';

  if (!supportsDownloadAttr) {
    try {
      const file = new File([blob], filename, { type: blob.type });
      if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: filename });
        return;
      }
    } catch {
      // fall through to object URL tab fallback
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';

  if (!supportsDownloadAttr) {
    a.target = '_blank';
  }

  document.body.appendChild(a);
  a.click();
  a.remove();

  // Keep blob URL alive for 60s so iOS Safari / Android mobile download managers finish reading
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

export async function downloadAttendanceCsv(orderedLogs: AttendanceLog[]): Promise<string> {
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

  const filename = `rekap-absensi-kp-${new Date().toISOString().slice(0, 10)}.csv`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  await downloadBlob(blob, filename);
  return filename;
}

export async function downloadAttendancePdf(params: {
  profile: UserProfile | null;
  summary: InternshipSummary;
  orderedLogs: AttendanceLog[];
  generatedDateLabel: string;
}): Promise<string> {
  const { profile, summary, orderedLogs, generatedDateLabel } = params;

  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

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
      ? [['—', '—', '—', '—', '—', '—', 'Belum ada riwayat absensi KP.']]
      : orderedLogs.map((log) => [
          `${getDayNameForDate(log.date)}, ${formatDateID(log.date)}`,
          `#${log.dayNumber}`,
          getWorkModeShort(log.workMode),
          getStatusMeta(log.status).label,
          log.checkInTime ? `${log.checkInTime}–${log.checkOutTime || '...'}` : '-',
          log.durationMinutes > 0 ? formatDuration(log.durationMinutes) : '-',
          log.activityNote || '-',
        ]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, bottom: 16 },
    head: [['Tanggal', 'Hari', 'Mode', 'Status', 'Jam', 'Durasi', 'Catatan Aktivitas']],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: { top: 2.2, right: 2.4, bottom: 2.2, left: 2.4 },
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      overflow: 'linebreak',
      valign: 'top',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [250, 251, 252],
    },
    columnStyles: {
      0: { cellWidth: 33 },
      1: { cellWidth: 11, halign: 'center' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 18 },
      4: { cellWidth: 23, halign: 'right' },
      5: { cellWidth: 20, halign: 'right' },
      6: { cellWidth: 'auto' },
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
    doc.text(`Absensi KP · ${UNIVERSITY_NAME}`, marginX, pageHeight - 8);
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: 'right',
    });
  }

  const filename = `laporan-absensi-kp-${new Date().toISOString().slice(0, 10)}.pdf`;
  const pdfBlob = doc.output('blob');
  await downloadBlob(pdfBlob, filename);
  return filename;
}
