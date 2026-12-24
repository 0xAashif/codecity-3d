import type { RuleIssue, RuleLintResult } from '../types/city';
import { RuleLintInputSchema } from '../types/city';

/**
 * Deterministic AGENTS.md rule linter. Evaluates contradictions, governance gaps
 * (lease locks, idempotency, test gates), vague instructions, and rule bloat.
 */
export function lintAgentRules(
  rawRules: string,
): { ok: true; data: RuleLintResult } | { ok: false; error: string } {
  const parsed = RuleLintInputSchema.safeParse({ rawRules });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid rules input.' };
  }

  const text = parsed.data.rawRules;
  const lines = text.split(/\r?\n/);
  const lowerText = text.toLowerCase();
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  const ruleLines: Array<{ lineNum: number; content: string; lower: string }> = [];
  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (/^([-*+]|\d+\.)\s+/.test(trimmed)) {
      const content = trimmed.replace(/^([-*+]|\d+\.)\s+/, '').trim();
      ruleLines.push({
        lineNum: idx + 1,
        content,
        lower: content.toLowerCase(),
      });
    }
  });

  const issues: RuleIssue[] = [];
  let penalty = 0;

  // 1. Direct test contradiction
  const requiresTests = ruleLines.find((r) =>
    /(always|must|require|run).*(test|spec|verify)/.test(r.lower) && !r.lower.includes('skip'),
  );
  const skipsTests = ruleLines.find((r) =>
    /(skip|ignore|disable|bypass).*(test|spec|lint|check)/.test(r.lower),
  );
  if (requiresTests && skipsTests) {
    penalty += 28;
    issues.push({
      id: 'contra-tests',
      severity: 'error',
      code: 'CONTRADICTION',
      title: 'Conflicting test instructions',
      detail: `Line ${requiresTests.lineNum} requires tests, while line ${skipsTests.lineNum} instructs skipping tests.`,
      line: skipsTests.lineNum,
    });
  }

  // 2. Parallel write / lease contradiction
  const forbidsParallel = ruleLines.find((r) =>
    /(never|prevent|no).*(two|parallel|concurrent).*(edit|write|modify|coder)/.test(r.lower),
  );
  const allowsParallel = ruleLines.find((r) =>
    /(always|allow|enable).*(parallel|concurrent).*(edit|write|modify)/.test(r.lower) &&
    !r.lower.includes('never'),
  );
  if (forbidsParallel && allowsParallel) {
    penalty += 24;
    issues.push({
      id: 'contra-parallel',
      severity: 'error',
      code: 'CONTRADICTION',
      title: 'Conflicting concurrency rules',
      detail: `Line ${forbidsParallel.lineNum} blocks concurrent edits, but line ${allowsParallel.lineNum} permits them.`,
      line: allowsParallel.lineNum,
    });
  }

  // 3. Missing lease lock rule
  if (!/(lease|lock|mutex|exclusive)/.test(lowerText)) {
    penalty += 14;
    issues.push({
      id: 'gap-lease',
      severity: 'warning',
      code: 'MISSING_GUARD',
      title: 'Missing file lease lock policy',
      detail: 'Add a rule requiring an exclusive lease lock before editing shared core files.',
    });
  }

  // 4. Missing idempotency / replay guardrail
  if (!/(idempoten|dedupe|replay|duplicate)/.test(lowerText)) {
    penalty += 12;
    issues.push({
      id: 'gap-idempotency',
      severity: 'warning',
      code: 'MISSING_GUARD',
      title: 'Missing idempotency guardrail',
      detail: 'Specify idempotency keys for payment, webhook, or state-mutating operations.',
    });
  }

  // 5. Vague non-verifiable filler rules
  const vaguePhrases = ['be helpful', 'do the best thing', 'use good judgment', 'try your best', 'make it awesome'];
  ruleLines.forEach((r) => {
    const matched = vaguePhrases.find((p) => r.lower.includes(p));
    if (matched) {
      penalty += 8;
      issues.push({
        id: `vague-${r.lineNum}`,
        severity: 'warning',
        code: 'VAGUE_RULE',
        title: 'Non-enforceable directive',
        detail: `Line ${r.lineNum} uses "${matched}". Replace it with a concrete, testable constraint.`,
        line: r.lineNum,
      });
    }
  });

  // 6. Rule bloat check (context window tax)
  if (ruleLines.length > 20 || wordCount > 550) {
    penalty += 15;
    issues.push({
      id: 'bloat-size',
      severity: 'warning',
      code: 'RULE_BLOAT',
      title: 'Instruction set exceeds lean budget',
      detail: `Found ${ruleLines.length} rules (${wordCount} words). Keep AGENTS.md concise to minimize prompt drift.`,
    });
  }

  // 7. Missing negative boundary / stop condition
  if (!/(never|do not|must not|don't|stop|cap|limit)/.test(lowerText)) {
    penalty += 10;
    issues.push({
      id: 'gap-boundary',
      severity: 'info',
      code: 'NO_BOUNDARY',
      title: 'No explicit negative boundaries',
      detail: 'Include clear "Never..." constraints so autonomous agents know when to stop.',
    });
  }

  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade: RuleLintResult['grade'] =
    score >= 85 ? 'Strong' : score >= 65 ? 'Moderate' : score >= 40 ? 'At Risk' : 'Critical';

  return {
    ok: true,
    data: {
      score,
      grade,
      ruleCount: ruleLines.length,
      wordCount,
      issues,
    },
  };
}
