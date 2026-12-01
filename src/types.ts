import type { Timestamp } from 'firebase/firestore';

export type ActiveTab = 'beranda' | 'riwayat' | 'proyek' | 'rekap' | 'profil';
export type WorkMode = 'wfo' | 'wfh' | 'lapangan';
export type AttendanceStatus = 'hadir' | 'terlambat' | 'izin' | 'sakit';

export const UNIVERSITY_NAME = 'Universitas Buana Perjuangan Karawang';
export const DEFAULT_CHECK_IN_TIME = '07:30';

export const WORK_MODES: WorkMode[] = ['wfo', 'wfh', 'lapangan'];
export const ATTENDANCE_STATUSES: AttendanceStatus[] = ['hadir', 'terlambat', 'izin', 'sakit'];

export const FIELD_LIMITS = {
  DISPLAY_NAME_MAX: 100,
  EMAIL_MAX: 200,
  NIM_MAX: 32,
  INSTANSI_MAX: 120,
  DIVISI_MAX: 100,
  PEMBIMBING_MAX: 100,
  TARGET_DAYS_MIN: 1,
  TARGET_DAYS_MAX: 365,
  TARGET_HOURS_MIN: 1,
  TARGET_HOURS_MAX: 12,
  DAY_NUMBER_MIN: 1,
  DAY_NUMBER_MAX: 365,
  DURATION_MIN: 0,
  DURATION_MAX: 1440,
  NOTE_MAX: 1000,
  LOCATION_MAX: 120,
} as const;

