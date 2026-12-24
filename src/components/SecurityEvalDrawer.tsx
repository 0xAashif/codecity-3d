import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FlaskConical,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  GoldenEvalSummary,
  RepoPreset,
  SecurityAuditResult,
  SecuritySeverity,
} from '../types/city';

export type SecurityEvalDrawerProps = {
  open: boolean;
  preset: RepoPreset;
  audit: SecurityAuditResult;
  evals: GoldenEvalSummary | null;
  onRunEvals: () => void;
  onRescan: () => void;
  onExportMarkdown: () => void;
  onFocusFile: (fileId: string) => void;
  onClose: () => void;
};

const GRADE_STYLE: Record<SecurityAuditResult['grade'], string> = {
  A: 'text-emerald-700 dark:text-emerald-400 border-emerald-500/40 bg-emerald-500/12',
  B: 'text-cyan-700 dark:text-cyan-400 border-cyan-500/40 bg-cyan-500/12',
  C: 'text-amber-700 dark:text-amber-400 border-amber-500/40 bg-amber-500/12',
  D: 'text-orange-700 dark:text-orange-400 border-orange-500/40 bg-orange-500/12',
  F: 'text-rose-700 dark:text-rose-400 border-rose-500/50 bg-rose-500/15',
};

const SEVERITY_BADGE: Record<SecuritySeverity, string> = {
  critical: 'bg-rose-600/15 text-rose-700 dark:text-rose-300 border-rose-500/40',
  high: 'bg-orange-600/15 text-orange-700 dark:text-orange-300 border-orange-500/40',
  medium: 'bg-amber-600/15 text-amber-800 dark:text-amber-300 border-amber-500/40',
  low: 'bg-slate-600/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
};

export function SecurityEvalDrawer({
  open,
  preset,
  audit,
  evals,
  onRunEvals,
  onRescan,
  onExportMarkdown,
  onFocusFile,
  onClose,
}: SecurityEvalDrawerProps) {
  if (!open) return null;

  return (
    <aside
      aria-label="Security and Eval drawer"
      className="fixed top-[106px] lg:top-16 left-3 sm:left-4 z-40 w-[min(440px,calc(100vw-24px))] max-h-[calc(100vh-270px)] lg:max-h-[calc(100vh-195px)] overflow-y-auto cc-scroll rounded-xl border border-slate-900/15 dark:border-slate-100/15 bg-[#FAF8F3]/97 dark:bg-[#0D1119]/97 shadow-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3 mb-3 pb-3 border-b border-slate-900/10 dark:border-slate-100/10">
        <div>
          <p className="font-mono-tabular text-[11px] text-rose-700 dark:text-rose-400">
            Zero-retention AgentShield audit
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            Security &amp; Eval
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Security and Eval drawer"
          className="rounded-lg p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* AgentShield Grade Summary */}
      <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-900/10 dark:border-slate-100/10">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-xl border flex items-center justify-center font-mono-tabular text-2xl font-bold ${GRADE_STYLE[audit.grade]}`}
          >
            {audit.grade}
          </div>
          <div>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              AgentShield Score
            </span>
            <span className="font-mono-tabular text-xl font-semibold text-slate-900 dark:text-slate-100">
              {audit.score} / 100
            </span>
          </div>
        </div>
        <div className="text-right font-mono-tabular text-[11px] text-slate-600 dark:text-slate-400">
          <span className="block text-slate-900 dark:text-slate-100 font-semibold">
            {audit.flaggedFileIds.length} flagged towers
          </span>
          <span>
            {audit.scannedFiles} scanned · {preset.shortLabel}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button
          type="button"
          onClick={onRunEvals}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs px-3 min-h-[38px] cursor-pointer cc-transition whitespace-nowrap"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          Run Golden Evals
        </button>
        <button
          type="button"
          onClick={onExportMarkdown}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/15 dark:border-slate-100/15 hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200 font-medium text-xs px-3 min-h-[38px] cursor-pointer cc-transition whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export FDE Audit Brief (.md)
        </button>
        <button
          type="button"
          onClick={onRescan}
          aria-label="Re-scan repository"
          title="Re-scan repository"
          className="inline-flex items-center justify-center rounded-lg border border-slate-900/12 dark:border-slate-100/12 hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 px-2.5 min-h-[38px] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Golden Eval Proof Section */}
      {evals && (
        <div className="mb-4 rounded-xl border border-emerald-500/35 bg-emerald-500/[0.06] p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              FDE Eval Proof (6 Fixtures)
            </span>
            <span className="font-mono-tabular text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              {evals.passed}/{evals.total} · {evals.passRate}% pass
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-2 font-mono-tabular text-[11px]">
            <div className="rounded-md bg-white/60 dark:bg-[#090B10]/60 px-2 py-1">
              <span className="block text-[10px] text-slate-500">Precision</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {evals.precision}%
              </span>
            </div>
            <div className="rounded-md bg-white/60 dark:bg-[#090B10]/60 px-2 py-1">
              <span className="block text-[10px] text-slate-500">TP / FP</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {evals.truePositives} / {evals.falsePositives}
              </span>
            </div>
            <div className="rounded-md bg-white/60 dark:bg-[#090B10]/60 px-2 py-1">
              <span className="block text-[10px] text-slate-500">FN</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {evals.falseNegatives}
              </span>
            </div>
          </div>
          <ul className="space-y-1">
            {evals.cases.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-300"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  {c.passed ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <span className="truncate">{c.label}</span>
                </span>
                <span className="font-mono-tabular text-[10px] text-slate-500 shrink-0">
                  {c.expectedFlagged ? 'VULN' : 'CLEAN'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Findings List */}
      <div className="space-y-2">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Security Findings ({audit.findings.length}) · Secrets Redacted
        </p>

        {audit.findings.length === 0 ? (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/[0.06] p-3 flex items-start gap-2 text-xs text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              No deterministic secret, unsafe-exec, injection, or auth-gap patterns found in the scanned snippets.
            </span>
          </div>
        ) : (
          <ul className="space-y-2">
            {audit.findings.map((finding) => (
              <li
                key={finding.id}
                className="rounded-lg border border-slate-900/10 dark:border-slate-100/10 bg-slate-900/[0.03] dark:bg-white/[0.03] p-2.5 text-xs space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {finding.title}
                  </span>
                  <span
                    className={`font-mono-tabular text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded border shrink-0 ${SEVERITY_BADGE[finding.severity]}`}
                  >
                    {finding.severity}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {finding.filePath}
                  </span>
                  {finding.fileId && (
                    <button
                      type="button"
                      onClick={() => onFocusFile(finding.fileId!)}
                      className="text-[10px] font-medium text-rose-700 dark:text-rose-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Inspect tower
                    </button>
                  )}
                </div>
                <code className="block rounded bg-slate-900/6 dark:bg-[#090B10] px-2 py-1 font-mono-tabular text-[10px] text-slate-700 dark:text-slate-300 break-all">
                  {finding.evidence}
                </code>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                  Fix: {finding.fix}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
