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
  'block w-full min-w-0 max-w-full h-10 sm:h-9 px-3 text-sm rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] transition-colors';

const SMALL_INPUT_CLASS =
  'block w-full min-w-0 max-w-full h-10 sm:h-8 px-2.5 text-xs rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] transition-colors';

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
      <form onSubmit={handleSaveSubmit} className="space-y-5 min-w-0 overflow-x-hidden">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">
              {project ? 'Edit Proyek KP' : 'Buat Proyek KP Baru'}
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Tersimpan pribadi khusus untuk akun Google Anda.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={cancelEdit}
              className="px-3.5 h-10 sm:h-9 text-xs font-medium rounded-md border border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 h-10 sm:h-9 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60 text-[var(--btn-primary-text)] cursor-pointer"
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
        <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-4 sm:p-5 space-y-4 overflow-hidden">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              1. Informasi Proyek
            </h2>
          </div>

          <div className="space-y-3.5">
            <div className="min-w-0">
              <label className="block text-xs text-[var(--text-muted)] mb-1.5">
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

            <div className="min-w-0">
              <label className="block text-xs text-[var(--text-muted)] mb-1.5">
                Deskripsi Singkat <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                maxLength={FIELD_LIMITS.PROJECT_DESC_MAX}
                value={draft.description}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Jelaskan tujuan dan ruang lingkup proyek KP Anda..."
                className="block w-full min-w-0 px-3 py-2.5 text-sm leading-relaxed rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="min-w-0">
                <label className="block text-xs text-[var(--text-muted)] mb-1.5">
                  Tahap Saat Ini
                </label>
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

              <div className="min-w-0">
                <label className="block text-xs text-[var(--text-muted)] mb-1.5">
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

            <div className="min-w-0">
              <label className="block text-xs text-[var(--text-muted)] mb-1.5">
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
        <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-4 sm:p-5 space-y-4 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] pb-3">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                2. Teknologi / Stack (Opsional)
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Backend, Frontend, Mobile, Database, atau Tools yang digunakan.
              </p>
            </div>
            <button
              type="button"
              onClick={addStackGroup}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 h-9 sm:h-8 text-xs font-medium rounded-md border border-[var(--border-input)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Bagian</span>
            </button>
          </div>

          {draft.techStacks.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">Belum ada bagian teknologi.</p>
          ) : (
            <div className="space-y-3">
              {draft.techStacks.map((stack, sIdx) => (
                <div
                  key={stack.id}
                  className="p-3.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-main)] space-y-3 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      Bagian #{sIdx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeStackGroup(stack.id)}
                      aria-label="Hapus bagian"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="sm:hidden">Hapus</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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

                  <div className="space-y-2">
                    {stack.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 sm:p-0 rounded-md sm:rounded-none bg-[var(--bg-surface)] sm:bg-transparent border sm:border-0 border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => updateStackItem(stack.id, idx, 'label', e.target.value)}
                          placeholder="Label (misal: Framework)"
                          className={`${SMALL_INPUT_CLASS} sm:col-span-5`}
                        />
                        <div className="flex items-center gap-2 sm:col-span-7 min-w-0">
                          <input
                            type="text"
                            value={item.value}
                            onChange={(e) => updateStackItem(stack.id, idx, 'value', e.target.value)}
                            placeholder="Nilai (misal: Laravel / Next.js)"
                            className={`${SMALL_INPUT_CLASS} flex-1 min-w-0`}
                          />
                          <button
                            type="button"
                            onClick={() => removeStackItem(stack.id, idx)}
                            aria-label="Hapus baris"
                            className="p-2 sm:p-1.5 rounded text-[var(--text-muted)] hover:text-red-600 cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addStackItem(stack.id)}
                      className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer pt-1"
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
        <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-4 sm:p-5 space-y-4 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] pb-3">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                3. Pembagian Role &amp; Modul (Opsional)
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Isi jika proyek memiliki pembagian hak akses pengguna.
              </p>
            </div>
            <button
              type="button"
              onClick={addRole}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 h-9 sm:h-8 text-xs font-medium rounded-md border border-[var(--border-input)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Role</span>
            </button>
          </div>

          {draft.roles.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Kosongkan jika proyek tidak memakai role akses.
            </p>
          ) : (
            <div className="space-y-3">
              {draft.roles.map((role, rIdx) => (
                <div
                  key={role.id}
                  className="p-3.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-main)] space-y-3 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      Role #{rIdx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeRole(role.id)}
                      aria-label="Hapus role"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-[var(--text-muted)] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="sm:hidden">Hapus</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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

                  <textarea
                    rows={2}
                    value={role.summary}
                    onChange={(e) => updateRole(role.id, { summary: e.target.value })}
                    placeholder="Ringkasan wewenang role ini..."
                    className="block w-full min-w-0 px-2.5 py-2 text-xs rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] resize-none"
                  />

                  <div className="space-y-2">
                    {role.capabilities.map((cap, cIdx) => (
                      <div
                        key={cIdx}
                        className="p-2.5 sm:p-0 rounded-md sm:rounded-none bg-[var(--bg-surface)] sm:bg-transparent border sm:border-0 border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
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
                        <div className="flex items-center gap-2 sm:col-span-5 min-w-0">
                          <input
                            type="text"
                            value={cap.note}
                            onChange={(e) =>
                              updateCapability(role.id, cIdx, { note: e.target.value })
                            }
                            placeholder="Keterangan"
                            className={`${SMALL_INPUT_CLASS} flex-1 min-w-0`}
                          />
                          <button
                            type="button"
                            onClick={() => removeCapability(role.id, cIdx)}
                            aria-label="Hapus modul"
                            className="p-2 sm:p-1.5 rounded text-[var(--text-muted)] hover:text-red-600 cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addCapability(role.id)}
                      className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer pt-1"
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
        <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-4 sm:p-5 space-y-3.5 overflow-hidden">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              4. Catatan / Fitur Tambahan (Opsional)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2 min-w-0">
              <label className="block text-xs text-[var(--text-muted)] mb-1.5">Judul</label>
              <input
                type="text"
                maxLength={140}
                value={draft.highlightTitle || ''}
                onChange={(e) => setDraft((p) => ({ ...p, highlightTitle: e.target.value }))}
                placeholder="Contoh: Fitur Ekspor Laporan Otomatis"
                className={INPUT_CLASS}
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs text-[var(--text-muted)] mb-1.5">Label Status</label>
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

          <div className="min-w-0">
            <label className="block text-xs text-[var(--text-muted)] mb-1.5">Penjelasan</label>
            <textarea
              rows={2}
              maxLength={500}
              value={draft.highlightDescription || ''}
              onChange={(e) => setDraft((p) => ({ ...p, highlightDescription: e.target.value }))}
              placeholder="Catatan tambahan proyek KP..."
              className="block w-full min-w-0 px-3 py-2 text-sm rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--progress-fill)] resize-none"
            />
          </div>
        </section>

        {/* Bottom Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex justify-center sm:justify-start">
            {project &&
              (confirmClear ? (
                <div className="inline-flex items-center gap-2">
                  <span className="text-xs text-[var(--text-muted)]">Hapus data proyek ini?</span>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 h-8 text-xs rounded-md border border-[var(--border-input)] text-[var(--text-muted)] cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 hover:underline py-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Data Proyek</span>
                </button>
              ))}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={cancelEdit}
              className="px-4 h-10 sm:h-9 text-xs font-medium rounded-md border border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 h-10 sm:h-9 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60 text-[var(--btn-primary-text)] cursor-pointer"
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
      <div className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-8 sm:p-12 text-center space-y-4">
        <div className="w-10 h-10 rounded-md bg-[var(--nav-active-bg)] border border-[var(--nav-active-border)] text-[var(--nav-active-text)] flex items-center justify-center mx-auto">
          <FolderPlus className="w-4 h-4" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">
            Belum Ada Proyek KP
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
            Setiap akun Google memiliki dokumentasi Proyek KP sendiri. Buat proyek Anda untuk
            mencatat deskripsi, tech stack, dan pembagian role.
          </p>
        </div>
        <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-medium rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Proyek KP</span>
          </button>

          {isOwner && (
            <button
              type="button"
              disabled={saving}
              onClick={onRestoreOwnerDefault}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-md border border-[var(--border-input)] bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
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
      <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs text-[var(--text-muted)]">Proyek KP · {UNIVERSITY_NAME}</p>
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">
              {project.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              {project.description}
            </p>
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono-num text-[var(--nav-active-text)] underline underline-offset-2 pt-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="truncate max-w-xs sm:max-w-md">{project.repoUrl}</span>
              </a>
            )}
          </div>

          <div className="sm:text-right shrink-0 space-y-2.5 pt-3 sm:pt-0 border-t sm:border-t-0 border-[var(--border-subtle)] flex sm:flex-col items-center sm:items-end justify-between gap-3">
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">Status</p>
              <p className="text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>{project.stageLabel || 'Dalam Pengembangan'}</span>
              </p>
              {project.stageNote && (
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{project.stageNote}</p>
              )}
            </div>
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md border border-[var(--border-input)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer shrink-0"
            >
              <Pencil className="w-3 h-3" />
              <span>Edit</span>
            </button>
          </div>
        </div>
      </section>

      {kpis.length > 0 && (
        <section
          className={`border border-[var(--border-main)] rounded-lg overflow-hidden bg-[var(--border-main)] grid grid-cols-2 ${
            kpis.length >= 4
              ? 'md:grid-cols-4'
              : kpis.length === 3
                ? 'md:grid-cols-3'
                : 'md:grid-cols-2'
          } gap-px`}
        >
          {kpis.map((item, idx) => (
            <div key={`${item.label}-${idx}`} className="bg-[var(--bg-surface)] p-3.5 sm:p-5 space-y-1 min-w-0">
              <p className="text-xs text-[var(--text-muted)] truncate">{item.label}</p>
              <p className="text-sm sm:text-base font-semibold font-mono-num text-[var(--text-primary)] truncate">
                {item.value}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">{item.sub}</p>
            </div>
          ))}
        </section>
      )}

      {project.roles.length > 0 && activeRole && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[var(--text-muted)]" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Pembagian {project.roles.length} Role Akses (RBAC)
              </h2>
            </div>

            {project.roles.length > 1 && (
              <div className="flex flex-wrap gap-0.5 p-0.5 rounded-md bg-[var(--bg-input)] border border-[var(--border-input)] w-full sm:w-auto shrink-0">
                {project.roles.map((role) => {
                  const isSelected = activeRole.id === role.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setSelectedRoleId(role.id)}
                      className={`relative flex-1 sm:flex-initial px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap text-center ${
                        isSelected
                          ? 'text-[var(--nav-active-text)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="project-role-tab"
                          transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                          className="absolute inset-0 rounded bg-[var(--nav-active-bg)] border border-[var(--nav-active-border)]"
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
                <div className="px-5 py-3.5 bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] space-y-1">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {activeRole.title}
                    {activeRole.subtitle && (
                      <span className="font-normal text-[var(--text-muted)]"> — {activeRole.subtitle}</span>
                    )}
                  </p>
                  {activeRole.summary && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{activeRole.summary}</p>
                  )}
                </div>
              )}

              {activeRole.capabilities.length > 0 && (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {activeRole.capabilities.map((cap, idx) => (
                    <div
                      key={`${cap.module}-${idx}`}
                      className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--text-primary)]">
                          {cap.module}
                        </p>
                        {cap.note && <p className="text-xs text-[var(--text-muted)] mt-0.5">{cap.note}</p>}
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
        <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Matriks Hak Akses
            </h2>
          </div>

          <div className="md:hidden divide-y divide-[var(--border-subtle)]">
            {rbacMatrix.map((row) => (
              <div key={row.feature} className="p-4 space-y-2">
                <p className="text-xs font-medium text-[var(--text-primary)]">{row.feature}</p>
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
                        <span className="block text-[var(--text-muted)] truncate">{role.title}</span>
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
                <tr className="border-b border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-muted)] bg-[var(--bg-subtle)]">
                  <th className="py-2.5 px-5">Fitur / Modul</th>
                  {project.roles.map((role) => (
                    <th key={role.id} className="py-2.5 px-4">
                      {role.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {rbacMatrix.map((row) => (
                  <tr
                    key={row.feature}
                    className="hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <td className="py-2.5 px-5 font-medium text-[var(--text-primary)]">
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
            project.techStacks.length > 1 ? 'md:grid-cols-2' : ''
          } gap-5`}
        >
          {project.techStacks.map((stack) => (
            <div
              key={stack.id}
              className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-5 space-y-3"
            >
              <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
                {renderStackIcon(stack.icon)}
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    {stack.title}
                  </h2>
                  {stack.subtitle && <p className="text-xs text-[var(--text-muted)]">{stack.subtitle}</p>}
                </div>
              </div>
              <dl className="divide-y divide-[var(--border-subtle)] text-xs">
                {stack.items.map((it, idx) => (
                  <div
                    key={`${it.label}-${idx}`}
                    className="py-2 flex items-center justify-between gap-4"
                  >
                    <dt className="text-[var(--text-muted)] flex items-center gap-1.5">
                      {it.label.toLowerCase().includes('database') && (
                        <Database className="w-3.5 h-3.5 opacity-70" />
                      )}
                      <span>{it.label}</span>
                    </dt>
                    <dd className="text-[var(--text-primary)] font-medium text-right">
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
        <section className="bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Wrench className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {project.highlightTitle}
              </h3>
              {project.highlightDescription && (
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed max-w-2xl">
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
