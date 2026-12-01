import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeftRight, CalendarClock, LogOut } from 'lucide-react';
import {
  clampInt,
  clampString,
  FIELD_LIMITS,
  getTodayDateISO,
  getWorkScheduleForDate,
  UNIVERSITY_NAME,
  WEEKLY_WORK_SCHEDULE,
  type UserProfile,
} from '../types';

interface ProfileViewProps {
  profile: UserProfile | null;
  savingProfile: boolean;
  onSaveProfile: (values: {
    displayName: string;
    nim: string;
    instansi: string;
    divisi: string;
    pembimbing: string;
    targetHariMagang: number;
    targetJamHarian: number;
  }) => Promise<void>;
  onSwitchAccount: () => void;
  onSignOut: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  savingProfile,
  onSaveProfile,
  onSwitchAccount,
  onSignOut,
}) => {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [nim, setNim] = useState(profile?.nim || '');
  const [instansi, setInstansi] = useState(profile?.instansi || '');
  const [divisi, setDivisi] = useState(profile?.divisi || '');
  const [pembimbing, setPembimbing] = useState(profile?.pembimbing || '');
  const [targetHariMagang, setTargetHariMagang] = useState(profile?.targetHariMagang || 60);
  const [targetJamHarian, setTargetJamHarian] = useState(profile?.targetJamHarian || 8);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setNim(profile.nim || '');
      setInstansi(profile.instansi || '');
      setDivisi(profile.divisi || '');
      setPembimbing(profile.pembimbing || '');
      setTargetHariMagang(profile.targetHariMagang || 60);
      setTargetJamHarian(profile.targetJamHarian || 8);
    }
  }, [profile]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = clampString(displayName, FIELD_LIMITS.DISPLAY_NAME_MAX);
    if (!cleanName) return;
    await onSaveProfile({
      displayName: cleanName,
      nim: clampString(nim, FIELD_LIMITS.NIM_MAX),
      instansi: clampString(instansi, FIELD_LIMITS.INSTANSI_MAX),
      divisi: clampString(divisi, FIELD_LIMITS.DIVISI_MAX),
      pembimbing: clampString(pembimbing, FIELD_LIMITS.PEMBIMBING_MAX),
      targetHariMagang: clampInt(
        targetHariMagang,
        FIELD_LIMITS.TARGET_DAYS_MIN,
        FIELD_LIMITS.TARGET_DAYS_MAX
      ),
      targetJamHarian: clampInt(
        targetJamHarian,
        FIELD_LIMITS.TARGET_HOURS_MIN,
        FIELD_LIMITS.TARGET_HOURS_MAX
      ),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold font-display text-slate-900 dark:text-white">
          Profil Pribadi &amp; Info Tempat KP
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Atur identitas diri, instansi tempat Kerja Praktik, serta target hari dan jam harian
          Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Account Summary & Weekly KP Schedule */}
        <div className="lg:col-span-4 space-y-4">
          <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">Akun Google Terhubung</p>
              <p className="text-base font-semibold font-display text-slate-900 dark:text-white truncate">
                {profile?.displayName || 'Peserta KP'}
              </p>
              <p className="text-xs font-medium text-blue-600 dark:text-[#60A5FA]">
                {UNIVERSITY_NAME}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {profile?.email || ''}
              </p>
            </div>

            <dl className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 divide-y divide-slate-200/70 dark:divide-slate-800/60 text-xs">
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Instansi</dt>
                <dd className="text-slate-800 dark:text-slate-200 font-medium truncate text-right">
                  {profile?.instansi || 'Belum diisi'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Divisi</dt>
                <dd className="text-slate-800 dark:text-slate-200 font-medium truncate text-right">
                  {profile?.divisi || 'Belum diisi'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Target KP</dt>
                <dd className="font-mono-num text-slate-800 dark:text-slate-200 font-medium">
                  {profile?.targetHariMagang || 60} hari · {profile?.targetJamHarian || 8} jam/hari
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onSwitchAccount}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-[#60A5FA] hover:border-blue-300 dark:hover:border-[#3B82F6]/40 hover:bg-blue-50/50 dark:hover:bg-transparent transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                <span>Ganti Akun</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-[#F87171] hover:border-red-300 dark:hover:border-[#EF4444]/40 hover:bg-red-50/60 dark:hover:bg-transparent transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </section>

          <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-blue-600 dark:text-[#60A5FA]" />
              <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
                Jadwal Kerja KP
              </h2>
            </div>
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
              {WEEKLY_WORK_SCHEDULE.map((item) => {
                const isTodayGroup =
                  getWorkScheduleForDate(getTodayDateISO()).groupLabel === item.days;
                return (
                  <div key={item.days} className="py-2.5 flex items-center justify-between gap-3">
                    <span
                      className={
                        isTodayGroup
                          ? 'text-blue-600 dark:text-[#60A5FA] font-medium'
                          : 'text-slate-700 dark:text-slate-300'
                      }
                    >
                      {item.days}
                    </span>
                    <span className="font-mono-num font-medium text-slate-900 dark:text-white">
                      {item.checkIn} – {item.checkOut}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Profile Edit Form */}
        <section className="lg:col-span-8 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-6">
          <div className="pb-4 mb-5 border-b border-slate-200/80 dark:border-slate-800/80">
            <h2 className="text-base font-semibold font-display text-slate-900 dark:text-white">
              Data Identitas &amp; Target KP
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Informasi ini tampil pada ringkasan Beranda dan header laporan resmi saat dicetak.
            </p>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.DISPLAY_NAME_MAX}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  NIM
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.NIM_MAX}
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  placeholder="Opsional"
                  className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Perusahaan / Instansi
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.INSTANSI_MAX}
                  value={instansi}
                  onChange={(e) => setInstansi(e.target.value)}
                  placeholder="Contoh: PT Teknologi Nusantara"
                  className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Divisi / Posisi KP
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.DIVISI_MAX}
                  value={divisi}
                  onChange={(e) => setDivisi(e.target.value)}
                  placeholder="Contoh: Frontend Engineering"
                  className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Pembimbing Lapangan
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.PEMBIMBING_MAX}
                  value={pembimbing}
                  onChange={(e) => setPembimbing(e.target.value)}
                  placeholder="Opsional"
                  className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Target Hari KP
                </label>
                <input
                  type="number"
                  min={FIELD_LIMITS.TARGET_DAYS_MIN}
                  max={FIELD_LIMITS.TARGET_DAYS_MAX}
                  value={targetHariMagang}
                  onChange={(e) => setTargetHariMagang(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Target Jam / Hari
                </label>
                <input
                  type="number"
                  min={FIELD_LIMITS.TARGET_HOURS_MIN}
                  max={FIELD_LIMITS.TARGET_HOURS_MAX}
                  value={targetJamHarian}
                  onChange={(e) => setTargetJamHarian(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-end">
              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                disabled={savingProfile}
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 h-10 text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white transition-colors cursor-pointer"
              >
                <span>{savingProfile ? 'Menyimpan...' : 'Simpan Profil'}</span>
              </motion.button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
