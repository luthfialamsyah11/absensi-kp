import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  FolderPlus,
  Layers,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Server,
  Shield,
  Smartphone,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  clampString,
  FIELD_LIMITS,
  UNIVERSITY_NAME,
  type ProjectAccessLevel,
  type ProjectKpiItem,
  type ProjectRbacRow,
  type ProjectRoleCapability,
  type ProjectRoleItem,
  type ProjectTechStackGroup,
  type UserProject,
} from '../types';

interface ProjectViewProps {
  project: UserProject | null;
  saving: boolean;
  isOwner: boolean;
  onSaveProject: (project: UserProject) => Promise<void>;
  onClearProject: () => Promise<void>;
  onRestoreOwnerDefault: () => Promise<void>;
}

const ACCESS_LEVELS: ProjectAccessLevel[] = [
  'Penuh',
  'Input & Lihat',
  'Lihat Saja',
  'Tidak Ada Akses',
];

const STAGE_SUGGESTIONS = [
  'Perencanaan',
  'Dalam Pengembangan',
  'Pengujian (Testing)',
  'Siap Deployment',
  'Sudah Online / Selesai',
];

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function getAccessTextClass(access: ProjectAccessLevel): string {
  switch (access) {
    case 'Penuh':
    case 'Input & Lihat':
      return 'text-emerald-700 dark:text-[#4ADE80]';
    case 'Lihat Saja':
      return 'text-blue-600 dark:text-[#60A5FA]';
    case 'Tidak Ada Akses':
      return 'text-slate-500';
  }
}

function getMatrixCellClass(value: string): string {
  const lower = value.toLowerCase();
  if (lower === 'tidak' || lower === 'tidak ada akses' || lower === '—' || lower === '-') {
    return 'text-slate-500';
  }
  if (lower.includes('lihat') && !lower.includes('input')) {
    return 'text-blue-600 dark:text-[#60A5FA]';
  }
  return 'text-emerald-700 dark:text-[#4ADE80] font-medium';
}

function createEmptyProjectDraft(): UserProject {
  return {
    title: '',
    description: '',
    stageLabel: 'Dalam Pengembangan',
    stageNote: '',
    repoUrl: '',
    techStacks: [
      {
        id: makeId('stack'),
        title: 'Teknologi / Tools Utama',
        subtitle: 'Framework, bahasa pemrograman, atau perangkat yang digunakan',
        icon: 'layers',
        items: [{ label: 'Framework / Tools', value: '' }],
      },
    ],
    roles: [],
    highlightTitle: '',
    highlightDescription: '',
    highlightBadge: '',
  };
}

function buildAutoKpis(project: UserProject): ProjectKpiItem[] {
  if (project.kpis && project.kpis.length > 0) return project.kpis;
  const items: ProjectKpiItem[] = [];

  if (project.roles.length > 0) {
    const roleNames = project.roles.map((r) => r.title).filter(Boolean).slice(0, 3).join(' · ');
    items.push({
      label: 'Role Akses',
      value: `${project.roles.length} Role`,
      sub: roleNames || 'Hak akses pengguna',
    });

    const uniqueModules = new Set<string>();
    project.roles.forEach((r) =>
      r.capabilities.forEach((c) => {
        if (c.module.trim()) uniqueModules.add(c.module.trim());
      })
    );
    if (uniqueModules.size > 0) {
      items.push({
        label: 'Modul Utama',
        value: `${uniqueModules.size} Modul`,
        sub: Array.from(uniqueModules).slice(0, 4).join(', '),
      });
    }
  }

  for (const stack of project.techStacks) {
    if (items.length >= 4) break;
    const nonEmpty = stack.items.filter((i) => i.value.trim());
    if (nonEmpty.length === 0) continue;
    items.push({
      label: stack.title.replace(/^\d+\.\s*/, ''),
      value: nonEmpty[0].value,
      sub:
        nonEmpty
          .slice(1, 4)
          .map((i) => i.value)
          .join(' · ') || nonEmpty[0].label,
    });
  }

  if (items.length < 2) {
    items.push({
      label: 'Tahap Proyek',
      value: project.stageLabel || 'Berjalan',
      sub: project.stageNote || 'Proyek Kerja Praktik',
    });
  }

  return items.slice(0, 4);
}

