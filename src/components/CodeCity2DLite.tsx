import { useMemo } from 'react';
import type {
  AgentRole,
  DiffAnalysisResult,
  GovernanceToggles,
  RepoPreset,
  SelectionTarget,
  ThemeMode,
} from '../types/city';
import { buildCityLayout } from '../utils/cityLayout';

export type CodeCity2DLiteProps = {
  preset: RepoPreset;
  theme: ThemeMode;
  highlightRole: AgentRole | 'ALL';
  governance: GovernanceToggles;
  diffResult: DiffAnalysisResult | null;
  flaggedFileIds: string[];
  selection: SelectionTarget;
  onSelect: (target: SelectionTarget) => void;
};

/**
 * Lightweight 2D SVG architectural graph fallback for low-end mobile phones
 * or devices where WebGL is disabled. Supports click-to-inspect, diff blast
 * radius highlighting, cascade alerts, and role filtering.
 */
export function CodeCity2DLite({
  preset,
  theme,
  highlightRole,
  governance,
  diffResult,
  flaggedFileIds,
  selection,
  onSelect,
}: CodeCity2DLiteProps) {
  const layout = useMemo(() => buildCityLayout(preset), [preset]);
  const scale = 17.5;
  const cx = 460;
  const cy = 340;

  const matchedSet = useMemo(() => new Set(diffResult?.matchedFileIds ?? []), [diffResult]);
  const flaggedSet = useMemo(() => new Set(flaggedFileIds), [flaggedFileIds]);
  const impactedEdgeSet = useMemo(() => new Set(diffResult?.impactedEdgeIds ?? []), [diffResult]);

  const bgClass = theme === 'dark' ? 'bg-[#090B10]' : 'bg-[#F4F1EA]';
  const gridStroke = theme === 'dark' ? 'rgba(148,163,184,0.08)' : 'rgba(24,24,27,0.08)';
  const textColor = theme === 'dark' ? '#E2E8F0' : '#18181B';
  const mutedText = theme === 'dark' ? '#94A3B8' : '#52525B';

  return (
    <div
      className={`fixed inset-0 z-0 flex items-center justify-center overflow-auto ${bgClass}`}
      data-testid="codecity-2d-lite"
    >
      <svg
        viewBox="0 0 920 680"
        className="w-full h-full max-w-[1160px] max-h-[820px] select-none"
        role="img"
        aria-label={`2D Lite architectural map for ${preset.name}`}
      >
        <defs>
          <pattern id="liteGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke={gridStroke} strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="920" height="680" fill="url(#liteGrid)" />

        {/* Hexagonal district pads */}
        {layout.districts.map((d) => {
          const dx = cx + d.x * scale;
          const dy = cy + d.z * scale;
          const r = d.radius * scale * 0.96;
          const pts = Array.from({ length: 6 }, (_, i) => {
            const ang = (Math.PI / 3) * i - Math.PI / 6;
            return `${dx + Math.cos(ang) * r},${dy + Math.sin(ang) * r}`;
          }).join(' ');
          return (
            <g key={d.folder.id}>
              <polygon
                points={pts}
                fill={theme === 'dark' ? d.folder.colorDark : d.folder.colorLight}
                stroke={d.folder.accent}
                strokeOpacity="0.6"
                strokeWidth="1.5"
              />
              <text
                x={dx}
                y={dy + r - 18}
                textAnchor="middle"
                fill={d.folder.accent}
                className="font-mono text-[11px] font-semibold"
              >
                {d.folder.label}
              </text>
            </g>
          );
        })}

        {/* Dependency bridges */}
        {layout.edges.map((e) => {
          const s = layout.buildingById[e.edge.from];
          const t = layout.buildingById[e.edge.to];
          if (!s || !t) return null;
          const x1 = cx + s.x * scale;
          const y1 = cy + s.z * scale;
          const x2 = cx + t.x * scale;
          const y2 = cy + t.z * scale;
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2 - 24;
          const isImpacted = impactedEdgeSet.has(e.edge.id);

          const stroke = governance.cascadeActive
            ? '#EF4444'
            : isImpacted
              ? '#F59E0B'
              : e.edge.kind === 'event'
                ? '#F59E0B'
                : e.edge.kind === 'schema'
                  ? '#8B5CF6'
                  : '#06B6D4';

          return (
            <path
              key={e.edge.id}
              d={`M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`}
              fill="none"
              stroke={stroke}
              strokeWidth={governance.cascadeActive || isImpacted ? 2.4 : 1.4}
              strokeOpacity={governance.cascadeActive || isImpacted ? 0.92 : 0.45}
            />
          );
        })}

        {/* Building nodes */}
        {layout.buildings.map((b) => {
          const bx = cx + b.x * scale;
          const by = cy + b.z * scale;
          const folder = preset.folders.find((f) => f.id === b.file.folderId);
          const accent = folder?.accent ?? '#38BDF8';
          const isSelected = selection?.kind === 'building' && selection.fileId === b.file.id;
          const isDiff = matchedSet.has(b.file.id);
          const isPr = isDiff || b.file.defaultPrModified;
          const nodeRadius = 11 + b.file.complexity * 0.9;

          return (
            <g
              key={b.file.id}
              className="cursor-pointer"
              onClick={() => onSelect({ kind: 'building', fileId: b.file.id })}
            >
              {flaggedSet.has(b.file.id) && (
                <circle
                  cx={bx}
                  cy={by}
                  r={nodeRadius + 10}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="2.2"
                  strokeDasharray="5 3"
                />
              )}
              {isPr && (
                <circle
                  cx={bx}
                  cy={by}
                  r={nodeRadius + 6}
                  fill="none"
                  stroke={governance.cascadeActive || !governance.leaseLock ? '#F43F5E' : '#10B981'}
                  strokeWidth="2"
                  strokeDasharray={governance.leaseLock ? undefined : '4 3'}
                />
              )}
              <rect
                x={bx - nodeRadius}
                y={by - nodeRadius * 0.72}
                width={nodeRadius * 2}
                height={nodeRadius * 1.44}
                rx="4"
                fill={theme === 'dark' ? '#131A26' : '#FFFDF8'}
                stroke={isSelected || isDiff ? '#F59E0B' : accent}
                strokeWidth={isSelected || isDiff ? 2.6 : 1.5}
              />
              <text
                x={bx}
                y={by + nodeRadius * 0.72 + 12}
                textAnchor="middle"
                fill={textColor}
                className="font-mono text-[10px] font-medium"
              >
                {b.file.name}
              </text>
              <text
                x={bx}
                y={by + 3}
                textAnchor="middle"
                fill={mutedText}
                className="font-mono text-[9px]"
              >
                {b.file.loc}
              </text>
            </g>
          );
        })}

        {/* Agent badges positioned at their starting buildings */}
        {preset.agents.map((agent, idx) => {
          const b = layout.buildingById[agent.startFileId];
          if (!b) return null;
          const isMatch = highlightRole === 'ALL' || agent.role === highlightRole;
          const ax = cx + b.x * scale;
          const ay = cy + b.z * scale - 28 - (idx % 2) * 8;
          return (
            <g
              key={agent.id}
              opacity={isMatch ? 1 : 0.25}
              className="cursor-pointer"
              onClick={() => onSelect({ kind: 'agent', agentId: agent.id })}
            >
              <rect
                x={ax - 44}
                y={ay - 10}
                width="88"
                height="20"
                rx="10"
                fill={theme === 'dark' ? '#090B10' : '#FFFDF8'}
                stroke={agent.color}
                strokeWidth="1.5"
              />
              <text
                x={ax}
                y={ay + 3.5}
                textAnchor="middle"
                fill={agent.color}
                className="font-mono text-[9px] font-bold"
              >
                {agent.displayRole}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
