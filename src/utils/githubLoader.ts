import { z } from 'zod';
import type {
  AgentRole,
  AgentSpec,
  FileNode,
  FolderNode,
  ImportEdge,
  RepoPreset,
} from '../types/city';

export type ScannedFileEntry = {
  path: string;
  size: number;
  content?: string;
};

export type LoadProgress = {
  stage: 'validating' | 'tree' | 'edges' | 'building';
  percent: number;
  detail: string;
};

export type GitHubRepoInfo = {
  owner: string;
  repo: string;
  slug: string;
};

export type GitHubLoadErrorKind = 'invalid' | 'rate_limit' | 'not_found' | 'network' | 'empty';

export type GitHubLoadResult =
  | { ok: true; preset: RepoPreset; repoSlug: string; fetchedEdgeFiles: number; edgeFallback: boolean }
  | { ok: false; kind: GitHubLoadErrorKind; message: string };

export const STARTER_OSS_REPOS: Array<{ slug: string; label: string; note: string }> = [
  { slug: 'pmndrs/zustand', label: 'pmndrs/zustand', note: 'Minimal React state store' },
  { slug: 'vitejs/vite', label: 'vitejs/vite', note: 'Next-gen frontend tooling' },
  { slug: 'TanStack/query', label: 'TanStack/query', note: 'Async state & caching' },
];

const PAT_SESSION_KEY = 'codecity_gh_pat';

const CODE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.py', '.go', '.rs']);
const IGNORED_SEGMENTS = [
  'node_modules/',
  'dist/',
  'build/',
  '.git/',
  '.github/',
  'coverage/',
  '__pycache__/',
  'vendor/',
  'target/',
  'fixtures/',
  'examples/',
  'docs/',
  'website/',
  'playground/',
];

const DISTRICT_PALETTE: Array<{ colorDark: string; colorLight: string; accent: string }> = [
  { colorDark: '#172235', colorLight: '#DFE5EE', accent: '#06B6D4' },
  { colorDark: '#231D2E', colorLight: '#E7E1EC', accent: '#8B5CF6' },
  { colorDark: '#182625', colorLight: '#DCE7E4', accent: '#10B981' },
  { colorDark: '#272017', colorLight: '#ECE4D8', accent: '#F59E0B' },
  { colorDark: '#281A20', colorLight: '#ECDEE3', accent: '#F43F5E' },
  { colorDark: '#1C242B', colorLight: '#E1E6EA', accent: '#38BDF8' },
];

const RepoInputSchema = z.string().trim().min(3, 'Enter owner/repo or a full GitHub URL.');

