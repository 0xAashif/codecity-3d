4-Pass PR Code Review & Git / Merge-Conflict Rescue
1. Multi-Lens 4-Pass PR Review (gstack-ship)
Review every non-trivial PR across 4 dedicated passes, citing exact file:line and concrete repro steps (drop speculative style nits):


1. Correctness & Edge Cases: Nulls, race conditions, off-by-one, timezone/encoding bugs, retry idempotency.
2. Security & Auth: Broken access control, injection, secret leaks, unvalidated external inputs, SSRF/CSRF.
3. Data & State Integrity: Migration reversibility, transactions, orphan records, cache invalidation.
4. UX & Contract Fit: 5-state UI coverage, API backward compatibility, error payload clarity.


Rank findings strictly as Blocker, Major, or Minor.
2. Git & Merge-Conflict Rescue (pr-git-workflows)
1. Inspect Before Editing: Run git status and git diff --check first; never blindly accept "ours" or "theirs."
2. Understand Both Sides: Read both branches' commits (git log --merge -p) to preserve intended logic from both sides before resolving conflict markers.
3. Non-Destructive Recovery First: Create a safety backup branch (git branch backup/<name>) before any rebase; prefer git revert on shared branches and git reflog for recovery. Never run git push --force or git reset --hard without explicit Founder approval.
4. Commit & Ticket Hygiene: Use Conventional Commits (feat:, fix:, refactor:, chore:) and atomic, testable engineering tickets.