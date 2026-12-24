import test from 'node:test';
import assert from 'node:assert/strict';
import { REPO_PRESETS } from '../data/presets';
import { buildCityLayout } from './cityLayout';
import { parseGitDiff } from './diffParser';
import { lintAgentRules } from './ruleLinter';
import {
  buildPresetFromFileEntries,
  extractImportsFromSource,
  parseRepoInput,
} from './githubLoader';
import {
  buildFdeAuditMarkdown,
  redactEvidence,
  runGoldenSecurityEvals,
  runSecurityAudit,
} from './securityAuditor';

test('buildCityLayout creates deterministic districts, buildings, and edges', () => {
  const preset = REPO_PRESETS[0];
  const layout = buildCityLayout(preset);

  assert.equal(layout.districts.length, preset.folders.length);
  assert.equal(layout.buildings.length, preset.files.length);
  assert.equal(layout.edges.length, preset.edges.length);

  for (const b of layout.buildings) {
    assert.ok(b.height >= 2.2, 'building height should meet architectural floor');
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z), 'building coordinates must be finite');
    assert.ok(b.y > 0, 'building must sit flush atop its district pad');
  }
});

test('parseGitDiff maps modified files and computes blast radius', () => {
  const preset = REPO_PRESETS[0];
  const res = parseGitDiff(preset.sampleDiff, preset);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.ok(res.data.matchedFileIds.includes('pay-session'));
  assert.ok(res.data.matchedFileIds.includes('led-journal'));
  assert.ok(res.data.matchedFileIds.includes('bill-invoice'));
  assert.ok(res.data.impactedEdgeIds.length > 0, 'should illuminate connected import bridges');
  assert.ok(res.data.addedLines > 0);
});

test('parseGitDiff rejects empty input', () => {
  const res = parseGitDiff('   ', REPO_PRESETS[0]);
  assert.equal(res.ok, false);
});

test('lintAgentRules catches contradiction and vague rule in sample AGENTS.md', () => {
  const sample = REPO_PRESETS[0].sampleRules;
  const res = lintAgentRules(sample);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  const codes = res.data.issues.map((i) => i.code);
  assert.ok(codes.includes('CONTRADICTION'));
  assert.ok(codes.includes('VAGUE_RULE'));
  assert.ok(res.data.score < 85);
});

test('lintAgentRules awards strong score to clean governance rules', () => {
  const cleanRules = `
# AGENTS.md
- Always acquire a lease lock before modifying core files.
- Never write payment endpoints without an idempotency key.
- Run unit tests before finishing every change.
- Cap max tool retries at 2.
`;
  const res = lintAgentRules(cleanRules);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.data.issues.length, 0);
  assert.equal(res.data.score, 100);
  assert.equal(res.data.grade, 'Strong');
});

test('parseRepoInput parses owner/repo and full GitHub URLs safely', () => {
  assert.equal(parseRepoInput('pmndrs/zustand')?.slug, 'pmndrs/zustand');
  assert.equal(
    parseRepoInput('https://github.com/vitejs/vite/tree/main')?.slug,
    'vitejs/vite',
  );
  assert.equal(parseRepoInput('git@github.com:TanStack/query.git')?.slug, 'TanStack/query');
  assert.equal(parseRepoInput('not-a-repo'), null);
});

test('extractImportsFromSource extracts relative JS/TS and Python imports', () => {
  const ts = `import { foo } from './store';\nimport bar from '../utils/math';`;
  const py = `from .models import User`;
  assert.deepEqual(extractImportsFromSource(ts), ['./store', '../utils/math']);
  assert.deepEqual(extractImportsFromSource(py), ['models']);
});

test('buildPresetFromFileEntries constructs districts, real edges, and all 6 SDLC roles', () => {
  const preset = buildPresetFromFileEntries('demo/repo', 'GitHub · demo/repo', [
    { path: 'src/core/engine.ts', size: 8400, content: `import { store } from '../state/store';` },
    { path: 'src/state/store.ts', size: 4200, content: `import { helper } from '../utils/helper';` },
    { path: 'src/utils/helper.ts', size: 2200, content: `export const helper = () => 1;` },
  ]);
  assert.ok(preset.folders.length >= 3);
  assert.equal(preset.files.length, 3);
  assert.ok(preset.edges.length >= 2);
  const roles = new Set(preset.agents.map((a) => a.role));
  assert.equal(roles.size, 6);
  assert.ok(roles.has('ORCHESTRATOR'));
  assert.ok(roles.has('PLANNER'));
  assert.ok(roles.has('CODER'));
  assert.ok(roles.has('GRILL'));
  assert.ok(roles.has('SECURITY'));
  assert.ok(roles.has('RESEARCHER'));
});

test('runSecurityAudit flags vulnerabilities, redacts secrets, and grades A-F', () => {
  const audit = runSecurityAudit(REPO_PRESETS[0], REPO_PRESETS[0].sampleRules);
  assert.ok(audit.scannedFiles >= 3);
  assert.ok(audit.findings.length >= 2);
  assert.ok(audit.flaggedFileIds.length >= 2);
  assert.ok(['A', 'B', 'C', 'D', 'F'].includes(audit.grade));

  const secretFinding = audit.findings.find((f) => f.category === 'hardcoded-secret');
  assert.ok(secretFinding, 'expected synthetic bearer literal to trigger secret finding');
  assert.ok(secretFinding.evidence.includes('REDACTED'));
  assert.ok(!secretFinding.evidence.includes('tok_demo_placeholder_1234567890abcd'));

  assert.ok(redactEvidence('Bearer abcdefghijklmnopqrstuvwx', true).includes('[REDACTED]'));
});

test('runGoldenSecurityEvals achieves 6/6 pass rate and 100% precision', () => {
  const evals = runGoldenSecurityEvals();
  assert.equal(evals.total, 6);
  assert.equal(evals.passed, 6);
  assert.equal(evals.precision, 100);
  assert.equal(evals.passRate, 100);
  assert.equal(evals.falsePositives, 0);
  assert.equal(evals.falseNegatives, 0);
});

test('buildFdeAuditMarkdown includes required executive brief sections', () => {
  const preset = REPO_PRESETS[0];
  const audit = runSecurityAudit(preset, preset.sampleRules);
  const evals = runGoldenSecurityEvals();
  const md = buildFdeAuditMarkdown({
    preset,
    repoLabel: preset.name,
    ruleScore: 64,
    diffResult: null,
    audit,
    evals,
  });
  assert.ok(md.includes('# FDE Architecture & AI Security Audit Brief'));
  assert.ok(md.includes('## 1. Repo Topology'));
  assert.ok(md.includes('## 3. AgentShield Security Posture'));
  assert.ok(md.includes('## 4. FDE Golden Eval Proof'));
  assert.ok(md.includes('6/6 passed (100%)'));
});