export function getStoredGitHubPat(): string {
  try {
    return window.sessionStorage.getItem(PAT_SESSION_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredGitHubPat(token: string): void {
  try {
    const cleaned = token.trim();
    if (!cleaned) {
      window.sessionStorage.removeItem(PAT_SESSION_KEY);
    } else {
      window.sessionStorage.setItem(PAT_SESSION_KEY, cleaned);
    }
  } catch {
    // Ignore storage quota / privacy mode issues
  }
}

/**
 * Parses either "owner/repo" or "https://github.com/owner/repo(/...)" into clean segments.
 */
export function parseRepoInput(raw: string): GitHubRepoInfo | null {
  const checked = RepoInputSchema.safeParse(raw);
  if (!checked.success) return null;

  let cleaned = checked.data
    .replace(/^git@github\.com:/i, '')
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');

  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length < 2) return null;

  const owner = parts[0];
  const repo = parts[1];
  const validSegment = /^[a-zA-Z0-9._-]+$/;
  if (!validSegment.test(owner) || !validSegment.test(repo)) return null;

  return { owner, repo, slug: `${owner}/${repo}` };
}

function isSupportedCodeFile(path: string): boolean {
  const lower = path.toLowerCase();
  if (IGNORED_SEGMENTS.some((seg) => lower.includes(seg))) return false;
  if (
    lower.endsWith('.d.ts') ||
    lower.endsWith('.test.ts') ||
    lower.endsWith('.test.tsx') ||
    lower.endsWith('.spec.ts') ||
    lower.endsWith('.spec.tsx') ||
    lower.endsWith('.min.js')
  ) {
    return false;
  }
  const dotIdx = lower.lastIndexOf('.');
  if (dotIdx === -1) return false;
  return CODE_EXTENSIONS.has(lower.slice(dotIdx));
}

function getDistrictName(path: string): string {
  const parts = path.split('/').filter(Boolean);
  if (parts.length <= 1) return 'root';
  // Prefer second segment under src/ or packages/ when present so districts are meaningful
  if ((parts[0] === 'src' || parts[0] === 'packages' || parts[0] === 'lib') && parts.length >= 3) {
    return `${parts[0]}/${parts[1]}`;
  }
  return parts[0];
}

function estimateLocFromBytes(bytes: number): number {
  const safeBytes = Math.max(120, bytes);
  return Math.max(18, Math.min(1800, Math.round(safeBytes / 32)));
}

function inferFileRole(path: string): FileNode['role'] {
  const lower = path.toLowerCase();
  if (/(api|route|endpoint|handler|controller|webhook|server)/.test(lower)) return 'api';
  if (/(store|state|db|schema|model|cache|memory|ledger|prisma)/.test(lower)) return 'store';
  if (/(component|view|page|ui|modal|drawer|button|panel)/.test(lower)) return 'ui';
  if (/(util|helper|format|math|parse|lint|config|const|type)/.test(lower)) return 'util';
  if (/(index|main|core|engine|app|client|runtime|middleware)/.test(lower)) return 'core';
  return 'service';
}

function inferComplexity(loc: number, path: string): number {
  let score = 3;
  if (loc > 120) score += 1;
  if (loc > 260) score += 2;
  if (loc > 480) score += 2;
  if (/(index|main|core|engine|store|runtime|server|middleware|client)/i.test(path)) score += 1;
  return Math.max(2, Math.min(10, score));
}

/**
 * Extracts raw import specifiers from TS/JS/PY/GO/RS source text (treated strictly as untrusted data).
 */
export function extractImportsFromSource(source: string): string[] {
  const specs = new Set<string>();
  const slice = source.slice(0, 20000);

  // JS/TS: import ... from '...' / export ... from '...' / require('...')
  const jsRegex = /(?:from\s+['"](\.{1,2}\/[^'"]+)['"]|import\s*\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)|require\s*\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\))/g;
  let m: RegExpExecArray | null;
  while ((m = jsRegex.exec(slice)) !== null) {
    const val = m[1] ?? m[2] ?? m[3];
    if (val) specs.add(val);
  }

  // Python: from .foo import bar / import foo
  const pyRegex = /^\s*from\s+\.*([a-zA-Z0-9_.]+)\s+import/gm;
  while ((m = pyRegex.exec(slice)) !== null) {
    if (m[1]) specs.add(m[1].replace(/\./g, '/'));
  }

  // Rust: mod foo; / use crate::foo
  const rsRegex = /(?:^\s*mod\s+([a-zA-Z0-9_]+);|use\s+crate::([a-zA-Z0-9_]+))/gm;
  while ((m = rsRegex.exec(slice)) !== null) {
    const val = m[1] ?? m[2];
    if (val) specs.add(val);
  }

  return Array.from(specs);
}

