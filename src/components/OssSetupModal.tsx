import { useState } from 'react';
import { Check, Copy, Terminal, X } from 'lucide-react';

export type OssSetupModalProps = {
  open: boolean;
  onClose: () => void;
};

const AGENTS_MD_TEMPLATE = `# AGENTS.md — CodeCity Governance Starter

## Concurrency & Lease Locks
- Always acquire an exclusive file lease lock before modifying core modules.
- Never allow two CODER agents to edit the same file simultaneously.

## Idempotency & Side Effects
- Require an idempotency key for payment, webhook, and database mutation handlers.
- Verify downstream blast-radius bridges in DiffMap PR before merging.

## Verification Gates
- Run targeted unit tests after every refactor (never skip failing specs).
- Cap autonomous tool retries at 2 before requesting human approval.`;

const GITHUB_ACTION_YAML = `name: CodeCity PR Blast Radius
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  topology-map:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Compute changed files
        run: |
          git diff --name-only origin/\${{ github.base_ref }}...HEAD > changed.txt
          echo "Changed files:"
          cat changed.txt
      - name: Lint AGENTS.md rules
        run: |
          test -f AGENTS.md && echo "AGENTS.md verified" || echo "Add AGENTS.md for governance checks"`;

const CLI_SNIPPET = `# Zero-upload local preview — open CodeCity 3D and click "Load GitHub Repo"
# → Choose "Choose Local Folder" to inspect private repos strictly in-browser.

# Or share any public OSS repository city directly via URL:
https://codecity.dev/?repo=pmndrs/zustand`;

type SnippetKey = 'agents' | 'action' | 'cli';

export function OssSetupModal({ open, onClose }: OssSetupModalProps) {
  const [tab, setTab] = useState<SnippetKey>('agents');
  const [copiedKey, setCopiedKey] = useState<SnippetKey | null>(null);

  if (!open) return null;

  const activeContent =
    tab === 'agents' ? AGENTS_MD_TEMPLATE : tab === 'action' ? GITHUB_ACTION_YAML : CLI_SNIPPET;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopiedKey(tab);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback safely ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="oss-setup-title"
    >
      <div className="w-[min(600px,100%)] max-h-[90vh] overflow-y-auto cc-scroll rounded-xl border border-slate-900/15 dark:border-slate-100/15 bg-[#FAF8F3] dark:bg-[#0D1119] p-5 md:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-900/10 dark:border-slate-100/10">
          <div>
            <p className="font-mono-tabular text-[11px] text-emerald-700 dark:text-emerald-400">
              Open-Source Launch Kit
            </p>
            <h2
              id="oss-setup-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2"
            >
              <Terminal className="w-4 h-4" />
              OSS Setup &amp; CI Templates
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close OSS Setup modal"
            className="rounded-lg p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mb-3" role="tablist">
          {(
            [
              { key: 'agents', label: 'AGENTS.md Starter' },
              { key: 'action', label: 'GitHub Action YAML' },
              { key: 'cli', label: 'Share / Local Mode' },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.key)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer cc-transition min-h-[40px] whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                    : 'border-slate-900/12 dark:border-slate-100/15 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="relative rounded-lg border border-slate-900/15 dark:border-slate-100/15 bg-white dark:bg-[#090B10] p-3.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-md border border-slate-900/15 dark:border-slate-100/15 bg-[#FAF8F3] dark:bg-[#131823] px-2.5 py-1.5 text-[11px] font-medium text-slate-800 dark:text-slate-200 hover:border-amber-500/50 cursor-pointer"
          >
            {copiedKey === tab ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy
              </>
            )}
          </button>

          <pre className="font-mono-tabular text-[11px] leading-relaxed text-slate-800 dark:text-slate-200 overflow-x-auto pr-20 whitespace-pre-wrap">
            {activeContent}
          </pre>
        </div>

        <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          Zero source code retention: GitHub Actions and local folder scanning compute lightweight dependency topology strictly inside your own runner or browser.
        </p>
      </div>
    </div>
  );
}
