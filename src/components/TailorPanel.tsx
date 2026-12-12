import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react';
import {
  AtsAuditReport,
  ResumeData,
  ResumeVersion,
  TailorConfig,
  TailoringStrategy,
  ThinkingDepth,
} from '../types/resume';
import { renderDiffText } from '../utils/richText';

const SAMPLE_JD = `Senior Backend / AI Engineer
We are looking for a Backend Engineer with strong Python, Node.js, and REST API design skills to build scalable microservices and LLM-powered automation workflows.
Requirements:
- 1+ years building production APIs with Python (FastAPI, Flask, or Django) or Node.js (Express).
- Experience designing PostgreSQL, MongoDB, or Redis data models.
- Hands-on experience integrating LLM workflows, RAG pipelines, FAISS, or NLP/Computer Vision models into backend services.
- Familiarity with Docker, AWS, microservices architecture, and automated CI/CD testing.
- Track record of improving system latency, reducing manual errors, and delivering reliable production systems.`;

interface TailorPanelProps {
  baseResume: ResumeData;
  activeVersion: ResumeVersion | null;
  activeAudit: AtsAuditReport;
  tailorConfig: TailorConfig;
  onChangeTailorConfig: (next: TailorConfig) => void;
  onTailor: (params: {
    jobDescription: string;
    targetRole: string;
    companyName: string;
  }) => Promise<void>;
  onRevertSectionFromBase: (section: 'summary' | 'headline' | 'skills') => void;
  onRevertBulletFromBase: (
    kind: 'experience' | 'projects',
    entryId: string,
    bulletIdx: number
  ) => void;
  isTailoring: boolean;
  tailorError: string | null;
  showDiffOnPreview: boolean;
  onToggleDiffOnPreview: (val: boolean) => void;
}