function resolveImportToFileId(
  fromPath: string,
  specifier: string,
  filesById: FileNode[],
): string | null {
  const fromDirParts = fromPath.split('/').slice(0, -1);
  const specParts = specifier.split('/').filter(Boolean);

  const combined = specifier.startsWith('.')
    ? [...fromDirParts]
    : [];

  for (const part of specParts) {
    if (part === '.') continue;
    if (part === '..') {
      combined.pop();
    } else {
      combined.push(part);
    }
  }

  const candidateBase = combined.join('/').toLowerCase();
  const baseName = (specParts[specParts.length - 1] ?? specifier).toLowerCase().replace(/\.[a-z]+$/, '');

  for (const file of filesById) {
    const fLower = file.path.toLowerCase();
    const fNoExt = fLower.replace(/\.[a-z]+$/, '');
    if (
      fNoExt === candidateBase ||
      fNoExt === `${candidateBase}/index` ||
      (baseName.length >= 3 && file.name.toLowerCase().replace(/\.[a-z]+$/, '') === baseName)
    ) {
      return file.id;
    }
  }
  return null;
}

function slugifyId(prefix: string, raw: string, idx: number): string {
  const clean = raw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28);
  return `${prefix}-${clean || 'node'}-${idx}`;
}

/**
 * Pure deterministic transformer converting any scanned file list into a CodeCity RepoPreset.
 */