export const WEEKLY_WORK_SCHEDULE = [
  {
    days: 'Senin & Jumat',
    checkIn: '07:00',
    checkOut: '16:00',
  },
  {
    days: 'Selasa – Kamis',
    checkIn: '07:30',
    checkOut: '16:30',
  },
] as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  nim?: string;
  instansi?: string;
  divisi?: string;
  pembimbing?: string;
  targetHariMagang: number;
  targetJamHarian: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AttendanceLog {
  id: string;
  userId: string;
  date: string;
  dayNumber: number;
  workMode: WorkMode;
  status: AttendanceStatus;
  checkInTime: string;
  checkOutTime: string;
  durationMinutes: number;
  activityNote: string;
  locationLabel: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InternshipSummary {
  attendedDays: number;
  targetDays: number;
  remainingDays: number;
  totalMinutes: number;
  avgMinutesPerDay: number;
  progressPct: number;
  wfoDays: number;
  wfhDays: number;
  fieldDays: number;
  lateDays: number;
  leaveDays: number;
}

export function clampInt(val: number, min: number, max: number): number {
  const n = Number.isFinite(val) ? Math.round(val) : min;
  return Math.max(min, Math.min(max, n));
}

export function clampString(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function getTodayDateISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function getCurrentTimeHHMM(now: Date = new Date()): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

export function calculateDurationMinutes(checkIn: string, checkOut: string): number {
  if (!/^\d{2}:\d{2}$/.test(checkIn) || !/^\d{2}:\d{2}$/.test(checkOut)) return 0;
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  const start = inH * 60 + inM;
  const end = outH * 60 + outM;
  if (end <= start) return 0;
  return clampInt(end - start, FIELD_LIMITS.DURATION_MIN, FIELD_LIMITS.DURATION_MAX);
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m} menit`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} menit`;
}

export function formatDateID(dateISO: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return dateISO;
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

const DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function getWorkScheduleForDate(dateISO: string): {
  dayName: string;
  groupLabel: string;
  checkIn: string;
  checkOut: string;
} {
  let dayIdx = new Date().getDay();
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
    const [y, m, d] = dateISO.split('-').map(Number);
    dayIdx = new Date(y, m - 1, d).getDay();
  }
  const dayName = DAY_NAMES_ID[dayIdx] || 'Senin';
  if (dayIdx === 1 || dayIdx === 5) {
    return {
      dayName,
      groupLabel: WEEKLY_WORK_SCHEDULE[0].days,
      checkIn: WEEKLY_WORK_SCHEDULE[0].checkIn,
      checkOut: WEEKLY_WORK_SCHEDULE[0].checkOut,
    };
  }
  return {
    dayName,
    groupLabel: WEEKLY_WORK_SCHEDULE[1].days,
    checkIn: WEEKLY_WORK_SCHEDULE[1].checkIn,
    checkOut: WEEKLY_WORK_SCHEDULE[1].checkOut,
  };
}

export function getWorkModeShort(mode: WorkMode): string {
  switch (mode) {
    case 'wfo':
      return 'WFO';
    case 'wfh':
      return 'WFH';
    case 'lapangan':
      return 'Lapangan';
  }
}

export function getWorkModeLabel(mode: WorkMode): string {
  switch (mode) {
    case 'wfo':
      return 'WFO (Kantor)';
    case 'wfh':
      return 'WFH (Rumah)';
    case 'lapangan':
      return 'Lapangan';
  }
}

export function getStatusMeta(status: AttendanceStatus): {
  label: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
} {
  switch (status) {
    case 'hadir':
      return {
        label: 'Hadir',
        textClass: 'text-emerald-700 dark:text-[#4ADE80]',
        bgClass: 'bg-emerald-50 dark:bg-[#22C55E]/15',
        borderClass: 'border-emerald-200 dark:border-[#22C55E]/40',
      };
    case 'terlambat':
      return {
        label: 'Terlambat',
        textClass: 'text-amber-700 dark:text-[#FBBF24]',
        bgClass: 'bg-amber-50 dark:bg-[#F59E0B]/15',
        borderClass: 'border-amber-200 dark:border-[#F59E0B]/40',
      };
    case 'izin':
      return {
        label: 'Izin',
        textClass: 'text-blue-700 dark:text-[#60A5FA]',
        bgClass: 'bg-blue-50 dark:bg-[#3B82F6]/15',
        borderClass: 'border-blue-200 dark:border-[#3B82F6]/40',
      };
    case 'sakit':
      return {
        label: 'Sakit',
        textClass: 'text-red-700 dark:text-[#F87171]',
        bgClass: 'bg-red-50 dark:bg-[#EF4444]/15',
        borderClass: 'border-red-200 dark:border-[#EF4444]/40',
      };
  }
}

export function computeInternshipSummary(
  logs: AttendanceLog[],
  profile: UserProfile | null
): InternshipSummary {
  const targetDays = profile?.targetHariMagang || 60;
  let attendedDays = 0;
  let totalMinutes = 0;
  let wfoDays = 0;
  let wfhDays = 0;
  let fieldDays = 0;
  let lateDays = 0;
  let leaveDays = 0;

  for (const log of logs) {
    if (log.status === 'hadir' || log.status === 'terlambat') {
      attendedDays += 1;
      totalMinutes += log.durationMinutes || 0;
      if (log.workMode === 'wfo') wfoDays += 1;
      else if (log.workMode === 'wfh') wfhDays += 1;
      else if (log.workMode === 'lapangan') fieldDays += 1;
      if (log.status === 'terlambat') lateDays += 1;
    } else {
      leaveDays += 1;
    }
  }

  const remainingDays = Math.max(0, targetDays - attendedDays);
  const progressPct = targetDays > 0 ? Math.min(100, Math.round((attendedDays / targetDays) * 100)) : 0;
  const completedWithDuration = logs.filter(
    (l) => (l.status === 'hadir' || l.status === 'terlambat') && l.durationMinutes > 0
  ).length;
  const avgMinutesPerDay =
    completedWithDuration > 0 ? Math.round(totalMinutes / completedWithDuration) : 0;

  return {
    attendedDays,
    targetDays,
    remainingDays,
    totalMinutes,
    avgMinutesPerDay,
    progressPct,
    wfoDays,
    wfhDays,
    fieldDays,
    lateDays,
    leaveDays,
  };
}
