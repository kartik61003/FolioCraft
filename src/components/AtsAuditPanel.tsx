import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { AiReviewResult, AtsAuditReport } from '../types/resume';

interface AtsAuditPanelProps {
  report: AtsAuditReport;
  activeLabel: string;
  hasJobDescription: boolean;
  onAutoRepair: () => Promise<void>;
  isRepairing: boolean;
  onRunDeepReview: () => Promise<void>;
  isReviewing: boolean;
  deepReview: AiReviewResult | null;
  reviewError: string | null;
  onExportPlainText: () => void;
}

export const AtsAuditPanel: React.FC<AtsAuditPanelProps> = ({
  report,
  activeLabel,
  hasJobDescription,
  onAutoRepair,
  isRepairing,
  onRunDeepReview,
  isReviewing,
  deepReview,
  reviewError,
  onExportPlainText,
}) => {
  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 py-5 space-y-5 studio-scroll">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Strict ATS Compliance Check</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Auditing: <span className="font-medium text-slate-800">{activeLabel}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onExportPlainText}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <FileText className="h-3.5 w-3.5" />
          Download ATS Plain Text
        </button>
      </div>

      {/* Verdict Banner */}
      <div
        className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
          report.passed
            ? 'border-emerald-200 bg-emerald-50'
            : 'border-rose-200 bg-rose-50'
        }`}
      >
        <div className="flex items-start gap-3">
          {report.passed ? (
            <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="text-sm font-semibold text-slate-900">
              {report.passed ? 'Strict Resume Check Passed' : 'Resume Check Failed — Action Required'}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-0.5 tabular-nums">
              <span>{report.passCount} Passed</span>
              <span aria-hidden="true">·</span>
              <span>{report.warnCount} Warnings</span>
              <span aria-hidden="true">·</span>
              <span>{report.failCount} Failed</span>
              <span aria-hidden="true">·</span>
              <span>
                {report.wordCount} words (~{report.estimatedPages} page
                {report.estimatedPages > 1 ? 's' : ''})
              </span>
            </div>
          </div>
        </div>

        {!report.passed && (
          <button
            type="button"
            disabled={isRepairing}
            onClick={onAutoRepair}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isRepairing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Fixing...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Auto-Fix Failing Checks
              </>
            )}
          </button>
        )}
      </div>

      {/* Deterministic Check Rows */}
      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {report.checks.map((check) => (
          <div key={check.id} className="p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                {check.severity === 'pass' && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                )}
                {check.severity === 'warn' && (
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                )}
                {check.severity === 'fail' && (
                  <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                )}
                <span className="text-sm font-medium text-slate-900 truncate">
                  {check.title}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs shrink-0">
                <span className="text-slate-400">{check.category}</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span
                  className={`font-semibold uppercase tracking-wide ${
                    check.severity === 'pass'
                      ? 'text-emerald-700'
                      : check.severity === 'warn'
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {check.severity === 'pass'
                    ? 'Pass'
                    : check.severity === 'warn'
                    ? 'Warn'
                    : 'Fail'}
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-600 pl-6 leading-relaxed">{check.detail}</p>
            {check.affectedItems && check.affectedItems.length > 0 && (
              <ul className="pl-6 pt-1 space-y-1 text-xs text-rose-700">
                {check.affectedItems.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {/* Deep AI Recruiter Review */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">AI Recruiter &amp; Hiring Bar Audit</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {hasJobDescription
                ? 'Evaluates semantic fit against your attached Job Description.'
                : 'Evaluates clarity, technical depth, and senior engineering signal.'}
            </p>
          </div>
          <button
            type="button"
            disabled={isReviewing}
            onClick={onRunDeepReview}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isReviewing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Auditing...
              </>
            ) : (
              'Run Deep AI Audit'
            )}
          </button>
        </div>

        {reviewError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {reviewError}
          </div>
        )}

        {deepReview && (
          <div className="space-y-3 border-t border-slate-100 pt-3 text-xs">
            <div className="font-semibold text-slate-900">
              Verdict:{' '}
              <span
                className={
                  deepReview.overallVerdict === 'PASS' ? 'text-emerald-700' : 'text-amber-700'
                }
              >
                {deepReview.overallVerdict}
              </span>
            </div>

            {deepReview.strengths.length > 0 && (
              <div className="space-y-1">
                <span className="font-semibold text-slate-700">Strengths</span>
                <ul className="space-y-1 text-slate-600">
                  {deepReview.strengths.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
            )}

            {deepReview.improvements.length > 0 && (
              <div className="space-y-1.5">
                <span className="font-semibold text-slate-700">Recommended Refinements</span>
                <div className="space-y-2">
                  {deepReview.improvements.map((imp, i) => (
                    <div key={i} className="rounded-lg bg-slate-50 p-2.5 space-y-0.5">
                      <div className="font-semibold text-slate-800">
                        {imp.section}: {imp.issue}
                      </div>
                      <div className="text-slate-600">{imp.suggestion}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