export function buildPresetFromFileEntries(
  name: string,
  sourceLabel: string,
  entries: ScannedFileEntry[],
): RepoPreset {
  const filtered = entries
    .filter((e) => e.path && isSupportedCodeFile(e.path))
    .sort((a, b) => b.size - a.size);

  if (filtered.length === 0) {
    throw new Error('No supported source code files (.ts, .tsx, .js, .jsx, .py, .go, .rs) were found.');
  }

  // Group by district name & keep top 5-6 richest districts
  const grouped = new Map<string, ScannedFileEntry[]>();
  for (const entry of filtered) {
    const dName = getDistrictName(entry.path);
    const list = grouped.get(dName) ?? [];
    list.push(entry);
    grouped.set(dName, list);
  }

  const topDistricts = Array.from(grouped.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 6);

  const folders: FolderNode[] = [];
  const files: FileNode[] = [];
  const contentByFileId = new Map<string, string>();
  const maxPerDistrict = topDistricts.length >= 5 ? 4 : 5;

  topDistricts.forEach(([dName, dFiles], dIdx) => {
    const palette = DISTRICT_PALETTE[dIdx % DISTRICT_PALETTE.length];
    const folderId = slugifyId('dir', dName, dIdx);
    const displayLabel = dName.length > 16 ? `${dName.slice(0, 14)}../` : `${dName}/`;

    folders.push({
      id: folderId,
      name: dName,
      label: displayLabel,
      colorDark: palette.colorDark,
      colorLight: palette.colorLight,
      accent: palette.accent,
    });

    const selected = dFiles.slice(0, maxPerDistrict);
    selected.forEach((entry, fIdx) => {
      const fileName = entry.path.split('/').pop() ?? entry.path;
      const loc = estimateLocFromBytes(entry.size);
      const role = inferFileRole(entry.path);
      const fileId = slugifyId('file', fileName, dIdx * 10 + fIdx);

      files.push({
        id: fileId,
        path: entry.path,
        name: fileName,
        folderId,
        loc,
        complexity: inferComplexity(loc, entry.path),
        role,
        idempotentSensitive: role === 'api' || role === 'store',
        defaultPrModified: fIdx === 0 && dIdx < 3,
      });

      if (entry.content) {
        contentByFileId.set(fileId, entry.content);
      }
    });
  });

  // Build real import edges from parsed source contents
  const edges: ImportEdge[] = [];
  const seenEdgeKeys = new Set<string>();

  const addEdge = (from: string, to: string, kind: ImportEdge['kind']) => {
    if (from === to) return;
    const key = `${from}->${to}`;
    if (seenEdgeKeys.has(key)) return;
    seenEdgeKeys.add(key);
    edges.push({
      id: `ge-${edges.length + 1}`,
      from,
      to,
      kind,
    });
  };

  for (const file of files) {
    const content = contentByFileId.get(file.id);
    if (!content) continue;
    const specs = extractImportsFromSource(content);
    for (const spec of specs) {
      const targetId = resolveImportToFileId(file.path, spec, files);
      if (targetId) {
        const kind: ImportEdge['kind'] =
          file.role === 'store' ? 'schema' : file.role === 'api' ? 'event' : 'runtime';
        addEdge(file.id, targetId, kind);
      }
    }
  }

  // Structural fallback: connect intra-district hubs and cross-district anchors if few real edges exist
  if (edges.length < Math.max(6, folders.length)) {
    const hubs: FileNode[] = [];
    for (const folder of folders) {
      const inFolder = files.filter((f) => f.folderId === folder.id);
      if (inFolder.length === 0) continue;
      const hub = inFolder[0];
      hubs.push(hub);
      for (let i = 1; i < inFolder.length; i++) {
        addEdge(hub.id, inFolder[i].id, i % 2 === 0 ? 'schema' : 'runtime');
      }
    }
    for (let i = 0; i < hubs.length; i++) {
      const nextHub = hubs[(i + 1) % hubs.length];
      if (nextHub) addEdge(hubs[i].id, nextHub.id, 'event');
    }
  }

  // Assign the 6 universal Agentic SDLC citizen roles along real graph routes
  const allEdgeIds = edges.map((e) => e.id);
  const roleTemplates: Array<{
    id: string;
    name: string;
    role: AgentRole;
    displayRole: string;
    color: string;
    accent: string;
    status: string;
    taskPrefix: string;
    speed: number;
  }> = [
    { id: 'a-orch', name: 'Aurelia', role: 'ORCHESTRATOR', displayRole: 'ORCHESTRATOR', color: '#F59E0B', accent: '#FDE68A', status: 'Coordinating leases', taskPrefix: 'Overseeing architecture in', speed: 0.24 },
    { id: 'a-plan', name: 'Sera', role: 'PLANNER', displayRole: 'PLANNER', color: '#8B5CF6', accent: '#DDD6FE', status: 'Planning specs', taskPrefix: 'Mapping dependencies from', speed: 0.27 },
    { id: 'a-coder-1', name: 'Kairo', role: 'CODER', displayRole: 'CODER', color: '#06B6D4', accent: '#A5F3FC', status: 'Scoped file edits', taskPrefix: 'Reviewing implementation in', speed: 0.34 },
    { id: 'a-grill', name: 'Nilo', role: 'GRILL', displayRole: 'GRILL / QnA', color: '#10B981', accent: '#A7F3D0', status: 'Adversarial verify', taskPrefix: 'Challenging edge cases in', speed: 0.29 },
    { id: 'a-sec', name: 'Vanguard', role: 'SECURITY', displayRole: 'SECURITY', color: '#EF4444', accent: '#FCA5A5', status: 'AgentShield audit', taskPrefix: 'Scanning secrets & auth in', speed: 0.31 },
    { id: 'a-research', name: 'Mina', role: 'RESEARCHER', displayRole: 'RESEARCHER', color: '#EC4899', accent: '#FBCFE8', status: 'Context retrieval', taskPrefix: 'Reading contracts in', speed: 0.32 },
  ];

  const agents: AgentSpec[] = roleTemplates.map((tpl, idx) => {
    const startFile = files[idx % files.length];
    startFile.assignedAgentId = tpl.id;
    const routeEdgeIds = allEdgeIds.length > 0
      ? Array.from({ length: Math.min(4, allEdgeIds.length) }, (_, k) => allEdgeIds[(idx * 2 + k) % allEdgeIds.length])
      : [];

    return {
      id: tpl.id,
      name: tpl.name,
      role: tpl.role,
      displayRole: tpl.displayRole,
      color: tpl.color,
      accent: tpl.accent,
      startFileId: startFile.id,
      routeEdgeIds,
      speed: tpl.speed,
      status: tpl.status,
      currentTask: `${tpl.taskPrefix} ${startFile.path}`,
    };
  });

  const sampleFiles = files.slice(0, 2);
  const sampleDiff = sampleFiles
    .map(
      (f) => `diff --git a/${f.path} b/${f.path}
--- a/${f.path}
+++ b/${f.path}
@@ -12,3 +12,6 @@
+  // Guarded change verified for ${name}
+  assertGovernanceInvariant();`,
    )
    .join('\n');

  const sampleRules = `# AGENTS.md — ${name}

- Always acquire a file lease lock before modifying ${folders[0]?.label ?? 'src/'}.
- Never execute state mutations without an idempotency key or atomic guard.
- Run targeted unit tests after every change to core entry files.
- Cap autonomous tool retries at 2 before escalating for human review.
`;

  const sourceSnippets: Record<string, string> = {};
  for (const [fId, content] of contentByFileId.entries()) {
    sourceSnippets[fId] = content;
  }

  return {
    id: 'saas-payments', // Replaced at runtime by caller using customRepo state
    name,
    shortLabel: name.length > 16 ? `${name.slice(0, 14)}..` : name,
    summary: `${sourceLabel} · ${filtered.length} code files scanned (${files.length} towers rendered).`,
    folders,
    files,
    edges,
    agents,
    sampleDiff,
    sampleRules,
    sourceSnippets,
  };
}

