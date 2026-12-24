MCP (2026-07-28 Spec), A2A v1.0 & Tool-Calling Mechanics
Synthesized from Model Context Protocol (Yusuf Ozuysal), the official MCP 2026-07-28 Specification, Google A2A v1.0, and OpenAI/Anthropic tool-use guides.
1. Protocol Split: MCP vs. A2A
* MCP (Model Context Protocol): Agent-to-Tools / Data / Resources (vertical integration). Standardized way for an AI client to discover and invoke external tools, read data, and render inline tool UIs.
* A2A (Agent2Agent Protocol v1.0, Linux Foundation Agentic AI Foundation): Agent-to-Agent (horizontal integration). Allows opaque agents across vendors/frameworks to discover each other and delegate tasks without exposing internal prompts or tools.
   * Core A2A Primitives: Signed Agent Card (/.well-known/agent-card.json), Message, Task lifecycle (submitted -> working -> input-required -> completed / failed), and Artifacts.
   * Bindings: JSON-RPC, gRPC, and REST.
2. MCP 2026-07-28 Spec (Critical Breaking Shifts)
Never design new MCP servers on legacy 2024/2025 SSE session assumptions. Enforce the 2026-07-28 architecture:


* Stateless Protocol Layer:
   * initialize / initialized handshake (SEP-2575) and Mcp-Session-Id header (SEP-2567) are REMOVED.
   * Client info and capabilities travel per-request in _meta; servers expose capabilities via server/discover.
   * Stateful App Pattern: If your backend needs state (e.g., a browser tab, DB transaction, or workspace), mint an explicit opaque handle and pass it as a normal tool argument.
* Transport: Streamable HTTP (Remote) & STDIO (Local):
   * Replaces legacy HTTP+SSE.
   * Requires Mcp-Method and Mcp-Name HTTP headers (SEP-2243) so API gateways, WAFs, and load balancers can route/rate-limit without parsing JSON bodies.
   * Supports response caching via ttlMs and cacheScope on list/read operations (SEP-2549).
   * Distributed tracing via standard W3C Trace Context (traceparent, tracestate, baggage, SEP-414).
* Multi Round-Trip Requests (MRTR, SEP-2322):
   * Replaces long-lived open SSE channels for server-to-client elicitation.
   * Server returns InputRequiredResult when it needs user confirmation or missing parameters; server-initiated requests are valid only while actively processing a client request (SEP-2260).
* Auth & Security Hardening:
   * OAuth 2.1 + RFC 9207 iss parameter validation (SEP-2468) + issuer-bound credentials (SEP-2352).
   * Dynamic Client Registration (DCR) is deprecated in favor of Client ID Metadata Documents (CIMD).
   * Untrusted Annotations Rule: Treat MCP tool annotations (like readOnlyHint or destructiveHint) as untrusted unless the server itself is explicitly trusted/verified.
* First-Class Extensions (SEP-2133):
   * MCP Apps: Server-rendered inline UI components (aligned with ChatGPT Apps SDK window.openai + _meta["openai/outputTemplate"]).
   * Tasks: Native async long-running operations with durable task handles and polling (essential for video rendering, deep crawls, batch jobs).
   * Skills over MCP: Serving progressive-disclosure skill packages over MCP endpoints.
* Deprecated Primitives: Avoid building new dependencies on Roots, Sampling, and Logging (deprecated in 2026-07-28).
* Schemas: Full JSON Schema 2020-12 support for tool inputs and structured outputs.
3. Production Tool-Calling Design Rules
1. Atomic, High-Signal Tools: Combine chatty low-level REST calls into intent-level tools (e.g., search_and_filter_orders instead of 5 micro-calls) to cut turns and failure rate.
2. Strict Schema Hygiene: Every parameter needs an explicit type, enum where bounded, format example, and clear description. Reject ambiguous free-text bags.
3. Pagination & Truncation: Never dump unbounded arrays or multi-MB logs into tool responses. Return items, total_count, next_cursor, and cap payload size (~25k tokens hard max).
4. Actionable Error Payloads: Return structured errors (error_code, retryable: bool, fix_hint) so the agent knows whether to fix arguments, paginate, ask the user, or stop—never retry BAD_ARGS, PERMISSION_DENIED, or PRECONDITION.
5. Idempotency on Side Effects: Any mutating tool (payments, emails, bookings, ticket creation) must require an idempotency key or check-before-write guard to prevent duplicate execution on retries.
6. Least Privilege & Read/Write Split: Separate read-only discovery tools from mutating tools so subagents can run safely in read-only mode while mutating actions trigger HITL confirmation.