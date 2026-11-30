# Jupiter UX remediation — Help, knowledge and route performance

## Reading and discovery

- Product Help now distinguishes list and article requests, loading, no matches,
  failure, and retry. A new search resets the previous category; the article
  and search parameters are preserved in an authorized workspace Help URL.
- Contextual Help uses the existing modal focus/restore pattern, with a
  cancellable feature and article lookup, readable loading state and explicit
  retry. Closing Help does not navigate away from the task.
- Organization knowledge separates published reading from staff authoring;
  search and authoring are independently loaded and version history is loaded
  on request. Only contributors see authoring; reviewer actions remain gated.
- Published Help, contextual Help, knowledge and the authorized authoring
  preview render a bounded set of text structures without raw HTML, active
  images or automatic links. Existing API, roles, publication state and records
  are unchanged. No migration or catalog republishing is required.

## Performance and verification

The prior production build at `1d52568` loaded 215,392 gzip bytes of JavaScript
in both measured flows. Following measurement, heavy secondary workspaces were
split into on-demand chunks; routes keep the existing shell, and a failed chunk
offers an explicit reload. The ticket workspace still loads with the shell.

`node scripts/measure-workspace-entry.mjs`: five fresh headless Edge contexts
per route, built assets, loopback and identical synthetic API data, 100 ms
emulated latency, 200 kB/s download, CPU throttled 3×. Time is the median
navigation-to-visible composer label or organization-create button. Size is the
sum of local gzipped JS assets seen by that point, not reported wire transfer.
These are controlled comparisons, not production response time claims.

| Flow | JS gzip before → after | Median before → after |
| --- | ---: | ---: |
| Requester ticket composer | 215,392 → 149,996 bytes (−30.4%) | 2,868 → 2,362 ms (−17.6%) |
| Platform organizations | 215,392 → 178,842 bytes (−17.0%) | 3,072 → 2,540 ms (−17.3%) |

The existing Vite chunk-size advisory remains: the entry is about 520 kB
uncompressed. No further code split added without a measured route benefit.

`node scripts/check-help-reading-browser.mjs` passed against built assets:
Help category/search, deep link on reload, safe text, contextual Help error,
retry and Escape focus restoration, requester read-only knowledge and owner
draft/revision flow. RTL and no document overflow at 320/375/768/1024/1440.
P0, administrative and workflow fixtures reran successfully. Web 95 tests,
typecheck and production build passed. Focused API Help/knowledge 17 passed;
all 86 migrations rehearsed and isolated DB cleaned, with shared roles intact.

Authenticated Preview acceptance, broad multi-role user testing, assistive
technology checks, and publication remain separate release work.
