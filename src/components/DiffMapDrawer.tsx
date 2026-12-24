import { useState } from 'react';
import { FileDiff, RotateCcw, X } from 'lucide-react';
import type { DiffAnalysisResult, RepoPreset } from '../types/city';
import { parseGitDiff } from '../utils/diffParser';

export type DiffMapDrawerProps = {
  open: boolean;
  preset: RepoPreset;
  diffResult: DiffAnalysisResult | null;
  onApplyDiff: (result: DiffAnalysisResult | null) => void;
  onClose: () => void;
};

export function DiffMapDrawer({
  open,
  preset,
  diffResult,
  onApplyDiff,
  onClose,
}: DiffMapDrawerProps) {
  const [rawDiff, setRawDiff] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleLoadSample = () => {
    setRawDiff(preset.sampleDiff);
    setError(null);
    const parsed = parseGitDiff(preset.sampleDiff, preset);
    if (parsed.ok) {
      onApplyDiff(parsed.data);
    }
  };

  const handleAnalyze = () => {
    const parsed = parseGitDiff(rawDiff, preset);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    onApplyDiff(parsed.data);
  };

  const handleClear = () => {
    setRawDiff('');
    setError(null);
    onApplyDiff(null);
  };

  return (
    <aside
      aria-label="DiffMap PR drawer"
      className="fixed top-[106px] lg:top-16 left-3 sm:left-4 z-40 w-[min(420px,calc(100vw-24px))] max-h-[calc(100vh-270px)] lg:max-h-[calc(100vh-195px)] overflow-y-auto cc-scroll rounded-xl border border-slate-900/15 dark:border-slate-100/15 bg-[#FAF8F3]/97 dark:bg-[#0D1119]/97 shadow-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3 mb-3 pb-3 border-b border-slate-900/10 dark:border-slate-100/10">
        <div>
          <p className="font-mono-tabular text-[11px] text-amber-700 dark:text-amber-400">
            Client-side PR impact mapper
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
            <FileDiff className="w-4 h-4" />
            DiffMap PR
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close DiffMap PR drawer"
          className="rounded-lg p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">
        Paste any raw <code className="font-mono-tabular">git diff</code> to elevate modified
        buildings and illuminate downstream import bridges.
      </p>

      <label htmlFor="diffmap-textarea" className="sr-only">
        Raw git diff input
      </label>
      <textarea
        id="diffmap-textarea"
        value={rawDiff}
        onChange={(e) => setRawDiff(e.target.value)}
        placeholder="diff --git a/src/checkout/session.ts b/src/checkout/session.ts"
        rows={8}
        className="w-full rounded-lg border border-slate-900/15 dark:border-slate-100/15 bg-white dark:bg-[#090B10] px-3 py-2 font-mono-tabular text-[11px] leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
      />

      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-700 dark:text-rose-400 font-medium">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleAnalyze}
          className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs px-3.5 py-2 cursor-pointer cc-transition whitespace-nowrap"
        >
          Highlight Blast Radius
        </button>
        <button
          type="button"
          onClick={handleLoadSample}
          className="rounded-lg border border-slate-900/15 dark:border-slate-100/15 hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200 font-medium text-xs px-3 py-2 cursor-pointer cc-transition whitespace-nowrap"
        >
          Load Sample Diff
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear
        </button>
      </div>

      {/* Results summary */}
      <div className="mt-4 pt-3 border-t border-slate-900/10 dark:border-slate-100/10">
        {!diffResult ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No diff applied yet. Load the sample diff for <strong>{preset.name}</strong> or paste your own.
          </p>
        ) : (
          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-3 gap-2 font-mono-tabular">
              <div>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">Matched</span>
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  {diffResult.matchedFileIds.length} files
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">Bridges</span>
                <span className="font-semibold text-cyan-700 dark:text-cyan-400">
                  {diffResult.impactedEdgeIds.length} edges
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">Delta</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  +{diffResult.addedLines} / -{diffResult.removedLines}
                </span>
              </div>
            </div>

            {diffResult.matchedFileIds.length > 0 && (
              <div className="font-mono-tabular text-[11px] text-slate-700 dark:text-slate-300 space-y-1">
                {diffResult.matchedFileIds.map((id) => {
                  const file = preset.files.find((f) => f.id === id);
                  return (
                    <div key={id} className="truncate">
                      · {file?.path ?? id}
                    </div>
                  );
                })}
              </div>
            )}

            {diffResult.unmatchedPaths.length > 0 && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Unmatched paths outside preset: {diffResult.unmatchedPaths.slice(0, 3).join(', ')}
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
