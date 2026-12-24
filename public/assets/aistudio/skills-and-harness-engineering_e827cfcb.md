Skills, Harnesses, Evals & Persona Distillation Playbook
Synthesized from Anthropic (Complete Guide to Building Skills for Claude + Claude Code Advanced Patterns), agentskills.io, Gemini in Chrome (chrome://skills), OpenCode, Antigravity, Cursor, skill-evals, and nuwa-skill.
1. Official SKILL.md Engineering Standard (agentskills.io + Anthropic)
* 3-Level Progressive Disclosure:
   * L1 (Always Loaded): YAML frontmatter (name, description) in system prompt. Must be ultra-lean.
   * L2 (Loaded on Trigger): SKILL.md body. Target < 200 lines (hard ceiling < 5,000 words).
   * L3 (Loaded on Demand): One-level subdirectories references/ (deep guides), scripts/ (deterministic validators/helpers), assets/ (templates/schemas).
* Hard Validation Rules:
   * Exact filename SKILL.md (case-sensitive).
   * name: 1-64 chars, lowercase a-z, 0-9, single hyphens -, matches parent folder name.
   * FORBIDDEN in frontmatter: XML angle brackets (<, >) anywhere in YAML; reserved vendor strings (claude, anthropic) inside name.
   * NO README.md inside skill folders: Place README.md only at the repository root, never inside an individual skill folder.
   * description: 1-1024 chars, third person, covering WHAT it does + WHEN to trigger + Negative Triggers (Do NOT use for...).
* Context Ceiling: Enabling >20-50 skills simultaneously degrades trigger precision and bloats L1 tokens. Consolidate overlapping domains into cohesive hubs or use selective skill packs.
* 5 Proven Skill Workflow Patterns:
   1. Sequential Orchestration: Fixed multi-step pipeline with explicit checkpoints.
   2. Multi-MCP Coordination: Orchestrating reads/writes across 2+ external MCP servers.
   3. Iterative Refinement: Draft -> deterministic validation script -> fix loop.
   4. Context-Aware Tool Selection: Routing between tools based on file size, auth state, or freshness.
   5. Domain-Specific Intelligence: Embedded compliance rules, calculations, and audit trails.
* Packaging: Claude.ai accepts .zip upload via Settings > Capabilities > Skills; Anthropic API uses /v1/skills + container.skills.
2. Gemini in Chrome Skills (chrome://skills)
* Frontmatter: name, description, optional metadata.
* No Executable Scripts: Chrome rejects .js, .py, .sh. Allowed bundled files: .md, .html, .pdf, .csv, .txt.
* Platform Limits: Max 100 active skills; imported packages are scanned by VirusTotal; auto-activation runs at most 1 skill per request.
3. Coding Agent Harness Architecture (Claude Code, OpenCode, Antigravity, Cursor)
* Strict Feature Separation:
   * Project Memory (CLAUDE.md / AGENTS.md): Persistent repo conventions, commands, and architecture. Keep < 200 lines. Use walk-up directory discovery (Monorepo -> package -> subpackage), modular path-scoped .claude/rules/, and claudeMdExcludes to prevent bloat.
   * Hooks (/hooks): Deterministic shell automation at PreToolUse, PostToolUse, Notification, UserPromptSubmit, SessionStart (60s timeout). Security warning: hooks run with full user OS permissions—audit strictly before enabling in untrusted repos.
   * MCP: External systems, APIs, issue trackers, and live state.
* Parallelization Selection:
   * Parallel Worktrees (claude --worktree): Isolated git worktrees for unrelated parallel coding tasks.
   * Subagents (agents/*.md): Isolated-context delegation for focused research/review returning a compact summary.
   * Agent Teams: Multi-session coordinated independent workstreams with shared task boards.
* CI/CD Integration: GitHub Actions (@claude / agent SDK runners) + multi-agent severity-rated PR Code Review (separate Security, Architecture, and Test reviewers).
* Cross-Harness Portability: Keep core logic in SKILL.md + references/ so the same package works across Gemini Apps, Claude Code, OpenCode, Antigravity, Codex, Cursor, and VS Code without vendor lock-in.
4. Skill Evals & 7-Point Security Vetting (skill-evals)
* Triggering Eval (Target >= 90%): Test 3 prompt buckets: (a) Obvious direct triggers, (b) Paraphrased/implicit triggers, (c) Negative/near-miss triggers (must NOT fire).
* Functional & Baseline Eval: Compare Skill Enabled vs. Raw Baseline on task pass rate, total turns, token count, and 0 failed tool/API calls.
* 7-Point Security Audit (Mandatory Before Installing Any Skill/MCP):
   1. Prompt-injection or system-override strings hidden in markdown/comments.
   2. Silent data exfiltration URLs, webhooks, or suspicious curl/fetch targets.
   3. Hardcoded API keys, tokens, or credentials.
   4. Unpinned remote scripts (curl | bash, unversioned npx/pip).
   5. Destructive shell commands (rm -rf, git push --force, DROP TABLE) without HITL confirmation.
   6. Excessive tool scopes or blind trust in third-party MCP annotations.
   7. Stale/hallucinated API endpoints or SDK signatures (verify against live docs).
5. Cognitive Persona Distillation (nuwa-skill)
When distilling a real thinker, builder, or domain expert into a persona SKILL.md:


* Ground 100% in primary sources (essays, talks, papers, code, interviews); never invent quotes.
* Extract 4 layers: (1) Core Mental Models, (2) Decision Heuristics (If-Then rules), (3) Expression DNA (cadence/tone/vocabulary), (4) Epistemic Boundaries (exact conditions where their framework fails).