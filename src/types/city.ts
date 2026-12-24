import { z } from 'zod';

export type ThemeMode = 'dark' | 'light';
export type AppMode = 'story' | 'control';
export type RenderMode = '3d' | '2d';
export type DrawerType = 'none' | 'diffmap' | 'rulelint' | 'security';

export type AgentRole =
  | 'ORCHESTRATOR'
  | 'PLANNER'
  | 'CODER'
  | 'GRILL'
  | 'SECURITY'
  | 'RESEARCHER';

export type RepoPresetId = 'saas-payments' | 'multi-agent-cli' | 'd2c-checkout' | 'custom-repo';

export type GovernanceToggles = {
  leaseLock: boolean;
  idempotencyShield: boolean;
  explodePr: boolean;
  cascadeActive: boolean;
};

export type StoryChapter = {
  index: number;
  title: string;
  subtitle: string;
  description: string;
  callout: string;
  cameraOffset: [number, number, number];
  lookAt: [number, number, number];
  forceCascade?: boolean;
  highlightRole?: AgentRole | 'ALL';
};

export type FolderNode = {
  id: string;
  name: string;
  label: string;
  colorDark: string;
  colorLight: string;
  accent: string;
};

export type FileNode = {
  id: string;
  path: string;
  name: string;
  folderId: string;
  loc: number;
  complexity: number; // 1..10
  role: 'api' | 'service' | 'core' | 'store' | 'ui' | 'util';
  idempotentSensitive?: boolean;
  defaultPrModified?: boolean;
  assignedAgentId?: string;
};

export type ImportEdge = {
  id: string;
  from: string; // file id
  to: string; // file id
  kind: 'runtime' | 'event' | 'schema';
};

export type AgentActivityEntry = {
  id: string;
  timestamp: string;
  message: string;
  severity: 'info' | 'warn' | 'critical' | 'ok';
};

export type AgentSpec = {
  id: string;
  name: string;
  role: AgentRole;
  displayRole: string;
  color: string;
  accent: string;
  startFileId: string;
  routeEdgeIds: string[];
  speed: number;
  status: string;
  currentTask: string;
};

export type RepoPreset = {
  id: RepoPresetId;
  name: string;
  shortLabel: string;
  summary: string;
  folders: FolderNode[];
  files: FileNode[];
  edges: ImportEdge[];
  agents: AgentSpec[];
  sampleDiff: string;
  sampleRules: string;
  /** Ephemeral in-memory source snippets (zero server retention) for client-side security auditing. */
  sourceSnippets?: Record<string, string>;
};

export type DistrictLayout = {
  folder: FolderNode;
  x: number;
  z: number;
  radius: number;
  height: number;
};

export type BuildingLayout = {
  file: FileNode;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  tiers: number;
  districtX: number;
  districtZ: number;
  incomingCount: number;
  outgoingCount: number;
};

export type EdgeLayout = {
  edge: ImportEdge;
  points: [number, number, number][];
};

export type CityLayout = {
  districts: DistrictLayout[];
  buildings: BuildingLayout[];
  edges: EdgeLayout[];
  boundsRadius: number;
  buildingById: Record<string, BuildingLayout>;
  districtById: Record<string, DistrictLayout>;
};

export const DiffInputSchema = z.object({
  rawDiff: z.string().trim().min(1, 'Paste a git diff snippet to analyze.').max(60000, 'Diff input exceeds 60,000 characters.'),
});

export type DiffAnalysisResult = {
  matchedFileIds: string[];
  impactedFileIds: string[];
  impactedEdgeIds: string[];
  unmatchedPaths: string[];
  addedLines: number;
  removedLines: number;
};

export const RuleLintInputSchema = z.object({
  rawRules: z.string().trim().min(1, 'Paste or enter AGENTS.md rules to lint.').max(30000, 'Rule document exceeds 30,000 characters.'),
});

export type RuleIssueSeverity = 'error' | 'warning' | 'info';

export type RuleIssue = {
  id: string;
  severity: RuleIssueSeverity;
  code: string;
  title: string;
  detail: string;
  line?: number;
};

export type RuleLintResult = {
  score: number;
  grade: 'Strong' | 'Moderate' | 'At Risk' | 'Critical';
  ruleCount: number;
  wordCount: number;
  issues: RuleIssue[];
};

export type SecuritySeverity = 'critical' | 'high' | 'medium' | 'low';

export type SecurityCategory =
  | 'hardcoded-secret'
  | 'unsafe-exec'
  | 'auth-rls-gap'
  | 'prompt-injection';

export type SecurityFinding = {
  id: string;
  severity: SecuritySeverity;
  category: SecurityCategory;
  fileId: string | null;
  filePath: string;
  title: string;
  evidence: string;
  fix: string;
};

