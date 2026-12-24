import { useRef, useState } from 'react';
import {
  AlertCircle,
  FolderGit2,
  FolderOpen,
  KeyRound,
  Loader2,
  X,
} from 'lucide-react';
import type { RepoPreset, RepoPresetId } from '../types/city';
import { REPO_PRESETS } from '../data/presets';
import {
  STARTER_OSS_REPOS,
  fetchGitHubRepoPreset,
  getStoredGitHubPat,
  loadLocalFolderPreset,
  setStoredGitHubPat,
  type GitHubLoadErrorKind,
  type LoadProgress,
} from '../utils/githubLoader';

export type GitHubLoaderModalProps = {
  open: boolean;
  onClose: () => void;
  onLoaded: (preset: RepoPreset, repoSlug: string, note: string) => void;
  onSelectFallbackPreset: (id: RepoPresetId) => void;
};

type LoaderStatus = 'idle' | 'loading' | 'error';

export function GitHubLoaderModal({
  open,
  onClose,
  onLoaded,
  onSelectFallbackPreset,
}: GitHubLoaderModalProps) {
  const [repoInput, setRepoInput] = useState('pmndrs/zustand');
  const [patInput, setPatInput] = useState(getStoredGitHubPat);
  const [status, setStatus] = useState<LoaderStatus>('idle');
  const [errorKind, setErrorKind] = useState<GitHubLoadErrorKind | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [progress, setProgress] = useState<LoadProgress | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  if (!open) return null;

  const handleClose = () => {
    abortRef.current?.abort();
    setStatus('idle');
    onClose();
  };

  const runGitHubScan = async (targetInput: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRepoInput(targetInput);
    setStatus('loading');
    setErrorMsg(null);
    setErrorKind(null);
    setStoredGitHubPat(patInput);

    const res = await fetchGitHubRepoPreset(
      targetInput,
      patInput,
      (p) => setProgress(p),
      controller.signal,
    );

    if (!res.ok) {
      setStatus('error');
      setErrorKind(res.kind);
      setErrorMsg(res.message);
      setProgress(null);
      return;
    }

    const note = res.edgeFallback
      ? `Loaded ${res.repoSlug} (structural fallback edges due to raw fetch limit).`
      : `Loaded ${res.repoSlug} (${res.fetchedEdgeFiles} source files parsed for real imports).`;

    setStatus('idle');
    setProgress(null);
    onLoaded({ ...res.preset, id: 'custom-repo' }, res.repoSlug, note);
    onClose();
  };

  const handleLocalFolderSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setStatus('loading');
    setErrorMsg(null);
    setErrorKind(null);

    try {
      const res = await loadLocalFolderPreset(files, (p) => setProgress(p));
      if (!res.ok) {
        setStatus('error');
        setErrorKind(res.kind);
        setErrorMsg(res.message);
        setProgress(null);
        return;
      }

      setStatus('idle');
      setProgress(null);
      onLoaded(
        { ...res.preset, id: 'custom-repo' },
        '',
        `Loaded local folder "${res.preset.name}" strictly in-browser (zero upload).`,
      );
      onClose();
    } catch (err) {
      setStatus('error');
      setErrorKind('empty');
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse local folder.');
      setProgress(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gh-loader-title"
    >
      <div className="w-[min(540px,100%)] max-h-[90vh] overflow-y-auto cc-scroll rounded-xl border border-slate-900/15 dark:border-slate-100/15 bg-[#FAF8F3] dark:bg-[#0D1119] p-5 md:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-900/10 dark:border-slate-100/10">
          <div>
            <p className="font-mono-tabular text-[11px] text-amber-700 dark:text-amber-400">
              Zero-backend · Client-side only
            </p>
            <h2
              id="gh-loader-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2"
            >
              <FolderGit2 className="w-4 h-4" />
              Load GitHub Repo
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close GitHub repo loader"
            className="rounded-lg p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Public GitHub URL / slug form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runGitHubScan(repoInput);
          }}
          className="space-y-3"
        >
          <div>
            <label
              htmlFor="gh-repo-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Public GitHub URL or owner/repo
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="gh-repo-input"
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="pmndrs/zustand or https://github.com/vitejs/vite"
                disabled={status === 'loading'}
                className="flex-1 rounded-lg border border-slate-900/15 dark:border-slate-100/15 bg-white dark:bg-[#090B10] px-3 py-2.5 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[44px]"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-sm px-4 min-h-[44px] whitespace-nowrap cursor-pointer cc-transition inline-flex items-center justify-center gap-2"
              >
                {status === 'loading' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Scanning
                  </>
                ) : (
                  'Generate City'
                )}
              </button>
            </div>
          </div>

          {/* Starter OSS Repo Chips */}
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              One-click starter OSS repositories
            </p>
            <div className="flex flex-wrap gap-2">
              {STARTER_OSS_REPOS.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  disabled={status === 'loading'}
                  onClick={() => void runGitHubScan(item.slug)}
                  className="rounded-lg border border-slate-900/15 dark:border-slate-100/15 hover:border-amber-500/60 hover:bg-amber-500/10 px-3 py-2 text-xs font-mono-tabular text-slate-800 dark:text-slate-200 cursor-pointer cc-transition whitespace-nowrap min-h-[40px]"
                  title={item.note}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </form>

        {/* Loading Progress State */}
        {status === 'loading' && progress && (
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-slate-800 dark:text-slate-200">{progress.detail}</span>
              <span className="text-amber-700 dark:text-amber-400 font-semibold">{progress.percent}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}

        {/* Error / Rate-Limit Recovery State */}
        {status === 'error' && errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 space-y-3"
          >
            <div className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>

            {(errorKind === 'rate_limit' || errorKind === 'not_found') && (
              <div className="space-y-1.5">
                <label
                  htmlFor="gh-pat-input"
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Optional GitHub PAT (stored in sessionStorage only)
                </label>
                <div className="flex gap-2">
                  <input
                    id="gh-pat-input"
                    type="password"
                    value={patInput}
                    onChange={(e) => {
                      setPatInput(e.target.value);
                      setStoredGitHubPat(e.target.value);
                    }}
                    placeholder="github_pat_... (never sent to any backend)"
                    className="flex-1 rounded-lg border border-slate-900/15 dark:border-slate-100/15 bg-white dark:bg-[#090B10] px-3 py-2 text-xs font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => void runGitHubScan(repoInput)}
                    className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold px-3 py-2 cursor-pointer whitespace-nowrap"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-rose-500/20 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-slate-600 dark:text-slate-400">Fallback preset:</span>
              {REPO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSelectFallbackPreset(p.id);
                    handleClose();
                  }}
                  className="text-[11px] font-medium underline text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  {p.shortLabel}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Private Local Folder Fallback */}
        <div className="mt-5 pt-4 border-t border-slate-900/10 dark:border-slate-100/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Inspect a private local repo
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Reads file structure &amp; imports locally in your browser. Zero upload.
            </p>
          </div>
          <input
            ref={folderInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => void handleLocalFolderSelect(e.target.files)}
            {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
          />
          <button
            type="button"
            disabled={status === 'loading'}
            onClick={() => folderInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-900/15 dark:border-slate-100/20 hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200 text-xs font-medium px-4 min-h-[44px] cursor-pointer whitespace-nowrap shrink-0"
          >
            <FolderOpen className="w-4 h-4" />
            Choose Local Folder
          </button>
        </div>
      </div>
    </div>
  );
}