/**
 * Fetches a public GitHub repo tree and top 18 source files client-side (zero backend).
 * Gracefully falls back to structural edges if raw file fetches hit limits.
 */
export async function fetchGitHubRepoPreset(
  rawInput: string,
  pat: string | undefined,
  onProgress: (progress: LoadProgress) => void,
  signal?: AbortSignal,
): Promise<GitHubLoadResult> {
  onProgress({ stage: 'validating', percent: 10, detail: 'Validating GitHub repository path...' });
  const info = parseRepoInput(rawInput);
  if (!info) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a valid owner/repo (e.g. pmndrs/zustand) or GitHub repository URL.',
    };
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  const cleanPat = (pat ?? getStoredGitHubPat()).trim();
  if (cleanPat) {
    headers.Authorization = `Bearer ${cleanPat}`;
  }

  onProgress({ stage: 'tree', percent: 28, detail: `Fetching file tree for ${info.slug}...` });

  let treeJson: { tree?: Array<{ path?: string; type?: string; size?: number }>; truncated?: boolean };
  try {
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(info.owner)}/${encodeURIComponent(info.repo)}/git/trees/HEAD?recursive=1`,
      { headers, signal },
    );

    if (res.status === 403 || res.status === 429) {
      return {
        ok: false,
        kind: 'rate_limit',
        message: 'GitHub unauthenticated API rate limit reached (60 req/hr). Add a temporary read-only PAT (stored in sessionStorage only) or upload a local folder.',
      };
    }

    if (res.status === 404) {
      return {
        ok: false,
        kind: 'not_found',
        message: `Repository "${info.slug}" was not found or is private. Check spelling or use Local Folder Upload.`,
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        kind: 'network',
        message: `GitHub API returned HTTP ${res.status}. Try again or switch to a starter preset.`,
      };
    }

    treeJson = (await res.json()) as typeof treeJson;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, kind: 'network', message: 'Scan canceled.' };
    }
    return {
      ok: false,
      kind: 'network',
      message: 'Could not reach api.github.com. Check your network or upload a local folder instead.',
    };
  }

  const rawEntries: ScannedFileEntry[] = (treeJson.tree ?? [])
    .filter((node) => node.type === 'blob' && typeof node.path === 'string' && isSupportedCodeFile(node.path))
    .map((node) => ({
      path: String(node.path),
      size: typeof node.size === 'number' ? node.size : 640,
    }));

  if (rawEntries.length === 0) {
    return {
      ok: false,
      kind: 'empty',
      message: `No supported code files (.ts, .tsx, .js, .jsx, .py, .go, .rs) found in ${info.slug}.`,
    };
  }

  // Fetch top 16 source files from raw.githubusercontent.com to parse real import edges
  const candidates = [...rawEntries].sort((a, b) => b.size - a.size).slice(0, 16);
  onProgress({
    stage: 'edges',
    percent: 58,
    detail: `Scanning imports across ${candidates.length} key source files...`,
  });

  let fetchedEdgeFiles = 0;
  let edgeFallback = false;

  await Promise.all(
    candidates.map(async (entry) => {
      try {
        const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(info.owner)}/${encodeURIComponent(info.repo)}/HEAD/${entry.path
          .split('/')
          .map(encodeURIComponent)
          .join('/')}`;
        const rawRes = await fetch(rawUrl, { signal });
        if (rawRes.ok) {
          const text = await rawRes.text();
          entry.content = text.slice(0, 18000);
          fetchedEdgeFiles += 1;
        } else {
          edgeFallback = true;
        }
      } catch {
        edgeFallback = true;
      }
    }),
  );

  onProgress({ stage: 'building', percent: 88, detail: 'Constructing 3D districts and bridges...' });

  try {
    const preset = buildPresetFromFileEntries(
      info.slug,
      `GitHub · ${info.slug}`,
      rawEntries,
    );
    onProgress({ stage: 'building', percent: 100, detail: 'City ready.' });
    return {
      ok: true,
      preset,
      repoSlug: info.slug,
      fetchedEdgeFiles,
      edgeFallback: edgeFallback || fetchedEdgeFiles === 0,
    };
  } catch (err) {
    return {
      ok: false,
      kind: 'empty',
      message: err instanceof Error ? err.message : 'Unable to construct city layout.',
    };
  }
}

