import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Sliders, X } from 'lucide-react';
import type { RepoPreset, RuleLintResult } from '../types/city';
import { lintAgentRules } from '../utils/ruleLinter';

export type RuleLintDrawerProps = {
  open: boolean;
  preset: RepoPreset;
  onScoreChange?: (score: number) => void;
  onRulesChange?: (rawRules: string) => void;
  onClose: () => void;
};

export function RuleLintDrawer({
  open,
  preset,
  onScoreChange,
  onRulesChange,
  onClose,
}: RuleLintDrawerProps) {
  const [rawRules, setRawRules] = useState(preset.sampleRules);
  const [result, setResult] = useState<RuleLintResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRawRules(preset.sampleRules);
    onRulesChange?.(preset.sampleRules);
    const initial = lintAgentRules(preset.sampleRules);
    if (initial.ok) {
      setResult(initial.data);
      onScoreChange?.(initial.data.score);
      setError(null);
    }
  }, [preset.id, preset.sampleRules, onScoreChange, onRulesChange]);

  const handleChange = (value: string) => {
    setRawRules(value);
    onRulesChange?.(value);
    const parsed = lintAgentRules(value);
    if (!parsed.ok) {
      setError(parsed.error);
      setResult(null);
      return;
    }
    setError(null);
    setResult(parsed.data);
    onScoreChange?.(parsed.data.score);
  };

  if (!open) return null;

  const scoreColor =
    !result
      ? 'text-slate-500'
      : result.score >= 85
        ? 'text-emerald-700 dark:text-emerald-400'
        : result.score >= 65
          ? 'text-amber-700 dark:text-amber-400'
          : 'text-rose-700 dark:text-rose-400';

  return (
    <aside
      aria-label="AGENTS.md RuleLint drawer"
      className="fixed top-[106px] lg:top-16 left-3 sm:left-4 z-40 w-[min(420px,calc(100vw-24px))] max-h-[calc(100vh-270px)] lg:max-h-[calc(100vh-195px)] overflow-y-auto cc-scroll rounded-xl border border-slate-900/15 dark:border-slate-100/15 bg-[#FAF8F3]/97 dark:bg-[#0D1119]/97 shadow-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3 mb-3 pb-3 border-b border-slate-900/10 dark:border-slate-100/10">
        <div>
          <p className="font-mono-tabular text-[11px] text-cyan-700 dark:text-cyan-400">
            Governance health checker
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
            <Sliders className="w-4 h-4" />
            AGENTS.md RuleLint
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close RuleLint drawer"
          className="rounded-lg p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live Governance Health Score */}
      {result && (
        <div className="flex items-baseline justify-between mb-3 pb-3 border-b border-slate-900/10 dark:border-slate-100/10">
          <div>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              Governance Health Score
            </span>
            <span className={`font-mono-tabular text-2xl font-semibold ${scoreColor}`}>
              {result.score} / 100
            </span>
          </div>
          <div className="text-right font-mono-tabular text-[11px] text-slate-600 dark:text-slate-400">
            <span className="block font-semibold text-slate-800 dark:text-slate-200">
              {result.grade}
            </span>
            <span>
              {result.ruleCount} rules · {result.wordCount} words
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-1.5">
        <label
          htmlFor="rulelint-textarea"
          className="text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Agent Rules Document
        </label>
        <button
          type="button"
          onClick={() => handleChange(preset.sampleRules)}
          className="text-[11px] text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
        >
          Reset Sample
        </button>
      </div>
      <textarea
        id="rulelint-textarea"
        value={rawRules}
        onChange={(e) => handleChange(e.target.value)}
        rows={7}
        className="w-full rounded-lg border border-slate-900/15 dark:border-slate-100/15 bg-white dark:bg-[#090B10] px-3 py-2 font-mono-tabular text-[11px] leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
      />

      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-700 dark:text-rose-400 font-medium">
          {error}
        </p>
      )}

      {/* Findings list */}
      {result && (
        <div className="mt-4 pt-3 border-t border-slate-900/10 dark:border-slate-100/10 space-y-2">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Findings ({result.issues.length})
          </p>
          {result.issues.length === 0 ? (
            <div className="flex items-start gap-2 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Clean, concise, and free of contradictions or missing guardrails.</span>
            </div>
          ) : (
            <ul className="space-y-2">
              {result.issues.map((issue) => (
                <li
                  key={issue.id}
                  className="rounded-lg border border-slate-900/10 dark:border-slate-100/10 bg-slate-900/3 dark:bg-white/3 p-2.5 text-xs"
                >
                  <div className="flex items-center gap-1.5 font-semibold mb-0.5">
                    {issue.severity === 'error' ? (
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                    ) : (
                      <Info className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    )}
                    <span className="text-slate-900 dark:text-slate-100">{issue.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                    {issue.detail}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
}
