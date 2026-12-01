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
      return 'text-emerald-700 dark:text-emerald-400';
    case 'Lihat Saja':
      return 'text-indigo-700 dark:text-indigo-400';
    case 'Tidak Ada Akses':
      return 'text-[#8A847C]';
  }
}

function getMatrixCellClass(value: string): string {
  const lower = value.toLowerCase();
  if (lower === 'tidak' || lower === 'tidak ada akses' || lower === '—' || lower === '-') {
    return 'text-[#8A847C]';
  }
  if (lower.includes('lihat') && !lower.includes('input')) {
    return 'text-indigo-700 dark:text-indigo-400';
  }
  return 'text-emerald-700 dark:text-emerald-400 font-medium';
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
      return <Server className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />;
    case 'smartphone':
      return <Smartphone className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />;
    default:
      return <Layers className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />;
  }
}

const INPUT_CLASS =
  'w-full h-10 px-3 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] placeholder:text-[#9C968E] dark:placeholder:text-[#5E5B55] focus:outline-none focus:bg-white dark:focus:bg-[#141412] focus:border-[#171614] dark:focus:border-[#A19E95]';

const SMALL_INPUT_CLASS =
  'h-9 px-2.5 text-xs rounded-xl bg-white dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] placeholder:text-[#9C968E] dark:placeholder:text-[#5E5B55] focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95]';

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

  // 1. CREATE / EDIT FORM MODE
  if (isEditing) {
    return (
      <form onSubmit={handleSaveSubmit} className="space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-mono-num uppercase tracking-[0.1em] text-[#8A847C]">
              Editor Spesifikasi Proyek
            </p>
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#171614] dark:text-[#F2F1EC]">
              {project ? 'Edit Proyek KP Saya' : 'Buat Proyek KP Baru'}
            </h1>
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A19E95]">
              Tersimpan pribadi hanya untuk akun Google Anda.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-white dark:bg-[#161614] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 h-10 text-xs sm:text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white disabled:opacity-60 text-[#FAF9F6] dark:text-[#141413] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Proyek'}</span>
            </button>
          </div>
        </header>

        {formError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
            {formError}
          </div>
        )}

        {/* Section 1: Basic Info */}
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#EFECE4] dark:border-[#22211E] pb-3">
            <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
              1. Informasi Utama Proyek KP
            </h2>
            <p className="text-xs text-[#8A847C] mt-0.5">
              Judul, ringkasan, dan tahap pengerjaan proyek Anda.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                Judul Proyek KP <span className="text-rose-600">*</span>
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
              <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                Deskripsi Singkat Proyek <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={3}
                required
                maxLength={FIELD_LIMITS.PROJECT_DESC_MAX}
                value={draft.description}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Jelaskan tujuan sistem, masalah yang diselesaikan, serta ruang lingkup proyek KP Anda..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] placeholder:text-[#9C968E] dark:placeholder:text-[#5E5B55] focus:outline-none focus:bg-white dark:focus:bg-[#141412] focus:border-[#171614] dark:focus:border-[#A19E95] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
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

              <div>
                <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                  Catatan Tahap (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.PROJECT_NOTE_MAX}
                  value={draft.stageNote}
                  onChange={(e) => setDraft((p) => ({ ...p, stageNote: e.target.value }))}
                  placeholder="Contoh: Progres 70% / Uji coba internal"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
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
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EFECE4] dark:border-[#22211E] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
                2. Teknologi / Stack yang Digunakan (Opsional)
              </h2>
              <p className="text-xs text-[#8A847C] mt-0.5">
                Tambahkan Backend, Frontend, Mobile, Database, atau Tools Desain sesuai proyek Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={addStackGroup}
              className="inline-flex items-center justify-center gap-1.5 px-3 h-9 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Bagian Stack</span>
            </button>
          </div>

          {draft.techStacks.length === 0 ? (
            <p className="text-xs text-[#8A847C]">
              Belum ada bagian teknologi. Klik &ldquo;Tambah Bagian Stack&rdquo; untuk menambahkan.
            </p>
          ) : (
            <div className="space-y-4">
              {draft.techStacks.map((stack, sIdx) => (
                <div
                  key={stack.id}
                  className="p-4 rounded-xl bg-[#FAF9F6] dark:bg-[#121210] border border-[#EFECE4] dark:border-[#22211E] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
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
                      <select
                        value={stack.icon}
                        onChange={(e) =>
                          updateStackGroup(stack.id, {
                            icon: e.target.value as ProjectTechStackGroup['icon'],
                          })
                        }
                        aria-label={`Ikon bagian stack ${sIdx + 1}`}
                        className={SMALL_INPUT_CLASS}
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
                      className="p-2 rounded-lg text-[#8A847C] hover:text-rose-600 cursor-pointer"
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
                          className={`w-2/5 ${SMALL_INPUT_CLASS}`}
                        />
                        <input
                          type="text"
                          value={item.value}
                          onChange={(e) => updateStackItem(stack.id, idx, 'value', e.target.value)}
                          placeholder="Nilai (misal: Next.js / Laravel / Figma)"
                          className={`flex-1 ${SMALL_INPUT_CLASS}`}
                        />
                        <button
                          type="button"
                          onClick={() => removeStackItem(stack.id, idx)}
                          aria-label="Hapus baris teknologi"
                          className="p-2 rounded-lg text-[#8A847C] hover:text-rose-600 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addStackItem(stack.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer pt-1"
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
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EFECE4] dark:border-[#22211E] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
                3. Pembagian Role &amp; Modul Fitur (Opsional)
              </h2>
              <p className="text-xs text-[#8A847C] mt-0.5">
                Isi jika proyek memiliki beberapa peran akses. Matriks perbandingan otomatis dibuat
                jika terdapat 2 role atau lebih.
              </p>
            </div>
            <button
              type="button"
              onClick={addRole}
              className="inline-flex items-center justify-center gap-1.5 px-3 h-9 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Role</span>
            </button>
          </div>

          {draft.roles.length === 0 ? (
            <p className="text-xs text-[#8A847C]">
              Kosongkan jika proyek KP tidak menggunakan pembagian role akses.
            </p>
          ) : (
            <div className="space-y-4">
              {draft.roles.map((role) => (
                <div
                  key={role.id}
                  className="p-4 rounded-xl bg-[#FAF9F6] dark:bg-[#121210] border border-[#EFECE4] dark:border-[#22211E] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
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
                      className="p-2 rounded-lg text-[#8A847C] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={role.summary}
                    onChange={(e) => updateRole(role.id, { summary: e.target.value })}
                    placeholder="Ringkasan tugas atau wewenang role ini..."
                    className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] focus:outline-none focus:border-[#171614] dark:focus:border-[#A19E95] resize-none"
                  />

                  <div className="space-y-2 pt-1">
                    <p className="text-[11px] font-medium text-[#8A847C]">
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
                          className={`sm:col-span-4 ${SMALL_INPUT_CLASS}`}
                        />
                        <select
                          value={cap.access}
                          onChange={(e) =>
                            updateCapability(role.id, cIdx, {
                              access: e.target.value as ProjectAccessLevel,
                            })
                          }
                          className={`sm:col-span-3 ${SMALL_INPUT_CLASS}`}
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
                          className={`sm:col-span-4 ${SMALL_INPUT_CLASS}`}
                        />
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeCapability(role.id, cIdx)}
                            aria-label="Hapus modul"
                            className="p-2 rounded-lg text-[#8A847C] hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addCapability(role.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer pt-0.5"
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

        {/* Section 4: Optional Highlight */}
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#EFECE4] dark:border-[#22211E] pb-3">
            <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
              4. Fitur Unggulan / Catatan Tambahan (Opsional)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                Judul Fitur Unggulan
              </label>
              <input
                type="text"
                maxLength={140}
                value={draft.highlightTitle || ''}
                onChange={(e) => setDraft((p) => ({ ...p, highlightTitle: e.target.value }))}
                placeholder="Contoh: Ekspor Laporan Otomatis ke Excel & PDF"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
                Label Status
              </label>
              <input
                type="text"
                maxLength={60}
                value={draft.highlightBadge || ''}
                onChange={(e) => setDraft((p) => ({ ...p, highlightBadge: e.target.value }))}
                placeholder="Contoh: Fitur Utama"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57534E] dark:text-[#A19E95] mb-1.5">
              Penjelasan Singkat
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={draft.highlightDescription || ''}
              onChange={(e) => setDraft((p) => ({ ...p, highlightDescription: e.target.value }))}
              placeholder="Jelaskan keunggulan atau catatan khusus proyek KP Anda..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] placeholder:text-[#9C968E] dark:placeholder:text-[#5E5B55] focus:outline-none focus:bg-white dark:focus:bg-[#141412] focus:border-[#171614] dark:focus:border-[#A19E95] resize-none"
            />
          </div>
        </section>

        {/* Bottom Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            {project &&
              (confirmClear ? (
                <div className="inline-flex items-center gap-2">
                  <span className="text-xs text-[#8A847C]">Hapus seluruh data proyek ini?</span>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-[#E5E2D9] dark:border-[#2A2926] text-[#57534E] dark:text-[#A19E95] cursor-pointer"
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
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-rose-600 text-white cursor-pointer"
                  >
                    Ya, Hapus
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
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
              className="px-4 h-10 text-sm font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-white dark:bg-[#161614] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 h-10 text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white disabled:opacity-60 text-[#FAF9F6] dark:text-[#141413] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Proyek KP'}</span>
            </button>
          </div>
        </div>
      </form>
    );
  }

  // 2. EMPTY STATE
  if (!project) {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-8 sm:p-12 text-center space-y-5 shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F3EE] dark:bg-[#1E1E1B] border border-[#E5E2D9] dark:border-[#2A2926] text-[#171614] dark:text-[#F2F1EC] flex items-center justify-center mx-auto">
            <FolderPlus className="w-5 h-5" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <p className="text-[11px] font-mono-num uppercase tracking-[0.1em] text-[#8A847C]">
              Proyek Kerja Praktik · {UNIVERSITY_NAME}
            </p>
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#171614] dark:text-[#F2F1EC]">
              Belum Ada Proyek KP
            </h1>
            <p className="text-sm text-[#57534E] dark:text-[#A19E95] leading-relaxed">
              Setiap akun Google memiliki ruang dokumentasi Proyek KP sendiri. Buat spesifikasi
              proyek Anda — mulai dari judul, deskripsi, teknologi, hingga daftar role akses.
            </p>
          </div>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={startCreate}
              className="inline-flex items-center justify-center gap-2 px-5 h-11 text-sm font-medium rounded-xl bg-[#171614] hover:bg-[#2C2A26] dark:bg-[#F2F1EC] dark:hover:bg-white text-[#FAF9F6] dark:text-[#141413] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Proyek KP Saya</span>
            </button>

            {isOwner && (
              <button
                type="button"
                disabled={saving}
                onClick={onRestoreOwnerDefault}
                className="inline-flex items-center justify-center gap-2 px-4 h-11 text-sm font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-white dark:bg-transparent text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] transition-colors cursor-pointer"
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

  // 3. VIEW MODE — Architectural Spec Sheet
  const activeRole =
    project.roles.find((r) => r.id === selectedRoleId) || project.roles[0] || null;

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <p className="text-[11px] font-mono-num uppercase tracking-[0.1em] text-[#0F766E] dark:text-[#2DD4BF]">
              Proyek Kerja Praktik · {UNIVERSITY_NAME}
            </p>
            <h1 className="text-2xl sm:text-[26px] font-semibold tracking-[-0.025em] text-[#171614] dark:text-[#F2F1EC]">
              {project.title}
            </h1>
            <p className="text-sm text-[#57534E] dark:text-[#A19E95] max-w-2xl leading-relaxed">
              {project.description}
            </p>
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono-num font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline pt-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="truncate max-w-xs sm:max-w-md">{project.repoUrl}</span>
              </a>
            )}
          </div>
          <div className="sm:text-right shrink-0 space-y-2.5 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#EFECE4] dark:border-[#22211E] flex sm:flex-col items-center sm:items-end justify-between gap-3">
            <div>
              <p className="text-[11px] text-[#8A847C]">Tahap Saat Ini</p>
              <p className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC] inline-flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF]" />
                <span>{project.stageLabel || 'Dalam Pengembangan'}</span>
              </p>
              {project.stageNote && (
                <p className="text-xs text-[#8A847C] mt-0.5">{project.stageNote}</p>
              )}
            </div>
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-xl border border-[#E5E2D9] dark:border-[#2A2926] bg-[#FAF9F6] dark:bg-[#111110] text-[#57534E] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F2F1EC] transition-colors cursor-pointer shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Proyek</span>
            </button>
          </div>
        </div>
      </section>

      {/* Unified Hairline KPI Strip */}
      {kpis.length > 0 && (
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
          <div
            className={`grid grid-cols-2 ${
              kpis.length >= 4
                ? 'lg:grid-cols-4'
                : kpis.length === 3
                  ? 'lg:grid-cols-3'
                  : 'lg:grid-cols-2'
            } divide-y lg:divide-y-0 divide-x divide-[#EFECE4] dark:divide-[#22211E]`}
          >
            {kpis.map((item, idx) => (
              <div key={`${item.label}-${idx}`} className="p-4 sm:p-5 space-y-1">
                <p className="text-xs text-[#8A847C] dark:text-[#78746C] truncate">{item.label}</p>
                <p className="text-lg sm:text-xl font-semibold font-mono-num text-[#171614] dark:text-[#F2F1EC] truncate">
                  {item.value}
                </p>
                <p className="text-[11px] text-[#57534E] dark:text-[#A19E95] truncate">{item.sub}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Role Access Explorer */}
      {project.roles.length > 0 && activeRole && (
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
          <div className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EFECE4] dark:border-[#22211E]">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-[#171614] dark:text-[#F2F1EC] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                <span>Pembagian {project.roles.length} Role Akses (RBAC)</span>
              </h2>
              <p className="text-xs text-[#8A847C]">
                Pilih peran untuk melihat rincian modul yang dapat diakses maupun dibatasi.
              </p>
            </div>

            {project.roles.length > 1 && (
              <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#F4F3EE] dark:bg-[#111110] border border-[#E5E2D9] dark:border-[#262522] w-full sm:w-auto shrink-0">
                {project.roles.map((role) => {
                  const isSelected = activeRole.id === role.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setSelectedRoleId(role.id)}
                      className={`relative flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap text-center ${
                        isSelected
                          ? 'text-[#171614] dark:text-[#F2F1EC]'
                          : 'text-[#8A847C] hover:text-[#171614] dark:hover:text-[#F2F1EC]'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="project-role-tab"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute inset-0 rounded-lg bg-white dark:bg-[#22211E] shadow-xs"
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
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
            >
              {(activeRole.subtitle || activeRole.summary) && (
                <div className="px-5 sm:px-6 py-4 bg-[#FAF9F6] dark:bg-[#121210] border-b border-[#EFECE4] dark:border-[#22211E] space-y-1">
                  <p className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
                    {activeRole.title}
                    {activeRole.subtitle && (
                      <>
                        {' — '}
                        <span className="text-[#57534E] dark:text-[#A19E95] font-normal">
                          {activeRole.subtitle}
                        </span>
                      </>
                    )}
                  </p>
                  {activeRole.summary && (
                    <p className="text-xs text-[#57534E] dark:text-[#A19E95] leading-relaxed">
                      {activeRole.summary}
                    </p>
                  )}
                </div>
              )}

              {activeRole.capabilities.length > 0 && (
                <div className="divide-y divide-[#EFECE4] dark:divide-[#22211E]">
                  {activeRole.capabilities.map((cap, idx) => (
                    <div
                      key={`${cap.module}-${idx}`}
                      className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#171614] dark:text-[#F2F1EC]">
                          {cap.module}
                        </p>
                        {cap.note && (
                          <p className="text-xs text-[#8A847C] mt-0.5">{cap.note}</p>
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
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
          <div className="px-5 sm:px-6 py-4 border-b border-[#EFECE4] dark:border-[#22211E]">
            <h2 className="text-base font-semibold text-[#171614] dark:text-[#F2F1EC]">
              Matriks Perbandingan Hak Akses Fitur
            </h2>
            <p className="text-xs text-[#8A847C] mt-0.5">
              Ringkasan izin akses untuk seluruh role pada proyek ini.
            </p>
          </div>

          <div className="md:hidden divide-y divide-[#EFECE4] dark:divide-[#22211E]">
            {rbacMatrix.map((row) => (
              <div key={row.feature} className="p-4 space-y-2.5">
                <p className="text-xs font-medium text-[#171614] dark:text-[#F2F1EC]">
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
                        <span className="block text-[#8A847C] truncate">{role.title}</span>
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
                <tr className="border-b border-[#EFECE4] dark:border-[#22211E] bg-[#FAF9F6] dark:bg-[#121210] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A847C]">
                  <th className="py-3 px-6">Fitur / Modul</th>
                  {project.roles.map((role) => (
                    <th key={role.id} className="py-3 px-4">
                      {role.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] dark:divide-[#22211E] text-xs">
                {rbacMatrix.map((row) => (
                  <tr
                    key={row.feature}
                    className="hover:bg-[#FAF9F6] dark:hover:bg-[#1B1B18] transition-colors"
                  >
                    <td className="py-3 px-6 font-medium text-[#171614] dark:text-[#F2F1EC]">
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

      {/* Tech Stack Spec Sheets */}
      {project.techStacks.length > 0 && (
        <section
          className={`grid grid-cols-1 ${
            project.techStacks.length > 1 ? 'lg:grid-cols-2' : ''
          } gap-5`}
        >
          {project.techStacks.map((stack) => (
            <div
              key={stack.id}
              className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none"
            >
              <div className="flex items-center gap-2.5 border-b border-[#EFECE4] dark:border-[#22211E] pb-3">
                {renderStackIcon(stack.icon)}
                <div>
                  <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
                    {stack.title}
                  </h2>
                  {stack.subtitle && <p className="text-xs text-[#8A847C]">{stack.subtitle}</p>}
                </div>
              </div>
              <dl className="divide-y divide-[#EFECE4] dark:divide-[#22211E] text-xs">
                {stack.items.map((it, idx) => (
                  <div
                    key={`${it.label}-${idx}`}
                    className="py-2.5 flex items-center justify-between gap-4"
                  >
                    <dt className="text-[#8A847C] flex items-center gap-1.5">
                      {it.label.toLowerCase().includes('database') && (
                        <Database className="w-3.5 h-3.5 text-[#8A847C]" />
                      )}
                      <span>{it.label}</span>
                    </dt>
                    <dd className="text-[#171614] dark:text-[#F2F1EC] font-medium text-right">
                      {it.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </section>
      )}

      {/* Optional Highlight Callout */}
      {project.highlightTitle && (
        <section className="bg-white dark:bg-[#161614] border border-[#E5E2D9] dark:border-[#262522] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(23,22,20,0.03)] dark:shadow-none">
          <div className="flex items-start gap-3">
            <Wrench className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-[#171614] dark:text-[#F2F1EC]">
                {project.highlightTitle}
              </h3>
              {project.highlightDescription && (
                <p className="text-xs text-[#57534E] dark:text-[#A19E95] mt-1 leading-relaxed max-w-2xl">
                  {project.highlightDescription}
                </p>
              )}
            </div>
          </div>
          {project.highlightBadge && (
            <span className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] shrink-0">
              {project.highlightBadge}
            </span>
          )}
        </section>
      )}
    </div>
  );
};
