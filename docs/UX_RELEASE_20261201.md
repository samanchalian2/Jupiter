# Jupiter UX remediation — release and acceptance

## What ran where

Web build from `4673111`: `index-CCQeI8yv.js`, `index-86oEih5G.css` and
route chunks. The two environments serve identical `index.html` SHA-256
`c921bfb333e2933d8c7a9a3a616dadce9fac599b16e8d8ae89edf42b3d28f57d`.
All 31 asset files matched local production build bytes at each edge; both
Jupiter readiness endpoints passed. Preview was deployed and signed-in checks
passed before Main Web deployment.

| Environment | Acceptance | Boundary |
|---|---|---|
| Preview (172.20.190.16:8088) | Actual login and session logout; 12 authenticated routes at 375/768/1024/1440, RTL and no document overflow. Platform applications, organizations, users, Assist queue, help authoring; organization members, SLA, directory, tickets, reports, knowledge, Help. Actual Enter/Escape on the right drawer and focus restoration in the organization editor. | Existing Platform Admin with an existing ORG_ADMIN membership; no tenant writes or access changes. |
| Main (jupiter.arandi.io) | Matching index/assets and healthy API. Anonymous browser login screen at `/` and `/platform` in four widths; signup form opened without submission. HTTPS verified. | No login with production credentials, no account, organization, or ticket change. |
| Disposable local real API + production Web | Public login/signup entry; requester created a manual ticket, assigned expert posted a private note, requester could not see it, second-tenant user could not enter that workspace, supervisor exported CSV, owner opened and resolved the published Setup contextual guide, requester saw pending-setup guidance, verified independent user reached personal services, Platform Admin opened applications. Layout checked at 320/375/768/1024/1440 for authenticated scenarios. | Fresh temporary localhost database, real password login, API and RLS. Synthetic records only; database and sessions cleaned. |
| Local browser with explicit synthetic responses | P0 late Assist responses, attachment-only recovery, admin before/after, reporting edge cases, search/account change and notification persistence, Help/error recovery and article rendering. | Not a substitute for live third-party services. Individual reports linked below. |

## Gates and protection

- Web 95 tests, Operations Console 38, full isolated API 214 passed (2 optional
  cases skipped in that run), plus the separate opt-in real multi-role
  browser integration. Workspace lint, typecheck and production builds passed.
- All 86 migrations rehearsed only in disposable databases. Cleanup verified;
  shared PostgreSQL role attributes unchanged. No migrations, PostgreSQL writes,
  configuration changes, Arandi writes, or service restarts during deployment.
  The co-hosted Arandi HTTPS homepage still returned HTTP 200 after publication;
  this is a reachability check, not an audit of Arandi.
- Host keys were checked against existing trusted SSH records. Preflight matched
  both deployed Jupiter static locations and read the index through each edge.
  Only fresh hashed Web assets and the index were published; previous assets
  remain for open browser tabs. Scoped backups are
  `/opt/jupiter/backups/ux-20261201-4673111-before.tar` and
  `/srv/jupiter/backups/ux-20261201-4673111-before.tar`. Rollback restores only
  the old index from the matching backup. No rollback was needed.

## Remaining acceptance evidence

No human screen-reader session, real external Directory/AI/payment exercise,
or timed end-user usability session is claimed. Live Preview authentication
covered the Platform/organization admin identity; the other role results above
are from the real local fixture, not additional Preview accounts. These
distinctions are retained in the active roadmap.

Implementation details:
`UX_SAFETY_P0_20261201.md`, `UX_ADMIN_LAYOUT_20261201.md`,
`UX_WORKFLOW_20261201.md`, `UX_HELP_PERFORMANCE_20261201.md`.
