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

Follow-up on live Preview: the actual signed-in Platform/organization admin
completed four read-only scripted tasks: filter/reset applications (2 actions),
open/cancel create organization (3), search/reset members (2), and
open/cancel high-priority SLA (2). Applications, members and SLA had no
document overflow at 320 CSS px. The creation dialog had its correct name in
Chromium's accessibility tree, retained focus on Tab and restored the opener
on Escape; the right drawer also restored focus. The browser test rejected
non-authentication business writes and revoked its session. These are scripted
interaction checks, not human task times, browser zoom or screen-reader speech
verification.

Separate actual browser-zoom check: `node scripts/check-jupiter-ux-preview.mjs
preview-zoom` set Chrome's own default zoom from 1 to 2 in a Playwright-created
temporary profile. The observed layout viewport fell from 1256 to 628 CSS px;
devicePixelRatio was 2. Login and all 12 authenticated admin paths passed
RTL/overflow checks at 200%. The four task interactions and modal/drawer focus
checks passed again. No browser preference in the user's profile was changed
and no tenant business write was made. This is browser zoom evidence, not
screen-reader speech or human task usability evidence.

No human screen-reader session, real external Directory/AI/payment exercise,
or timed end-user usability session is claimed. Live Preview authentication
covered the Platform/organization admin identity; the other role results above
are from the real local fixture, not additional Preview accounts. These
distinctions are retained in the active roadmap.

Dedicated role runner: `node scripts/check-jupiter-ux-preview-roles.mjs`.
It reads only the ignored `.local/ux-preview-roles.json` manifest and uses
only the fixed Preview origin. Supply a JSON array with one record containing
`role`, `identifier`, `password`, and `slug` for each of `REQUESTER`,
`EXPERT`, `SUPERVISOR`, `ORG_OWNER`, and `PERSONAL`; omit `slug` for
`PERSONAL`. Use dedicated `.test` or `.invalid` identifiers and
`ux-acceptance-` organization slugs. The runner requires an already active,
single-workspace fixture with the exact role, rejects Platform Admin access,
blocks business writes, measures four widths and revokes each session. It
does not create accounts. The previous GOAL-070 fixtures were cleaned and
there is no manifest for this run, so no additional live credentials were tried.

### Human acceptance checklist

Use Preview with disposable accounts or read-only access. Keep real tenant
content out of screenshots, recordings and notes.

1. In Edge with Narrator or NVDA, start on the Preview login screen, enable
   200% browser zoom, and use only the keyboard. Record whether the page title,
   field labels, validation and focus indicator are discernible.
2. With the Platform test role, filter applications to “در حال بررسی” then
   clear the filter. Open “ساخت سازمان” with Enter, tab through every field,
   reverse direction with Shift+Tab, and close with Escape. Record the spoken
   dialog title, whether background items are announced or reached, and
   whether focus returns to the opener.
3. With the organization administrator test role, search for a fixture member,
   open “مدیریت”, distinguish profile save from password reset, and cancel.
   Navigate to SLA and change the high-priority policy only in a dedicated
   temporary tenant. Record the success announcement and undo the fixture
   change. Check at 200% zoom that controls and focus remain visible.
4. Ask a first-time tester to perform these four tasks without a walkthrough.
   Record role, width, independent completion, elapsed time, actions, errors
   and any hint required for each task. A scripted run is not a substitute
   for that observation.

### Dedicated Preview organization handoff

On 2026-12-01 an independently named synthetic organization,
`ux-acceptance-c21f7de76b`, was provisioned through normal Preview APIs and
activated by its dedicated owner. Four accounts have exactly one organization
membership each: Owner+Org Admin, Requester, Expert and Supervisor. Generated
passwords are only in the Git-ignored `.local/ux-preview-org-roles.json`.
Keep the fixture available for the human tester; do not use it as live data.
For Platform tasks, use the tester's own authorized Preview Platform session;
the fixture owner does not have Platform access.

