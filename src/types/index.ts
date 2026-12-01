import type { Timestamp } from 'firebase/firestore';

export type ActiveTab = 'beranda' | 'riwayat' | 'proyek' | 'rekap' | 'profil';
export type ThemeMode = 'light' | 'system' | 'dark';
export type WorkMode = 'wfo' | 'wfh' | 'lapangan';
export type AttendanceStatus = 'hadir' | 'terlambat' | 'izin' | 'sakit';

export const UNIVERSITY_NAME = 'Universitas Buana Perjuangan Karawang';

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
  PROJECT_TITLE_MAX: 140,
  PROJECT_DESC_MAX: 1000,
  PROJECT_STAGE_MAX: 80,
  PROJECT_NOTE_MAX: 200,
  PROJECT_URL_MAX: 300,
} as const;

export type DayOfWeekKey =
  | 'senin'
  | 'selasa'
  | 'rabu'
  | 'kamis'
  | 'jumat'
  | 'sabtu'
  | 'minggu';

export interface DayScheduleEntry {
  enabled: boolean;
  checkIn: string;
  checkOut: string;
}

export interface WorkSchedule {
  days: Record<DayOfWeekKey, DayScheduleEntry>;
  updatedAt?: string;
}

export interface ScheduleSummaryGroup {
  daysLabel: string;
  dayKeys: DayOfWeekKey[];
  checkIn: string;
  checkOut: string;
}

export const DAY_OF_WEEK_LIST: {
  key: DayOfWeekKey;
  label: string;
  shortLabel: string;
  jsDay: number;
}[] = [
  { key: 'senin', label: 'Senin', shortLabel: 'Sen', jsDay: 1 },
  { key: 'selasa', label: 'Selasa', shortLabel: 'Sel', jsDay: 2 },
  { key: 'rabu', label: 'Rabu', shortLabel: 'Rab', jsDay: 3 },
  { key: 'kamis', label: 'Kamis', shortLabel: 'Kam', jsDay: 4 },
  { key: 'jumat', label: 'Jumat', shortLabel: 'Jum', jsDay: 5 },
  { key: 'sabtu', label: 'Sabtu', shortLabel: 'Sab', jsDay: 6 },
  { key: 'minggu', label: 'Minggu', shortLabel: 'Min', jsDay: 0 },
];

export type ProjectAccessLevel = 'Penuh' | 'Input & Lihat' | 'Lihat Saja' | 'Tidak Ada Akses';

export interface ProjectRoleCapability {
  module: string;
  access: ProjectAccessLevel;
  note: string;
}

export interface ProjectRoleItem {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  capabilities: ProjectRoleCapability[];
}

export interface ProjectRbacRow {
  feature: string;
  values: Record<string, string>;
}

export interface ProjectTechStackGroup {
  id: string;
  title: string;
  subtitle: string;
  icon: 'server' | 'smartphone' | 'layers';
  items: { label: string; value: string }[];
}

export interface ProjectKpiItem {
  label: string;
  value: string;
  sub: string;
}

export interface UserProject {
  title: string;
  description: string;
  stageLabel: string;
  stageNote: string;
  repoUrl?: string;
  kpis?: ProjectKpiItem[];
  techStacks: ProjectTechStackGroup[];
  roles: ProjectRoleItem[];
  rbacMatrix?: ProjectRbacRow[];
  highlightTitle?: string;
  highlightDescription?: string;
  highlightBadge?: string;
  updatedAt?: string;
}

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

export function getUserInitials(name: string | undefined | null): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return 'KP';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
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

export function isValidTimeHHMM(val: string): boolean {
  return /^\d{2}:\d{2}$/.test(val);
}

export function calculateDurationMinutes(checkIn: string, checkOut: string): number {
  if (!isValidTimeHHMM(checkIn) || !isValidTimeHHMM(checkOut)) return 0;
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
const JS_DAY_TO_KEY: DayOfWeekKey[] = [
  'minggu',
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
  'sabtu',
];

function getJsDayForDateISO(dateISO: string): number {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
    const [y, m, d] = dateISO.split('-').map(Number);
    return new Date(y, m - 1, d).getDay();
  }
  return new Date().getDay();
}

export function getDayNameForDate(dateISO: string): string {
  const jsDay = getJsDayForDateISO(dateISO);
  return DAY_NAMES_ID[jsDay] || 'Senin';
}

export function getDayKeyForDate(dateISO: string): DayOfWeekKey {
  const jsDay = getJsDayForDateISO(dateISO);
  return JS_DAY_TO_KEY[jsDay] || 'senin';
}

export function createBlankWorkScheduleDraft(): WorkSchedule {
  return {
    days: {
      senin: { enabled: true, checkIn: '08:00', checkOut: '17:00' },
      selasa: { enabled: true, checkIn: '08:00', checkOut: '17:00' },
      rabu: { enabled: true, checkIn: '08:00', checkOut: '17:00' },
      kamis: { enabled: true, checkIn: '08:00', checkOut: '17:00' },
      jumat: { enabled: true, checkIn: '08:00', checkOut: '17:00' },
      sabtu: { enabled: false, checkIn: '', checkOut: '' },
      minggu: { enabled: false, checkIn: '', checkOut: '' },
    },
  };
}