/**
 * Loads a local repository folder 100% client-side using webkitdirectory FileList (zero upload).
 */
export async function loadLocalFolderPreset(
  fileList: FileList,
  onProgress: (progress: LoadProgress) => void,
): Promise<GitHubLoadResult> {
  const files = Array.from(fileList);
  if (files.length === 0) {
    return { ok: false, kind: 'empty', message: 'No files selected from local folder.' };
  }

  const firstRel = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath ?? files[0].name;
  const rootName = firstRel.split('/')[0] || 'Local Repo';

  onProgress({ stage: 'tree', percent: 35, detail: `Inspecting ${files.length} local files...` });

  const candidates = files
    .map((file) => {
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      const stripped = rel.includes('/') ? rel.split('/').slice(1).join('/') : rel;
      return { file, path: stripped, size: file.size };
    })
    .filter((item) => isSupportedCodeFile(item.path));

  if (candidates.length === 0) {
    return {
      ok: false,
      kind: 'empty',
      message: `No supported code files found inside "${rootName}".`,
    };
  }

  onProgress({ stage: 'edges', percent: 65, detail: 'Parsing local import dependencies...' });

  const topRead = [...candidates].sort((a, b) => b.size - a.size).slice(0, 20);
  const readSet = new Set(topRead.map((item) => item.path));
  const entries: ScannedFileEntry[] = [];
  let fetchedEdgeFiles = 0;

  for (const item of candidates) {
    let content: string | undefined;
    if (readSet.has(item.path) && item.size < 250_000) {
      try {
        content = (await item.file.text()).slice(0, 18000);
        fetchedEdgeFiles += 1;
      } catch {
        // Skip unreadable file safely
      }
    }
    entries.push({ path: item.path, size: item.size, content });
  }

  onProgress({ stage: 'building', percent: 90, detail: 'Generating local 3D city...' });

  const preset = buildPresetFromFileEntries(rootName, `Local · ${rootName}`, entries);
  return {
    ok: true,
    preset,
    repoSlug: '',
    fetchedEdgeFiles,
    edgeFallback: fetchedEdgeFiles === 0,
  };
}