export const TailorPanel: React.FC<TailorPanelProps> = ({
  baseResume,
  activeVersion,
  activeAudit,
  tailorConfig,
  onChangeTailorConfig,
  onTailor,
  onRevertSectionFromBase,
  onRevertBulletFromBase,
  isTailoring,
  tailorError,
  showDiffOnPreview,
  onToggleDiffOnPreview,
}) => {
  const [targetRole, setTargetRole] = useState(activeVersion?.targetRole || '');
  const [companyName, setCompanyName] = useState(activeVersion?.companyName || '');
  const [jobDescription, setJobDescription] = useState(activeVersion?.jobDescription || '');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onTailor({ jobDescription, targetRole, companyName });
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 py-5 space-y-6 studio-scroll">
      <div>
        <h2 className="text-base font-semibold text-slate-900">Tailor Resume to Job Description</h2>
        <p className="text-xs text-slate-500 mt-1">
          Adapts your saved Base Resume for a specific role using your chosen AI model while
          enforcing strict ATS formatting and zero-fabrication rules.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Target Role</span>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Backend AI Engineer"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Company</span>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Stripe"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </label>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">Job Description</span>
            <button
              type="button"
              onClick={() => {
                setTargetRole('Backend / AI Engineer');
                setCompanyName('Target Tech Corp');
                setJobDescription(SAMPLE_JD);
              }}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
            >
              Insert Sample JD
            </button>
          </div>
          <textarea
            rows={7}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description, responsibilities, and required tech stack..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none leading-relaxed"
          />
        </div>

        {/* Flexible AI Model & Guardrails */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-500" />
              <span className="text-xs font-semibold text-slate-900">
                AI Model &amp; Strictness Controls
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              {showAdvanced ? 'Hide Advanced' : 'Advanced Options'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">AI Model</span>
              <select
                value={tailorConfig.model}
                onChange={(e) =>
                  onChangeTailorConfig({ ...tailorConfig, model: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Balanced)</option>
                <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Fast)</option>
                <option value="custom">Custom Model ID...</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">Tailoring Strategy</span>
              <select
                value={tailorConfig.strategy}
                onChange={(e) =>
                  onChangeTailorConfig({
                    ...tailorConfig,
                    strategy: e.target.value as TailoringStrategy,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="conservative">Conservative (Light Keyword Alignment)</option>
                <option value="balanced">Balanced (Sharpen Verbs &amp; Relevance)</option>
                <option value="targeted">Targeted (Deep Role Alignment)</option>
              </select>
            </label>
          </div>

          {tailorConfig.model === 'custom' && (
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">Custom Gemini Model ID</span>
              <input
                type="text"
                value={tailorConfig.customModel}
                onChange={(e) =>
                  onChangeTailorConfig({ ...tailorConfig, customModel: e.target.value })
                }
                placeholder="e.g. gemini-4-hydrogen"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-mono-tabular text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
          )}

          {showAdvanced && (
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Reasoning Depth</span>
                  <select
                    value={tailorConfig.thinkingLevel}
                    onChange={(e) =>
                      onChangeTailorConfig({
                        ...tailorConfig,
                        thinkingLevel: e.target.value as ThinkingDepth,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="LOW">Low (Fastest)</option>
                    <option value="MEDIUM">Medium (Recommended)</option>
                    <option value="HIGH">High (Thorough Audit)</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Page Budget</span>
                  <select
                    value={tailorConfig.pageLimit}
                    onChange={(e) =>
                      onChangeTailorConfig({
                        ...tailorConfig,
                        pageLimit: Number(e.target.value) as 1 | 2,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value={1}>Strict 1 Page</option>
                    <option value={2}>Up to 2 Pages</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  Custom Tailoring Instructions
                </span>
                <input
                  type="text"
                  value={tailorConfig.customInstructions}
                  onChange={(e) =>
                    onChangeTailorConfig({ ...tailorConfig, customInstructions: e.target.value })
                  }
                  placeholder="e.g. Emphasize FastAPI, microservices, and latency improvements"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tailorConfig.autoRepairOnFail}
                  onChange={(e) =>
                    onChangeTailorConfig({ ...tailorConfig, autoRepairOnFail: e.target.checked })
                  }
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>
                  Automatically run a strict ATS repair pass if any hard resume rule fails
                </span>
              </label>
            </div>
          )}
        </div>

        {tailorError && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{tailorError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={isTailoring || jobDescription.trim().length < 20}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isTailoring ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Tailoring &amp; Verifying ATS...
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                Generate Tailored Version
              </>
            )}
          </button>

          {activeVersion && (
            <button
              type="button"
              onClick={() => onToggleDiffOnPreview(!showDiffOnPreview)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                showDiffOnPreview
                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <GitCompare className="h-3.5 w-3.5" />
              {showDiffOnPreview ? 'Hide Preview Diff' : 'Show Diff on Preview'}
            </button>
          )}
        </div>
      </form>

      {/* Active Tailored Version Diff & Keyword Analysis */}
      {activeVersion && (
        <div className="space-y-5 border-t border-slate-200 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Changes &amp; Diff Inspector — {activeVersion.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5 tabular-nums">
                <span>Model: {activeVersion.modelUsed}</span>
                <span aria-hidden="true">·</span>
                <span>Strategy: {activeVersion.strategy}</span>
                {activeAudit.keywordCoveragePct !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>JD Match: {activeAudit.keywordCoveragePct}%</span>
                  </>
                )}
              </div>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                activeAudit.passed
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {activeAudit.passed ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span>{activeAudit.passed ? 'ATS Check Passed' : `${activeAudit.failCount} ATS Issue(s)`}</span>
            </div>
          </div>

          {/* Keyword Coverage Summary (unboxed clean rows) */}
          {(activeAudit.matchedKeywords.length > 0 || activeAudit.missingKeywords.length > 0) && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
              {activeAudit.matchedKeywords.length > 0 && (
                <div>
                  <span className="font-semibold text-emerald-800">Matched JD Keywords: </span>
                  <span className="text-slate-700 leading-relaxed">
                    {activeAudit.matchedKeywords.join(' · ')}
                  </span>
                </div>
              )}
              {activeAudit.missingKeywords.length > 0 && (
                <div className="border-t border-slate-100 pt-2">
                  <span className="font-semibold text-amber-800">
                    Unmatched JD Terms (not fabricated):{' '}
                  </span>
                  <span className="text-slate-600 leading-relaxed">
                    {activeAudit.missingKeywords.join(' · ')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Diffs by section with one-click revert */}
          <div className="space-y-4">
            {/* Headline Diff */}
            {activeVersion.data.profile.headline !== baseResume.profile.headline && (
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Role Headline</span>
                  <button
                    type="button"
                    onClick={() => onRevertSectionFromBase('headline')}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Revert
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-slate-800">
                  {renderDiffText(baseResume.profile.headline, activeVersion.data.profile.headline)}
                </p>
              </div>
            )}

            {/* Summary Diff */}
            {activeVersion.data.summary !== baseResume.summary && (
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Professional Summary</span>
                  <button
                    type="button"
                    onClick={() => onRevertSectionFromBase('summary')}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Revert
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-slate-800">
                  {renderDiffText(baseResume.summary, activeVersion.data.summary)}
                </p>
              </div>
            )}

            {/* Experience Bullet Diffs */}
            {activeVersion.data.experience.map((exp) => {
              const baseExp = baseResume.experience.find((b) => b.id === exp.id);
              if (!baseExp) return null;
              const changedBullets = exp.bullets
                .map((b, i) => ({ idx: i, after: b, before: baseExp.bullets[i] || '' }))
                .filter((pair) => pair.before !== pair.after);

              if (changedBullets.length === 0) return null;
              return (
                <div
                  key={exp.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
                >
                  <span className="block text-xs font-semibold text-slate-700">
                    {exp.role} — {exp.company}
                  </span>
                  <div className="space-y-2.5 divide-y divide-slate-100">
                    {changedBullets.map((pair) => (
                      <div key={pair.idx} className="pt-2 first:pt-0 flex items-start justify-between gap-3">
                        <p className="text-xs leading-relaxed text-slate-800">
                          {renderDiffText(pair.before, pair.after)}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onRevertBulletFromBase('experience', exp.id, pair.idx)
                          }
                          title="Revert this bullet to Base Resume"
                          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 shrink-0"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Revert
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Project Bullet Diffs */}
            {activeVersion.data.projects.map((proj) => {
              const baseProj = baseResume.projects.find((b) => b.id === proj.id);
              if (!baseProj) return null;
              const changedBullets = proj.bullets
                .map((b, i) => ({ idx: i, after: b, before: baseProj.bullets[i] || '' }))
                .filter((pair) => pair.before !== pair.after);

              if (changedBullets.length === 0) return null;
              return (
                <div
                  key={proj.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
                >
                  <span className="block text-xs font-semibold text-slate-700">
                    Project: {proj.title}
                  </span>
                  <div className="space-y-2.5 divide-y divide-slate-100">
                    {changedBullets.map((pair) => (
                      <div key={pair.idx} className="pt-2 first:pt-0 flex items-start justify-between gap-3">
                        <p className="text-xs leading-relaxed text-slate-800">
                          {renderDiffText(pair.before, pair.after)}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onRevertBulletFromBase('projects', proj.id, pair.idx)
                          }
                          title="Revert this bullet to Base Resume"
                          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 shrink-0"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Revert
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* AI Change Rationales */}
            {activeVersion.changeLog.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <span className="block text-xs font-semibold text-slate-700">
                  AI Tailoring Notes
                </span>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {activeVersion.changeLog.map((item, idx) => (
                    <li key={idx}>
                      <span className="font-medium text-slate-800">
                        {item.section} ({item.target}):
                      </span>{' '}
                      {item.rationale}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
