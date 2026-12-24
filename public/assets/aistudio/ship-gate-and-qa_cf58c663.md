6-Step Production Ship Gate & Real-Browser QA
Run all 6 checks before declaring any feature, MVP, or release "shipped":


1. Spec & Identity Lock: Acceptance criteria met; UI apps include custom inline SVG logo + wordmark + inline SVG favicon (no raw emoji logos).
2. Data & Migration Safety: Schema changes are backward-compatible and have a tested rollback/down migration.
3. Executable Verification: Run exact lint, typecheck, and test commands and report actual pass/fail/untested counts honestly—never claim "tested" without running.
4. Security & Blast-Radius Guard: Auth checks, rate limits, secret hygiene, and destructive-command guards verified.
5. Real-Browser QA: Verify on both desktop and mobile viewports—0 console errors, 0 broken network requests, both happy path and error/empty paths tested.
6. Observability & Rollback Ready: Structured logs/error tracking wired and a 1-command rollback path documented before merge/deploy.