The Preview runner verified Requester/Expert/Supervisor at 375, 768, 1024 and
1440, including no Reports access for Requester/Expert. The Owner Members and
SLA routes passed. The Owner Commercial dashboard had a six-pixel document
overflow on Preview at 1024: two inputs expanded beyond their compact form
tracks, independent of the clipped tables. The scoped CSS fix passed a repeat
at all four widths with the built candidate stylesheet overlaid on Preview;
this candidate run is not a deployment. Each browser context logged out.
The synthetic HIGH SLA policy is named “آزمون SLA ژوپیتر”: first response
60 minutes, resolution 240, warning 15. The API edit to 75 and restore to 60
were verified. Human observation and results are still pending.

Preview's supported verification-readiness endpoint reported `DELIVERY_DISABLED`.
No personal account was created, verified by side effect, or tested on live
Preview. The full five-role run remains separate from `--organization-only`.

### Preview follow-up — 2026-12-12

Published `022ad42` Web to Preview. The public edge returned index SHA-256
`16e1dea3de74f579d89a0540895142b2daf6d58e46d03cbb326d910d19b604a2`,
all 31 build assets matched, and readiness passed. The supported release tool
saved `/opt/jupiter/backups/ux-20261212-022ad42-before.tar`.
The authenticated no-overlay run passed all seven route checks across the four
synthetic organization roles at 375/768/1024/1440. In particular, Owner
Commercial no longer overflowed at 1024. Each session logged out.

Main was probed but not changed: its Web filesystem reported 0 available MiB.
The previously published index was still live. The guarded release requires
space on that filesystem for a backup and candidate; no files were removed or
services restarted. Human acceptance and live Personal verification remain open.

Follow-up capacity check confirmed that `/srv/jupiter`, its backups and `/tmp`
share `/dev/vda1` with **0 available bytes**; inodes were only 31% used.
The candidate archive is 1,178,168 bytes, expands to 2,241,151 bytes (before
filesystem overhead), and the current static tree occupies 8,085,504 bytes.
The release guard now refuses writes below 64 MiB on the stage, static and
backup filesystems. This is a deployment minimum for this patch, not an
operational free-space target for the shared host.

After owner-authorized retention cleanup, Main preflight measured 1,958 MiB
available. Archived inactive Jupiter releases and superseded backups to the
ignored local retention directory before removing them from Main. The active
release and `unified-20261105` were retained because the active node_modules
links depend on the latter. No Arandi or database files were changed.

Main Web publication then passed: the deployed index matched Preview
(`16e1dea3de74f579d89a0540895142b2daf6d58e46d03cbb326d910d19b604a2`),
all 31 assets were verified, API reported ready, and Arandi returned HTTP 200.
The current rollback backup is `/srv/jupiter/backups/ux-20261212-022ad42-before.tar`.
The former rollback tar was downloaded, checksum-verified and catalogued in
the ignored local archive before removal; only the current tar remains on Main.
Human acceptance remains pending.

### Preview Personal end-to-end — 2026-12-12

Enabled SMTP temporarily through a runtime drop-in for
`jupiter-ip-preview-api` only. A loopback-only SMTP inbox accepted the exact
synthetic recipient and did not relay mail. The endpoint reported valid
configuration; actual delivery was independently confirmed by the received
message. Neither credentials nor verification links are in repository evidence.

On the actual Preview origin, Edge verified public registration, SMTP
`DELIVERED`, no workspace membership and HTTP 403 before verification,
confirmation through the link and button from the SMTP message, then fresh
login and redirect into the active Personal workspace. The account had one
membership (`PERSONAL`, `REQUESTER`) and was not a Platform Admin. Personal
tickets/services passed Persian RTL and no document overflow at
375/768/1024/1440. Logout revoked the refresh session (HTTP 401 on refresh).
Two preliminary runner attempts did not complete the UI route assertions;
the final run waited for the actual redirect and mounted shell before checking
the Personal routes. No payment or other tenant data was used.

Removed the temporary runtime SMTP drop-in and service/capture files and
confirmed the prior Preview readiness (`DELIVERY_DISABLED`) was restored.
This verifies the SMTP acceptance path; no permanent external Preview mail
relay was configured. Main was not contacted or changed in this test.

Implementation details:
`UX_SAFETY_P0_20261201.md`, `UX_ADMIN_LAYOUT_20261201.md`,
`UX_WORKFLOW_20261201.md`, `UX_HELP_PERFORMANCE_20261201.md`.
