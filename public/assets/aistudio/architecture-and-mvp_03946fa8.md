Architecture, Free-Tier MVP Stack, 5-State UX & Fleet Monorepos
1. Core Engineering Laws
* Boring Tech Wins: Start with proven, low-ops, free-tier-friendly defaults (Postgres, TypeScript/Python, standard HTTP, managed auth/edge). Add distributed complexity only when measured load forces it.
* Elephant-Goldfish Protocol (Design First, Hostile Review Second):
   1. Draft a 1-page spec: problem, invariants, data model, API contract, and top failure modes.
   2. Stress-test the spec from zero prior context ("goldfish pass") to catch hidden assumptions before heavy coding.
2. 5-State Production UX Engineering Bar
Every screen, widget, and data view MUST handle all 5 states cleanly:


1. Loading: Skeleton or non-janky spinner with layout stability.
2. Empty: Helpful empty state with 1 clear primary CTA.
3. Error: Human-readable message + retry action (never raw stack trace or silent failure).
4. Partial / Offline: Graceful degradation when slow, cached, or partially loaded.
5. Success: Clear visual feedback + custom inline SVG logo/wordmark + SVG favicon on every app.
3. Monorepo & Multi-Site AI Fleet Architecture (shipwords)
For multi-site web fleets (e.g., TanStack Start + Node LTS + Postgres + Docker):


* Enforce hard package boundaries: packages/core (shared domain logic), packages/jobs (async workers), sites/<site> (thin site shells).
* Maintain strict server vs. browser code isolation (zero server secrets/DB clients leaking to client bundles).
* Use idempotent credit/billing ledgers (append-only transactions + unique idempotency keys) for AI usage metering.
* Isolate parallel feature work in git worktree checkouts and run targeted typecheck/tests per package before deploy.