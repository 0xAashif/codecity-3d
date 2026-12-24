import { ArrowDownLeft, ArrowUpRight, Lock, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import type {
  AgentActivityEntry,
  DiffAnalysisResult,
  GovernanceToggles,
  RepoPreset,
  SecurityFinding,
  SelectionTarget,
} from '../types/city';
import { ROLE_META } from '../types/city';

export type InspectorPanelProps = {
  preset: RepoPreset;
  selection: SelectionTarget;
  governance: GovernanceToggles;
  diffResult: DiffAnalysisResult | null;
  securityFindings: SecurityFinding[];
  activityLog: AgentActivityEntry[];
  onClose: () => void;
};

export function InspectorPanel({
  preset,
  selection,
  governance,
  diffResult,
  securityFindings,
  activityLog,
  onClose,
}: InspectorPanelProps) {
  if (!selection) return null;

  const isBuilding = selection.kind === 'building';
  const file = isBuilding
    ? preset.files.find((f) => f.id === selection.fileId) ?? null
    : null;
  const fileFindings = file
    ? securityFindings.filter((f) => f.fileId === file.id)
    : [];
  const agent = !isBuilding
    ? preset.agents.find((a) => a.id === selection.agentId) ?? null
    : file?.assignedAgentId
      ? preset.agents.find((a) => a.id === file.assignedAgentId) ?? null
      : null;

  const folder = file ? preset.folders.find((f) => f.id === file.folderId) : null;
  const incoming = file ? preset.edges.filter((e) => e.to === file.id) : [];
  const outgoing = file ? preset.edges.filter((e) => e.from === file.id) : [];
  const isDiffModified = file ? Boolean(diffResult?.matchedFileIds.includes(file.id)) : false;

  const resolveFileName = (id: string) => preset.files.find((f) => f.id === id)?.name ?? id;

  return (
    <aside
      aria-label="Object inspector"
      className="fixed top-[106px] lg:top-16 right-3 sm:right-4 z-40 w-[min(340px,calc(100vw-24px))] max-h-[calc(100vh-270px)] lg:max-h-[calc(100vh-195px)] overflow-y-auto cc-scroll rounded-xl border border-slate-900/15 dark:border-slate-100/15 bg-[#FAF8F3]/97 dark:bg-[#0D1119]/97 shadow-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3 mb-3 pb-3 border-b border-slate-900/10 dark:border-slate-100/10">
        <div className="min-w-0">
          <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
            {isBuilding ? `${folder?.label ?? 'src/'} · ${file?.role ?? 'module'}` : 'Agent Citizen'}
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
            {isBuilding ? file?.name ?? 'Unknown' : agent?.name ?? 'Agent'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="rounded-lg p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {isBuilding && file && (
        <div className="space-y-4">
          <div className="font-mono-tabular text-[11px] text-slate-600 dark:text-slate-300 break-all bg-slate-900/4 dark:bg-white/4 rounded-lg px-2.5 py-2">
            {file.path}
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">Lines of Code</span>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {file.loc}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">Complexity</span>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {file.complexity} / 10
              </span>
            </div>
          </div>

          {/* Governance posture */}
          <div className="space-y-1.5 text-xs border-t border-slate-900/10 dark:border-slate-100/10 pt-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Lock className="w-3.5 h-3.5" /> Lease Lock
              </span>
              <span
                className={`font-mono-tabular font-medium ${
                  governance.leaseLock && !governance.cascadeActive
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {governance.leaseLock && !governance.cascadeActive ? 'Protected' : 'Conflict Risk'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <ShieldCheck className="w-3.5 h-3.5" /> Idempotency
              </span>
              <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
                {file.idempotentSensitive
                  ? governance.idempotencyShield
                    ? 'Guarded'
                    : 'Exposed'
                  : 'Standard'}
              </span>
            </div>

            {isDiffModified && (
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">PR Diff Status</span>
                <span className="font-mono-tabular font-medium text-amber-700 dark:text-amber-400">
                  Modified
                </span>
              </div>
            )}

            {fileFindings.length > 0 && (
              <div className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  AgentShield Flags ({fileFindings.length})
                </p>
                {fileFindings.map((ff) => (
                  <div key={ff.id} className="text-[11px] leading-snug text-slate-700 dark:text-slate-200">
                    <span className="font-mono-tabular uppercase text-[9.5px] font-bold text-rose-700 dark:text-rose-300 mr-1.5">
                      {ff.severity}
                    </span>
                    {ff.title}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Imports */}
          <div className="space-y-2 border-t border-slate-900/10 dark:border-slate-100/10 pt-3">
            <div>
              <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                <ArrowDownLeft className="w-3 h-3" /> Incoming Imports ({incoming.length})
              </p>
              {incoming.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-500">No incoming edges</p>
              ) : (
                <ul className="space-y-1">
                  {incoming.map((edge) => (
                    <li
                      key={edge.id}
                      className="font-mono-tabular text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between"
                    >
                      <span>{resolveFileName(edge.from)}</span>
                      <span className="text-[10px] text-slate-500">{edge.kind}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                <ArrowUpRight className="w-3 h-3" /> Outgoing Imports ({outgoing.length})
              </p>
              {outgoing.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-500">No outgoing edges</p>
              ) : (
                <ul className="space-y-1">
                  {outgoing.map((edge) => (
                    <li
                      key={edge.id}
                      className="font-mono-tabular text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between"
                    >
                      <span>{resolveFileName(edge.to)}</span>
                      <span className="text-[10px] text-slate-500">{edge.kind}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Agent assignment / details */}
      {agent && (
        <div className="space-y-2 border-t border-slate-900/10 dark:border-slate-100/10 pt-3 mt-3">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isBuilding ? 'Assigned Agent Citizen' : 'Role Profile'}
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {agent.name}
            </span>
            <span
              className="font-mono-tabular text-[11px] font-semibold"
              style={{ color: agent.color }}
            >
              {agent.displayRole}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {agent.currentTask}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {ROLE_META[agent.role].description}
          </p>
        </div>
      )}

      {/* Recent Activity Log */}
      <div className="space-y-1.5 border-t border-slate-900/10 dark:border-slate-100/10 pt-3 mt-4">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Activity Log
        </p>
        <ul className="space-y-1.5 max-h-36 overflow-y-auto cc-scroll">
          {activityLog.slice(0, 6).map((entry) => (
            <li key={entry.id} className="text-[11px] leading-snug">
              <span className="font-mono-tabular text-slate-500 dark:text-slate-500 mr-1.5">
                {entry.timestamp}
              </span>
              <span
                className={
                  entry.severity === 'critical'
                    ? 'text-rose-700 dark:text-rose-400 font-medium'
                    : entry.severity === 'warn'
                      ? 'text-amber-700 dark:text-amber-400'
                      : entry.severity === 'ok'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-700 dark:text-slate-300'
                }
              >
                {entry.message}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
