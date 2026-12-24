import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  FolderGit2,
  Moon,
  Sun,
} from 'lucide-react';
import type {
  AgentActivityEntry,
  AgentRole,
  AppMode,
  DiffAnalysisResult,
  DrawerType,
  GoldenEvalSummary,
  GovernanceToggles,
  RenderMode,
  RepoPreset,
  RepoPresetId,
  SelectionTarget,
  ThemeMode,
} from './types/city';
import { STORY_CHAPTERS } from './types/city';
import { REPO_PRESETS, getPresetById } from './data/presets';
import { CodeCityCanvas, type CodeCityCanvasHandle } from './components/CodeCityCanvas';
import { CodeCity2DLite } from './components/CodeCity2DLite';
import { StoryOverlay } from './components/StoryOverlay';
import { ControlDock } from './components/ControlDock';
import { InspectorPanel } from './components/InspectorPanel';
import { DiffMapDrawer } from './components/DiffMapDrawer';
import { RuleLintDrawer } from './components/RuleLintDrawer';
import { SecurityEvalDrawer } from './components/SecurityEvalDrawer';
import { GitHubLoaderModal } from './components/GitHubLoaderModal';
import { OssSetupModal } from './components/OssSetupModal';
import { BrandLogo } from './components/BrandLogo';
import { PWAInstallButton } from './components/PWAInstallButton';
import { lintAgentRules } from './utils/ruleLinter';
import {
  buildFdeAuditMarkdown,
  runGoldenSecurityEvals,
  runSecurityAudit,
} from './utils/securityAuditor';
import { fetchGitHubRepoPreset } from './utils/githubLoader';

function nowTime(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function makeLog(
  message: string,
  severity: AgentActivityEntry['severity'] = 'info',
): AgentActivityEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: nowTime(),
    message,
    severity,
  };
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('codecity-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

function getInitialMode(): AppMode {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || params.get('repo')) return 'control';
  } catch {
    // ignore URL errors
  }
  return 'story';
}

