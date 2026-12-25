# Security Policy — CodeCity 3D

## Zero-Code-Retention Trust Boundary

CodeCity 3D is a client-only static web application. It has **no backend API**, **no database**, and **no telemetry pipeline**.

- **Starter presets, local folder uploads, `git diff` pastes, and `AGENTS.md` inputs** are parsed and analyzed strictly inside browser memory.
- **Public GitHub repository scans** fetch directly from `https://api.github.com` and `https://raw.githubusercontent.com` using the user's browser (`src/utils/githubLoader.ts`). Fetched file content is capped per file in-memory (`text.slice(0, 18000)`) across the top 16 largest supported source files solely to extract import edges and run local security checks.
- **Scan limits & input validation**: Inputs are validated with Zod (`RepoInputSchema`, `DiffInputSchema`, `RuleLintInputSchema`). `git diff` input is capped at 60,000 characters and `AGENTS.md` input at 30,000 characters (`src/types/city.ts`). Security scans inspect at most the first 30,000 characters per text block (`src/utils/securityAuditor.ts`).
- **No external upload of audit reports**: FDE Audit Briefs (`.md`) are generated client-side via `buildFdeAuditMarkdown()` for local download or copy.

## Secret Masking (`redactEvidence()`)

All pattern-matched findings from `src/utils/securityAuditor.ts` pass through `redactEvidence(raw, maskToken)` before appearing in UI cards or exported Markdown briefs:

1. Whitespace is normalized to single spaces and strings longer than 72 characters are clipped (`slice(0, 69) + '...'`).
2. Rules flagged with `redact: true` (`sec-aws-key`, `sec-api-sk`, `sec-private-key`, `sec-bearer-literal`) mask the matched credential:
   - Values of length `<= 10` become `****[REDACTED]`.
   - Longer values become `<first 6 chars>****[REDACTED]<last 4 chars>`.
3. Raw secret literals are never persisted to storage or embedded in exported reports.

## Optional GitHub PAT Handling (`sessionStorage` Only)

To avoid GitHub's unauthenticated rate limit (60 requests/hour), users may optionally supply a temporary read-only GitHub Personal Access Token (PAT) in the GitHub Loader modal.

- **Storage scope**: Stored exclusively in `window.sessionStorage` under key `codecity_gh_pat` (`src/utils/githubLoader.ts`). It is never written to `localStorage`, cookies, URL parameters, or any external server.
- **Lifetime**: Automatically cleared when the browser tab/session closes, or immediately when the user saves an empty token value.
- **Recommended scope**: Use a fine-grained, read-only token scoped strictly to public metadata/contents, and revoke it after use if no longer needed.
- **Graceful failure**: Storage access errors (such as restricted privacy modes or quota limits) are caught without crashing the app.

## Cross-Origin Service Worker Bypass

The offline app-shell Service Worker (`public/sw.js`, cache `codecity-3d-shell-v3`) enforces strict origin isolation to preserve zero-code retention:

- Only same-origin `GET` requests (`url.origin === self.location.origin`) returning HTTP `200` with `res.type === 'basic'` are eligible for Cache Storage.
- All cross-origin requests — including `api.github.com` and `raw.githubusercontent.com` — **bypass the Service Worker cache immediately** (`if (url.origin !== self.location.origin) return;`).
- Source files and GitHub API responses are never written to browser Cache Storage.

## Known Scope Limitations

- The built-in AgentShield scanner uses deterministic client-side regex and heuristic checks. It is **not** a substitute for full AST-based SAST, dynamic penetration testing, secret-history scanning across Git commits, or a manual security review.
- `runGoldenSecurityEvals()` validates the scanner against a fixed 6-case fixture suite (3 vulnerable, 3 clean) and should be treated as a regression check rather than a guarantee of zero false positives or zero false negatives on arbitrary codebases.

## Reporting a Vulnerability

If you discover a security issue in CodeCity 3D (for example, an unredacted secret path, unsafe DOM sink, or Service Worker caching bypass):

1. Do **not** open a public issue containing live credentials or exploit details affecting users.
2. Report it privately through GitHub Security Advisories on this repository (if enabled) or contact the repository maintainer directly with reproduction steps and affected `file:line` references.
