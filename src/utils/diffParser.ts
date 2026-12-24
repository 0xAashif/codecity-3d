import type { DiffAnalysisResult, RepoPreset } from '../types/city';
import { DiffInputSchema } from '../types/city';

/**
 * Safely parses a raw git diff string (treated strictly as untrusted data)
 * and maps modified files onto the codebase graph + 1-hop downstream blast radius.
 */
export function parseGitDiff(
  rawDiff: string,
  preset: RepoPreset,
): { ok: true; data: DiffAnalysisResult } | { ok: false; error: string } {
  const parsed = DiffInputSchema.safeParse({ rawDiff });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid diff input.' };
  }

  const lines = parsed.data.rawDiff.split(/\r?\n/);
  const extractedPaths = new Set<string>();
  let addedLines = 0;
  let removedLines = 0;

  for (const line of lines) {
    if (line.startsWith('diff --git ')) {
      const match = line.match(/^diff --git\s+a\/(.+?)\s+b\/(.+)$/);
      if (match && match[2]) {
        extractedPaths.add(normalizePath(match[2]));
      }
      continue;
    }

    if (line.startsWith('+++ b/')) {
      const filePath = line.slice('+++ b/'.length).trim();
      if (filePath && filePath !== '/dev/null') {
        extractedPaths.add(normalizePath(filePath));
      }
      continue;
    }

    if (line.startsWith('+') && !line.startsWith('+++')) {
      addedLines += 1;
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      removedLines += 1;
    }
  }

  const matchedFileIds = new Set<string>();
  const unmatchedPaths: string[] = [];

  for (const rawPath of extractedPaths) {
    const fileMatch = preset.files.find((f) => {
      const normFile = normalizePath(f.path);
      return (
        normFile === rawPath ||
        normFile.endsWith(`/${rawPath}`) ||
        rawPath.endsWith(`/${f.name}`) ||
        f.name.toLowerCase() === rawPath.toLowerCase()
      );
    });

    if (fileMatch) {
      matchedFileIds.add(fileMatch.id);
    } else {
      unmatchedPaths.push(rawPath);
    }
  }

  const impactedFileIds = new Set<string>();
  const impactedEdgeIds = new Set<string>();

  for (const edge of preset.edges) {
    const touchesSource = matchedFileIds.has(edge.from);
    const touchesTarget = matchedFileIds.has(edge.to);
    if (touchesSource || touchesTarget) {
      impactedEdgeIds.add(edge.id);
      if (!matchedFileIds.has(edge.from)) impactedFileIds.add(edge.from);
      if (!matchedFileIds.has(edge.to)) impactedFileIds.add(edge.to);
    }
  }

  return {
    ok: true,
    data: {
      matchedFileIds: Array.from(matchedFileIds),
      impactedFileIds: Array.from(impactedFileIds),
      impactedEdgeIds: Array.from(impactedEdgeIds),
      unmatchedPaths,
      addedLines,
      removedLines,
    },
  };
}

function normalizePath(input: string): string {
  return input
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.\/+/, '')
    .replace(/^\/+/, '')
    .slice(0, 180);
}
