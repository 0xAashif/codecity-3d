Agent Architecture Patterns & 2026 Framework Playbook
Synthesized from Anthropic (Building Effective AI Agents), Google (5-Whitepaper Agent Series, ADK 2.0, A2A v1.0), OpenAI (Building Agents Track, Agents SDK), Microsoft (Agent Framework 1.0), AWS (Strands 1.0), Salesforce (Agentforce 360), IBM, LangGraph, and CrewAI.
1. Core Architectural Law: Single-Agent First
* Default Start: Single agent + well-scoped Tools/MCP + progressive-disclosure Skills. Do not jump to multi-agent for linear tasks.
* When Multi-Agent Wins: Parallel multi-direction research/execution where subagents need isolated context windows. Benchmarks show multi-agent beats single-agent by up to 90.2% on parallel multi-direction tasks, at 10-15x higher token cost.
* Distractor Collapse Threshold: Single agents degrade sharply once tasked with >= 2 unrelated distractor domains in one context window. Split into isolated subagents or routed specialists.
2. Canonical Agent Topologies
Pattern
	Mechanics
	Use When
	Where It Breaks
	Single-Agent Loop
	Observe -> Reason -> Tool -> Observe until done
	1 domain, sequential discovery, moderate tool count
	Context rot >25k tool tokens; >2 unrelated domains
	Sequential Workflow
	Deterministic pipeline Step A -> Step B -> Step C
	Fixed stages with programmatic gates/validators
	Rigid when input shape varies wildly
	Parallel (Fan-Out / Sectioning / Voting)
	Split independent subtasks or run N judges concurrently
	Multi-entity research, code+security+UX reviews, consensus
	High token multiplier; weak aggregation drops edge details
	Hierarchical / Supervisory
	Lead orchestrator delegates to subagents exposed as tools
	Complex plans needing isolated worker contexts + synthesis
	Orchestrator bottleneck; lossy subagent summaries
	Evaluator-Optimizer
	Generator + strict Critic loop (2-4 cycles max)
	Code, SQL, compliance docs, strict rubric outputs
	Infinite loops or reward hacking without deterministic checks
	Collaborative / Swarm / Blackboard
	Shared state board or peer handoffs (Handoff)
	Dynamic triage (support/sales/ops) or event-driven systems
	Non-deterministic ping-pong loops without turn caps
	Hybrid
	Single-agent default with multi-agent escalation, or Sequential + Dynamic Routing
	Production systems balancing cost and peak capability
	Over-engineered routing rules if not eval-tested
	3. Context Engineering & Memory Architecture (Google + Anthropic)
* Sessions vs. Memory:
   * Session: Ephemeral working state of the current task/turn. Prune aggressively.
   * Memory: Persistent cross-session state stored in external files, vector/graph DBs, or structured tables (e.g., task_plan.md, CRM Data Cloud, Postgres).
* Context Hygiene Controls:
   * Context Editing: Clear stale tool-call inputs/outputs once summarized into working state.
   * Tool Output Caps: Paginate, filter, and truncate large tool responses to ~25,000 tokens max per call.
   * File-Based External Memory: Write intermediate findings to disk/artifacts and pass pointers, not full blobs.
4. Agent Quality & Observability (Google Agent Ops)
* Three Pillars: Logs (the diary of discrete events), Traces (the end-to-end narrative across LLM + tool + subagent spans via W3C traceparent), Metrics (health: task completion rate, cost per completed task, p95 latency, tool error rate).
* Evaluation Stack: Pair deterministic unit/schema checks (fast, zero-drift) + LLM-as-a-Judge (rubric-graded) + HITL golden datasets (human calibration on high-stakes edge cases).
5. 2026 Production Framework Selection Matrix
* Anthropic Claude Agent SDK: Best for coding/filesystem/terminal agents, strict tool-use discipline, hooks, and subagent isolation.
* Google ADK 2.0 + A2A v1.0: Best for multi-agent enterprise graphs, native MCP + A2A + AG-UI interoperability, and Vertex/Cloud Run scaling.
* OpenAI Agents SDK + Responses/Realtime API: Clean minimal primitives (Agent, Handoff, Guardrail, Session), built-in web/file/code tools, reasoning_effort tuning, and low-latency voice.
* Microsoft Agent Framework 1.0 (merges AutoGen + Semantic Kernel): Best for .NET/Python/Go enterprise stacks; provides deterministic supersteps, RequestPort HITL pauses, and 5 built-in orchestrations (including Magentic).
* AWS Strands 1.0: Model-driven, minimal-boilerplate agent SDK with native Bedrock + A2A support.
* LangGraph: Best when you need explicit stateful graphs, typed state schemas, durable checkpointing, time-travel replay, and programmatic interrupt() HITL gates.
* CrewAI: Fast prototyping for role-based agent crews + deterministic Flows for production guardrails.
* Salesforce Agentforce 360: Best for Salesforce-native CRM workflows using the Atlas Reasoning Engine, Data 360 (Data Cloud), Einstein Trust Layer (PII masking, zero-retention, field-level security), and native MCP support. Main failure mode: data readiness gap in CRM/Data Cloud, not the reasoning engine.
* Vercel Workflow SDK: Durable TypeScript/Next.js agent workflows with step retries and serverless persistence.