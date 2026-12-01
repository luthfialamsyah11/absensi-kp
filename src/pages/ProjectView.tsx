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
} from '@/types';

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

const INPUT_CLASS =
  'w-full h-9 px-3 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400 transition-colors';

const SMALL_INPUT_CLASS =
  'h-8 px-2.5 text-xs rounded-md bg-white dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400 transition-colors';

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function getAccessTextClass(access: ProjectAccessLevel): string {
  switch (access) {
    case 'Penuh':
    case 'Input & Lihat':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'Lihat Saja':
      return 'text-neutral-600 dark:text-neutral-300';
    case 'Tidak Ada Akses':
      return 'text-neutral-400 dark:text-neutral-600';
  }
}

function getMatrixCellClass(value: string): string {
  const lower = value.toLowerCase();
  if (lower === 'tidak' || lower === 'tidak ada akses' || lower === '—' || lower === '-') {
    return 'text-neutral-400 dark:text-neutral-600';
  }
  if (lower.includes('lihat') && !lower.includes('input')) {
    return 'text-neutral-600 dark:text-neutral-300';
  }
  return 'text-emerald-600 dark:text-emerald-400 font-medium';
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
        subtitle: '',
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
  const cls = 'w-4 h-4 text-neutral-500 shrink-0';
  switch (icon) {
    case 'server':
      return <Server className={cls} />;
    case 'smartphone':
      return <Smartphone className={cls} />;
    default:
      return <Layers className={cls} />;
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

  const addStackGroup = () => {
    setDraft((prev) => ({
      ...prev,
      techStacks: [
        ...prev.techStacks,
        {
          id: makeId('stack'),
          title: `Stack ${prev.techStacks.length + 1}`,
          subtitle: '',
          icon:
            prev.techStacks.length === 0
              ? 'server'
              : prev.techStacks.length === 1
                ? 'smartphone'
                : 'layers',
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

  // 1. CREATE / EDIT FORM
  if (isEditing) {
    return (
      <form onSubmit={handleSaveSubmit} className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-[#0A0A0A] dark:text-white">
              {project ? 'Edit Proyek KP' : 'Buat Proyek KP Baru'}
            </h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              Tersimpan pribadi khusus untuk akun Google Anda.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cancelEdit}
              className="px-3.5 h-9 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#111111] text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 h-9 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] disabled:opacity-60 text-white dark:text-[#0A0A0A] cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Proyek'}
            </button>
          </div>
        </div>

        {formError && (
          <div className="p-3 rounded-md bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-xs text-red-700 dark:text-red-300">
            {formError}
          </div>
        )}

        {/* Section 1: Basic Info */}
        <section className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-5 space-y-4">
          <div className="border-b border-[#EAEAEA] dark:border-[#1F1F1F] pb-3">
            <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
              1. Informasi Proyek
            </h2>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs text-neutral-500 mb-1.5">
                Judul Proyek <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.PROJECT_TITLE_MAX}
                value={draft.title}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Contoh: Sistem Inventaris Gudang Berbasis Web"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-500 mb-1.5">
                Deskripsi Singkat <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                maxLength={FIELD_LIMITS.PROJECT_DESC_MAX}
                value={draft.description}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Jelaskan tujuan dan ruang lingkup proyek KP Anda..."
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">Tahap Saat Ini</label>
                <input
                  type="text"
                  list="stage-suggestions"
                  maxLength={FIELD_LIMITS.PROJECT_STAGE_MAX}
                  value={draft.stageLabel}
                  onChange={(e) => setDraft((p) => ({ ...p, stageLabel: e.target.value }))}
                  placeholder="Contoh: Dalam Pengembangan"
                  className={INPUT_CLASS}
                />
                <datalist id="stage-suggestions">
                  {STAGE_SUGGESTIONS.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs text-neutral-500 mb-1.5">
                  Catatan Tahap (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.PROJECT_NOTE_MAX}
                  value={draft.stageNote}
                  onChange={(e) => setDraft((p) => ({ ...p, stageNote: e.target.value }))}
                  placeholder="Contoh: Progres 70%"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-neutral-500 mb-1.5">
                Link Repository / Demo (Opsional)
              </label>
              <input
                type="url"
                maxLength={FIELD_LIMITS.PROJECT_URL_MAX}
                value={draft.repoUrl || ''}
                onChange={(e) => setDraft((p) => ({ ...p, repoUrl: e.target.value }))}
                placeholder="https://github.com/username/nama-proyek"
                className={`${INPUT_CLASS} font-mono-num`}
              />
            </div>
          </div>
        </section>

        {/* Section 2: Tech Stack */}
        <section className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EAEAEA] dark:border-[#1F1F1F] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
                2. Teknologi / Stack (Opsional)
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Backend, Frontend, Mobile, Database, atau Tools yang digunakan.
              </p>
            </div>
            <button
              type="button"
              onClick={addStackGroup}
              className="inline-flex items-center justify-center gap-1 px-3 h-8 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-[#EDEDED] hover:bg-neutral-50 dark:hover:bg-[#1A1A1A] shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Bagian</span>
            </button>
          </div>

          {draft.techStacks.length === 0 ? (
            <p className="text-xs text-neutral-500">Belum ada bagian teknologi.</p>
          ) : (
            <div className="space-y-3">
              {draft.techStacks.map((stack) => (
                <div
                  key={stack.id}
                  className="p-3.5 rounded-md bg-[#FAFAFA] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222222] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                      <input
                        type="text"
                        value={stack.title}
                        onChange={(e) => updateStackGroup(stack.id, { title: e.target.value })}
                        placeholder="Nama Bagian (misal: Backend)"
                        className={SMALL_INPUT_CLASS}
                      />
                      <input
                        type="text"
                        value={stack.subtitle}
                        onChange={(e) => updateStackGroup(stack.id, { subtitle: e.target.value })}
                        placeholder="Keterangan singkat (opsional)"
                        className={SMALL_INPUT_CLASS}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeStackGroup(stack.id)}
                      aria-label="Hapus bagian"
                      className="p-1.5 rounded text-neutral-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
                          className={`${SMALL_INPUT_CLASS} w-2/5`}
                        />
                        <input
                          type="text"
                          value={item.value}
                          onChange={(e) => updateStackItem(stack.id, idx, 'value', e.target.value)}
                          placeholder="Nilai (misal: Laravel / Next.js)"
                          className={`${SMALL_INPUT_CLASS} flex-1`}
                        />
                        <button
                          type="button"
                          onClick={() => removeStackItem(stack.id, idx)}
                          aria-label="Hapus baris"
                          className="p-1.5 rounded text-neutral-500 hover:text-red-600 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addStackItem(stack.id)}
                      className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-black dark:hover:text-white cursor-pointer pt-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Tambah Baris</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Roles & Modules */}
        <section className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EAEAEA] dark:border-[#1F1F1F] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
                3. Pembagian Role &amp; Modul (Opsional)
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Isi jika proyek memiliki pembagian hak akses pengguna.
              </p>
            </div>
            <button
              type="button"
              onClick={addRole}
              className="inline-flex items-center justify-center gap-1 px-3 h-8 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-[#EDEDED] hover:bg-neutral-50 dark:hover:bg-[#1A1A1A] shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Role</span>
            </button>
          </div>

          {draft.roles.length === 0 ? (
            <p className="text-xs text-neutral-500">Kosongkan jika proyek tidak memakai role akses.</p>
          ) : (
            <div className="space-y-3">
              {draft.roles.map((role) => (
                <div
                  key={role.id}
                  className="p-3.5 rounded-md bg-[#FAFAFA] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222222] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                      <input
                        type="text"
                        value={role.title}
                        onChange={(e) => updateRole(role.id, { title: e.target.value })}
                        placeholder="Nama Role (misal: Admin)"
                        className={`${SMALL_INPUT_CLASS} font-medium`}
                      />
                      <input
                        type="text"
                        value={role.subtitle}
                        onChange={(e) => updateRole(role.id, { subtitle: e.target.value })}
                        placeholder="Subjudul peran (opsional)"
                        className={SMALL_INPUT_CLASS}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRole(role.id)}
                      aria-label="Hapus role"
                      className="p-1.5 rounded text-neutral-500 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={role.summary}
                    onChange={(e) => updateRole(role.id, { summary: e.target.value })}
                    placeholder="Ringkasan wewenang role ini..."
                    className="w-full px-2.5 py-2 text-xs rounded-md bg-white dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400 resize-none"
                  />

                  <div className="space-y-2">
                    {role.capabilities.map((cap, cIdx) => (
                      <div key={cIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={cap.module}
                          onChange={(e) =>
                            updateCapability(role.id, cIdx, { module: e.target.value })
                          }
                          placeholder="Nama Modul"
                          className={`${SMALL_INPUT_CLASS} sm:col-span-4`}
                        />
                        <select
                          value={cap.access}
                          onChange={(e) =>
                            updateCapability(role.id, cIdx, {
                              access: e.target.value as ProjectAccessLevel,
                            })
                          }
                          className={`${SMALL_INPUT_CLASS} sm:col-span-3`}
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
                          placeholder="Keterangan"
                          className={`${SMALL_INPUT_CLASS} sm:col-span-4`}
                        />
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeCapability(role.id, cIdx)}
                            aria-label="Hapus modul"
                            className="p-1.5 rounded text-neutral-500 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addCapability(role.id)}
                      className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-black dark:hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Tambah Modul</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 4: Highlight */}
        <section className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-5 space-y-3.5">
          <div className="border-b border-[#EAEAEA] dark:border-[#1F1F1F] pb-3">
            <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
              4. Catatan / Fitur Tambahan (Opsional)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs text-neutral-500 mb-1.5">Judul</label>
              <input
                type="text"
                maxLength={140}
                value={draft.highlightTitle || ''}
                onChange={(e) => setDraft((p) => ({ ...p, highlightTitle: e.target.value }))}
                placeholder="Contoh: Fitur Ekspor Laporan Otomatis"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1.5">Label Status</label>
              <input
                type="text"
                maxLength={60}
                value={draft.highlightBadge || ''}
                onChange={(e) => setDraft((p) => ({ ...p, highlightBadge: e.target.value }))}
                placeholder="Contoh: Terintegrasi"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-neutral-500 mb-1.5">Penjelasan</label>
            <textarea
              rows={2}
              maxLength={500}
              value={draft.highlightDescription || ''}
              onChange={(e) => setDraft((p) => ({ ...p, highlightDescription: e.target.value }))}
              placeholder="Catatan tambahan proyek KP..."
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAFAFA] dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:border-[#0A0A0A] dark:focus:border-neutral-400 resize-none"
            />
          </div>
        </section>

        {/* Bottom Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            {project &&
              (confirmClear ? (
                <div className="inline-flex items-center gap-2">
                  <span className="text-xs text-neutral-500">Hapus data proyek ini?</span>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 h-8 text-xs rounded-md border border-[#E5E5E5] dark:border-[#262626] text-neutral-500 cursor-pointer"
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
                    className="px-2.5 h-8 text-xs font-medium rounded-md bg-red-600 text-white cursor-pointer"
                  >
                    Ya, Hapus
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Data Proyek</span>
                </button>
              ))}
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={cancelEdit}
              className="px-4 h-9 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#111111] text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 h-9 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] disabled:opacity-60 text-white dark:text-[#0A0A0A] cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Proyek KP'}
            </button>
          </div>
        </div>
      </form>
    );
  }

  // 2. EMPTY STATE
  if (!project) {
    return (
      <div className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-8 sm:p-12 text-center space-y-4">
        <div className="w-10 h-10 rounded-md bg-neutral-100 dark:bg-[#191919] border border-[#EAEAEA] dark:border-[#262626] text-[#0A0A0A] dark:text-white flex items-center justify-center mx-auto">
          <FolderPlus className="w-4 h-4" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h1 className="text-lg font-semibold text-[#0A0A0A] dark:text-white">
            Belum Ada Proyek KP
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
            Setiap akun Google memiliki dokumentasi Proyek KP sendiri. Buat proyek Anda untuk
            mencatat deskripsi, tech stack, dan pembagian role.
          </p>
        </div>
        <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-medium rounded-md bg-[#0A0A0A] hover:bg-[#262626] dark:bg-white dark:hover:bg-[#E5E5E5] text-white dark:text-[#0A0A0A] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Proyek KP</span>
          </button>

          {isOwner && (
            <button
              type="button"
              disabled={saving}
              onClick={onRestoreOwnerDefault}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-transparent text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Pulihkan Bawaan</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // 3. VIEW MODE
  const activeRole =
    project.roles.find((r) => r.id === selectedRoleId) || project.roles[0] || null;

  return (
    <div className="space-y-5">
      <section className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs text-neutral-500">Proyek KP · {UNIVERSITY_NAME}</p>
            <h1 className="text-xl font-semibold text-[#0A0A0A] dark:text-white">
              {project.title}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-2xl leading-relaxed">
              {project.description}
            </p>
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono-num text-[#0A0A0A] dark:text-white underline underline-offset-2 pt-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="truncate max-w-xs sm:max-w-md">{project.repoUrl}</span>
              </a>
            )}
          </div>

          <div className="sm:text-right shrink-0 space-y-2.5 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#EAEAEA] dark:border-[#1F1F1F] flex sm:flex-col items-center sm:items-end justify-between gap-3">
            <div>
              <p className="text-[11px] text-neutral-500">Status</p>
              <p className="text-xs font-medium text-[#0A0A0A] dark:text-white inline-flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>{project.stageLabel || 'Dalam Pengembangan'}</span>
              </p>
              {project.stageNote && (
                <p className="text-[11px] text-neutral-500 mt-0.5">{project.stageNote}</p>
              )}
            </div>
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#161616] text-[#0A0A0A] dark:text-[#EDEDED] hover:bg-neutral-50 dark:hover:bg-[#1F1F1F] transition-colors cursor-pointer shrink-0"
            >
              <Pencil className="w-3 h-3" />
              <span>Edit</span>
            </button>
          </div>
        </div>
      </section>

      {kpis.length > 0 && (
        <section
          className={`bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden grid grid-cols-2 ${
            kpis.length >= 4
              ? 'lg:grid-cols-4'
              : kpis.length === 3
                ? 'lg:grid-cols-3'
                : 'lg:grid-cols-2'
          } divide-y lg:divide-y-0 divide-x divide-[#EAEAEA] dark:divide-[#222222]`}
        >
          {kpis.map((item, idx) => (
            <div key={`${item.label}-${idx}`} className="p-4 space-y-1">
              <p className="text-xs text-neutral-500 truncate">{item.label}</p>
              <p className="text-base font-semibold font-mono-num text-[#0A0A0A] dark:text-white truncate">
                {item.value}
              </p>
              <p className="text-[11px] text-neutral-500 truncate">{item.sub}</p>
            </div>
          ))}
        </section>
      )}

      {project.roles.length > 0 && activeRole && (
        <section className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAEAEA] dark:border-[#1F1F1F]">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-neutral-500" />
              <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
                Pembagian {project.roles.length} Role Akses (RBAC)
              </h2>
            </div>

            {project.roles.length > 1 && (
              <div className="flex flex-wrap gap-0.5 p-0.5 rounded-md bg-neutral-100 dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#242424] w-full sm:w-auto shrink-0">
                {project.roles.map((role) => {
                  const isSelected = activeRole.id === role.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setSelectedRoleId(role.id)}
                      className={`relative flex-1 sm:flex-initial px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap text-center ${
                        isSelected
                          ? 'text-[#0A0A0A] dark:text-white'
                          : 'text-neutral-500 hover:text-black dark:hover:text-white'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="project-role-tab"
                          transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                          className="absolute inset-0 rounded bg-white dark:bg-[#1E1E1E] border border-[#E5E5E5] dark:border-[#2E2E2E]"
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
            >
              {(activeRole.subtitle || activeRole.summary) && (
                <div className="px-5 py-3.5 bg-[#FAFAFA] dark:bg-[#141414] border-b border-[#EAEAEA] dark:border-[#1F1F1F] space-y-1">
                  <p className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
                    {activeRole.title}
                    {activeRole.subtitle && (
                      <span className="font-normal text-neutral-500"> — {activeRole.subtitle}</span>
                    )}
                  </p>
                  {activeRole.summary && (
                    <p className="text-xs text-neutral-500 leading-relaxed">{activeRole.summary}</p>
                  )}
                </div>
              )}

              {activeRole.capabilities.length > 0 && (
                <div className="divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F]">
                  {activeRole.capabilities.map((cap, idx) => (
                    <div
                      key={`${cap.module}-${idx}`}
                      className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                          {cap.module}
                        </p>
                        {cap.note && <p className="text-xs text-neutral-500 mt-0.5">{cap.note}</p>}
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

      {rbacMatrix.length > 0 && project.roles.length >= 2 && (
        <section className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EAEAEA] dark:border-[#1F1F1F]">
            <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
              Matriks Hak Akses
            </h2>
          </div>

          <div className="md:hidden divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F]">
            {rbacMatrix.map((row) => (
              <div key={row.feature} className="p-4 space-y-2">
                <p className="text-xs font-medium text-[#0A0A0A] dark:text-white">{row.feature}</p>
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
                        <span className="block text-neutral-500 truncate">{role.title}</span>
                        <span className={getMatrixCellClass(val)}>{val}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAEAEA] dark:border-[#1F1F1F] text-[11px] font-medium text-neutral-500 bg-[#FAFAFA] dark:bg-[#141414]">
                  <th className="py-2.5 px-5">Fitur / Modul</th>
                  {project.roles.map((role) => (
                    <th key={role.id} className="py-2.5 px-4">
                      {role.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F] text-xs">
                {rbacMatrix.map((row) => (
                  <tr
                    key={row.feature}
                    className="hover:bg-[#FAFAFA] dark:hover:bg-[#151515] transition-colors"
                  >
                    <td className="py-2.5 px-5 font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                      {row.feature}
                    </td>
                    {project.roles.map((role) => {
                      const val = row.values[role.id] || '—';
                      return (
                        <td
                          key={role.id}
                          className={`py-2.5 px-4 whitespace-nowrap ${getMatrixCellClass(val)}`}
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

      {project.techStacks.length > 0 && (
        <section
          className={`grid grid-cols-1 ${
            project.techStacks.length > 1 ? 'lg:grid-cols-2' : ''
          } gap-5`}
        >
          {project.techStacks.map((stack) => (
            <div
              key={stack.id}
              className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-5 space-y-3"
            >
              <div className="flex items-center gap-2 border-b border-[#EAEAEA] dark:border-[#1F1F1F] pb-3">
                {renderStackIcon(stack.icon)}
                <div>
                  <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
                    {stack.title}
                  </h2>
                  {stack.subtitle && <p className="text-xs text-neutral-500">{stack.subtitle}</p>}
                </div>
              </div>
              <dl className="divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F] text-xs">
                {stack.items.map((it, idx) => (
                  <div
                    key={`${it.label}-${idx}`}
                    className="py-2 flex items-center justify-between gap-4"
                  >
                    <dt className="text-neutral-500 flex items-center gap-1.5">
                      {it.label.toLowerCase().includes('database') && (
                        <Database className="w-3.5 h-3.5 opacity-70" />
                      )}
                      <span>{it.label}</span>
                    </dt>
                    <dd className="text-[#0A0A0A] dark:text-[#EDEDED] font-medium text-right">
                      {it.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </section>
      )}

      {project.highlightTitle && (
        <section className="bg-white dark:bg-[#111111] border border-[#EAEAEA] dark:border-[#222222] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Wrench className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-[#0A0A0A] dark:text-white">
                {project.highlightTitle}
              </h3>
              {project.highlightDescription && (
                <p className="text-xs text-neutral-500 mt-1 leading-relaxed max-w-2xl">
                  {project.highlightDescription}
                </p>
              )}
            </div>
          </div>
          {project.highlightBadge && (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
              {project.highlightBadge}
            </span>
          )}
        </section>
      )}
    </div>
  );
};
