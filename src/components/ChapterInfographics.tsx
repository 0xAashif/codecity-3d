type ChapterInfographicProps = {
  chapterIndex: number;
};

/**
 * Custom editorial inline SVG infographics synced to each of the 4 story chapters.
 * Automatically adapts to Obsidian Dark and Architectural Clay Light themes via Tailwind classes.
 */
export function ChapterInfographic({ chapterIndex }: ChapterInfographicProps) {
  if (chapterIndex === 0) {
    return (
      <div className="mb-4 rounded-lg border border-slate-900/10 dark:border-slate-100/10 bg-slate-900/[0.03] dark:bg-white/[0.03] p-3">
        <svg
          viewBox="0 0 380 124"
          className="w-full h-auto"
          role="img"
          aria-label="Blueprint diagram mapping Folder to District, File LOC to Tower Height, and Import to Bridge"
        >
          {/* Isometric District Pad */}
          <polygon
            points="92,102 36,80 36,68 92,46 148,68 148,80"
            className="fill-slate-300/60 dark:fill-slate-800/90 stroke-slate-500/60 dark:stroke-cyan-500/60"
            strokeWidth="1.2"
          />
          <polygon
            points="92,90 36,68 92,46 148,68"
            className="fill-slate-200/80 dark:fill-slate-900 stroke-slate-500/40 dark:stroke-cyan-400/50"
            strokeWidth="1"
          />

          {/* Isometric Tower (LOC height) */}
          <polygon points="78,76 78,26 94,18 94,68" className="fill-cyan-600/85 dark:fill-cyan-500/75" />
          <polygon points="94,18 110,26 110,76 94,68" className="fill-cyan-700/90 dark:fill-cyan-700/80" />
          <polygon points="94,18 110,26 94,34 78,26" className="fill-cyan-400/90 dark:fill-cyan-300/90" />

          {/* Secondary small tower */}
          <polygon points="154,84 154,54 166,48 166,78" className="fill-violet-600/80 dark:fill-violet-500/70" />
          <polygon points="166,48 178,54 178,84 166,78" className="fill-violet-700/85 dark:fill-violet-700/80" />
          <polygon points="166,48 178,54 166,60 154,54" className="fill-violet-400/90 dark:fill-violet-300/90" />

          {/* Curved dependency bridge */}
          <path
            d="M 106 44 Q 134 18 160 56"
            fill="none"
            className="stroke-amber-600 dark:stroke-amber-400"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <circle cx="134" cy="34" r="3.5" className="fill-amber-500" />

          {/* Leader lines & labels */}
          <line x1="114" y1="24" x2="210" y2="24" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1" />
          <text x="216" y="21" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-semibold">
            File LOC &amp; Complexity
          </text>
          <text x="216" y="33" className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]">
            → Tower Height &amp; Tiers
          </text>

          <line x1="138" y1="36" x2="210" y2="60" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1" />
          <text x="216" y="57" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-semibold">
            Import / Dependency
          </text>
          <text x="216" y="69" className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]">
            → Glowing 3D Bridge
          </text>

          <line x1="148" y1="78" x2="210" y2="96" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1" />
          <text x="216" y="93" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-semibold">
            Source Folder
          </text>
          <text x="216" y="105" className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]">
            → Hexagonal District Pad
          </text>
        </svg>
      </div>
    );
  }

  if (chapterIndex === 1) {
    const roles = [
      { label: 'ORCHESTRATOR', note: 'Routing, locks & HITL', color: '#F59E0B', w: 54, y: 8 },
      { label: 'PLANNER', note: 'Specs & dependencies', color: '#8B5CF6', w: 46, y: 31 },
      { label: 'CODER', note: 'Scoped edits & tests', color: '#06B6D4', w: 58, y: 54 },
      { label: 'GRILL / QnA', note: 'Adversarial verifier', color: '#10B981', w: 48, y: 77 },
      { label: 'SECURITY', note: 'Secrets, XSS & auth', color: '#EF4444', w: 56, y: 100 },
      { label: 'RESEARCHER', note: 'Read-only context', color: '#EC4899', w: 42, y: 123 },
    ];
    return (
      <div className="mb-4 rounded-lg border border-slate-900/10 dark:border-slate-100/10 bg-slate-900/[0.03] dark:bg-white/[0.03] p-3">
        <svg
          viewBox="0 0 380 148"
          className="w-full h-auto"
          role="img"
          aria-label="Role taxonomy diagram listing the 6 universal Agentic SDLC roles"
        >
          {roles.map((r) => (
            <g key={r.label}>
              <rect
                x="6"
                y={r.y}
                width="126"
                height="18"
                rx="9"
                fill={r.color}
                fillOpacity="0.16"
                stroke={r.color}
                strokeWidth="1.2"
              />
              <circle cx="17" cy={r.y + 9} r="3.5" fill={r.color} />
              <text
                x="26"
                y={r.y + 12.2}
                className="fill-slate-900 dark:fill-slate-100 font-mono text-[9.2px] font-bold"
              >
                {r.label}
              </text>
              <line
                x1="136"
                y1={r.y + 9}
                x2="156"
                y2={r.y + 9}
                stroke={r.color}
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              <text
                x="162"
                y={r.y + 12.2}
                className="fill-slate-700 dark:fill-slate-300 text-[9.8px]"
              >
                {r.note}
              </text>
              <rect
                x="306"
                y={r.y + 4}
                width="66"
                height="10"
                rx="5"
                className="fill-slate-300/60 dark:fill-slate-800"
              />
              <rect
                x="306"
                y={r.y + 4}
                width={r.w}
                height="10"
                rx="5"
                fill={r.color}
                fillOpacity="0.82"
              />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (chapterIndex === 2) {
    return (
      <div className="mb-4 rounded-lg border border-slate-900/10 dark:border-slate-100/10 bg-slate-900/[0.03] dark:bg-white/[0.03] p-3">
        <svg
          viewBox="0 0 380 116"
          className="w-full h-auto"
          role="img"
          aria-label="Comparison between Unchecked Multi-Agent Conflict and Lease Lock with Idempotency and RuleLint"
        >
          {/* Left Panel: Unchecked */}
          <rect
            x="4"
            y="8"
            width="174"
            height="100"
            rx="8"
            className="fill-rose-500/10 stroke-rose-500/50"
            strokeWidth="1.2"
          />
          <text x="16" y="26" className="fill-rose-700 dark:fill-rose-400 text-[10px] font-bold">
            Unchecked Agents
          </text>
          <rect x="64" y="42" width="54" height="34" rx="4" className="fill-slate-200 dark:fill-slate-900 stroke-rose-500" strokeWidth="1.2" />
          <text x="91" y="62" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 font-mono text-[8px]">
            journal.ts
          </text>
          <circle cx="34" cy="59" r="10" className="fill-cyan-500/30 stroke-cyan-500" strokeWidth="1.2" />
          <text x="34" y="62" textAnchor="middle" className="fill-slate-900 dark:fill-white font-mono text-[7px] font-bold">C1</text>
          <circle cx="148" cy="59" r="10" className="fill-cyan-500/30 stroke-cyan-500" strokeWidth="1.2" />
          <text x="148" y="62" textAnchor="middle" className="fill-slate-900 dark:fill-white font-mono text-[7px] font-bold">C2</text>
          <line x1="45" y1="59" x2="62" y2="59" className="stroke-rose-500" strokeWidth="1.8" />
          <line x1="120" y1="59" x2="137" y2="59" className="stroke-rose-500" strokeWidth="1.8" />
          <text x="91" y="95" textAnchor="middle" className="fill-rose-700 dark:fill-rose-300 font-mono text-[8.5px]">
            Race Write · Cascade Risk
          </text>

          {/* Center arrow */}
          <text x="190" y="62" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[12px] font-bold">
            vs
          </text>

          {/* Right Panel: Governed */}
          <rect
            x="202"
            y="8"
            width="174"
            height="100"
            rx="8"
            className="fill-emerald-500/10 stroke-emerald-500/50"
            strokeWidth="1.2"
          />
          <text x="214" y="26" className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-bold">
            Governed Flight Control
          </text>
          <rect x="262" y="42" width="54" height="34" rx="4" className="fill-slate-200 dark:fill-slate-900 stroke-emerald-500" strokeWidth="1.4" />
          <text x="289" y="62" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 font-mono text-[8px]">
            journal.ts
          </text>
          <rect x="214" y="46" width="38" height="12" rx="6" className="fill-emerald-500/20 stroke-emerald-500" strokeWidth="1" />
          <text x="233" y="54.5" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 font-mono text-[6.8px] font-bold">LOCK</text>
          <rect x="214" y="62" width="38" height="12" rx="6" className="fill-cyan-500/20 stroke-cyan-500" strokeWidth="1" />
          <text x="233" y="70.5" textAnchor="middle" className="fill-cyan-800 dark:fill-cyan-300 font-mono text-[6.8px] font-bold">IDEMP</text>
          <rect x="326" y="51" width="40" height="16" rx="6" className="fill-amber-500/20 stroke-amber-500" strokeWidth="1" />
          <text x="346" y="61.5" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 font-mono text-[6.8px] font-bold">LINT</text>
          <text x="289" y="95" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 font-mono text-[8.5px]">
            Safe Queue · Clean PR Diff
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="mb-4 rounded-lg border border-slate-900/10 dark:border-slate-100/10 bg-slate-900/[0.03] dark:bg-white/[0.03] p-3">
      <svg
        viewBox="0 0 380 96"
        className="w-full h-auto"
        role="img"
        aria-label="Zero-Code-Retention Open Source pipeline diagram from Local Browser or CLI or GitHub Action to Topology JSON to CodeCity 3D"
      >
        {/* Box 1 */}
        <rect x="6" y="16" width="106" height="50" rx="8" className="fill-white/80 dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.2" />
        <text x="59" y="37" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[9.5px] font-semibold">
          Local Browser / CLI
        </text>
        <text x="59" y="51" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[8px]">
          GitHub Action
        </text>

        <line x1="112" y1="41" x2="132" y2="41" className="stroke-amber-500" strokeWidth="1.8" />
        <polygon points="130,37 137,41 130,45" className="fill-amber-500" />

        {/* Box 2 */}
        <rect x="138" y="16" width="106" height="50" rx="8" className="fill-white/80 dark:fill-slate-900 stroke-cyan-500/70" strokeWidth="1.2" />
        <text x="191" y="37" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[9.5px] font-semibold">
          Graph Topology
        </text>
        <text x="191" y="51" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-400 font-mono text-[8px]">
          Edges + LOC JSON
        </text>

        <line x1="244" y1="41" x2="264" y2="41" className="stroke-amber-500" strokeWidth="1.8" />
        <polygon points="262,37 269,41 262,45" className="fill-amber-500" />

        {/* Box 3 */}
        <rect x="270" y="16" width="104" height="50" rx="8" className="fill-amber-500/12 stroke-amber-500" strokeWidth="1.4" />
        <text x="322" y="37" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[9.5px] font-bold">
          CodeCity 3D
        </text>
        <text x="322" y="51" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400 font-mono text-[8px]">
          WebGL + 2D Lite
        </text>

        <text x="190" y="84" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 font-mono text-[8.5px] font-semibold">
          Zero Source Code Stored · Client-Side Only
        </text>
      </svg>
    </div>
  );
}
