import {
  AlertTriangle,
  Box,
  Camera,
  ChevronDown,
  ChevronUp,
  FileDiff,
  Grid2x2,
  Layers,
  Lock,
  LockOpen,
  RotateCcw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Sliders,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type {
  AgentRole,
  DrawerType,
  GovernanceToggles,
  RenderMode,
} from '../types/city';
import { ROLE_META } from '../types/city';

export type ControlDockProps = {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  highlightRole: AgentRole | 'ALL';
  onRoleChange: (role: AgentRole | 'ALL') => void;
  governance: GovernanceToggles;
  onToggleLeaseLock: () => void;
  onToggleIdempotency: () => void;
  onToggleExplodePr: () => void;
  onToggleCascade: () => void;
  activeDrawer: DrawerType;
  onOpenDrawer: (drawer: DrawerType) => void;
  securityFindingCount: number;
  renderMode: RenderMode;
  onToggleRenderMode: () => void;
  onResetView: () => void;
  onCaptureSnapshot: () => void;
  onShareLink: () => void;
  onOpenOssSetup: () => void;
};

const ROLE_ORDER: Array<AgentRole | 'ALL'> = [
  'ALL',
  'ORCHESTRATOR',
  'PLANNER',
  'CODER',
  'GRILL',
  'SECURITY',
  'RESEARCHER',
];

export function ControlDock({
  collapsed,
  onToggleCollapsed,
  highlightRole,
  onRoleChange,
  governance,
  onToggleLeaseLock,
  onToggleIdempotency,
  onToggleExplodePr,
  onToggleCascade,
  activeDrawer,
  onOpenDrawer,
  securityFindingCount,
  renderMode,
  onToggleRenderMode,
  onResetView,
  onCaptureSnapshot,
  onShareLink,
  onOpenOssSetup,
}: ControlDockProps) {
  return (
    <div
      className={`fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(1060px,calc(100vw-16px))] flex flex-col items-center cc-transition ${
        collapsed ? 'translate-y-[calc(100%-38px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand tab handle */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show control dock' : 'Hide control dock'}
        className="mb-1 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-900/15 dark:border-slate-100/15 bg-[#FAF8F3]/96 dark:bg-[#0D1119]/96 px-3.5 min-h-[34px] text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer whitespace-nowrap"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            Show Controls
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            Hide Controls
          </>
        )}
      </button>

      {/* Main bottom dock surface (no backdrop-blur over WebGL) */}
      <div className="w-full rounded-xl border border-slate-900/15 dark:border-slate-100/15 bg-[#FAF8F3]/96 dark:bg-[#0D1119]/96 shadow-2xl p-2 sm:p-2.5 flex flex-col gap-2">
        {/* Row 1: Role Filter Rail with edge fade cue on narrow screens */}
        <div className="relative">
          <div
            className="flex items-center gap-1.5 overflow-x-auto cc-scroll pr-6"
            role="tablist"
            aria-label="Filter AI agent roles"
          >
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1.5 whitespace-nowrap shrink-0">
              Citizens
            </span>
            {ROLE_ORDER.map((role) => {
              const active = highlightRole === role;
              const meta = role === 'ALL' ? null : ROLE_META[role];
              return (
                <button
                  key={role}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onRoleChange(role)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[38px] sm:min-h-[34px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer cc-transition border ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                      : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-900/10 dark:border-slate-100/10 hover:bg-slate-900/5 dark:hover:bg-white/5'
                  }`}
                >
                  {meta && (
                    <span
                      className="inline-block w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    />
                  )}
                  {role === 'ALL' ? 'All Roles' : meta?.label}
                </button>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none sm:hidden absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#FAF8F3] dark:from-[#0D1119] to-transparent"
          />
        </div>

        {/* Hairline divider */}
        <div className="h-px w-full bg-slate-900/10 dark:bg-slate-100/10" />

        {/* Row 2: Responsive Governance + Dev Tools + Launch Kit (2 wrapped compact lines on mobile so nothing clips) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          {/* Governance Controls */}
          <div className="relative">
            <div className="flex items-center gap-1.5 overflow-x-auto cc-scroll pr-5 sm:pr-0">
              <button
                type="button"
                onClick={onToggleLeaseLock}
                aria-pressed={governance.leaseLock}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 cc-transition ${
                  governance.leaseLock
                    ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/12 text-rose-800 dark:text-rose-300'
                }`}
              >
                {governance.leaseLock ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5" />}
                Lease Lock
              </button>

              <button
                type="button"
                onClick={onToggleIdempotency}
                aria-pressed={governance.idempotencyShield}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 cc-transition ${
                  governance.idempotencyShield
                    ? 'border-cyan-500/40 bg-cyan-500/12 text-cyan-800 dark:text-cyan-300'
                    : 'border-slate-900/12 dark:border-slate-100/12 text-slate-600 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/5'
                }`}
              >
                {governance.idempotencyShield ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <ShieldOff className="w-3.5 h-3.5" />
                )}
                Idempotency
              </button>

              <button
                type="button"
                onClick={onToggleExplodePr}
                aria-pressed={governance.explodePr}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 cc-transition ${
                  governance.explodePr
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-slate-900/12 dark:border-slate-100/12 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Explode PR
              </button>

              <button
                type="button"
                onClick={onToggleCascade}
                aria-pressed={governance.cascadeActive}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 cc-transition ${
                  governance.cascadeActive
                    ? 'border-rose-500 bg-rose-600 text-white hover:bg-rose-500'
                    : 'border-rose-500/35 text-rose-700 dark:text-rose-300 hover:bg-rose-500/10'
                }`}
              >
                {governance.cascadeActive ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Recover
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Cascade
                  </>
                )}
              </button>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none sm:hidden absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-[#FAF8F3] dark:from-[#0D1119] to-transparent"
            />
          </div>

          {/* Dev Tools + Viral Share Kit */}
          <div className="relative">
            <div className="flex items-center gap-1.5 overflow-x-auto cc-scroll pr-5 sm:pr-0">
              <button
                type="button"
                onClick={() => onOpenDrawer(activeDrawer === 'diffmap' ? 'none' : 'diffmap')}
                aria-pressed={activeDrawer === 'diffmap'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 cc-transition ${
                  activeDrawer === 'diffmap'
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                    : 'border-slate-900/12 dark:border-slate-100/12 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
                }`}
              >
                <FileDiff className="w-3.5 h-3.5" />
                DiffMap
              </button>

              <button
                type="button"
                onClick={() => onOpenDrawer(activeDrawer === 'rulelint' ? 'none' : 'rulelint')}
                aria-pressed={activeDrawer === 'rulelint'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 cc-transition ${
                  activeDrawer === 'rulelint'
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                    : 'border-slate-900/12 dark:border-slate-100/12 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                RuleLint
              </button>

              <button
                type="button"
                onClick={() => onOpenDrawer(activeDrawer === 'security' ? 'none' : 'security')}
                aria-pressed={activeDrawer === 'security'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 cc-transition ${
                  activeDrawer === 'security'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : securityFindingCount > 0
                      ? 'border-rose-500/45 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/18'
                      : 'border-slate-900/12 dark:border-slate-100/12 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Security &amp; Eval</span>
                {securityFindingCount > 0 && (
                  <span
                    className={`font-mono-tabular text-[10px] font-bold px-1.5 rounded ${
                      activeDrawer === 'security'
                        ? 'bg-white/25 text-white'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {securityFindingCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenOssSetup}
                aria-label="Open OSS Setup and CI templates"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium border border-slate-900/12 dark:border-slate-100/12 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer whitespace-nowrap shrink-0 cc-transition"
              >
                <Terminal className="w-3.5 h-3.5" />
                OSS Setup
              </button>

              <button
                type="button"
                onClick={onToggleRenderMode}
                aria-label={`Switch to ${renderMode === '3d' ? '2D Lite' : '3D'} view`}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium border border-slate-900/12 dark:border-slate-100/12 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer whitespace-nowrap shrink-0 cc-transition"
              >
                {renderMode === '3d' ? (
                  <>
                    <Grid2x2 className="w-3.5 h-3.5" />
                    2D Lite
                  </>
                ) : (
                  <>
                    <Box className="w-3.5 h-3.5" />
                    3D City
                  </>
                )}
              </button>

              {renderMode === '3d' && (
                <button
                  type="button"
                  onClick={onCaptureSnapshot}
                  aria-label="Capture 3D Snapshot (PNG)"
                  title="Capture 3D Snapshot (PNG)"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer whitespace-nowrap shrink-0 cc-transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">PNG</span>
                </button>
              )}

              <button
                type="button"
                onClick={onShareLink}
                aria-label="Share Repo Link"
                title="Copy shareable repo URL"
                className="inline-flex items-center justify-center rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] border border-slate-900/12 dark:border-slate-100/12 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer shrink-0 cc-transition"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>

              {renderMode === '3d' && (
                <button
                  type="button"
                  onClick={onResetView}
                  aria-label="Reset camera view"
                  title="Reset camera view"
                  className="inline-flex items-center justify-center rounded-lg px-2.5 min-h-[44px] sm:min-h-[36px] border border-slate-900/12 dark:border-slate-100/12 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer shrink-0 cc-transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none sm:hidden absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-[#FAF8F3] dark:from-[#0D1119] to-transparent"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