function buildAutoRbacMatrix(project: UserProject): ProjectRbacRow[] {
  if (project.rbacMatrix && project.rbacMatrix.length > 0) return project.rbacMatrix;
  if (project.roles.length < 2) return [];

  const moduleNames: string[] = [];
  for (const role of project.roles) {
    for (const cap of role.capabilities) {
      const name = cap.module.trim();
      if (name && !moduleNames.includes(name)) {
        moduleNames.push(name);
      }
    }
  }

  return moduleNames.map((mod) => {
    const values: Record<string, string> = {};
    for (const role of project.roles) {
      const found = role.capabilities.find((c) => c.module.trim() === mod);
      values[role.id] = found ? found.access : 'Tidak Ada Akses';
    }
    return { feature: mod, values };
  });
}

function renderStackIcon(icon: ProjectTechStackGroup['icon']) {
  switch (icon) {
    case 'server':
      return <Server className="w-4 h-4 text-blue-600 dark:text-[#60A5FA] shrink-0" />;
    case 'smartphone':
      return <Smartphone className="w-4 h-4 text-blue-600 dark:text-[#60A5FA] shrink-0" />;
    default:
      return <Layers className="w-4 h-4 text-blue-600 dark:text-[#60A5FA] shrink-0" />;
  }
}

export const ProjectView: React.FC<ProjectViewProps> = ({
  project,
  saving,
  isOwner,
  onSaveProject,
  onClearProject,
  onRestoreOwnerDefault,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [draft, setDraft] = useState<UserProject>(() => createEmptyProjectDraft());
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');

  useEffect(() => {
    if (project?.roles?.length) {
      setSelectedRoleId((prev) =>
        project.roles.some((r) => r.id === prev) ? prev : project.roles[0].id
      );
    } else {
      setSelectedRoleId('');
    }
  }, [project]);

  const startCreate = () => {
    setFormError(null);
    setConfirmClear(false);
    setDraft(createEmptyProjectDraft());
    setIsEditing(true);
  };

  const startEdit = () => {
    if (!project) {
      startCreate();
      return;
    }
    setFormError(null);
    setConfirmClear(false);
    setDraft(JSON.parse(JSON.stringify(project)) as UserProject);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setFormError(null);
    setConfirmClear(false);
  };

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanTitle = clampString(draft.title, FIELD_LIMITS.PROJECT_TITLE_MAX);
    const cleanDesc = clampString(draft.description, FIELD_LIMITS.PROJECT_DESC_MAX);
    if (!cleanTitle) {
      setFormError('Judul proyek KP wajib diisi.');
      return;
    }
    if (!cleanDesc) {
      setFormError('Deskripsi singkat proyek KP wajib diisi.');
      return;
    }

    const cleanedStacks: ProjectTechStackGroup[] = draft.techStacks
      .map((s) => ({
        id: s.id || makeId('stack'),
        title: clampString(s.title, 80) || 'Teknologi',
        subtitle: clampString(s.subtitle, 140),
        icon: s.icon || 'layers',
        items: s.items
          .map((it) => ({
            label: clampString(it.label, 60),
            value: clampString(it.value, 120),
          }))
          .filter((it) => it.label || it.value),
      }))
      .filter((s) => s.items.length > 0);

    const cleanedRoles: ProjectRoleItem[] = draft.roles
      .map((r) => ({
        id: r.id || makeId('role'),
        title: clampString(r.title, 60),
        subtitle: clampString(r.subtitle, 120),
        summary: clampString(r.summary, 400),
        capabilities: r.capabilities
          .map((c) => ({
            module: clampString(c.module, 80),
            access: ACCESS_LEVELS.includes(c.access) ? c.access : 'Penuh',
            note: clampString(c.note, 240),
          }))
          .filter((c) => c.module),
      }))
      .filter((r) => r.title);

    const cleanRepo = clampString(draft.repoUrl, FIELD_LIMITS.PROJECT_URL_MAX);
    if (cleanRepo && !/^https?:\/\//i.test(cleanRepo)) {
      setFormError('Link repository/demo harus diawali http:// atau https://.');
      return;
    }

    const nextProject: UserProject = {
      title: cleanTitle,
      description: cleanDesc,
      stageLabel: clampString(draft.stageLabel, FIELD_LIMITS.PROJECT_STAGE_MAX) || 'Dalam Pengembangan',
      stageNote: clampString(draft.stageNote, FIELD_LIMITS.PROJECT_NOTE_MAX),
      repoUrl: cleanRepo,
      techStacks: cleanedStacks,
      roles: cleanedRoles,
      highlightTitle: clampString(draft.highlightTitle, 140),
      highlightDescription: clampString(draft.highlightDescription, 500),
      highlightBadge: clampString(draft.highlightBadge, 60),
    };

    await onSaveProject(nextProject);
    setIsEditing(false);
  };

  // Tech stack form helpers
  const addStackGroup = () => {
    setDraft((prev) => ({
      ...prev,
      techStacks: [
        ...prev.techStacks,
        {
          id: makeId('stack'),
          title: `Stack ${prev.techStacks.length + 1}`,
          subtitle: '',
          icon: prev.techStacks.length === 0 ? 'server' : prev.techStacks.length === 1 ? 'smartphone' : 'layers',
          items: [{ label: '', value: '' }],
        },
      ],
    }));
  };

  const removeStackGroup = (stackId: string) => {
    setDraft((prev) => ({
      ...prev,
      techStacks: prev.techStacks.filter((s) => s.id !== stackId),
    }));
  };

  const updateStackGroup = (stackId: string, patch: Partial<ProjectTechStackGroup>) => {
    setDraft((prev) => ({
      ...prev,
      techStacks: prev.techStacks.map((s) => (s.id === stackId ? { ...s, ...patch } : s)),
    }));
  };

  const addStackItem = (stackId: string) => {
    setDraft((prev) => ({
      ...prev,
      techStacks: prev.techStacks.map((s) =>
        s.id === stackId ? { ...s, items: [...s.items, { label: '', value: '' }] } : s
      ),
    }));
  };

  const updateStackItem = (
    stackId: string,
    index: number,
    field: 'label' | 'value',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      techStacks: prev.techStacks.map((s) =>
        s.id === stackId
          ? {
              ...s,
              items: s.items.map((it, idx) => (idx === index ? { ...it, [field]: value } : it)),
            }
          : s
      ),
    }));
  };

  const removeStackItem = (stackId: string, index: number) => {
    setDraft((prev) => ({
      ...prev,
      techStacks: prev.techStacks.map((s) =>
        s.id === stackId ? { ...s, items: s.items.filter((_, idx) => idx !== index) } : s
      ),
    }));
  };

  // Role form helpers
  const addRole = () => {
    setDraft((prev) => ({
      ...prev,
      roles: [
        ...prev.roles,
        {
          id: makeId('role'),
          title: '',
          subtitle: '',
          summary: '',
          capabilities: [{ module: '', access: 'Penuh', note: '' }],
        },
      ],
    }));
  };

  const removeRole = (roleId: string) => {
    setDraft((prev) => ({
      ...prev,
      roles: prev.roles.filter((r) => r.id !== roleId),
    }));
  };

  const updateRole = (roleId: string, patch: Partial<ProjectRoleItem>) => {
    setDraft((prev) => ({
      ...prev,
      roles: prev.roles.map((r) => (r.id === roleId ? { ...r, ...patch } : r)),
    }));
  };

  const addCapability = (roleId: string) => {
    setDraft((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id === roleId
          ? {
              ...r,
              capabilities: [...r.capabilities, { module: '', access: 'Penuh', note: '' }],
            }
          : r
      ),
    }));
  };

  const updateCapability = (
    roleId: string,
    capIndex: number,
    patch: Partial<ProjectRoleCapability>
  ) => {
    setDraft((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id === roleId
          ? {
              ...r,
              capabilities: r.capabilities.map((c, idx) =>
                idx === capIndex ? { ...c, ...patch } : c
              ),
            }
          : r
      ),
    }));
  };

  const removeCapability = (roleId: string, capIndex: number) => {
    setDraft((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id === roleId
          ? { ...r, capabilities: r.capabilities.filter((_, idx) => idx !== capIndex) }
          : r
      ),
    }));
  };

  const kpis = useMemo(() => (project ? buildAutoKpis(project) : []), [project]);
  const rbacMatrix = useMemo(() => (project ? buildAutoRbacMatrix(project) : []), [project]);

  // 1. CREATE / EDIT FORM MODE
  if (isEditing) {
    return (
      <form onSubmit={handleSaveSubmit} className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold font-display text-slate-900 dark:text-white">
              {project ? 'Edit Proyek KP Saya' : 'Buat Proyek KP Baru'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Data proyek ini tersimpan khusus untuk akun Google Anda sendiri.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Batal</span>
            </button>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 h-10 text-xs sm:text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Proyek'}</span>
            </motion.button>
          </div>
        </div>

        {formError && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-[#EF4444]/10 border border-red-200 dark:border-[#EF4444]/30 text-xs sm:text-sm text-red-700 dark:text-[#FCA5A5]">
            {formError}
          </div>
        )}

        {/* Section 1: Basic Info */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
              1. Informasi Utama Proyek KP
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Judul, ringkasan, dan status perkembangan proyek yang sedang Anda kerjakan.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Judul Proyek KP <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.PROJECT_TITLE_MAX}
                value={draft.title}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Contoh: Sistem Inventaris Gudang Berbasis Web"
                className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Deskripsi Singkat Proyek <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                maxLength={FIELD_LIMITS.PROJECT_DESC_MAX}
                value={draft.description}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Jelaskan tujuan aplikasi/sistem, masalah yang diselesaikan, serta ruang lingkup proyek KP Anda..."
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Tahap Saat Ini
                </label>
                <input
                  type="text"
                  list="stage-suggestions"
                  maxLength={FIELD_LIMITS.PROJECT_STAGE_MAX}
                  value={draft.stageLabel}
                  onChange={(e) => setDraft((p) => ({ ...p, stageLabel: e.target.value }))}
                  placeholder="Contoh: Dalam Pengembangan"
                  className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                />
                <datalist id="stage-suggestions">
                  {STAGE_SUGGESTIONS.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Catatan Tahap (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.PROJECT_NOTE_MAX}
                  value={draft.stageNote}
                  onChange={(e) => setDraft((p) => ({ ...p, stageNote: e.target.value }))}
                  placeholder="Contoh: Selesai 70% / Uji coba internal"
                  className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Link Repository / Demo (Opsional)
              </label>
              <input
                type="url"
                maxLength={FIELD_LIMITS.PROJECT_URL_MAX}
                value={draft.repoUrl || ''}
                onChange={(e) => setDraft((p) => ({ ...p, repoUrl: e.target.value }))}
                placeholder="https://github.com/username/nama-proyek"
                className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono-num placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-[#3B82F6]"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Tech Stack / Tools */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
                2. Teknologi / Stack yang Digunakan (Opsional)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tambahkan bagian seperti Backend, Frontend, Mobile, Database, atau Tools Desain.
              </p>
            </div>
            <button
              type="button"
              onClick={addStackGroup}
              className="inline-flex items-center justify-center gap-1.5 px-3 h-9 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Bagian Stack</span>
            </button>
          </div>

          {draft.techStacks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Belum ada bagian teknologi. Klik &ldquo;Tambah Bagian Stack&rdquo; jika ingin mencantumkan
              arsitektur atau tools proyek Anda.
            </p>
          ) : (
            <div className="space-y-4">
              {draft.techStacks.map((stack, sIdx) => (
                <div
                  key={stack.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D1320]/60 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
                      <input
                        type="text"
                        value={stack.title}
                        onChange={(e) => updateStackGroup(stack.id, { title: e.target.value })}
                        placeholder={`Nama Bagian (misal: Backend)`}
                        className="h-9 px-3 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={stack.subtitle}
                        onChange={(e) => updateStackGroup(stack.id, { subtitle: e.target.value })}
                        placeholder="Keterangan singkat (opsional)"
                        className="h-9 px-3 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                      />
                      <select
                        value={stack.icon}
                        onChange={(e) =>
                          updateStackGroup(stack.id, {
                            icon: e.target.value as ProjectTechStackGroup['icon'],
                          })
                        }
                        aria-label={`Ikon bagian stack ${sIdx + 1}`}
                        className="h-9 px-3 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                      >
                        <option value="server">Ikon Server / Backend</option>
                        <option value="smartphone">Ikon Web / Mobile</option>
                        <option value="layers">Ikon Umum / Tools</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeStackGroup(stack.id)}
                      aria-label="Hapus bagian stack"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-[#F87171] hover:bg-red-50 dark:hover:bg-[#EF4444]/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {stack.items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => updateStackItem(stack.id, idx, 'label', e.target.value)}
                          placeholder="Label (misal: Framework)"
                          className="w-2/5 h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                        />
                        <input
                          type="text"
                          value={item.value}
                          onChange={(e) => updateStackItem(stack.id, idx, 'value', e.target.value)}
                          placeholder="Nilai (misal: Next.js / Laravel / Figma)"
                          className="flex-1 h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                        />
                        <button
                          type="button"
                          onClick={() => removeStackItem(stack.id, idx)}
                          aria-label="Hapus baris teknologi"
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addStackItem(stack.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-[#60A5FA] hover:underline cursor-pointer pt-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Baris Teknologi</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Roles & Modules */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
                3. Pembagian Role &amp; Modul Fitur (Opsional)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Isi jika proyek Anda memiliki pembagian hak akses pengguna (misal Admin, Staff, User).
                Jika lebih dari 1 role, matriks perbandingan otomatis dibuat.
              </p>
            </div>
            <button
              type="button"
              onClick={addRole}
              className="inline-flex items-center justify-center gap-1.5 px-3 h-9 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Role</span>
            </button>
          </div>

          {draft.roles.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kosongkan bagian ini jika proyek KP Anda tidak memakai pembagian role akses, atau klik
              &ldquo;Tambah Role&rdquo; untuk menambahkannya.
            </p>
          ) : (
            <div className="space-y-4">
              {draft.roles.map((role) => (
                <div
                  key={role.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#0D1320]/60 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                      <input
                        type="text"
                        value={role.title}
                        onChange={(e) => updateRole(role.id, { title: e.target.value })}
                        placeholder="Nama Role (misal: Admin)"
                        className="h-9 px-3 text-xs font-medium rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={role.subtitle}
                        onChange={(e) => updateRole(role.id, { subtitle: e.target.value })}
                        placeholder="Subjudul peran (opsional)"
                        className="h-9 px-3 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRole(role.id)}
                      aria-label="Hapus role"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-[#F87171] hover:bg-red-50 dark:hover:bg-[#EF4444]/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={role.summary}
                    onChange={(e) => updateRole(role.id, { summary: e.target.value })}
                    placeholder="Ringkasan tugas atau wewenang role ini..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 resize-none"
                  />

                  <div className="space-y-2 pt-1">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Daftar Modul &amp; Hak Akses
                    </p>
                    {role.capabilities.map((cap, cIdx) => (
                      <div key={cIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={cap.module}
                          onChange={(e) =>
                            updateCapability(role.id, cIdx, { module: e.target.value })
                          }
                          placeholder="Nama Modul / Fitur"
                          className="sm:col-span-4 h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                        />
                        <select
                          value={cap.access}
                          onChange={(e) =>
                            updateCapability(role.id, cIdx, {
                              access: e.target.value as ProjectAccessLevel,
                            })
                          }
                          className="sm:col-span-3 h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                        >
                          {ACCESS_LEVELS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {lvl}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={cap.note}
                          onChange={(e) =>
                            updateCapability(role.id, cIdx, { note: e.target.value })
                          }
                          placeholder="Keterangan singkat (opsional)"
                          className="sm:col-span-4 h-9 px-2.5 text-xs rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                        />
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeCapability(role.id, cIdx)}
                            aria-label="Hapus modul"
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addCapability(role.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-[#60A5FA] hover:underline cursor-pointer pt-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Modul</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 4: Optional Highlight Feature */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
              4. Fitur Unggulan / Catatan Tambahan (Opsional)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Judul Fitur Unggulan
              </label>
              <input
                type="text"
                maxLength={140}
                value={draft.highlightTitle || ''}
                onChange={(e) => setDraft((p) => ({ ...p, highlightTitle: e.target.value }))}
                placeholder="Contoh: Ekspor Laporan Otomatis ke Excel & PDF"
                className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Label Status
              </label>
              <input
                type="text"
                maxLength={60}
                value={draft.highlightBadge || ''}
                onChange={(e) => setDraft((p) => ({ ...p, highlightBadge: e.target.value }))}
                placeholder="Contoh: Fitur Utama"
                className="w-full h-10 px-3 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Penjelasan Singkat
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={draft.highlightDescription || ''}
              onChange={(e) => setDraft((p) => ({ ...p, highlightDescription: e.target.value }))}
              placeholder="Jelaskan keunggulan atau catatan khusus proyek KP Anda..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#090D16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 resize-none"
            />
          </div>
        </section>

        {/* Bottom Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            {project &&
              (confirmClear ? (
                <div className="inline-flex items-center gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Hapus seluruh data proyek ini?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      await onClearProject();
                      setConfirmClear(false);
                      setIsEditing(false);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#EF4444] text-white cursor-pointer"
                  >
                    Ya, Hapus
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-[#F87171] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Data Proyek</span>
                </button>
              ))}
          </div>

          <div className="flex items-center gap-2.5 justify-end">
            <button
              type="button"
              onClick={cancelEdit}
              className="px-4 h-10 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 h-10 text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Proyek KP'}</span>
            </motion.button>
          </div>
        </div>
      </form>
    );
  }

  // 2. EMPTY STATE (for other Google accounts or when cleared)
  if (!project) {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-6 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-[#3B82F6]/15 text-blue-600 dark:text-[#60A5FA] flex items-center justify-center mx-auto">
            <FolderPlus className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <p className="text-xs font-medium text-blue-600 dark:text-[#60A5FA]">
              Proyek Kerja Praktik · {UNIVERSITY_NAME}
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold font-display text-slate-900 dark:text-white">
              Belum Ada Proyek KP
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Setiap akun Google memiliki ruang dokumentasi Proyek KP sendiri. Buat profil proyek
              Kerja Praktik Anda — mulai dari judul, deskripsi, teknologi yang dipakai, hingga
              daftar role atau modul fitur.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={startCreate}
              className="inline-flex items-center justify-center gap-2 px-5 h-11 text-sm font-medium rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Proyek KP Saya</span>
            </motion.button>

            {isOwner && (
              <button
                type="button"
                disabled={saving}
                onClick={onRestoreOwnerDefault}
                className="inline-flex items-center justify-center gap-2 px-4 h-11 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Pulihkan Proyek Bawaan</span>
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  // 3. VIEW MODE
  const activeRole =
    project.roles.find((r) => r.id === selectedRoleId) || project.roles[0] || null;

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-medium text-emerald-700 dark:text-[#4ADE80]">
              Proyek Kerja Praktik · {UNIVERSITY_NAME}
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold font-display text-slate-900 dark:text-white">
              {project.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              {project.description}
            </p>
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-[#60A5FA] hover:underline pt-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="truncate max-w-xs sm:max-w-md">{project.repoUrl}</span>
              </a>
            )}
          </div>
          <div className="sm:text-right shrink-0 space-y-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/80 dark:border-slate-800/80 flex sm:flex-col items-center sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Tahap Saat Ini</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {project.stageLabel || 'Dalam Pengembangan'}
              </p>
              {project.stageNote && (
                <p className="text-xs text-slate-500">{project.stageNote}</p>
              )}
            </div>
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Proyek</span>
            </button>
          </div>
        </div>
      </section>

      {/* Highlight KPI Strip */}
      {kpis.length > 0 && (
        <section
          className={`grid grid-cols-2 ${
            kpis.length >= 4 ? 'lg:grid-cols-4' : kpis.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
          } gap-3 sm:gap-4`}
        >
          {kpis.map((item, idx) => (
            <motion.div
              key={`${item.label}-${idx}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-3.5 sm:p-4"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.label}</p>
              <p className="text-lg sm:text-xl font-semibold font-mono-num text-slate-900 dark:text-white mt-1 truncate">
                {item.value}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                {item.sub}
              </p>
            </motion.div>
          ))}
        </section>
      )}

      {/* Interactive Role Access Explorer */}
      {project.roles.length > 0 && activeRole && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl overflow-hidden">
          <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <h2 className="text-base font-semibold font-display text-slate-900 dark:text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-600 dark:text-[#60A5FA]" />
                <span>
                  Pembagian {project.roles.length} Role Akses (RBAC)
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pilih peran untuk melihat detail fitur yang dapat diakses maupun dibatasi.
              </p>
            </div>

            {project.roles.length > 1 && (
              <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 w-full sm:w-auto shrink-0">
                {project.roles.map((role) => {
                  const isSelected = activeRole.id === role.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setSelectedRoleId(role.id)}
                      className={`relative flex-1 sm:flex-initial px-2.5 sm:px-3 py-1.5 min-h-[36px] sm:min-h-[34px] text-[11px] sm:text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap text-center ${
                        isSelected
                          ? 'text-blue-700 dark:text-[#60A5FA]'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="project-role-tab"
                          transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                          className="absolute inset-0 rounded-md bg-white dark:bg-[#3B82F6]/15 shadow-xs dark:shadow-none border border-slate-200/80 dark:border-transparent"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{role.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeRole.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {(activeRole.subtitle || activeRole.summary) && (
                <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-[#0D1320]/50 border-b border-slate-200/80 dark:border-slate-800/80 space-y-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {activeRole.title}
                    {activeRole.subtitle && (
                      <>
                        {' — '}
                        <span className="text-slate-600 dark:text-slate-300 font-normal">
                          {activeRole.subtitle}
                        </span>
                      </>
                    )}
                  </p>
                  {activeRole.summary && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {activeRole.summary}
                    </p>
                  )}
                </div>
              )}

              {activeRole.capabilities.length > 0 && (
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                  {activeRole.capabilities.map((cap, idx) => (
                    <div
                      key={`${cap.module}-${idx}`}
                      className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {cap.module}
                        </p>
                        {cap.note && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {cap.note}
                          </p>
                        )}
                      </div>
                      <span
                        className={`text-xs font-medium shrink-0 inline-flex items-center gap-1.5 ${getAccessTextClass(
                          cap.access
                        )}`}
                      >
                        {cap.access === 'Tidak Ada Akses' ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : cap.access === 'Lihat Saja' ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>{cap.access}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      )}

      {/* Complete RBAC Matrix Table */}
      {rbacMatrix.length > 0 && project.roles.length >= 2 && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold font-display text-slate-900 dark:text-white">
              Matriks Perbandingan Hak Akses Fitur
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ringkasan izin akses untuk seluruh role pada proyek ini.
            </p>
          </div>

          {/* Mobile Stacked Matrix */}
          <div className="md:hidden divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {rbacMatrix.map((row) => (
              <div key={row.feature} className="p-4 space-y-2.5">
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                  {row.feature}
                </p>
                <div
                  className="grid gap-2 text-[11px]"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(project.roles.length, 3)}, minmax(0, 1fr))`,
                  }}
                >
                  {project.roles.map((role) => {
                    const val = row.values[role.id] || '—';
                    return (
                      <div key={role.id}>
                        <span className="block text-slate-500 truncate">{role.title}</span>
                        <span className={getMatrixCellClass(val)}>{val}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0D1320]/50">
                  <th className="py-3 px-5">Fitur / Modul</th>
                  {project.roles.map((role) => (
                    <th key={role.id} className="py-3 px-4">
                      {role.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
                {rbacMatrix.map((row) => (
                  <tr
                    key={row.feature}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/25 transition-colors"
                  >
                    <td className="py-3 px-5 font-medium text-slate-800 dark:text-slate-200">
                      {row.feature}
                    </td>
                    {project.roles.map((role) => {
                      const val = row.values[role.id] || '—';
                      return (
                        <td
                          key={role.id}
                          className={`py-3 px-4 whitespace-nowrap ${getMatrixCellClass(val)}`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Architecture & Tech Stack */}
      {project.techStacks.length > 0 && (
        <section
          className={`grid grid-cols-1 ${
            project.techStacks.length > 1 ? 'lg:grid-cols-2' : ''
          } gap-4`}
        >
          {project.techStacks.map((stack) => (
            <div
              key={stack.id}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-4 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3">
                {renderStackIcon(stack.icon)}
                <div>
                  <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-white">
                    {stack.title}
                  </h2>
                  {stack.subtitle && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{stack.subtitle}</p>
                  )}
                </div>
              </div>
              <dl className="divide-y divide-slate-200/70 dark:divide-slate-800/60 text-xs">
                {stack.items.map((it, idx) => (
                  <div
                    key={`${it.label}-${idx}`}
                    className="py-2 flex items-center justify-between gap-4"
                  >
                    <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      {it.label.toLowerCase().includes('database') && (
                        <Database className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                      )}
                      <span>{it.label}</span>
                    </dt>
                    <dd className="text-slate-900 dark:text-slate-100 font-medium text-right">
                      {it.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </section>
      )}

      {/* Optional Special Feature / Highlight Callout */}
      {project.highlightTitle && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs dark:shadow-none rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Wrench className="w-4 h-4 text-blue-600 dark:text-[#60A5FA] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {project.highlightTitle}
              </h3>
              {project.highlightDescription && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed max-w-2xl">
                  {project.highlightDescription}
                </p>
              )}
            </div>
          </div>
          {project.highlightBadge && (
            <span className="text-xs font-medium text-emerald-700 dark:text-[#4ADE80] shrink-0">
              {project.highlightBadge}
            </span>
          )}
        </section>
      )}
    </div>
  );
};