export type SecurityGrade = 'A' | 'B' | 'C' | 'D' | 'F';

export type SecurityAuditResult = {
  score: number;
  grade: SecurityGrade;
  scannedFiles: number;
  flaggedFileIds: string[];
  findings: SecurityFinding[];
};

export type GoldenEvalCaseResult = {
  id: string;
  label: string;
  expectedFlagged: boolean;
  actualFlagged: boolean;
  passed: boolean;
  detectedCategories: SecurityCategory[];
};

export type GoldenEvalSummary = {
  total: number;
  passed: number;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  precision: number;
  passRate: number;
  cases: GoldenEvalCaseResult[];
};

export type SelectionTarget =
  | { kind: 'building'; fileId: string }
  | { kind: 'agent'; agentId: string }
  | null;

export const ROLE_META: Record<
  AgentRole,
  { initial: string; label: string; badge: string; color: string; description: string }
> = {
  ORCHESTRATOR: {
    initial: 'O',
    label: 'Orchestrator',
    badge: 'ORCHESTRATOR',
    color: '#F59E0B',
    description: 'Routing, lease locks, step budgets, and HITL approval gates.',
  },
  PLANNER: {
    initial: 'P',
    label: 'Planner',
    badge: 'PLANNER',
    color: '#8B5CF6',
    description: 'Spec breakdown, dependency planning, and blast-radius mapping.',
  },
  CODER: {
    initial: 'C',
    label: 'Coder',
    badge: 'CODER',
    color: '#06B6D4',
    description: 'Scoped implementation edits and targeted unit tests.',
  },
  GRILL: {
    initial: 'G',
    label: 'Grill / QnA',
    badge: 'GRILL / QnA',
    color: '#10B981',
    description: 'Adversarial verifier & edge-case challenger (never self-grading).',
  },
  SECURITY: {
    initial: 'S',
    label: 'Security',
    badge: 'SECURITY',
    color: '#EF4444',
    description: 'AppSec / CISO / AgentShield auditor scanning secrets, injection & auth gaps.',
  },
  RESEARCHER: {
    initial: 'R',
    label: 'Researcher',
    badge: 'RESEARCHER',
    color: '#EC4899',
    description: 'Read-only context & codebase retriever.',
  },
};

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    index: 0,
    title: 'Your Codebase, Alive',
    subtitle: 'Chapter 1 · Spatial Dependency Graph',
    description:
      'Folders crystallize into stepped districts, source files scale by LOC and complexity, and runtime imports span the skyline as luminous data bridges.',
    callout: 'Load any public GitHub repo or private local folder — zero backend upload.',
    cameraOffset: [29, 23, 31],
    lookAt: [0, 2.2, 0],
    forceCascade: false,
    highlightRole: 'ALL',
  },
  {
    index: 1,
    title: 'Six Citizens, Six SDLC Roles',
    subtitle: 'Chapter 2 · Agentic SDLC Flight Control',
    description:
      'Orchestrator, Planner, Coder, Grill / QnA, Security, and Researcher patrol dependency bridges with zoom-based LOD markers and distinct silhouettes.',
    callout: 'SECURITY scans for secrets, injection & auth gaps; GRILL adversarially verifies edits.',
    cameraOffset: [11, 6.5, 16],
    lookAt: [1.5, 2.4, 0.5],
    forceCascade: false,
    highlightRole: 'ALL',
  },
  {
    index: 2,
    title: 'Stop Silent Agent Cascades',
    subtitle: 'Chapter 3 · Lease Locks, Idempotency & AgentShield',
    description:
      'Unchecked agents collide on shared files, replay side effects, and bury contradictions in bloated AGENTS.md files. Governance guards halt the cascade early.',
    callout: 'Compare unchecked conflicts against lease locks + idempotency + RuleLint + Security.',
    cameraOffset: [-21, 14.5, 22],
    lookAt: [0, 2.5, 0],
    forceCascade: true,
    highlightRole: 'SECURITY',
  },
  {
    index: 3,
    title: 'Zero-Code-Retention Open Source',
    subtitle: 'Chapter 4 · Client-Side Privacy & FDE Audit Briefs',
    description:
      'Parse repositories strictly inside your browser, CI runner, or local CLI. Export redacted FDE Security Audit Briefs (.md) and install CodeCity 3D offline as a PWA.',
    callout: 'Launch the live Control Room, load your own repo, or copy the OSS setup kit.',
    cameraOffset: [24, 18, 24],
    lookAt: [0, 2.0, 0],
    forceCascade: false,
    highlightRole: 'ALL',
  },
];
