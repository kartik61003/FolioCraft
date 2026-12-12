import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  Printer,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AtsAuditPanel } from './components/AtsAuditPanel';
import { ResumeEditor } from './components/ResumeEditor';
import { ResumePreview } from './components/ResumePreview';
import { TailorPanel } from './components/TailorPanel';
import { VersionsPanel } from './components/VersionsPanel';
import {
  AiReviewResult,
  ResumeData,
  ResumeTemplateConfig,
  ResumeVersion,
  TailorConfig,
} from './types/resume';
import { auditResume } from './utils/atsAuditor';
import {
  exportPlainTextResume,
  exportWorkspaceJson,
  loadBaseResume,
  loadTailorConfig,
  loadTemplateConfig,
  loadVersions,
  saveBaseResume,
  saveTailorConfig,
  saveTemplateConfig,
  saveVersions,
  WorkspaceBackup,
} from './utils/storage';

type WorkspaceTab = 'editor' | 'tailor' | 'ats' | 'versions';

export default function App() {
  const initialBase = useMemo(() => loadBaseResume(), []);
  const [baseResume, setBaseResume] = useState<ResumeData>(initialBase.data);
  const [baseSavedAt, setBaseSavedAt] = useState<string | null>(initialBase.savedAt);
  const [hasUnsavedBaseChanges, setHasUnsavedBaseChanges] = useState(false);

  const [versions, setVersions] = useState<ResumeVersion[]>(() => loadVersions());
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null);

  const [templateConfig, setTemplateConfig] = useState<ResumeTemplateConfig>(() =>
    loadTemplateConfig()
  );
  const [tailorConfig, setTailorConfig] = useState<TailorConfig>(() => loadTailorConfig());

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('editor');
  const [zoom, setZoom] = useState<number>(0.85);
  const [showDiffOnPreview, setShowDiffOnPreview] = useState<boolean>(false);

  const [isTailoring, setIsTailoring] = useState(false);
  const [tailorError, setTailorError] = useState<string | null>(null);

  const [isReviewing, setIsReviewing] = useState(false);
  const [deepReview, setDeepReview] = useState<AiReviewResult | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  // Persist changes locally
  useEffect(() => {
    const t = setTimeout(() => {
      const savedTime = saveBaseResume(baseResume);
      setBaseSavedAt(savedTime);
      setHasUnsavedBaseChanges(false);
    }, 350);
    return () => clearTimeout(t);
  }, [baseResume]);

  useEffect(() => {
    saveVersions(versions);
  }, [versions]);

  useEffect(() => {
    saveTemplateConfig(templateConfig);
  }, [templateConfig]);

  useEffect(() => {
    saveTailorConfig(tailorConfig);
  }, [tailorConfig]);

  const activeVersion = useMemo(
    () => versions.find((v) => v.id === activeVersionId) || null,
    [versions, activeVersionId]
  );

  const activeResume: ResumeData = activeVersion ? activeVersion.data : baseResume;

  const activeAudit = useMemo(
    () =>
      auditResume(activeResume, {
        baseResume: activeVersion ? baseResume : undefined,
        jobDescription: activeVersion?.jobDescription,
        targetPageLimit: tailorConfig.pageLimit,
      }),
    [activeResume, activeVersion, baseResume, tailorConfig.pageLimit]
  );

  const showToast = (msg: string) => {
    setNoticeMessage(msg);
    setTimeout(() => {
      setNoticeMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleActiveResumeChange = (next: ResumeData) => {
    if (activeVersion) {
      setVersions((prev) =>
        prev.map((v) =>
          v.id === activeVersion.id
            ? { ...v, data: next, updatedAt: new Date().toISOString() }
            : v
        )
      );
    } else {
      setBaseResume(next);
      setHasUnsavedBaseChanges(true);
    }
  };

  const handleSaveBaseExplicit = () => {
    const ts = saveBaseResume(baseResume);
    setBaseSavedAt(ts);
    setHasUnsavedBaseChanges(false);
    showToast('Base resume saved locally.');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<WorkspaceBackup> | ResumeData;
      if ('baseResume' in parsed && parsed.baseResume) {
        setBaseResume(parsed.baseResume);
        if (Array.isArray(parsed.versions)) {
          setVersions(parsed.versions);
        }
        if (parsed.templateConfig) {
          setTemplateConfig(parsed.templateConfig);
        }
        setActiveVersionId(null);
        showToast('Workspace backup restored.');
      } else if ('profile' in parsed && 'experience' in parsed) {
        setBaseResume(parsed as ResumeData);
        setActiveVersionId(null);
        showToast('Resume JSON imported as Base Resume.');
      } else {
        showToast('Unrecognized JSON format.');
      }
    } catch {
      showToast('Could not parse JSON file.');
    }
  };

  const mergeTailoredResult = (source: ResumeData, result: any): ResumeData => {
    const next = structuredClone(source);
    if (typeof result.targetTitle === 'string' && result.targetTitle.trim()) {
      next.profile.headline = result.targetTitle.trim();
    }
    if (typeof result.summary === 'string' && result.summary.trim()) {
      next.summary = result.summary.trim();
    }
    if (Array.isArray(result.experience)) {
      next.experience = next.experience.map((orig) => {
        const match = result.experience.find((r: any) => r.id === orig.id);
        if (match && Array.isArray(match.bullets) && match.bullets.length > 0) {
          return { ...orig, bullets: match.bullets };
        }
        return orig;
      });
    }
    if (Array.isArray(result.projects)) {
      next.projects = next.projects.map((orig) => {
        const match = result.projects.find((r: any) => r.id === orig.id);
        if (match && Array.isArray(match.bullets) && match.bullets.length > 0) {
          return { ...orig, bullets: match.bullets };
        }
        return orig;
      });
    }
    if (Array.isArray(result.skills) && result.skills.length > 0) {
      next.skills = result.skills.map((sk: any, idx: number) => ({
        id: sk.id || `sk-${idx}`,
        category: sk.category || 'Skills',
        items: sk.items || '',
      }));
    }
    if (Array.isArray(result.achievements) && result.achievements.length > 0) {
      next.achievements = next.achievements.map((orig) => {
        const match = result.achievements.find((a: any) => a.id === orig.id);
        return match && typeof match.text === 'string' ? { ...orig, text: match.text } : orig;
      });
    }
    return next;
  };

  const executeTailorRequest = async (params: {
    sourceResume: ResumeData;
    jobDescription: string;
    targetRole: string;
    companyName: string;
    failedChecks?: string[];
  }) => {
    const selectedModel =
      tailorConfig.model === 'custom'
        ? tailorConfig.customModel.trim() || 'gemini-4-hydrogen'
        : tailorConfig.model;

    const response = await fetch('/api/tailor-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseResume: params.sourceResume,
        jobDescription: params.jobDescription,
        targetRole: params.targetRole,
        companyName: params.companyName,
        model: selectedModel,
        thinkingLevel: tailorConfig.thinkingLevel,
        strategy: tailorConfig.strategy,
        pageLimit: tailorConfig.pageLimit,
        customInstructions: tailorConfig.customInstructions,
        failedChecks: params.failedChecks || [],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to tailor resume.');
    }
    return data as { modelUsed: string; result: any };
  };

  const handleTailor = async (params: {
    jobDescription: string;
    targetRole: string;
    companyName: string;
  }) => {
    setIsTailoring(true);
    setTailorError(null);

    try {
      let { modelUsed, result } = await executeTailorRequest({
        sourceResume: baseResume,
        ...params,
      });

      let tailoredData = mergeTailoredResult(baseResume, result);
      let check = auditResume(tailoredData, {
        baseResume,
        jobDescription: params.jobDescription,
        targetPageLimit: tailorConfig.pageLimit,
      });

      // Strict ATS Gate: auto-repair pass if enabled and any hard check failed
      if (!check.passed && tailorConfig.autoRepairOnFail) {
        const failMessages = check.checks
          .filter((c) => c.severity === 'fail')
          .map((c) => `${c.title}: ${c.detail}`);
        const repaired = await executeTailorRequest({
          sourceResume: baseResume,
          ...params,
          failedChecks: failMessages,
        });
        modelUsed = repaired.modelUsed;
        result = repaired.result;
        tailoredData = mergeTailoredResult(baseResume, result);
      }

      const now = new Date().toISOString();
      const labelRole = params.targetRole.trim() || result.targetTitle || 'Tailored Role';
      const labelCompany = params.companyName.trim();
      const versionName = labelCompany ? `${labelCompany} — ${labelRole}` : labelRole;

      const newVersion: ResumeVersion = {
        id: `ver-${Date.now().toString(36)}`,
        name: versionName,
        companyName: labelCompany,
        targetRole: labelRole,
        jobDescription: params.jobDescription.trim(),
        createdAt: now,
        updatedAt: now,
        modelUsed,
        strategy: tailorConfig.strategy,
        data: tailoredData,
        matchedKeywords: Array.isArray(result.matchedKeywords) ? result.matchedKeywords : [],
        missingKeywords: Array.isArray(result.missingKeywords) ? result.missingKeywords : [],
        changeLog: Array.isArray(result.changeLog) ? result.changeLog : [],
      };

      setVersions((prev) => [newVersion, ...prev]);
      setActiveVersionId(newVersion.id);
      setShowDiffOnPreview(true);
      showToast(`Created "${versionName}".`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Tailoring failed.';
      setTailorError(message);
    } finally {
      setIsTailoring(false);
    }
  };

  const handleAutoRepairActive = async () => {
    setIsTailoring(true);
    setTailorError(null);
    setReviewError(null);
    try {
      const failMessages = activeAudit.checks
        .filter((c) => c.severity === 'fail' || c.severity === 'warn')
        .map((c) => `${c.title}: ${c.detail}`);

      const jd =
        activeVersion?.jobDescription ||
        `General strict ATS optimization for ${activeResume.profile.headline || 'Software Engineering role'}.`;

      const { modelUsed, result } = await executeTailorRequest({
        sourceResume: activeVersion ? baseResume : activeResume,
        jobDescription: jd,
        targetRole: activeVersion?.targetRole || activeResume.profile.headline,
        companyName: activeVersion?.companyName || '',
        failedChecks: failMessages,
      });

      const repairedData = mergeTailoredResult(activeResume, result);

      if (activeVersion) {
        setVersions((prev) =>
          prev.map((v) =>
            v.id === activeVersion.id
              ? {
                  ...v,
                  data: repairedData,
                  modelUsed,
                  updatedAt: new Date().toISOString(),
                }
              : v
          )
        );
      } else {
        setBaseResume(repairedData);
      }
      showToast('Applied ATS repairs.');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Auto-repair failed.');
    } finally {
      setIsTailoring(false);
    }
  };

  const handleRunDeepReview = async () => {
    setIsReviewing(true);
    setReviewError(null);
    try {
      const selectedModel =
        tailorConfig.model === 'custom'
          ? tailorConfig.customModel.trim() || 'gemini-4-hydrogen'
          : tailorConfig.model;
      const res = await fetch('/api/check-ats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resume: activeResume,
          jobDescription: activeVersion?.jobDescription || '',
          model: selectedModel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to run deep AI review.');
      }
      setDeepReview(data.review);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Deep review failed.');
    } finally {
      setIsReviewing(false);
    }
  };

  const handleRevertSectionFromBase = (section: 'summary' | 'headline' | 'skills') => {
    if (!activeVersion) return;
    const next = structuredClone(activeVersion.data);
    if (section === 'summary') next.summary = baseResume.summary;
    if (section === 'headline') next.profile.headline = baseResume.profile.headline;
    if (section === 'skills') next.skills = structuredClone(baseResume.skills);
    handleActiveResumeChange(next);
    showToast(`Reverted ${section} to Base Resume.`);
  };

  const handleRevertBulletFromBase = (
    kind: 'experience' | 'projects',
    entryId: string,
    bulletIdx: number
  ) => {
    if (!activeVersion) return;
    const next = structuredClone(activeVersion.data);
    if (kind === 'experience') {
      const baseEntry = baseResume.experience.find((e) => e.id === entryId);
      const targetEntry = next.experience.find((e) => e.id === entryId);
      if (baseEntry && targetEntry && baseEntry.bullets[bulletIdx] !== undefined) {
        targetEntry.bullets[bulletIdx] = baseEntry.bullets[bulletIdx];
      }
    } else {
      const baseEntry = baseResume.projects.find((p) => p.id === entryId);
      const targetEntry = next.projects.find((p) => p.id === entryId);
      if (baseEntry && targetEntry && baseEntry.bullets[bulletIdx] !== undefined) {
        targetEntry.bullets[bulletIdx] = baseEntry.bullets[bulletIdx];
      }
    }
    handleActiveResumeChange(next);
    showToast('Reverted bullet to Base Resume.');
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f6f7f9] text-slate-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="no-print flex h-14 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('editor');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          FolioCraft
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto">
          {(
            [
              { id: 'editor', label: 'Base Resume' },
              { id: 'tailor', label: 'Tailor to JD' },
              { id: 'ats', label: 'ATS Check' },
              { id: 'versions', label: 'Versions' },
            ] as Array<{ id: WorkspaceTab; label: string }>
          ).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-700" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
        {/* Left Studio Pane */}
        <aside className="no-print flex w-full lg:w-[48%] xl:w-[46%] flex-col border-b lg:border-b-0 lg:border-r border-slate-200 bg-[#fafbfc] min-h-0">
          {activeTab === 'editor' && (
            <ResumeEditor
              resume={activeResume}
              onChange={handleActiveResumeChange}
              isEditingBase={!activeVersion}
              activeVersionName={activeVersion?.name || 'Base Resume'}
              baseSavedAt={baseSavedAt}
              hasUnsavedBaseChanges={hasUnsavedBaseChanges}
              onSaveBase={handleSaveBaseExplicit}
              onImportJson={handleImportJson}
              onExportJson={() => exportWorkspaceJson(baseResume, versions, templateConfig)}
            />
          )}

          {activeTab === 'tailor' && (
            <TailorPanel
              baseResume={baseResume}
              activeVersion={activeVersion}
              activeAudit={activeAudit}
              tailorConfig={tailorConfig}
              onChangeTailorConfig={setTailorConfig}
              onTailor={handleTailor}
              onRevertSectionFromBase={handleRevertSectionFromBase}
              onRevertBulletFromBase={handleRevertBulletFromBase}
              isTailoring={isTailoring}
              tailorError={tailorError}
              showDiffOnPreview={showDiffOnPreview}
              onToggleDiffOnPreview={setShowDiffOnPreview}
            />
          )}

          {activeTab === 'ats' && (
            <AtsAuditPanel
              report={activeAudit}
              activeLabel={activeVersion ? activeVersion.name : 'Base Resume'}
              hasJobDescription={Boolean(activeVersion?.jobDescription)}
              onAutoRepair={handleAutoRepairActive}
              isRepairing={isTailoring}
              onRunDeepReview={handleRunDeepReview}
              isReviewing={isReviewing}
              deepReview={deepReview}
              reviewError={reviewError}
              onExportPlainText={() =>
                exportPlainTextResume(activeResume, activeVersion?.name)
              }
            />
          )}

          {activeTab === 'versions' && (
            <VersionsPanel
              baseResume={baseResume}
              baseSavedAt={baseSavedAt}
              versions={versions}
              activeVersionId={activeVersionId}
              onSelectVersion={(id) => {
                setActiveVersionId(id);
                if (!id) setShowDiffOnPreview(false);
              }}
              onDuplicateVersion={(id) => {
                const src = versions.find((v) => v.id === id);
                if (!src) return;
                const copy: ResumeVersion = {
                  ...structuredClone(src),
                  id: `ver-${Date.now().toString(36)}`,
                  name: `${src.name} (Copy)`,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                };
                setVersions((prev) => [copy, ...prev]);
                setActiveVersionId(copy.id);
              }}
              onDeleteVersion={(id) => {
                setVersions((prev) => prev.filter((v) => v.id !== id));
                if (activeVersionId === id) {
                  setActiveVersionId(null);
                  setShowDiffOnPreview(false);
                }
              }}
              onPromoteToBase={(id) => {
                const src = versions.find((v) => v.id === id);
                if (!src) return;
                setBaseResume(structuredClone(src.data));
                setActiveVersionId(null);
                setShowDiffOnPreview(false);
                showToast(`Promoted "${src.name}" to Base Resume.`);
              }}
              onCreateNewTailor={() => setActiveTab('tailor')}
              onCompareVersion={(id) => {
                setActiveVersionId(id);
                setShowDiffOnPreview(true);
                setActiveTab('tailor');
              }}
            />
          )}
        </aside>

        {/* Right Live Paper Preview Pane */}
        <main className="print-container flex flex-1 flex-col min-h-0 bg-[#eef1f5]">
          {/* Preview Controls Toolbar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className="font-medium">Preview:</span>
                <select
                  value={activeVersionId || '__base__'}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__base__') {
                      setActiveVersionId(null);
                      setShowDiffOnPreview(false);
                    } else {
                      setActiveVersionId(val);
                    }
                  }}
                  className="max-w-[200px] truncate rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="__base__">Base Resume</option>
                  {versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>

              {activeVersion && (
                <button
                  type="button"
                  onClick={() => setShowDiffOnPreview((d) => !d)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    showDiffOnPreview
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  {showDiffOnPreview ? 'Diff On' : 'Compare Diff'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('ats')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                  activeAudit.passed
                    ? 'text-emerald-700 hover:bg-emerald-50'
                    : 'text-rose-700 hover:bg-rose-50'
                }`}
              >
                {activeAudit.passed ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                <span>{activeAudit.passed ? 'ATS Pass' : `${activeAudit.failCount} ATS Issue`}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Resume typography style"
                value={templateConfig.style}
                onChange={(e) =>
                  setTemplateConfig({
                    ...templateConfig,
                    style: e.target.value as ResumeTemplateConfig['style'],
                  })
                }
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="classic-serif">Classic Serif</option>
                <option value="modern-sans">Modern Sans</option>
                <option value="compact-academic">Compact Serif</option>
              </select>

              <select
                aria-label="Paper size"
                value={templateConfig.paperSize}
                onChange={(e) =>
                  setTemplateConfig({
                    ...templateConfig,
                    paperSize: e.target.value as 'A4' | 'LETTER',
                  })
                }
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="A4">A4</option>
                <option value="LETTER">US Letter</option>
              </select>

              <select
                aria-label="Base font size"
                value={templateConfig.fontSizePt}
                onChange={(e) =>
                  setTemplateConfig({
                    ...templateConfig,
                    fontSizePt: Number(e.target.value),
                  })
                }
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 tabular-nums focus:border-blue-600 focus:outline-none"
              >
                <option value={9.5}>9.5pt</option>
                <option value={10}>10pt</option>
                <option value={10.5}>10.5pt</option>
                <option value={11}>11pt</option>
              </select>

              <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-1 py-0.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
                  aria-label="Zoom out"
                  className="rounded p-1 text-slate-600 hover:bg-slate-100"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center font-mono-tabular text-xs text-slate-700">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                  aria-label="Zoom in"
                  className="rounded p-1 text-slate-600 hover:bg-slate-100"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Paper Canvas */}
          <div className="print-container flex-1 overflow-auto p-6 sm:p-8 flex justify-center items-start studio-scroll">
            <ResumePreview
              resume={activeResume}
              baseResume={activeVersion ? baseResume : undefined}
              showDiff={showDiffOnPreview}
              template={templateConfig}
              zoom={zoom}
            />
          </div>
        </main>
      </div>

      {/* Subtle Transient Toast */}
      {noticeMessage && (
        <div className="no-print fixed bottom-4 right-4 z-50 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {noticeMessage}
        </div>
      )}
    </div>
  );
}
