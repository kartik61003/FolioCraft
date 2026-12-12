import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FilePlus2,
  FolderInput,
  FolderOutput,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  EMPTY_RESUME,
  ResumeData,
  SAMPLE_RESUME,
  SectionKey,
} from '../types/resume';
import { RichTextField } from './RichTextField';

type EditorTab =
  | 'profile'
  | 'summary'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'achievements'
  | 'layout';

const SECTION_LABELS: Record<SectionKey, string> = {
  summary: 'Summary',
  experience: 'Professional Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  achievements: 'Achievements',
};

interface ResumeEditorProps {
  resume: ResumeData;
  onChange: (next: ResumeData) => void;
  isEditingBase: boolean;
  activeVersionName: string;
  baseSavedAt: string | null;
  hasUnsavedBaseChanges: boolean;
  onSaveBase: () => void;
  onImportJson: (file: File) => void;
  onExportJson: () => void;
}

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const ResumeEditor: React.FC<ResumeEditorProps> = ({
  resume,
  onChange,
  isEditingBase,
  activeVersionName,
  baseSavedAt,
  hasUnsavedBaseChanges,
  onSaveBase,
  onImportJson,
  onExportJson,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('profile');
  const [availabilityInput, setAvailabilityInput] = useState('');
  const [confirmAction, setConfirmAction] = useState<'blank' | 'sample' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const updateProfile = (patch: Partial<ResumeData['profile']>) => {
    onChange({
      ...resume,
      profile: { ...resume.profile, ...patch },
    });
  };

  const addAvailabilityTag = () => {
    const trimmed = availabilityInput.trim();
    if (!trimmed) return;
    if (!resume.profile.availability.includes(trimmed)) {
      updateProfile({ availability: [...resume.profile.availability, trimmed] });
    }
    setAvailabilityInput('');
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= arr.length) return arr;
    const copy = [...arr];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    return copy;
  };

  const tabs: Array<{ id: EditorTab; label: string }> = [
    { id: 'profile', label: 'Profile' },
    { id: 'summary', label: 'Summary' },
    { id: 'experience', label: 'Experience' },
    { id: 'projects', label: 'Projects' },
    { id: 'skills', label: 'Skills' },
    { id: 'education', label: 'Education' },
    { id: 'achievements', label: 'Achievements' },
    { id: 'layout', label: 'Section Order' },
  ];

  return (
    <div className="flex h-full flex-col">
      {/* Editor Context Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-900">
              {isEditingBase ? 'Base Resume' : `Editing: ${activeVersionName}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {isEditingBase
                ? hasUnsavedBaseChanges
                  ? 'Unsaved edits'
                  : baseSavedAt
                  ? `Saved ${new Date(baseSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : 'Autosaved locally'
                : 'Version edits save automatically'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJson(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FolderInput className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FolderOutput className="h-3.5 w-3.5" />
            Backup JSON
          </button>
          {isEditingBase && (
            <button
              type="button"
              onClick={onSaveBase}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Save className="h-3.5 w-3.5" />
              Save Base Resume
            </button>
          )}
        </div>
      </div>

      {/* Section Sub-navigation */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-5 py-2 studio-scroll">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Form Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 studio-scroll">
        {activeTab === 'profile' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Contact &amp; Headline</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Keep contact info plain text and standard so ATS parsers read it cleanly.
                </p>
              </div>
              {confirmAction ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-600">
                    {confirmAction === 'blank' ? 'Clear all fields?' : 'Load sample profile?'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(
                        structuredClone(confirmAction === 'blank' ? EMPTY_RESUME : SAMPLE_RESUME)
                      );
                      setConfirmAction(null);
                    }}
                    className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmAction('sample')}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Load Sample
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction('blank')}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-rose-700 whitespace-nowrap shrink-0"
                  >
                    <FilePlus2 className="h-3 w-3" />
                    Start Blank
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Full Name</span>
                <input
                  type="text"
                  value={resume.profile.fullName}
                  onChange={(e) => updateProfile({ fullName: e.target.value })}
                  placeholder="e.g. Kartik Sharma"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Role Headline</span>
                <input
                  type="text"
                  value={resume.profile.headline}
                  onChange={(e) => updateProfile({ headline: e.target.value })}
                  placeholder="e.g. Software Engineer / Backend Developer"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Phone</span>
                <input
                  type="text"
                  value={resume.profile.phone}
                  onChange={(e) => updateProfile({ phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none tabular-nums"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Email</span>
                <input
                  type="email"
                  value={resume.profile.email}
                  onChange={(e) => updateProfile({ email: e.target.value })}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-medium text-slate-700">Location</span>
                <input
                  type="text"
                  value={resume.profile.location}
                  onChange={(e) => updateProfile({ location: e.target.value })}
                  placeholder="e.g. Bengaluru, India"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>

            {/* Availability / Work Preferences */}
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <span className="text-xs font-medium text-slate-700">
                Work Preference Items (shown inline in contact line)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={availabilityInput}
                  onChange={(e) => setAvailabilityInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addAvailabilityTag();
                    }
                  }}
                  placeholder="e.g. Open to Remote, Open to Relocate"
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addAvailabilityTag}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  Add Item
                </button>
              </div>
              {resume.profile.availability.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {resume.profile.availability.map((item, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateProfile({
                            availability: resume.profile.availability.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label={`Remove ${item}`}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Links */}
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">Profile Links</span>
                <button
                  type="button"
                  onClick={() =>
                    updateProfile({
                      links: [
                        ...resume.profile.links,
                        { id: makeId('lnk'), label: 'Portfolio', url: '' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Link
                </button>
              </div>

              <div className="space-y-2">
                {resume.profile.links.map((link, idx) => (
                  <div key={link.id} className="grid grid-cols-[120px_1fr_auto] gap-2 items-center">
                    <input
                      type="text"
                      value={link.label}
                      onChange={(e) => {
                        const next = [...resume.profile.links];
                        next[idx] = { ...link, label: e.target.value };
                        updateProfile({ links: next });
                      }}
                      placeholder="LinkedIn"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="url"
                      value={link.url}
                      onChange={(e) => {
                        const next = [...resume.profile.links];
                        next[idx] = { ...link, url: e.target.value };
                        updateProfile({ links: next });
                      }}
                      placeholder="https://..."
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateProfile({
                          links: resume.profile.links.filter((l) => l.id !== link.id),
                        })
                      }
                      aria-label="Delete link"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'summary' && (
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Professional Summary</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Highlight your core domain and stack. Select any phrase and click{' '}
                <strong>B</strong> (or press Ctrl/Cmd+B) to make it bold in the resume.
              </p>
            </div>
            <RichTextField
              value={resume.summary}
              onChange={(summary) => onChange({ ...resume, summary })}
              rows={6}
              placeholder="Concise 3–4 line overview of your engineering background, core technologies, and impact..."
            />
          </div>
        )}

        {activeTab === 'experience' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Professional Experience</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Start every bullet with an action verb and bold key technologies or metrics.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    experience: [
                      {
                        id: makeId('exp'),
                        role: '',
                        company: '',
                        location: '',
                        startDate: '',
                        endDate: 'Present',
                        bullets: [''],
                      },
                      ...resume.experience,
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Role
              </button>
            </div>

            {resume.experience.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-sm text-slate-600">No work experience entries yet.</p>
                <p className="text-xs text-slate-500 mt-1">
                  Add your internships, full-time roles, or contract work.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {resume.experience.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <span className="text-xs font-semibold text-slate-700 truncate">
                        {exp.role || exp.company
                          ? `${exp.role || 'Untitled Role'}${exp.company ? ` — ${exp.company}` : ''}`
                          : `Role ${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            onChange({
                              ...resume,
                              experience: moveItem(resume.experience, idx, -1),
                            })
                          }
                          aria-label="Move role up"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === resume.experience.length - 1}
                          onClick={() =>
                            onChange({
                              ...resume,
                              experience: moveItem(resume.experience, idx, 1),
                            })
                          }
                          aria-label="Move role down"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...resume,
                              experience: resume.experience.filter((e) => e.id !== exp.id),
                            })
                          }
                          aria-label="Remove role"
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-slate-600">Job Title</span>
                        <input
                          type="text"
                          value={exp.role}
                          onChange={(e) => {
                            const next = [...resume.experience];
                            next[idx] = { ...exp, role: e.target.value };
                            onChange({ ...resume, experience: next });
                          }}
                          placeholder="Software Engineer"
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-slate-600">Company</span>
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => {
                            const next = [...resume.experience];
                            next[idx] = { ...exp, company: e.target.value };
                            onChange({ ...resume, experience: next });
                          }}
                          placeholder="Company Name"
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-slate-600">Location</span>
                        <input
                          type="text"
                          value={exp.location}
                          onChange={(e) => {
                            const next = [...resume.experience];
                            next[idx] = { ...exp, location: e.target.value };
                            onChange({ ...resume, experience: next });
                          }}
                          placeholder="City, Country or Remote"
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-slate-600">Start Date</span>
                          <input
                            type="text"
                            value={exp.startDate}
                            onChange={(e) => {
                              const next = [...resume.experience];
                              next[idx] = { ...exp, startDate: e.target.value };
                              onChange({ ...resume, experience: next });
                            }}
                            placeholder="Sep 2025"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none tabular-nums"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-slate-600">End Date</span>
                          <input
                            type="text"
                            value={exp.endDate}
                            onChange={(e) => {
                              const next = [...resume.experience];
                              next[idx] = { ...exp, endDate: e.target.value };
                              onChange({ ...resume, experience: next });
                            }}
                            placeholder="Present"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none tabular-nums"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-700">Impact Bullets</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...resume.experience];
                            next[idx] = { ...exp, bullets: [...exp.bullets, ''] };
                            onChange({ ...resume, experience: next });
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3 w-3" />
                          Add Bullet
                        </button>
                      </div>

                      {exp.bullets.map((bullet, bIdx) => (
                        <div key={bIdx} className="flex items-start gap-2">
                          <div className="flex-1">
                            <RichTextField
                              label={`Bullet ${bIdx + 1}`}
                              value={bullet}
                              rows={2}
                              onChange={(val) => {
                                const next = [...resume.experience];
                                const bullets = [...exp.bullets];
                                bullets[bIdx] = val;
                                next[idx] = { ...exp, bullets };
                                onChange({ ...resume, experience: next });
                              }}
                              placeholder="Engineered **scalable REST APIs** reducing response latency by **40%**..."
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...resume.experience];
                              next[idx] = {
                                ...exp,
                                bullets: exp.bullets.filter((_, i) => i !== bIdx),
                              };
                              onChange({ ...resume, experience: next });
                            }}
                            aria-label="Delete bullet"
                            className="mt-7 rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Projects</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Include technical builds, live/GitHub links, and measurable performance results.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    projects: [
                      ...resume.projects,
                      {
                        id: makeId('proj'),
                        title: '',
                        linkLabel: 'Link',
                        linkUrl: '',
                        bullets: [''],
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Project
              </button>
            </div>

            {resume.projects.map((proj, idx) => (
              <div
                key={proj.id}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <span className="text-xs font-semibold text-slate-700 truncate">
                    {proj.title || `Project ${idx + 1}`}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        onChange({ ...resume, projects: moveItem(resume.projects, idx, -1) })
                      }
                      aria-label="Move project up"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === resume.projects.length - 1}
                      onClick={() =>
                        onChange({ ...resume, projects: moveItem(resume.projects, idx, 1) })
                      }
                      aria-label="Move project down"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resume,
                          projects: resume.projects.filter((p) => p.id !== proj.id),
                        })
                      }
                      aria-label="Delete project"
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block space-y-1 sm:col-span-1">
                    <span className="text-xs font-medium text-slate-600">Project Title</span>
                    <input
                      type="text"
                      value={proj.title}
                      onChange={(e) => {
                        const next = [...resume.projects];
                        next[idx] = { ...proj, title: e.target.value };
                        onChange({ ...resume, projects: next });
                      }}
                      placeholder="Real-Time Chat Platform"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">Link Label</span>
                    <input
                      type="text"
                      value={proj.linkLabel}
                      onChange={(e) => {
                        const next = [...resume.projects];
                        next[idx] = { ...proj, linkLabel: e.target.value };
                        onChange({ ...resume, projects: next });
                      }}
                      placeholder="Link"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">Project URL</span>
                    <input
                      type="url"
                      value={proj.linkUrl}
                      onChange={(e) => {
                        const next = [...resume.projects];
                        next[idx] = { ...proj, linkUrl: e.target.value };
                        onChange({ ...resume, projects: next });
                      }}
                      placeholder="https://github.com/..."
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700">Bullets</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...resume.projects];
                        next[idx] = { ...proj, bullets: [...proj.bullets, ''] };
                        onChange({ ...resume, projects: next });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3 w-3" />
                      Add Bullet
                    </button>
                  </div>
                  {proj.bullets.map((b, bIdx) => (
                    <div key={bIdx} className="flex items-start gap-2">
                      <div className="flex-1">
                        <RichTextField
                          label={`Bullet ${bIdx + 1}`}
                          value={b}
                          rows={2}
                          onChange={(val) => {
                            const next = [...resume.projects];
                            const bullets = [...proj.bullets];
                            bullets[bIdx] = val;
                            next[idx] = { ...proj, bullets };
                            onChange({ ...resume, projects: next });
                          }}
                          placeholder="Built **pipeline** achieving **95% precision**..."
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...resume.projects];
                          next[idx] = {
                            ...proj,
                            bullets: proj.bullets.filter((_, i) => i !== bIdx),
                          };
                          onChange({ ...resume, projects: next });
                        }}
                        aria-label="Delete project bullet"
                        className="mt-7 rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'skills' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Technical Skills</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rendered in an aligned category-colon table for instant recruiter &amp; ATS scanning.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    skills: [
                      ...resume.skills,
                      { id: makeId('sk'), category: '', items: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Category
              </button>
            </div>

            <div className="space-y-3">
              {resume.skills.map((sk, idx) => (
                <div
                  key={sk.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 grid grid-cols-1 sm:grid-cols-[180px_1fr_auto] gap-3 items-center"
                >
                  <input
                    type="text"
                    value={sk.category}
                    onChange={(e) => {
                      const next = [...resume.skills];
                      next[idx] = { ...sk, category: e.target.value };
                      onChange({ ...resume, skills: next });
                    }}
                    placeholder="Category (e.g. Programming)"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={sk.items}
                    onChange={(e) => {
                      const next = [...resume.skills];
                      next[idx] = { ...sk, items: e.target.value };
                      onChange({ ...resume, skills: next });
                    }}
                    placeholder="Python, TypeScript, PostgreSQL, Docker"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <div className="flex items-center gap-1 justify-end">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        onChange({ ...resume, skills: moveItem(resume.skills, idx, -1) })
                      }
                      aria-label="Move skill row up"
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === resume.skills.length - 1}
                      onClick={() =>
                        onChange({ ...resume, skills: moveItem(resume.skills, idx, 1) })
                      }
                      aria-label="Move skill row down"
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resume,
                          skills: resume.skills.filter((s) => s.id !== sk.id),
                        })
                      }
                      aria-label="Delete skill category"
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'education' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Education</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Academic credentials, degrees, graduation windows, and GPA.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    education: [
                      ...resume.education,
                      {
                        id: makeId('edu'),
                        institution: '',
                        location: '',
                        degree: '',
                        gpa: '',
                        startDate: '',
                        endDate: '',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Education
              </button>
            </div>

            {resume.education.map((edu, idx) => (
              <div
                key={edu.id}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {edu.institution || `Education ${idx + 1}`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...resume,
                        education: resume.education.filter((e) => e.id !== edu.id),
                      })
                    }
                    aria-label="Delete education"
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">Institution</span>
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => {
                        const next = [...resume.education];
                        next[idx] = { ...edu, institution: e.target.value };
                        onChange({ ...resume, education: next });
                      }}
                      placeholder="University Name"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">Location</span>
                    <input
                      type="text"
                      value={edu.location}
                      onChange={(e) => {
                        const next = [...resume.education];
                        next[idx] = { ...edu, location: e.target.value };
                        onChange({ ...resume, education: next });
                      }}
                      placeholder="Delhi, India"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">Degree &amp; Major</span>
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) => {
                        const next = [...resume.education];
                        next[idx] = { ...edu, degree: e.target.value };
                        onChange({ ...resume, education: next });
                      }}
                      placeholder="Bachelor of Technology, CSE"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">GPA / Grade</span>
                    <input
                      type="text"
                      value={edu.gpa}
                      onChange={(e) => {
                        const next = [...resume.education];
                        next[idx] = { ...edu, gpa: e.target.value };
                        onChange({ ...resume, education: next });
                      }}
                      placeholder="CGPA: 8.4/10"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none tabular-nums"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">Start Date</span>
                    <input
                      type="text"
                      value={edu.startDate}
                      onChange={(e) => {
                        const next = [...resume.education];
                        next[idx] = { ...edu, startDate: e.target.value };
                        onChange({ ...resume, education: next });
                      }}
                      placeholder="Jan 2021"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none tabular-nums"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">End Date</span>
                    <input
                      type="text"
                      value={edu.endDate}
                      onChange={(e) => {
                        const next = [...resume.education];
                        next[idx] = { ...edu, endDate: e.target.value };
                        onChange({ ...resume, education: next });
                      }}
                      placeholder="Dec 2025"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none tabular-nums"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Achievements &amp; Certifications
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Competitive rankings, test percentiles, honors, or certifications.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    achievements: [
                      ...resume.achievements,
                      { id: makeId('ach'), text: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </button>
            </div>

            <div className="space-y-3">
              {resume.achievements.map((ach, idx) => (
                <div key={ach.id} className="flex items-start gap-2">
                  <div className="flex-1">
                    <RichTextField
                      label={`Achievement ${idx + 1}`}
                      value={ach.text}
                      rows={2}
                      onChange={(val) => {
                        const next = [...resume.achievements];
                        next[idx] = { ...ach, text: val };
                        onChange({ ...resume, achievements: next });
                      }}
                      placeholder="Scored **96.27 percentile** in..."
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...resume,
                        achievements: resume.achievements.filter((a) => a.id !== ach.id),
                      })
                    }
                    aria-label="Delete achievement"
                    className="mt-7 rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'layout' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Section Order &amp; Visibility</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Reorder sections to prioritize what matters most for your career stage.
              </p>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {resume.sectionOrder.map((sec, idx) => {
                const hidden = resume.hiddenSections.includes(sec);
                return (
                  <div
                    key={sec}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-xs text-slate-400 w-5">
                        0{idx + 1}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          hidden ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {SECTION_LABELS[sec]}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const nextHidden = hidden
                            ? resume.hiddenSections.filter((s) => s !== sec)
                            : [...resume.hiddenSections, sec];
                          onChange({ ...resume, hiddenSections: nextHidden });
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        {hidden ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Hidden
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Visible
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          onChange({
                            ...resume,
                            sectionOrder: moveItem(resume.sectionOrder, idx, -1),
                          })
                        }
                        aria-label="Move section up"
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === resume.sectionOrder.length - 1}
                        onClick={() =>
                          onChange({
                            ...resume,
                            sectionOrder: moveItem(resume.sectionOrder, idx, 1),
                          })
                        }
                        aria-label="Move section down"
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
