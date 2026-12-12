import React from 'react';
import {
  CheckCircle2,
  Copy,
  FileCheck2,
  GitCompare,
  Plus,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { ResumeData, ResumeVersion } from '../types/resume';
import { auditResume } from '../utils/atsAuditor';

interface VersionsPanelProps {
  baseResume: ResumeData;
  baseSavedAt: string | null;
  versions: ResumeVersion[];
  activeVersionId: string | null; // null means Base Resume is active
  onSelectVersion: (id: string | null) => void;
  onDuplicateVersion: (id: string) => void;
  onDeleteVersion: (id: string) => void;
  onPromoteToBase: (id: string) => void;
  onCreateNewTailor: () => void;
  onCompareVersion: (id: string) => void;
}

export const VersionsPanel: React.FC<VersionsPanelProps> = ({
  baseResume,
  baseSavedAt,
  versions,
  activeVersionId,
  onSelectVersion,
  onDuplicateVersion,
  onDeleteVersion,
  onPromoteToBase,
  onCreateNewTailor,
  onCompareVersion,
}) => {
  const baseAudit = auditResume(baseResume);

  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 py-5 space-y-5 studio-scroll">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Saved Resume Versions</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Switch between your Base Resume and role-tailored versions, preview diffs, or manage
            exports.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNewTailor}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          New Tailored Version
        </button>
      </div>

      {/* Canonical Base Resume Row */}
      <div
        className={`rounded-xl border p-4 transition-colors ${
          activeVersionId === null
            ? 'border-blue-600 bg-blue-50/40'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-blue-700" />
              <span className="text-sm font-semibold text-slate-900">
                Base Resume (Master Source)
              </span>
              {activeVersionId === null && (
                <span className="text-xs font-medium text-blue-700">· Active</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{baseResume.profile.fullName || 'Untitled Candidate'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {baseSavedAt
                  ? `Saved ${new Date(baseSavedAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : 'Autosaved locally'}
              </span>
              <span aria-hidden="true">·</span>
              <span className={baseAudit.passed ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                {baseAudit.passed ? 'ATS Pass' : `${baseAudit.failCount} ATS Issue(s)`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectVersion(null)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              activeVersionId === null
                ? 'bg-blue-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {activeVersionId === null ? 'Currently Viewing' : 'Load Base'}
          </button>
        </div>
      </div>

      {/* Tailored Versions */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
          Tailored Applications ({versions.length})
        </h3>

        {versions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">No tailored versions created yet</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Use the Tailor to JD tab to paste a job description and generate a role-specific
              version with diff tracking.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {versions.map((ver) => {
              const isActive = activeVersionId === ver.id;
              const audit = auditResume(ver.data, {
                baseResume,
                jobDescription: ver.jobDescription,
              });

              return (
                <div
                  key={ver.id}
                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                    isActive ? 'border-blue-600 bg-blue-50/40' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {ver.name}
                        </span>
                        {isActive && (
                          <span className="text-xs font-medium text-blue-700 shrink-0">
                            · Active
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span>{ver.modelUsed}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{ver.strategy}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {new Date(ver.updatedAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        {audit.keywordCoveragePct !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{audit.keywordCoveragePct}% JD Match</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs shrink-0">
                      {audit.passed ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          ATS Pass
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-rose-700">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {audit.failCount} Fail
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectVersion(ver.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-blue-700 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isActive ? 'Viewing' : 'Preview & Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCompareVersion(ver.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <GitCompare className="h-3.5 w-3.5" />
                      Inspect Diff
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateVersion(ver.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => onPromoteToBase(ver.id)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      Set as Base
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteVersion(ver.id)}
                      aria-label={`Delete ${ver.name}`}
                      className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