export function hasActiveWorkSchedule(schedule: WorkSchedule | null): boolean {
  if (!schedule) return false;
  return DAY_OF_WEEK_LIST.some((d) => {
    const entry = schedule.days[d.key];
    return Boolean(entry?.enabled && isValidTimeHHMM(entry.checkIn) && isValidTimeHHMM(entry.checkOut));
  });
}

function formatDayGroupLabel(indices: number[]): string {
  if (indices.length === 0) return '';
  const sorted = [...indices].sort((a, b) => a - b);
  const runs: number[][] = [];
  for (const idx of sorted) {
    const last = runs[runs.length - 1];
    if (last && idx === last[last.length - 1] + 1) {
      last.push(idx);
    } else {
      runs.push([idx]);
    }
  }
  const parts = runs.map((run) => {
    if (run.length >= 3) {
      return `${DAY_OF_WEEK_LIST[run[0]].label} – ${DAY_OF_WEEK_LIST[run[run.length - 1]].label}`;
    }
    if (run.length === 2) {
      return `${DAY_OF_WEEK_LIST[run[0]].label} & ${DAY_OF_WEEK_LIST[run[1]].label}`;
    }
    return DAY_OF_WEEK_LIST[run[0]].label;
  });
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} & ${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')} & ${parts[parts.length - 1]}`;
}

export function summarizeWorkSchedule(schedule: WorkSchedule | null): ScheduleSummaryGroup[] {
  if (!schedule) return [];
  const buckets = new Map<
    string,
    { indices: number[]; dayKeys: DayOfWeekKey[]; checkIn: string; checkOut: string }
  >();

  DAY_OF_WEEK_LIST.forEach((d, idx) => {
    const entry = schedule.days[d.key];
    if (!entry?.enabled || !isValidTimeHHMM(entry.checkIn) || !isValidTimeHHMM(entry.checkOut)) {
      return;
    }
    const key = `${entry.checkIn}-${entry.checkOut}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.indices.push(idx);
      existing.dayKeys.push(d.key);
    } else {
      buckets.set(key, {
        indices: [idx],
        dayKeys: [d.key],
        checkIn: entry.checkIn,
        checkOut: entry.checkOut,
      });
    }
  });

  return Array.from(buckets.values()).map((b) => ({
    daysLabel: formatDayGroupLabel(b.indices),
    dayKeys: b.dayKeys,
    checkIn: b.checkIn,
    checkOut: b.checkOut,
  }));
}

export function getWorkScheduleForDate(
  dateISO: string,
  schedule: WorkSchedule | null
): {
  dayName: string;
  dayKey: DayOfWeekKey;
  configured: boolean;
  enabled: boolean;
  checkIn: string;
  checkOut: string;
} {
  const dayName = getDayNameForDate(dateISO);
  const dayKey = getDayKeyForDate(dateISO);

  if (!schedule || !hasActiveWorkSchedule(schedule)) {
    return {
      dayName,
      dayKey,
      configured: false,
      enabled: false,
      checkIn: '',
      checkOut: '',
    };
  }

  const entry = schedule.days[dayKey];
  const valid = Boolean(
    entry?.enabled && isValidTimeHHMM(entry.checkIn) && isValidTimeHHMM(entry.checkOut)
  );

  return {
    dayName,
    dayKey,
    configured: true,
    enabled: valid,
    checkIn: valid ? entry.checkIn : '',
    checkOut: valid ? entry.checkOut : '',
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
  dotClass: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
} {
  switch (status) {
    case 'hadir':
      return {
        label: 'Hadir',
        dotClass: 'bg-emerald-600 dark:bg-emerald-400',
        textClass: 'text-emerald-700 dark:text-emerald-400',
        bgClass: 'bg-emerald-50/90 dark:bg-emerald-500/12',
        borderClass: 'border-emerald-200/80 dark:border-emerald-500/30',
      };
    case 'terlambat':
      return {
        label: 'Terlambat',
        dotClass: 'bg-amber-600 dark:bg-amber-400',
        textClass: 'text-amber-700 dark:text-amber-400',
        bgClass: 'bg-amber-50/90 dark:bg-amber-500/12',
        borderClass: 'border-amber-200/80 dark:border-amber-500/30',
      };
    case 'izin':
      return {
        label: 'Izin',
        dotClass: 'bg-indigo-600 dark:bg-indigo-400',
        textClass: 'text-indigo-700 dark:text-indigo-400',
        bgClass: 'bg-indigo-50/90 dark:bg-indigo-500/12',
        borderClass: 'border-indigo-200/80 dark:border-indigo-500/30',
      };
    case 'sakit':
      return {
        label: 'Sakit',
        dotClass: 'bg-rose-600 dark:bg-rose-400',
        textClass: 'text-rose-700 dark:text-rose-400',
        bgClass: 'bg-rose-50/90 dark:bg-rose-500/12',
        borderClass: 'border-rose-200/80 dark:border-rose-500/30',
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
