# CodeCity 3D

Zero-retention 3D codebase city and Agentic SDLC Flight Control built with React 19, TypeScript, Tailwind CSS v4, Three.js, and Vite.

Load any starter preset, public GitHub repository, or private local folder strictly inside the browser. Folders render as stepped districts, source files scale by LOC and complexity, import graphs render as dependency bridges, and six autonomous SDLC agent roles patrol the city with lease-lock, idempotency, diff blast-radius, rule-lint, and security overlays.

## Core Capabilities

- **Zero-Retention Spatial Visualizer**: Parses repository trees, local folders, and git diffs in-memory (`src/utils/githubLoader.ts`, `src/utils/cityLayout.ts`, `src/utils/diffParser.ts`). No backend server receives or stores source code.
- **2D Lite Fallback & PWA**: Ships an installable offline app-shell Service Worker (`public/sw.js`) and a lightweight 2D fallback (`src/components/CodeCity2DLite.tsx`).
- **PR Blast Radius (`DiffMap PR`)**: Maps unified `git diff` snippets to modified towers, highlights connected dependency bridges, and elevates changed buildings via `Explode PR`.
- **Governance Linter (`RuleLint`)**: Checks `AGENTS.md` instructions for contradictions, vague rules, and governance gaps (`src/utils/ruleLinter.ts`).
- **Client-Side AgentShield Security Scanner**: Scans in-memory source snippets and `AGENTS.md` rules across four deterministic categories (`src/utils/securityAuditor.ts`).
- **FDE Audit Brief Export (`.md`)**: Generates a redacted Markdown brief (`buildFdeAuditMarkdown`) covering repo topology, PR blast radius, security posture grade (`A`–`F`), findings/fixes, Golden Eval proof, and next actions.

## Six Universal Agentic SDLC Roles

Defined in `src/types/city.ts` (`ROLE_META`):

| Role | Badge | Responsibility |
| --- | --- | --- |
| **Orchestrator** | `ORCHESTRATOR` | Routing, lease locks, step budgets, and HITL approval gates. |
| **Planner** | `PLANNER` | Spec breakdown, dependency planning, and blast-radius mapping. |
| **Coder** | `CODER` | Scoped implementation edits and targeted unit tests. |
| **Grill / QnA** | `GRILL / QnA` | Adversarial verifier and edge-case challenger (never self-grading). |
| **Security** | `SECURITY` | AppSec / CISO / AgentShield auditor scanning secrets, injection, and auth gaps. |
| **Researcher** | `RESEARCHER` | Read-only context and codebase retriever. |

## Client-Side Security Scanner & Golden Evals

`runSecurityAudit()` in `src/utils/securityAuditor.ts` runs deterministically in browser memory with zero outbound telemetry across four categories:

- **Hardcoded secrets** (`hardcoded-secret`): AWS Access Key IDs (`AKIA...`), API/GitHub token patterns (`sk-...`, `ghp_...`), PEM private key headers, and hardcoded `Bearer` literals. Matched values are masked via `redactEvidence()`.
- **Unsafe execution** (`unsafe-exec`): `eval()` / `new Function()`, unescaped HTML sinks (`dangerouslySetInnerHTML`, `.innerHTML =`), and `child_process.exec` / `execSync`.
- **Prompt injection** (`prompt-injection`): instruction-override phrases, system-prompt leak / `curl ... | sh` cues, and invisible zero-width Unicode characters (`\u200B`–`\u200D`, `\uFEFF`).
- **Auth / RLS / signature gaps** (`auth-rls-gap`): sensitive API/store/idempotent handlers that mutate state without explicit auth, RLS, or HMAC verification markers, plus `AGENTS.md` files missing security/HITL policy terms.

### 6/6 Golden Eval Proof

`runGoldenSecurityEvals()` runs a built-in 6-case fixture suite (3 vulnerable, 3 clean) and is verified by `src/utils/cityLogic.test.ts`:

- **Pass rate**: `6/6 passed (100%)`
- **Precision**: `100%` (`TP: 3`, `FP: 0`, `FN: 0`)
- **Cases**:
  1. Detects hardcoded synthetic AWS key pattern (true positive)
  2. Detects unsafe `eval` and DOM `.innerHTML` XSS sink (true positive)
  3. Detects prompt-injection override in `AGENTS.md` (true positive)
  4. Accepts guarded API handler with `verifyGuard` (true negative)
  5. Accepts pure math helper `sumPaise` (true negative)
  6. Accepts clean `AGENTS.md` policy requiring no hardcoded secrets and HITL approval (true negative)

Exporting the **FDE Audit Brief** (`buildFdeAuditMarkdown`) embeds topology metrics, `DiffMap PR` blast radius, redacted findings, recommended fixes, and the live Golden Eval summary inside a portable `.md` document.

## Local Setup

Requires Node.js (tested on Node.js v24) and npm.

```bash
npm install
npm run dev      # Vite dev server on http://localhost:3000
npm test         # Runs unit & Golden Eval tests (tsx --test src/utils/cityLogic.test.ts)
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Production bundle -> dist/
npm run preview  # Serve dist/ locally
```

## Deploy to Cloudflare Pages

CodeCity 3D is a pure static SPA with `package-lock.json` as the single lockfile (compatible with `npm ci`):

1. Connect this repository in **Cloudflare Pages**.
2. Set build configuration:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. Deploy. No server runtime or environment secrets are required.

## Architecture & Failure Analysis

- **Why client-side zero-retention parsing**: Sending private repositories or proprietary `AGENTS.md` rules to a third-party server creates data-residency risk, key-exposure blast radius, and unnecessary backend cost. Executing Zod validation, tree layout, import extraction, diff mapping, rule linting, and AgentShield scanning in browser memory keeps the app static, free-tier deployable, and auditable.
- **Why zoom-based LOD markers**: Dense repositories cause 3D text labels and agent badges to collide when zoomed out. `src/utils/agentMeshBuilder.ts`, `src/utils/cityTextures.ts`, and `src/components/CodeCityCanvas.tsx` switch between compact color-coded circular markers at distance and full badges up close, preventing visual clutter and excessive label overlap.
- **Why secret redaction before rendering or export**: Any scanner that displays or exports raw regex matches can accidentally turn its own UI or Markdown report into a secondary secret leak. `redactEvidence()` clips matched strings and masks credential tokens (`prefix****[REDACTED]suffix`) before findings enter React state cards or the exported `.md` FDE Audit Brief.

## Security Policy

See [SECURITY.md](./SECURITY.md) for the trust boundary, token storage rules, Service Worker caching policy, and vulnerability reporting guidance.

## License

See [LICENSE](./LICENSE).