export default function App() {
  const canvasRef = useRef<CodeCityCanvasHandle | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [mode, setMode] = useState<AppMode>(getInitialMode);
  const [renderMode, setRenderMode] = useState<RenderMode>('3d');
  const [presetId, setPresetId] = useState<RepoPresetId>('saas-payments');
  const [customPreset, setCustomPreset] = useState<RepoPreset | null>(null);
  const [activeRepoSlug, setActiveRepoSlug] = useState<string>('');
  const [chapterIndex, setChapterIndex] = useState(0);
  const [highlightRole, setHighlightRole] = useState<AgentRole | 'ALL'>('ALL');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<DrawerType>('none');
  const [ghModalOpen, setGhModalOpen] = useState(false);
  const [ossModalOpen, setOssModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [selection, setSelection] = useState<SelectionTarget>(null);
  const [diffResult, setDiffResult] = useState<DiffAnalysisResult | null>(null);
  const [cameraResetSignal, setCameraResetSignal] = useState(0);
  const [governance, setGovernance] = useState<GovernanceToggles>({
    leaseLock: true,
    idempotencyShield: true,
    explodePr: false,
    cascadeActive: false,
  });

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const preset = useMemo<RepoPreset>(() => {
    if (presetId === 'custom-repo' && customPreset) return customPreset;
    return getPresetById(presetId);
  }, [presetId, customPreset]);

  const initialRuleScore = useMemo(() => {
    const res = lintAgentRules(preset.sampleRules);
    return res.ok ? res.data.score : 72;
  }, [preset.sampleRules]);

  const [ruleScore, setRuleScore] = useState<number>(initialRuleScore);
  const [activeRulesText, setActiveRulesText] = useState<string>(preset.sampleRules);
  const [goldenEvals, setGoldenEvals] = useState<GoldenEvalSummary | null>(null);
  const [securityScanTick, setSecurityScanTick] = useState<number>(0);

  useEffect(() => {
    setActiveRulesText(preset.sampleRules);
  }, [preset.id, preset.sampleRules]);

  const securityAudit = useMemo(
    () => runSecurityAudit(preset, activeRulesText),
    // securityScanTick allows explicit manual re-scans
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [preset, activeRulesText, securityScanTick],
  );

  const [activityLog, setActivityLog] = useState<AgentActivityEntry[]>(() => [
    makeLog('City layout compiled with 6 universal Agentic SDLC roles.', 'ok'),
    makeLog('Vanguard (SECURITY) routed to flagged AgentShield towers.', 'info'),
    makeLog('Nilo (GRILL / QnA) standing by for adversarial verification.', 'info'),
  ]);

  const pushLog = useCallback(
    (message: string, severity: AgentActivityEntry['severity'] = 'info') => {
      setActivityLog((prev) => [makeLog(message, severity), ...prev].slice(0, 18));
    },
    [],
  );

  // Sync theme class on <html> and persist preference
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('codecity-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // URL query auto-load (?repo=owner/name)
  useEffect(() => {
    let params: URLSearchParams;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }
    const repoParam = params.get('repo');
    if (!repoParam) return;

    const controller = new AbortController();
    showToast(`Loading ${repoParam} from GitHub...`);

    void fetchGitHubRepoPreset(
      repoParam,
      undefined,
      () => {},
      controller.signal,
    ).then((res) => {
      if (!res.ok) {
        showToast(res.message);
        pushLog(`Auto-load failed for ${repoParam}: ${res.message}`, 'warn');
        setGhModalOpen(true);
        return;
      }
      const loadedPreset: RepoPreset = { ...res.preset, id: 'custom-repo' };
      setCustomPreset(loadedPreset);
      setPresetId('custom-repo');
      setActiveRepoSlug(res.repoSlug);
      setMode('control');
      setDiffResult(null);
      setSelection(null);
      const lintRes = lintAgentRules(loadedPreset.sampleRules);
      if (lintRes.ok) setRuleScore(lintRes.data.score);
      showToast(`Loaded ${res.repoSlug}`);
      pushLog(`Auto-loaded ${res.repoSlug} from share URL.`, 'ok');
    });

    return () => {
      controller.abort();
    };
  }, [pushLog, showToast]);

  // Expose lightweight data attributes for DOM-state verification
  useEffect(() => {
    document.body.dataset.mode = mode;
    document.body.dataset.theme = theme;
    document.body.dataset.preset = presetId;
    document.body.dataset.repo = activeRepoSlug || preset.name;
    document.body.dataset.render = renderMode;
    document.body.dataset.cascade = governance.cascadeActive ? 'active' : 'calm';
  }, [mode, theme, presetId, activeRepoSlug, preset.name, renderMode, governance.cascadeActive]);

  // Keyboard shortcuts: H hides/shows the bottom dock, Escape closes drawers/modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable)
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'h' && mode === 'control' && !ghModalOpen && !ossModalOpen) {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSelection(null);
        setActiveDrawer('none');
        setGhModalOpen(false);
        setOssModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, ghModalOpen, ossModalOpen]);

  const handleEnterControlRoom = () => {
    setMode('control');
    setChapterIndex(3);
    window.scrollTo({ top: 0, behavior: 'auto' });
    pushLog('Entered interactive Control Room mode.', 'ok');
  };

  const handleReturnStory = () => {
    setMode('story');
    setActiveDrawer('none');
    setSelection(null);
    setChapterIndex(0);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handlePresetChange = (nextId: RepoPresetId) => {
    const nextPreset = getPresetById(nextId);
    setPresetId(nextId);
    setActiveRepoSlug('');
    setSelection(null);
    setDiffResult(null);
    const lintRes = lintAgentRules(nextPreset.sampleRules);
    if (lintRes.ok) setRuleScore(lintRes.data.score);
    pushLog(`Switched city blueprint to ${nextPreset.name}.`, 'info');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('repo');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
  };

  const handleCustomRepoLoaded = (loaded: RepoPreset, repoSlug: string, note: string) => {
    setCustomPreset(loaded);
    setPresetId('custom-repo');
    setActiveRepoSlug(repoSlug);
    setMode('control');
    setSelection(null);
    setDiffResult(null);
    const lintRes = lintAgentRules(loaded.sampleRules);
    if (lintRes.ok) setRuleScore(lintRes.data.score);
    pushLog(note, 'ok');
    showToast(repoSlug ? `City built for ${repoSlug}` : `City built for ${loaded.name}`);

    if (repoSlug) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('repo', repoSlug);
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore history errors
      }
    }
  };

  const handleCaptureSnapshot = () => {
    if (!canvasRef.current) {
      showToast('Switch to 3D City view to export a PNG snapshot.');
      return;
    }
    const dataUrl = canvasRef.current.captureSnapshotPng({
      repoName: activeRepoSlug || preset.name,
      fileCount: preset.files.length,
      edgeCount: preset.edges.length,
      theme,
    });
    if (!dataUrl) {
      showToast('Could not capture 3D snapshot on this browser.');
      return;
    }
    const link = document.createElement('a');
    const safeSlug = (activeRepoSlug || preset.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `codecity-3d-${safeSlug}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('3D Snapshot PNG saved!');
    pushLog(`Exported 3D PNG snapshot for ${preset.name}.`, 'ok');
  };

  const handleRunGoldenEvals = () => {
    const summary = runGoldenSecurityEvals();
    setGoldenEvals(summary);
    showToast(`Golden Evals: ${summary.passed}/${summary.total} passed (${summary.precision}% precision)`);
    pushLog(`FDE Golden Evals executed: ${summary.passed}/${summary.total} passed (${summary.passRate}%).`, 'ok');
  };

  const handleExportAuditMarkdown = () => {
    const md = buildFdeAuditMarkdown({
      preset,
      repoLabel: activeRepoSlug || preset.name,
      ruleScore,
      diffResult,
      audit: securityAudit,
      evals: goldenEvals,
    });
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeSlug = (activeRepoSlug || preset.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `codecity-fde-audit-${safeSlug}.md`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('FDE Audit Brief (.md) downloaded');
    pushLog(`Exported redacted FDE Audit Brief (.md) for ${preset.name}.`, 'ok');
  };

  const handleShareLink = async () => {
    try {
      const url = new URL(window.location.href);
      if (activeRepoSlug) {
        url.searchParams.set('repo', activeRepoSlug);
      } else {
        url.searchParams.set('autostart', '1');
      }
      await navigator.clipboard.writeText(url.toString());
      showToast(activeRepoSlug ? `Copied share link for ${activeRepoSlug}` : 'Copied Control Room link');
    } catch {
      showToast('Copy the URL from your browser address bar to share.');
    }
  };

  const handleToggleLeaseLock = () => {
    setGovernance((prev) => {
      const next = !prev.leaseLock;
      pushLog(
        next
          ? 'Lease Lock enabled: concurrent CODER writes blocked.'
          : 'Lease Lock disabled: conflict risk detected on PR files.',
        next ? 'ok' : 'warn',
      );
      return { ...prev, leaseLock: next };
    });
  };

  const handleToggleIdempotency = () => {
    setGovernance((prev) => {
      const next = !prev.idempotencyShield;
      pushLog(
        next
          ? 'Idempotency Shield active on payment/API towers.'
          : 'Idempotency Shield bypassed: duplicate side effects possible.',
        next ? 'ok' : 'warn',
      );
      return { ...prev, idempotencyShield: next };
    });
  };

  const handleToggleExplodePr = () => {
    setGovernance((prev) => {
      const next = !prev.explodePr;
      pushLog(
        next
          ? 'Explode PR active: modified buildings elevated with blast-radius bridges.'
          : 'Explode PR reset to grounded baseline.',
        'info',
      );
      return { ...prev, explodePr: next };
    });
  };

  const handleToggleCascade = () => {
    setGovernance((prev) => {
      const next = !prev.cascadeActive;
      pushLog(
        next
          ? 'Cascade injected: broken imports & lock contention surging across bridges.'
          : 'Recovery complete: cascade cleared and bridges stabilized.',
        next ? 'critical' : 'ok',
      );
      return {
        ...prev,
        cascadeActive: next,
        leaseLock: next ? false : true,
      };
    });
  };

  const handleApplyDiff = (result: DiffAnalysisResult | null) => {
    setDiffResult(result);
    if (result) {
      setGovernance((prev) => ({ ...prev, explodePr: true }));
      pushLog(
        `DiffMap PR highlighted ${result.matchedFileIds.length} files and ${result.impactedEdgeIds.length} bridges.`,
        'warn',
      );
    } else {
      pushLog('Cleared active DiffMap PR highlight.', 'info');
    }
  };

  const storyRoleHighlight =
    mode === 'story' ? (STORY_CHAPTERS[chapterIndex]?.highlightRole ?? 'ALL') : highlightRole;

  const isCascadeAlert =
    mode === 'control'
      ? governance.cascadeActive
      : Boolean(STORY_CHAPTERS[chapterIndex]?.forceCascade);

  return (
    <div className="relative min-h-screen w-full text-slate-900 dark:text-slate-100">
      {/* Live 3D City or 2D Lite Fallback */}
      {renderMode === '3d' ? (
        <CodeCityCanvas
          ref={canvasRef}
          preset={preset}
          theme={theme}
          mode={mode}
          chapterIndex={chapterIndex}
          highlightRole={storyRoleHighlight}
          governance={governance}
          diffResult={diffResult}
          flaggedFileIds={securityAudit.flaggedFileIds}
          selection={selection}
          cameraResetSignal={cameraResetSignal}
          onSelect={setSelection}
          onContextLost={() => setRenderMode('2d')}
        />
      ) : (
        <CodeCity2DLite
          preset={preset}
          theme={theme}
          highlightRole={storyRoleHighlight}
          governance={governance}
          diffResult={diffResult}
          flaggedFileIds={securityAudit.flaggedFileIds}
          selection={selection}
          onSelect={setSelection}
        />
      )}

      {/* Clean 3-Zone Top Header Bar */}
      <header className="fixed top-0 inset-x-0 z-40 h-14 px-3 sm:px-5 md:px-6 flex items-center justify-between gap-2 sm:gap-4 border-b border-slate-900/10 dark:border-slate-100/10 bg-[#FAF8F3]/95 dark:bg-[#090B10]/95">
        {/* Zone 1: Custom SVG Logo Mark + wordmark */}
        <button
          type="button"
          onClick={handleReturnStory}
          aria-label="CodeCity 3D home"
          className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md"
        >
          <BrandLogo />
        </button>

        {/* Zone 2: Preset Switcher (clean single-line segmented controls) */}
        <nav
          aria-label="Repository presets"
          className="hidden lg:flex items-center gap-1 rounded-lg p-0.5 border border-slate-900/10 dark:border-slate-100/10 bg-slate-900/4 dark:bg-white/4"
        >
          {REPO_PRESETS.map((p) => {
            const active = p.id === presetId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id)}
                aria-pressed={active}
                className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer cc-transition ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {p.shortLabel}
              </button>
            );
          })}
          {customPreset && (
            <button
              type="button"
              onClick={() => setPresetId('custom-repo')}
              aria-pressed={presetId === 'custom-repo'}
              className={`px-3 py-1 text-xs font-mono-tabular font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer cc-transition max-w-[140px] truncate ${
                presetId === 'custom-repo'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {customPreset.shortLabel}
            </button>
          )}
        </nav>

        {/* Zone 3: Theme Toggle + Install PWA + Mode Toggle + Primary "Load GitHub Repo" CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'Architectural Clay Light' : 'Obsidian Dark'} theme`}
            title={theme === 'dark' ? 'Clay Light' : 'Obsidian Dark'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/12 dark:border-slate-100/15 px-2.5 min-h-[38px] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Clay Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Obsidian</span>
              </>
            )}
          </button>

          {mode === 'story' ? (
            <button
              type="button"
              onClick={handleEnterControlRoom}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-900/15 dark:border-slate-100/15 hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200 font-medium text-xs px-3 min-h-[38px] cursor-pointer whitespace-nowrap shrink-0 cc-transition"
            >
              <Compass className="w-3.5 h-3.5" />
              Control Room
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReturnStory}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-900/15 dark:border-slate-100/15 hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200 font-medium text-xs px-3 min-h-[38px] cursor-pointer whitespace-nowrap shrink-0 cc-transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Story Mode
            </button>
          )}

          <button
            type="button"
            onClick={() => setGhModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs px-2.5 sm:px-3.5 min-h-[38px] cursor-pointer whitespace-nowrap shrink-0 cc-transition"
          >
            <FolderGit2 className="w-3.5 h-3.5" />
            <span className="sm:hidden">Load Repo</span>
            <span className="hidden sm:inline">Load GitHub Repo</span>
          </button>
        </div>
      </header>

      {/* Mobile / Tablet preset switcher strip below header in Control Room */}
      {mode === 'control' && (
        <div className="lg:hidden fixed top-14 inset-x-0 z-30 flex items-center gap-1.5 overflow-x-auto px-3 py-2 bg-[#FAF8F3]/95 dark:bg-[#090B10]/95 border-b border-slate-900/10 dark:border-slate-100/10">
          {customPreset && (
            <button
              type="button"
              onClick={() => setPresetId('custom-repo')}
              className={`px-2.5 min-h-[34px] text-xs font-mono-tabular font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                presetId === 'custom-repo'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 border border-slate-900/10 dark:border-slate-100/10'
              }`}
            >
              {customPreset.shortLabel}
            </button>
          )}
          {REPO_PRESETS.map((p) => {
            const active = p.id === presetId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id)}
                className={`px-2.5 min-h-[34px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 border border-slate-900/10 dark:border-slate-100/10'
                }`}
              >
                {p.shortLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* Subtle telemetry readout in Control Room top-left (plain unboxed text) */}
      {mode === 'control' && activeDrawer === 'none' && (
        <div className={`${isCascadeAlert ? 'hidden lg:flex' : 'flex'} fixed top-[112px] lg:top-16 left-3 lg:left-5 z-20 items-center gap-2 lg:gap-3 text-[10px] lg:text-[11px] font-mono-tabular text-slate-600 dark:text-slate-400 pointer-events-none`}>
          <span className="truncate max-w-[140px] lg:max-w-none">{preset.name}</span>
          <span aria-hidden="true">·</span>
          <span>{preset.folders.length} districts</span>
          <span aria-hidden="true">·</span>
          <span>{preset.files.length} files</span>
          <span aria-hidden="true">·</span>
          <span>{preset.edges.length} bridges</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">Rules {ruleScore}/100</span>
          <span className="hidden md:inline" aria-hidden="true">·</span>
          <span
            className={`hidden md:inline font-semibold ${
              securityAudit.grade === 'A' || securityAudit.grade === 'B'
                ? 'text-emerald-700 dark:text-emerald-400'
                : securityAudit.grade === 'C'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            Shield {securityAudit.grade} ({securityAudit.score})
          </span>
        </div>
      )}

      {/* Cascade Alert Banner */}
      {isCascadeAlert && (
        <div
          role="alert"
          className="fixed top-[104px] lg:top-16 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-24px)] inline-flex items-center gap-2 rounded-lg border border-rose-500/50 bg-rose-950/94 text-rose-100 px-3 py-1.5 text-[11px] sm:text-xs font-medium shadow-lg"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">Cascade Active</span>
            <span className="hidden sm:inline">Cascade Active · Lock contention &amp; broken import pulse</span>
          </span>
          {mode === 'control' && (
            <button
              type="button"
              onClick={handleToggleCascade}
              className="ml-1 underline text-rose-200 hover:text-white cursor-pointer shrink-0 whitespace-nowrap"
            >
              Recover
            </button>
          )}
        </div>
      )}

      {/* Toast confirmation banner */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-44 sm:bottom-36 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-24px)] rounded-lg border border-slate-900/15 dark:border-slate-100/20 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 px-4 py-2 text-xs font-medium shadow-xl whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}

      {/* Dual-Mode UI Layers */}
      {mode === 'story' ? (
        <StoryOverlay
          chapterIndex={chapterIndex}
          onChapterChange={setChapterIndex}
          onEnterControlRoom={handleEnterControlRoom}
          onOpenGitHubLoader={() => setGhModalOpen(true)}
          onOpenOssSetup={() => setOssModalOpen(true)}
        />
      ) : (
        <>
          <DiffMapDrawer
            open={activeDrawer === 'diffmap'}
            preset={preset}
            diffResult={diffResult}
            onApplyDiff={handleApplyDiff}
            onClose={() => setActiveDrawer('none')}
          />

          <RuleLintDrawer
            open={activeDrawer === 'rulelint'}
            preset={preset}
            onScoreChange={setRuleScore}
            onRulesChange={setActiveRulesText}
            onClose={() => setActiveDrawer('none')}
          />

          <SecurityEvalDrawer
            open={activeDrawer === 'security'}
            preset={preset}
            audit={securityAudit}
            evals={goldenEvals}
            onRunEvals={handleRunGoldenEvals}
            onRescan={() => {
              setSecurityScanTick((prev) => prev + 1);
              showToast('Security scan refreshed');
            }}
            onExportMarkdown={handleExportAuditMarkdown}
            onFocusFile={(fileId) => {
              setSelection({ kind: 'building', fileId });
              pushLog(`Inspecting AgentShield-flagged tower (${fileId}).`, 'warn');
            }}
            onClose={() => setActiveDrawer('none')}
          />

          <InspectorPanel
            preset={preset}
            selection={selection}
            governance={governance}
            diffResult={diffResult}
            securityFindings={securityAudit.findings}
            activityLog={activityLog}
            onClose={() => setSelection(null)}
          />

          <ControlDock
            collapsed={dockCollapsed}
            onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
            highlightRole={highlightRole}
            onRoleChange={(role) => {
              setHighlightRole(role);
              pushLog(`Role filter set to ${role}.`, 'info');
            }}
            governance={governance}
            onToggleLeaseLock={handleToggleLeaseLock}
            onToggleIdempotency={handleToggleIdempotency}
            onToggleExplodePr={handleToggleExplodePr}
            onToggleCascade={handleToggleCascade}
            activeDrawer={activeDrawer}
            onOpenDrawer={setActiveDrawer}
            securityFindingCount={securityAudit.findings.length}
            renderMode={renderMode}
            onToggleRenderMode={() => {
              setRenderMode((prev) => {
                const next = prev === '3d' ? '2d' : '3d';
                pushLog(`Switched renderer to ${next === '3d' ? '3D City' : '2D Lite SVG'}.`, 'info');
                return next;
              });
            }}
            onResetView={() => {
              setCameraResetSignal((prev) => prev + 1);
              pushLog('Camera reset to architectural overview.', 'info');
            }}
            onCaptureSnapshot={handleCaptureSnapshot}
            onShareLink={() => void handleShareLink()}
            onOpenOssSetup={() => setOssModalOpen(true)}
          />
        </>
      )}

      {/* V2 Modals */}
      <GitHubLoaderModal
        open={ghModalOpen}
        onClose={() => setGhModalOpen(false)}
        onLoaded={handleCustomRepoLoaded}
        onSelectFallbackPreset={handlePresetChange}
      />

      <OssSetupModal
        open={ossModalOpen}
        onClose={() => setOssModalOpen(false)}
      />
    </div>
  );
}
