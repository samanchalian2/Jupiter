# Changelog

## 2026-12-13 — GOAL-059 staging preparation

- Revalidated staging DNS and strict HTTPS; no deployment or changes to Main,
  Arandi or Preview runtime. Prepared workspace-aware image recipes and a
  non-deploying image CI gate. See `docs/GOAL_059_EVIDENCE.md`.

## 2026-12-01 — integrated UX Web published

- Preview authenticated admin and independent real role fixture passed; copied
  the same Web build to main with verified assets and protected backups.
- No shared service, application API, production data or schema was changed.
- Recorded test coverage and remaining manual/Preview acceptance boundaries.

## 2026-12-01 — Help, knowledge and route performance

- Made Help readable, linkable and recoverable; used the same safe renderer
  for contextual Help, knowledge and the authorized authoring preview.
- Separated knowledge reading and editing and deferred secondary route code.
- Validated production-build Help/knowledge behavior and measured ticket/admin
  entry before and after without changing API or publication policy.

## 2026-12-01 — report and daily workflow UX

- Validated report dates, kept exported CSV and displayed data aligned, and
  added a daily data table; protected the current dataset from late responses.
- Moved the notification badge to server unread state; separated search status,
  isolated account state, and reflowed the small multi-workspace header.
- Distinguished setup readiness, role and blockers, with explicit denied/not
  found guidance and no tenant or permission changes.

## 2026-12-01 — administrative UX layout

- Separated list/filters, contextual review, creation, and advanced workspace
  actions. Moved member editing out of table rows; split password from profile.
- Split SLA policy, calendar and automatic assignment; kept the current routes,
  permissions and palette. Native modal behavior now applies to the mobile drawer,
  admin editors and sensitive confirmations.
- Added four-page before/after browser fixtures and membership filter coverage.

## 2026-12-01 — UX remediation P0

- Distinguished public replies from internal notes and removed file selection
  and upload from note submission; kept separate channel drafts.
- Preserved failed files after ticket or reply commit for attachment-only
  recovery. Guarded Assist selection and reported refresh failure separately
  from committed mutations.
- Added asynchronous regressions and a headless Browser fixture; reused the
  project's disposable loopback migration/test runner for release verification.

## 2026-10-27 — GOAL-070 implemented / Preview accepted

- Added membership-independent applicant route/entry, honest delivery states and
  safe configuration/outcome diagnostics; local-test inbox stays development-only.
- Added atomic/idempotent SETUP + initial owner/admin provisioning and ownerless
  Platform projection; preserved quick-active and existing tenant lifecycle.
- Restored SLA policy editor, account-scoped filters/result guards, Wizard skip
  counts, Persian owner label and tickets/new composer compatibility.
- Added first-login password challenge/version invalidation and migration074;
  existing users default unrestricted. Actual compiled HTTP regression tests added.
- Updated Help/guide sources and prepared Preview-labeled PDF (not public release).
- Full API gate found two old Worker test synchronization defects; fixed async
  503 fallback observation and complete aggregation draining without dropping checks.
- Preview migration/restore and authenticated Saba acceptance complete at four widths.
  Additional actual-Preview fixes: HTTP-compatible request keys, router-reactive
  Wizard administration, bounded owner select and safe non-Platform denied route.
- API191 pass/2 optional skipped; Web60 pass, typechecks/builds/diffcheck pass.
  Two orgs/three users and temporary credentials cleaned; original Saba fingerprints
  and co-hosted Arandi unchanged. Six runtime Help revisions retained.
- Main/Arandi guide publication excluded; no next Goal. Actual Git delivery/CI
  recorded in the final handoff. Full evidence: docs/GOAL_070_EVIDENCE.md.
- Runtime3cd85c4 pushed, exact remote verified, CI40453875707 SUCCESS; Preview286
  source files match it. Backup comparison87 original tenant tables unchanged;
  overdue5141 normal Worker alert timestamps/Audit/notifications advanced and retained.

## 2026-10-25 — Website guide/PDF maintenance after GOAL-069

- Corrected independent-use instructions/FAQ/card/journey and organization signup
  entry; added product reporting, safe offline behavior and authorized monitoring.
- Published synchronized guide and27-page embedded-font PDF at existing Arandi
  URLs, with protected rollback and no database changes. Scoped source overlay,
  PDF renderer and content regression check retained in repository.
- Website54 tests/typecheck/Turbopack production build and public four-width RTL/
  overflow/TOC/disclosure checks pass; exact public PDF hash verified. Previous
  releases/backups retained; task-created transfer archives cleaned up. Evidence:
  docs/WEBSITE_GUIDE_REFRESH_20261025.md. No next Goal/cross-chat transfer.

## 2026-10-24 — GOAL-069 owner-authorized deployment

- Deployed exact fe64140 runtime to preview and canonical main using the same
  Linux-built artifact; existing Jupiter data retained,73→84 forward migrations.
- Protected backups plus outside-host encrypted copies; actual preview restore/
  migration rehearsal/cleanup. Previous releases and environment rollback kept.
- Explicit audited existing-admin bootstrap, distinct environments, encrypted
  approved AI configuration and eleven supported runtime Help publications.
- Authenticated browser Hub/Help/Platform checks, readiness200 and anonymous401;
  Arandi unchanged/active200. Main disk2.9GiB/93% used recorded, no cleanup.
- docs/GOAL_069_DEPLOYMENT.md records exact verification/limitations. No next
  Goal, production fixture suite or formal GOAL-059 completion claim.

## 2026-10-24 — GOAL-069 final LOCAL acceptance verified

- Reconciled original1–73/A–I/all32 DoD and47 Evidence fields against source and
  actual execution. Existing handler verified over real local TLS/hostname;
  negative untrusted/wrong-host handshake denies before HTTP, authorized batch
  ACK/replay one SQL row, synthetic key/cert removed/no OS trust changes.
- Explicit actual HTTP ADMIN/OPERATOR/ANALYST/VIEWER matrix verifies scoped reads,
  human mutations/AI request/admin-only config, foreign/revoked denial and actor
  Audit with zero provider calls. OpenAPI stale administration wording corrected.
- Final all-flags56046 TERMINATED0:513 tests(180API/40Web/99 SDK-core-adapters/
  156 server/38 Console),all builds/lint/typechecks/84 migration rehearsal/native/
  performance/real external clients/actual compiled host+Web/BOTH scripts pass.
- Cleanup84/27 tables/zero fixture DBs+roles/attempts/TLS dirs, unchanged100000
  policy,11 runtime Help/public reader/mapping verified. No runtime edits afterward.
- NEXT_TASK consolidated to independent owner review; prior failed checkpoints
  retained in Evidence/Git, not live tasks. Normal final delivery/CI attestation
  follows; no deployment, next Goal or GOAL-059 completion claim.

## 2026-10-24 — GOAL-069 retained Issue impact (IN PROGRESS)

- DEC-065 adds exact scoped retained-cohort Issue impact, not100 displayed
  Events; preserves lifetime counters/Incident snapshots. Red→green123-row/
  2-actor/24-feature bounded20/deletion/tenant-free/current-grant HTTP proof.
- Compact native Persian panel/UTC/no JSON dump, OpenAPI7/Console38;508-test
  final-source full gates/BOTH scripts and actual host+Web/four widths pass.
  Fresh375/1440 images inspected; no runtime change after gate.
- QC command audit found optional Python/C# branch was not enabled in recent
  serial gate. Corrected claims and added explicit PASS/NOT_EXECUTED reporting;
  rebuilt C#0 warnings/errors, actual flagged child-process follow-up passes.
- Runtime concepts3/severity3/Console9 Help revised/read, older history preserved.
  Versioning policy now explicit; initial47-section index refreshed against
  actual source/counts. Cleanup84/zero fixtures/zero attempts/enabled100000 pass.
- Scoped delivery pending; A15 HTTPS verification/stale metadata and remaining
  final audit open. No preview/main deployment/next Goal/user-file changes.

## 2026-10-23 — GOAL-069 observed Incident impact (IN PROGRESS)

- Final-source serial98541 TERMINATED0:505 tests/all gates/BOTH fault scripts
  pass. Actual compiled host/Web/four-width/reference/performance/rehearsal run;
  fresh375/1440 screenshots inspected. Runtime Incident Helpv5 published/read,
  cleanup84/zero fixtures/zero attempts/enabled100000/optional-null verified.
- Scoped delivery pending; A14 Issue-impact source gap and remaining44–73/A–I/
  all47 audit still open. No deployment/next Goal or post-gate runtime edits.

- Prior cleanup commit32493f3 actual CI40005956276 completed SUCCESS.
- DEC-064 fills section13 gap with exact tenant-bound rule-time observed users/
  tenants/explicit features and UTC first-last span; no migration/backfill or
  invented downtime/priority. Legacy unknowns remain unknown.
- Red→green real SQL/HTTP snapshot stability and isolation; OpenAPI6, Console37,
  typechecks and actual native Incident four widths pass.375/1440 screenshots
  inspected; no document overflow. Full final-source gate currently active.
- Persian Help source updated; runtime slug-only publication and scoped delivery
  still pending. Original audit11–30 recorded, remainder still open. Local only.

## 2026-10-23 — GOAL-069 operational ceilings QC checkpoint (IN PROGRESS)

-499-test full functional release, builds/lint/typechecks/rehearsal/native/
 reference/performance and both fault scripts pass. Persian denial explanation/
 safe diagnostic code and keyboard far-left cost-table acceptance added.
- Test fixture's global claim assumption corrected using exact generated pending
 job priority/normal bounded claim, not a production queue/cap/auth change.
- Supported LOCAL migration073 applied (84 total), optional defaults null/live
 enabled100000/model/credential presence preserved. Runtime AIv4/limitsv3 Help
 revised/read through normal authorized service. No deployment/provider call.
- Test-only migration log83 replaced by observed executed84; focused actual-host
 recheck3 cases pass with observed84. Cleanup84/zero fixture DBs/zero attempts
 verified. Scoped delivery/remote CI and whole original Goal audit still open.

## 2026-10-21 — GOAL-069 optional operational ceilings (IN PROGRESS)

- DEC-062 migration073, nullable attempt/cost caps, atomic App-wide monthly
  reservation and immutable explicit rate/cost snapshots. UNKNOWN holds retained;
  legacy unpriced history is never zero/revalued. Scoped estimated projections.
- Compact Persian policy controls/report/Help source,34 Console tests;20 focused
  SQL/HTTP/OpenAPI/UTC/retry/concurrency/rehearsal tests pass. Native confirms
  zero-call denial, reload/reset and actual40-micro+UNKNOWN projection at four
  widths. Real120/min window respected after a measured429, no cap weakened.
- Final full release in progress; main DB83 and live100000 budget unchanged.
- Actual previous push1d1259b CI39634632976 now SUCCESS after clean-CI fixes.

## 2026-10-21 — GOAL-069 clean-CI relevance remediation (IN PROGRESS)

- CI now builds before checking and provisions only isolated ephemeral PostgreSQL.
  Actual remote run reached mandatory persistence/API tests, finding an existing
  fresh-seed Help ranking defect instead of silently skipping DB acceptance.
- DEC-063 generic exact-domain ranking regression red/green;13 Help tests pass.
  Original Persian expected results preserved, no slug boost or audience change.
- A12 pure helper/schema/rehearsal6 selected tests pass, but actual enforcement/
  UI/contract/full gates are pending and local operational database unchanged.

## 2026-10-21 — GOAL-069 Live Monitor context (IN PROGRESS)

- DEC-061 opt-in bounded related-Issue projection; legacy Event API unchanged.
  Live table separates Event times from lifetime Issue counts/first-last.
- Real native pause/resume and open-detail survival pass at four widths;
  SQL/HTTP/OpenAPI7,Console32 and compiled-host3 cases pass. Final-source serial
  482-test release/all gates/both fault scripts pass. Visual date/Details/severity
  widths corrected/asserted; Help v8/readback and zero-fixture cleanup verified.
- Diagnosed actual prior push-CI lint failure: missing workspace dist. Workflow
  builds topologically before checks; new remote result still to verify.
- DEC-062 optional operational caps recorded before implementation (A12 open).
- A12/full original audit remain open; no target deployment/live AI mutation.

## 2026-10-21 — GOAL-069 seed-bound correlation (IN PROGRESS)

- DEC-060 adds61st operation: exact authorized Event TRACE/REQUEST evidence,
  concrete seed tenant even for all-tenant viewers, bounded chronological pages,
  truthful missing-ID result. No migration/provider/tracing infrastructure.
- Lazy Console drill-through, accessible selector and readable inner-scroll table.
  Focused SQL/HTTP/full OpenAPI/native8 and actual authenticated Jupiter real
  failed-ticket Browser+Server chain acceptance pass at four widths. Failed fixture
  labels/list waits/backlogs documented without weakening auth/worker limits.
- Console Help v7 published/read locally; final serial full gate in progress.
  A11 Live Monitor Issue context/A12 optional operational caps/full audit remain.
- First full gate exposed newest25 fixture assumption; actual UI paging finds
  exact seed on page2/40 and all host cases pass. Second478-test full gate passes.
  Subsequent accessibility red measured outer summary22px; semantic class fix
  measures44px/four widths/Enter. Final-source third478-test full gate and both
  isolation scripts pass; zero fixture DBs/RESERVED and unchanged100000 budget.

## 2026-10-21 — GOAL-069 Investigator controls (IN PROGRESS)

- DEC-059 exposes existing bounded frequency/output/context/concurrency controls;
  real actor Audit records safe effective limits. No new API/migration/provider.
- Actual old-App completion defect reproduced and guarded for save/analyze/
  reconciliation. Focused real HTTP/native green3 and Console30 tests pass;
  four-width/reload/revocation/held400/201/UNKNOWN reconciliation exercised.
- Help v3 published/read. Final476-test release/build/lint/typecheck/migration/
  native/reference/performance and both isolation scripts pass; cleanup zero
  temp DBs/RESERVED and unchanged100000 budget. A09/full audit not waived.

## 2026-10-21 — GOAL-069 recent Incident notes (IN PROGRESS)

- DEC-058:reproduced fresh human note hidden after105 activities; dedicated
  newest100 notes and newest100 activity fix with stable ordering/RLS/no migration.
- Focused SQL/HTTP/contract/native saturation/immutable-read digest checks pass.
  Embedded Platform actual acceptance passes with real section search parameter,
  reload/return/native Back/four widths; Help v4 published/read. First disposable
  host readiness failed before tests; unchanged-timeout retry passed, cause unknown.
  Final serial472-test full release and both standalone isolation scripts pass;
  post-gate83 migrations/zero fixture DBs/zero RESERVED/unchanged100000 budget.
  No live data/provider or target deployment. A08/A09/full audit remain open.

## 2026-10-20/21 — GOAL-069 independent Incident workspace (IN PROGRESS)

- DEC-057 strict portable addressable fragment/separate page; readable required
  sections, retained timeline100, narrow Audit100, AI20, current manage/lifecycle,
  exact assignee and real context. No migration/new endpoint/permission grant.
- Actual SQL/HTTP/OpenAPI and independent native navigation/human/late/current
  grant/security/four-width pass. Initial control role503 corrected with exact
  RLS-first read and same-transaction narrow control projection. Test Back-option
  readiness race corrected; visual ISO bidi and success notice fixed.
- Actual authenticated Jupiter/App/compiled-worker direct-link/reload/four-width
  acceptance passes; Incident Help v3 published/read locally. Final serial472-
  test release/build/lint/typecheck/native/reference/performance/migration/fault
  scripts pass. Failed broad runs documented:fixture line restored and explicit
  DB-observed whole-cohort windows plus real500us inclusive boundary test added,
  counts/product logic unchanged. Cleanup83/zero temp DBs/zero active attempts,
  enabled100000 budget unchanged, shared hosts stopped. A08/A09/A10/full original
  audit remain; no whole-Goal completion or target deployment.

## 2026-10-20 — GOAL-069 bounded Issue Explorer remediation (IN PROGRESS)

- DEC-056: enum-only global sort/group, full-result bucket counts, status filter,
  retained affected-release projection; existing Issue release/category controls
  now actually match the same scoped event. No migration/new operation.
- Pure/SQL/HTTP/full OpenAPI and native RTL/four-width/keyboard/human commands/
  actor Audit/old-sort response acceptance pass. Failed selector/batch-fixture
  attempts documented; no weakened limits/assertions. Mobile visual QC fixed
  compressed columns despite earlier no-overflow pass.
- Console Help v6 published/read locally. Full final467-test release gate,
  builds/lint/typechecks,migration/native/reference/performance and fault scripts
  pass. Cleanup verified:83 migrations,no temporary DBs/active AI attempts,
  unchanged enabled100000 budget; shared hosts stopped.
  independent Incident workspace and full-spec audit remain. No target deployment.

## 2026-10-20 — GOAL-069 supported App access/integration key controls (IN PROGRESS)

- DEC-055 adds six whole-App ADMIN operations and own identity to Registry (60 total),
  safe paged projections, explicit scope/active identity, immutable history/Audit,
  host-managed protection and atomic integration rotation/revocation.
- Three real SQL/HTTP fixtures/full contract traversal pass; native core grant/key
  workflow passes but refresh-details and eager request amplification required
  remediation. Final-source serial LOCAL gate passes 462 tests, build/lint/typecheck,
  native/reference/performance/migration and both fault scripts. First broad run
  failed stale negative OpenAPI assertion; corrected explicitly and fully rerun.
- One-time masked in-memory key; lazy compact Console, no auto-copy/retry/storage.
  Generic dispatch and dedicated Nest Browser mint now enforce no-store; actual
  host assertions added. No live credentials or target hosts changed.
- Help v5 published/read through supported local service. Cleanup: 83 migrations,
  no temporary DBs/active AI attempts, enabled 100000 budget unchanged; shared
  hosts stopped. A01 full inventory/A07/full scope audit remain, Goal IN PROGRESS.

## 2026-10-20 — GOAL-069 Console command completion isolation (IN PROGRESS)

- Actual delayed committed rule PUT reproduced an old-App success notice in the
  newly selected App; native regression fails before implementation.
- Shared UI-only command ownership guards current scope/latest command/unmount;
  detail/create/rule and CSV completion paths discard obsolete results.
- Four unit cases and expanded native committed-rule/400/CSV/create/detail-close
  cases pass. Broad gate failed during overlapping package rebuild/comparison
  navigation; serial final-source repeat passes all 456 tests/build/lint/typecheck
  and both fault scripts. Cleanup verified; shared local hosts remain stopped.
  No API/migration/security weakening.
- A01 and full requirement audit remain open; no target promotion.

## 2026-10-20 — GOAL-069 effective ingestion and sampling (IN PROGRESS)

- DEC-054, strict versioned policy API (53 operations), existing JSON member and
  atomic actual-actor Audit; whole-App ADMIN only, no migration.
- Actual source/category gate, deterministic ID sampling, severe bypass and
  prior accepted receipt precedence; no event/job for terminal exclusions.
- Browser/Node exclusions no longer count as failure/drop/recovered delivery.
  Unit/SDK, real SQL/HTTP/OpenAPI and focused native policy UI acceptance pass.
- Responsive same-theme form and stale-policy-response coverage added. UUID-case
  hashing corrected/tested during review; final-source 452-test release gate,
  builds/lint/typechecks and both fault scripts pass. Fault scripts use temporary
  strict-port Vite fixtures instead of assuming shared Web 5174 is running.
  Cleanup verified; shared local service readiness still not claimed.
  Applications Help v4 published locally/read through the public audience service.
- A01/full audit remain open; no Preview/main, live Jupiter policy or budget change.

## 2026-10-20 — GOAL-069 explicit Registry lifecycle configuration (IN PROGRESS)

- DEC-053 adds three documented whole-App ADMIN operations for configuration and
  explicit environment status. IDs remain stable; no schema or evidence deletion.
- Supported Persian Console workflow, reason/confirmation, selected environment
  refresh and stale-response containment; native four-width acceptance passes.
- Real HTTP/SQL tests verify disabled existing credentials, history, scope denial,
  real Audit and rollback on Audit failure; all 51 public operations exercised.
- Decoupled long-title Browser assertion from optional performance fixture;
  corrected explicit select accessible naming, not its assertions/timeouts.
- Full LOCAL 445-test release gate/build/lint/typecheck and both fault scripts
  pass; final screenshots inspected, fixture cleanup verified. Shared local
  API/Web listeners are absent and startup was policy-rejected (not bypassed);
  disposable host acceptance is not live readiness. Budget remains 100000.
- Policy/sampling and access/credential workflows remain A01
  work; no preview/main host promotion, provider/budget or business-data change.

## 2026-10-20 — GOAL-069 full Overview evidence panels (IN PROGRESS)

- DEC-052 extends existing Overview with critical issues, explicitly observed
  health, recent releases, high-impact problems and persisted AI summaries.
- Exact cohort/current-state semantics, bounds, tenant/current-grant revalidation
  and no-provider-on-read preserved; Persian compact panels add no navigation.
- Real SQL/HTTP fixture passes filters/unknown/tenant/revocation/release-bound
  checks; Console 16/OpenAPI 5 tests/typechecks pass. Screenshot review corrected
  squeezed/mobile long-text rows; native 44px/Enter/full-content/internal-scroll
  and four-width RTL/no-overflow acceptance pass. Console Help v5 published.
- Final full LOCAL 444-test release gate/both fault scripts pass; cleanup,
  readiness, owned listeners and 100000 budget remain unchanged.
- A01 and full requirement audit remain open. No schema/accounting/deployment.

## 2026-10-19 — GOAL-069 scoped automatic recovery notifications (IN PROGRESS)

- DEC-051 adds probe-success/authenticated-activity hints with current scope,
  coalescing, two-second throttle, backoff preservation and lifecycle cancellation.
- Jupiter fetch notifies without awaiting or retrying business work; stale/self
  calls excluded. SDK 46/Web fetch 14 focused tests/typechecks pass.
- Native no-start/no-manual-flush recovery passes for both triggers. Full LOCAL
  440-test/build/lint/typecheck/Browser/client/performance/migration gate and
  both fault scripts pass; cleanup/readiness/owned listeners/budget unchanged.
  No schema/provider/commercial/deployment change. A01/A05/full audit remain.

## 2026-10-19 — GOAL-069 configurable monitoring cadence (IN PROGRESS)

- DEC-050 adds bounded deployment-owned rule evaluation interval with one-minute
  default and safe fallback; independent maintenance/AI cadence preserved.
- Rule failures are contained and attempts throttled. Three unit tests/typecheck
  pass; actual compiled API/worker accepts HTTP events and creates two successive
  incidents 10012ms apart with a 10000ms setting, isolated disposable DB cleaned.
- Full LOCAL 432-test/build/lint/typecheck/Browser/client/performance/migration
  gate and both isolation scripts pass; actual full host repeats cadence at
  10048ms, cleanup/readiness/listeners/100000 budget unchanged.
- Registry/recovery triggers/Overview and full audit
  remain open; no deployment, schema, provider or commercial changes.

## 2026-10-19 — GOAL-069 bounded Browser retention (IN PROGRESS)

- DEC-049 records additive event/feedback offline retention configuration,
  defaults/bounds, enqueue-time immutability and unchanged diagnostic policy.
- Four new red→green/configuration/isolation tests; SDK 41/typecheck pass.
  Native IndexedDB real-time expiry/default-policy reload passes with zero SDK
  credential/transport calls and zero persisted expired rows. Full LOCAL
  428-test/build/lint/typecheck gate and both fault scripts pass; cleanup healthy.
- No schema/wire/provider/tenant authorization change or deployment. Remaining
  requirement findings stay open.

## 2026-10-19 — GOAL-069 actual requirement audit (IN PROGRESS)

- Recorded concrete incomplete Registry/SDK/cadence/Overview requirements;
  green subset tests and the evidence index are not accepted as full delivery.
- Reproduced and fixed metrics-only checkpoint failure switching the data queue;
  immutable diagnostic retry and original event persist without closing storage.
- New red→green regression; full LOCAL 424-test/build/lint/typecheck gate and
  both fault scripts pass; cleanup/readiness/owned listeners unchanged.
  No new public contract, schema, architecture or target deployment.

## 2026-10-19 — GOAL-069 actual authenticated Web acceptance (IN PROGRESS)

- Real Web/Vite and compiled API now verify normal requester login/manual ticket,
  automatic Browser/SERVER trace and one OPEN write despite Hub network abort.
- Native IndexedDB preserves same event ID; automatic replay/ACK cleanup passes.
  Composer/detail RTL/no overflow at four widths; synthetic screenshots inspected.
- Corrected fixture ordering/count and sibling-event wait assumptions; ensured
  normal logout finally on failures. Full LOCAL 423-test/build/lint/typecheck/
  Browser/client/performance/migration gate and both fault scripts pass; cleanup
  and listener continuity confirmed.
  No shared tenant, production source, provider, secret file or target deployment.

## 2026-10-19 — GOAL-069 actual AppModule/API process (IN PROGRESS)

- Added disposable actual compiled-main bootstrap with real password/JWT/session,
  tenant denial, failed draft→event→Issue and manual submit during Hub SQL outage.
- Actual SDK timer and Hub worker recover one event without duplicate ticket or
  commercial effect; normal refresh sessions are revoked afterward.
- Full LOCAL gate passes 422 tests/builds/lint/typechecks, actual Browser/client/
  performance/migrations and both Browser fault scripts; cleanup confirmed.
  Harness expectations
  corrected for empty authorized discovery and item-level retryable HTTP 200.
  No production contract/role/tenant/deployment change; broader acceptance open.

## 2026-10-19 — GOAL-069 React diagnostic isolation (IN PROGRESS)

- Reproduced capture throw/unhandled rejection and mounted startup UI loss.
  Provider, route effect and ErrorBoundary now isolate diagnostics/cleanup.
- Five focused tests and sixteen native Edge mounted recovery/lifecycle cases
  pass at 375/1440, RTL/no overflow and preserved route-change form input.
- Replaced names-only required Evidence list with 47 path/test/result/limits
  entries; broader acceptance remains explicit. Full LOCAL release gate passes
  421 tests/builds/lint/typechecks, actual Browser/client/performance/migrations
  and both fetch/React fault scripts; cleanup and listener continuity confirmed.

## 2026-10-19 — GOAL-069 Jupiter fetch failure isolation (IN PROGRESS)

- Five red regressions verify observer faults could alter business requests.
  Isolated preparation/callbacks now preserve one dispatch and exact outcomes;
  failed identity lookup suppresses telemetry, async errors are contained.
- Eleven focused Web tests/typecheck and actual native Edge/loopback HTTP pass;
  six writes commit once, native abort preserved, no unhandled/page errors.
- Full LOCAL gate passes 418 tests/builds/lint/typechecks and real Browser/
  reference-client/performance/migration acceptance; cleanup/listeners unchanged.
  No auth/API/provider/schema or target-host change; full
  authenticated host/process and final requirement audit remain open.

## 2026-10-19 — GOAL-069 queued intake recovery / timer outage (IN PROGRESS)

- Added four real queued HTTP intake recovery paths with invalid-output retry,
  single-unit settlement, one voice transcription and explicit-only ticket submit.
- Actual unchanged Node SDK timer encounters loopback 503 while business work
  completes; automatic recovery sends queued worker events without drops.
- Full LOCAL gate passes 411 tests/builds/lint/typechecks and real Browser/client/
  performance/migration acceptance; cleanup and owned listener continuity pass.
  No production contract,
  migration, external provider or deployment changes; broader acceptance remains.

## 2026-10-19 — GOAL-069 offline lifecycle / storage writes (IN PROGRESS)

- Added actual Edge offline Feedback/lost-ACK/backoff/expiry/forged/foreign
  partition and real quota scenarios with a twenty-case section-57 map.
- Proved and fixed retry-bookkeeping storage rejection escaping consumer flush;
  DEC-048 uses existing bounded memory fallback while preserving IDs/scopes/TTL.
  Five new SDK regressions pass, without pretending unavailable disk is erased.
- Clarified public Help and reference logout wording; one supported local Help
  runtime revision is published. Full LOCAL gate passes 411 tests plus builds,
  lint/typechecks, real Browser/reference-client/performance/migration checks.
  Zero temporary acceptance DBs/active AI reservations after cleanup; configured
  monthly input+output budget remains 100000. No external promotion/completion.

## 2026-10-19 — GOAL-069 explicit multi-product comparison (IN PROGRESS)

- DEC-047/read-only comparison joins explicit authorized scopes without global
  privileges, partial results, double-counted products or AI/customer charges.
- SQL/HTTP/OpenAPI test exact rates, ten targets, body filters and real grant
  revocation. Console uses explicit add/remove selections and stale-response
  cancellation; independent four-width Edge confirms workflow and late discard.
- Fixed reference Vite fixture port fallback; actual strict ephemeral port leaves
  the product preview/API untouched. Console table changes reuse the same cohort;
  real Browser request counting confirms no redundant reads. Scoped retention
  helper fixes its one-claim assumption without changing deletion/lease rules.
- Full gate passes 406 tests/builds/lint/typechecks/real Edge/Python/C#/offline/
  performance/83-migration rehearsal. Console Help locally revised/published with
  history intact. No external deployment or whole-Goal completion.

## 2026-10-19 — GOAL-069 scoped analytics projection (IN PROGRESS)

- Added DEC-046, read-only scoped aggregate endpoint and strict 47-operation
  executable OpenAPI; ten real report types replace overview reuse in Console.
- Real SQL/HTTP isolation/rate/resolution/cap/unknown/UTC tests plus four-width
  authenticated independent Edge pass focused checks. Fixed accessible label,
  mobile column wrapping and test backlog/nonenumerable-connection-copy defects.
- Revised and locally published only observability-console Help, preserving
  history. Multi-product ranking/representative analytics load/full host audit
  remain. Final full release gate passes 402 tests plus all build/lint/typechecks,
  real Edge/Python/C#/offline/performance and 83-migration rehearsal. Not whole
  Goal acceptance; no Preview/main deployment.

## 2026-10-19 — GOAL-069 real provider-failure/metering acceptance (IN PROGRESS)

- Real queued review/text/voice services execute loopback HTTP 503s in the
  disposable 83-migration DB: failed actions release, retry holds one action,
  legacy audio stays noncommercial, manual submit and review recovery work.
- Actual SDK/HTTP/SQL outcomes aggregate to Issues; private provider body absent.
  Explicit-port fixture is cohort-isolated rather than assuming an empty table.
- Identified concrete section-43 analytics breadth gap; do not equate overview/
  CSV with required rankings/distributions/resolution reports. Goal stays active.

## 2026-10-19 — GOAL-069 failure-isolated logical sampling (IN PROGRESS)

- Recorded DEC-045 and isolated failures per scope with rotating bounded cursor,
  nonblocking lock and local SQL/work budgets; hourly snapshots/schema unchanged.
- Removed sampling wait from the shared host drain; coalesced passes and awaited
  completion during shutdown instead of abandoning DB work after a Promise race.
- Real PostgreSQL timeout/recovery and healthy progress plus unit lock/budget/
  cursor/coalescing/shutdown tests pass. No fake zero values or raw failure logs.
- Final full Goal/provider/host/security audit remains; no external deployment.
- Complete release gate passes 399 tests, builds/lint/typechecks, real Edge/
  Python/C#/offline/performance acceptance and 83-migration rehearsal.

## 2026-10-19 — GOAL-069 queued AI/voice/intake Worker observation (IN PROGRESS)

- Connected the actual drain's scoped operations and caught failure outcomes to
  existing background observation; replaced raw-stack catch with fixed logging.
- Preserved original AI service result contract/metering/retry behavior; read
  persisted AI/intake state only for diagnostics with failure-isolated queries.
- QC corrected unsupported metadata key that would reject outcome events.
  Seven focused queue tests and real SQL/HTTP integration verify accepted scope,
  retry/dead-letter metadata, continuation and no provider call in that fixture.
- Real provider-failure settlement, sampler outage fairness and final audit remain.

## 2026-10-19 — GOAL-069 HTTP adapter failure-isolation checkpoint

- Made NestJS observation best-effort across context setup and completion/error
  capture so it cannot replace or duplicate a business HTTP execution.
- Added expected-rejection and controlled cross-domain operation classification
  coverage. Expected 403 responses stay non-critical; unexpected failures retain
  operation identity without changing the original exception.

## 2026-10-19 — GOAL-069 real lifecycle Worker service integration (IN PROGRESS)

- Added disposable fully migrated product DB acceptance with actual lifecycle,
  commercial and directory services, rather than controlled service ports.
- Proved real SQL failure → Node SDK/authenticated HTTP → stored WORKER event/
  Issue and successful next-cycle recovery, plus precise generated DB/role cleanup.
- No shared business role/data, real AD/provider or target host changes. Separate
  AI/voice/intake Worker/process breadth and final specification audit remain.
- Fixed composed acceptance fixture cleanup: drain actual retention leases over
  all 120 added scopes and aggregate target continuation counts, rather than
  assuming the first 50 jobs contain the measured target. Product policy unchanged.

## 2026-10-19 — GOAL-069 actual write failure-isolation checkpoint

- Extended the actual Ticket controller/actor/service host measurement with an
  authorized saved-view write while the SDK queue is full.
- Verified HTTP 201, exactly one scoped database effect, one telemetry drop,
  zero Hub/provider calls and exact fixture cleanup. Instrumentation cannot
  block or duplicate this tested Jupiter write boundary.

## 2026-10-19 — GOAL-069 bounded storage-sampling checkpoint

- Extended disposable performance acceptance to 120 additional environments,
  proving bounded 100/20/0 progress and exactly one hourly sample per scope.
- Recorded an actual 1,230.39ms local scheduler sequence under a 30-second
  regression deadline and isolated the scale cohort from later retention/AI
  measurements. This is logical-row/local evidence, not a production SLO.

## 2026-10-19 — GOAL-069 actual lifecycle Worker capture checkpoint

- Routed Jupiter's real subscription, commercial-provisioning and directory
  Worker stages through the reusable observation adapter without changing their
  order, fail-fast behavior or next-cycle retry.
- Added trusted automation/tenant attribution, sanitized fixed-field fallback
  and exactly-once business execution when instrumentation fails before or
  after context entry.
- Added stage-by-stage product tests plus generic adapter failure-isolation
  coverage. Focused adapter/API suites and typechecks pass. GOAL-069 remains in
  progress pending its broader security/performance/browser/final audit.

## 2026-10-19 — GOAL-069 concurrent and product-boundary measurements (IN PROGRESS)

- Added actual overlapping HTTP ingestion/leased aggregation with per-event
  dispatch-to-commit timing and exact job/Issue occurrence assertions.
- Added alternating baseline/observed actual ticket queue HTTP read-path fixture
  with production interceptor/resolver/JWT/membership services, nonempty identical
  results, saturated telemetry continuity and unauthorized membership denial.
- Preserved explicit measurement limits; no live config/role/provider changes.
  Larger-scale sampling and full host/Worker/specification audit remain.

## 2026-10-19 — GOAL-069 full-limit Browser offline and batch remediation (IN PROGRESS)

- Added real authenticated reference/Edge default-capacity IndexedDB measurement,
  actual offline/reload/renewal and distinct SQL delivery for count/byte limits.
- Fixed both SDKs' byte-unbounded batches; exact UTF-8 request size and count
  are now bounded together. Tests observe failed requests as well as responses.
- Avoided empty diagnostic-journal rescans and optimized email masking without
  weakening policy, proved by golden/generated parity and long-frame regressions.
- No architecture/migration/provider changes. Full workflow/scale/host audit remains.

## 2026-10-19 — GOAL-069 LOCAL performance measurements (IN PROGRESS)

- Added disposable PostgreSQL/real HTTP load acceptance for ingestion, leased
  aggregation, dashboard, logical sampling, retention and AI scheduling.
- Measured and removed O(queue length) repeated serialization in Node capture;
  incremental exact byte accounting preserves limits and all existing contracts.
- Added byte-budget reclamation tests and repeatable saturated-queue benchmark.
  Evidence records actual local timings/resources and explicit scope limitations.
- Browser offline scale, main workflow overhead, sampling fairness/deadlines and
  full host/Worker/specification audit remain; no target-host promotion.

## 2026-10-19 — GOAL-069 Persian Help and local host acceptance (IN PROGRESS)

- Added eleven registry-validated Persian monitoring guides, runtime publication
  with the existing authorized actor, preserved history and unchanged non-Hub
  articles. Explicit repeatable slug selection prevents unrelated publication.
- Added Jupiter-only Help adapter to operations, Platform monitoring and Feedback;
  session-safe requests, plain-text rendering, bounded reader and 44px targets.
- Actual Edge/login verifies all guides at four widths, real shell/Feedback,
  private-guide denial, viewport bounds and logout/refresh cleanup. Visual QC
  fixed clipping missed by document overflow alone. Full gate passes 360 tests.
- Continue performance, Worker/host breadth and full A–I audit; no host promotion.

## 2026-10-19 — GOAL-069 automatic diagnostics and self-health Console (IN PROGRESS)

- Added bounded automatic Browser IndexedDB report replay and process-scoped Node
  reporting with expected-scope assertions, throttling, expiry/retry limits and
  old-server compatibility. No credential is journaled and no customer usage
  is charged. DEC-044 documents persistence and best-effort limitations.
- Added source-separated Persian health panel, unknown/null display, 44px refresh
  and scope-state reset. Removed unrelated table/pagination/CSV from this panel.
- Added actual Browser overflow/lost-ACK/reload/one-report and four-width RTL
  acceptance, backend SDK real HTTP replay and cross-App header denial.
- Hardened late body parsing, feedback acknowledgement, retry-write/purge and
  status-read races across account/context/logout/shutdown with regression tests.
- Whole-Goal Help/performance/worker/host/final A–I audit remain; no host promotion.

## 2026-10-18 — GOAL-069 scoped self-metric foundation (IN PROGRESS)

- Added migration 072, fixed immutable health reports, hourly logical storage
  samples, scoped ADMIN projection, SDK report API and bounded retention.
- Server ACK counters have measured provenance; SDK counters stay reported.
  UUID/hash replay, fresh grant checks, count/time/rate bounds and RLS protect
  scope. Out-of-band buffering cannot change a committed ACK.
- Added Browser/Node fixed metric deltas and fixed TTL/rejected drop accounting.
  Added same-batch persistence-outage short circuit without changing replay IDs.
- DEC-043 documents limits. Automatic SDK transport, self-health Console and
  source acceptance remain pending; no full self-monitoring/Goal completion.

## 2026-10-18 — GOAL-069 critical/pipeline detection and external probe (IN PROGRESS)

- Added compatible CRITICAL_EVENT rule/migration 071 and OpenAPI enum extension;
  retain old rule settings. Fixed trusted HTTP 5xx downgrading CRITICAL severity.
- Added terminal pipeline warning repair/dedupe/recursion guard; ordinary retries
  do not alert. Host detection runs before rule evaluation.
- Added generic fixed-field one-minute diagnostic logger, independent bounded
  HTTPS probe and external monitoring runbook, with actual process tests.
- DEC-042 records semantics and remaining self-metrics boundary. No target host
  deployment, full Goal acceptance or Staging monitoring claim.

## 2026-10-18 — GOAL-069 bounded alert delivery (IN PROGRESS)

- Added migration 070, atomic 100-recipient pages and durable 15-second initial
  alert spacing without dropping backlog; protect pending pages from retention.
- Added human-triaged important-feedback alerts and explicit tenant comparison
  before feedback writes. Real DB tests cover 1,006 recipients, replay, pacing,
  denied triage and scope mismatch. DEC-041 records semantics and limitations.
- No Preview/main deployment or whole-Goal completion.

## 2026-10-18 — GOAL-069 real independent Browser acceptance (IN PROGRESS)

- Added independent Browser/React/Node reference consumer with verified-session
  adapter, server-only credential exchange and no Jupiter domain dependencies.
- Added opt-in headless Edge + real PostgreSQL acceptance: native fetch,
  IndexedDB/network/reload, lost committed ACK replay, correlation, Feedback,
  React recovery, scope/identity isolation and controlled evidence-grounded AI.
- Shared Console maintenance verified in four RTL viewports, including explicit
  policy save in disposable fixture only; storage denial degrades to memory.
- Fixed default Browser SDK native fetch receiver bug; added regression test.
  Added explicit accessible Application/environment selector names.
- No new migration, real provider spend, live tenant mutation or host promotion.
  Full remaining Goal scope is still active; no next Goal starts.

## 2026-10-18 — GOAL-069 bounded operational retention (IN PROGRESS)

- Added per-Application policy API and hourly durable maintenance jobs with
  bounded child/history slices, continuation, parent/policy/environment locks.
- Preserved active/recent histories, pending raw aggregation, eligible replay
  receipts, canonical Audit and operational AI ledger; no business-domain purge.
- Added maintenance state/indexes (069), queue/retention-only API and compact
  Console form with reason, range validation and irreversible-effect warning.
- Hardened job complete/fail against altered scope/kind/dedupe; alert enqueue
  rechecks persistence after taking the retention-coordination lock.
- Real DB tests cover scope isolation, bounded continuation, parallel duplicates,
  Audit outage rollback, recent replies, protected ledger and retry idempotency.
  OpenAPI parity expands to 44 actual operations; DEC-040/runbook document safety.
- Applied migration locally only; preflight zero expiry and actual maintenance
  batch zero deletes. Maintenance browser/full self-monitoring remain pending.

## 2026-10-18 — GOAL-069 OpenAPI and independent HTTP clients (IN PROGRESS)

- Added public, rate-limited OpenAPI download with 41 implemented operations,
  distinct bearer schemes, strict request/projection schemas, batch ACK semantics,
  byte/time/scope bounds, safe errors and explicit retry/security guidance.
- Added schema/reference validation and a real HTTP/PostgreSQL test executing
  every documented operation and checking actual requests/responses.
- Added standard-library Python and C#/.NET 10 backend integration examples,
  bounded same-ID retry, redirect denial and safe aggregate-only output.
- Actual external processes recover a lost ACK after commit and replay without
  duplicate persistence; invalid credentials fail and redirect sink sees no call.
- No migration, customer allowance/provider setting or target host changed.
  Full remaining Goal scope is preserved; no next Goal starts.

## 2026-10-18 — GOAL-069 durable operational alert delivery (IN PROGRESS)

- Added migration 068: recipient inbox, composite tenant-safe alert FK, scoped
  principal RLS and restricted read-state update permission.
- Added bounded repair sweep and leased ALERT_DELIVERY jobs; recipient inserts
  and completion share a transaction and repeated delivery cannot duplicate.
- Added authenticated inbox/read HTTP APIs and independent Persian Console UI.
- Added Jupiter NotificationService account source port plus compact operational
  notification entry, independent of tenant memberships and ticket notices.
- Added real PostgreSQL/HTTP authorization, RLS, recipient/read idempotency and
  cross-tenant FK tests; added NotificationService/session-boundary tests.
- Existing explicit 100,000 combined input/output monthly AI token cap retained.
  Full Goal remains in progress; no host promotion or next Goal.

## 2026-10-17 — GOAL-069 human operations controls (IN PROGRESS)

- Added scoped ADMIN unknown-attempt listing and Console reconciliation form:
  explicit counts, verification acknowledgement, reason and no default zeros.
- Added authorized Incident assignment/unassignment and sanitized human notes,
  immutable activity/Audit attribution, related Issue/Feedback and AI findings.
- Real DB tests verify tenant/actor/assignee denial, redaction and Audit;
  Console tests cover invalid/negative/fractional/over-bound token counts.
- Authenticated local browser verified actual unknown attempts and blank/disabled
  reconciliation at 375/768/1024/1440 RTL without document overflow. No fake
  provider count or live Incident mutation was submitted. No host promotion.

## 2026-10-17 — Local GapGPT and explicit workspace administration

- Added independent Investigator persistence (067), AES-GCM Application-bound
  credentials, bounded evidence/provider adapter, atomic monthly combined-token
  reservations, unknown usage holds and validated cited findings. Added UTC
  scheduling, authenticated HTTP configuration/reports/usage and Console panel.
- Owner explicitly selected GapGPT and approved 100,000 tokens/month; configured
  locally, verified model availability and real successful persisted analysis.
  No secret is in tracked files and no customer AI quota/settings were changed.
- Added explicit reversible Personal workspace archive/restore endpoints while
  preserving organization-only compatibility; default list hides archived rows
  and has Personal/Organization filters. Added local-only dry-run/apply utility.
- Archived 34 local extra workspaces, retaining `jupiter-demo`; zero physical
  deletions/user deletions. Archive filter/recovery verified in authenticated UI.
- Fixed product remount during asynchronous Hub SDK initialization by keeping
  the provider wrapper stable; avoids discarded input and duplicate startup work.
- GOAL-069 remains IN PROGRESS; neither target host is deployed or modified.

## 2026-10-17 — GOAL-069 host and Operations UI checkpoint (IN PROGRESS)

- Added restricted control-plane DB role, immutable mutation Audit/Issue notes
  and separately managed host-role mappings through forward migrations 065–066.
- All nine rule scenarios now have real persisted tests, including a negative
  no-release-change regression case. Operational filters, scoped drill-down,
  safe CSV, origin policy and issue actions are executable.
- Added Jupiter Nest/capture/auth adapters, explicit local bootstrap, Browser
  capture and universal authenticated Feedback. Credentials stay in memory;
  queued data is sanitized and logout clears the old identity.
- Added independently reusable Operations UI with host-injected transport and
  a Jupiter Platform entry. Corrected overview filters so metrics/trend/impact
  use one cohort rather than silently mixing filtered and unfiltered data.
- Latest complete gate: 146 API/27 Web/93 Hub tests, builds/lint/typecheck,
  77-migration disposable rehearsal. Local authenticated responsive smoke
  passed; mandatory complete E2E/AI/Help/reference acceptance remains pending.
- Only local Jupiter services/database changed. Existing legal-case Web on
  5173 and both target hosts were left untouched. AI remains disabled.

## 2026-10-14 — GOAL-069 Observability Hub (IN PROGRESS)

- Recorded full owner requirements and DEC-038, preserving GOAL-060 history.
- Added six reusable contract/core/SDK/adapter packages and an independent
  PostgreSQL server foundation for Registry, operational permissions,
  scoped credentials, atomic ingestion and recoverable leased jobs.
- Added local-only forward migration 063 and 19 real PostgreSQL acceptance
  tests using a disposable database; full Hub foundation suite has 59 tests.
- First full release gate passed 146 API/23 Web/59 Hub tests and all builds,
  lint/typechecks. Product hosting/UI/AI/full acceptance are still pending.
- Added isolated operational persistence (migration 064), user-owned Feedback
  HTTP tracking, scope-safe Issue aggregation and initial Rule/Incident/Alert
  workflow. Updated complete gate passes 146 API/23 Web/73 Hub tests and clean
  75-migration rehearsal. Full same-Goal implementation/acceptance continues.

## 2026-10-14 — GOAL-068 Platform Administration UX redesign

- Replaced the flat Platform tabs with URL-backed grouped navigation and a
  mobile grouped selector, plus an operational overview for action-oriented
  counts and recent Audit activity.
- Added shared Persian filter, result-count, no-result and 10/25/50 pagination
  patterns to organization, application, platform-user, AI and Audit views.
- Moved organization actions into a bounded detail panel and changed create
  and Commercial edit forms to explicit progressive disclosure.
- Split the former 13-card Commercial page into five task-oriented subsections
  using explicit component rendering and progressive form disclosure, while
  preserving all APIs, authorization, business workflows and current Jupiter
  theme tokens.
- The complete release gate passed 146 API tests, 23 Web tests, lint/typecheck,
  both production builds and diff validation. Commits `3e37efb` and `78354da`
  were deployed to Preview; authenticated 375/768/1024/1440 acceptance passed
  without document overflow or console warnings.
- Restored the standard application shell around `/platform`: desktop now keeps
  the global Sidebar and mobile keeps its Hamburger/Drawer. Platform-only
  administrators without tenant membership receive the same shell without
  tenant-scoped controls or requests. Web coverage is now 23 passing tests.
- Commits `1730cd3` and `226f3b7` are live on Preview and canonical release
  `226f3b7-platform-shell`. Authenticated mobile/desktop acceptance found no
  horizontal overflow. Jupiter Web/health and the isolated Arandi Web/service
  remained healthy; no API, migration, database or Arandi data changed.
- Corrected both legacy Drawer declarations so RTL mobile navigation is fixed
  to the right edge instead of the left. Commit `c2aeedb` is live on Preview
  and canonical release `c2aeedb-rtl-drawer`; authenticated browser geometry
  confirmed `right: 0`, RTL direction and no horizontal overflow.

## 2026-10-13 — GOAL-067 safe organization deletion

- Added Platform Admin-only reversible organization archival with prior
  suspension, exact-slug confirmation, mandatory bounded reason, explicit UI
  acknowledgement and idempotency.
- Added immutable archive/restore transition history and actor-bearing Audit.
  Archived membership context and tenant APIs are denied immediately while all
  tenant data remains preserved.
- Added separate restore-to-suspended behavior. Personal workspaces and direct
  status bypass are rejected.
- Added Persian responsive controls and Product Help. All 146 API tests, 21 Web
  tests, typechecks/builds, a clean 73-migration rehearsal and diff validation
  passed.
- Commits `c24e73d` and `1b1b667` are live on Preview and canonical release
  `1b1b667-safe-org-archive`. Authenticated RTL acceptance verified the layered
  disabled-by-default confirmation at 648px without horizontal overflow; its
  membership-free temporary organization was removed afterward. Jupiter and
  the isolated Arandi service both remained HTTP 200.

## 2026-10-13 — Platform responsive lists and review workflow

- Converted Platform organization and organization-application tables to
  complete labeled card rows at 900px and below, preventing cropped columns,
  identifiers and actions.
- Replaced the wide Platform tab strip with a compact section selector at
  1100px and below; desktop retains the normal tab navigation.
- Corrected «شروع بررسی» so it calls the existing idempotent start-review API,
  updates the row to `UNDER_REVIEW`, opens the decision form and brings it into
  view. «ادامه بررسی» now clearly identifies an already-started review.
- Added Web regression coverage for the API orchestration and responsive
  contract. All 144 API tests, 20 Web tests, typechecks/builds and diff checks
  passed.
- Commits `05e5bc8` and `2867dd1` are deployed to Preview and canonical release
  `2867dd1-platform-responsive`. Authenticated acceptance at 638, 827 and
  1440px found no document overflow; Jupiter and isolated Arandi stayed HTTP
  200. No database, migration or tenant-data change occurred.

## 2026-10-12 — One-step organization application submission

- Removed the applicant-facing split between «save draft» and «submit for
  review». The form now has one explicit «ارسال درخواست ثبت سازمان» action.
- The same action updates and resubmits a `NEEDS_INFORMATION` request as
  «ارسال اطلاعات تکمیلی». Email verification remains a visible prerequisite.
- Kept the approved internal `DRAFT` → `SUBMITTED` lifecycle and existing API
  contracts. The Web orchestrates the two existing idempotent operations, so
  Platform review and backward compatibility do not change.
- Added Web tests for both new application submission and returned-information
  resubmission. All 144 API tests, 18 Web tests, lint/typechecks/builds and diff
  validation passed.
- Commit `51b64d9` is deployed on Preview and canonical release
  `51b64d9-one-step-application`. Jupiter Web/health and Arandi returned HTTP
  200; no API, database, migration or Arandi change occurred.

## 2026-10-12 — Verification personal-workspace RLS remediation

- Diagnosed the real canonical verification failure from sanitized service
  logs: the public transaction reached personal provisioning but RLS rejected
  the membership insert because no tenant context had yet been selected.
- Scoped only membership, requester-role, tenant audit and projection work to
  the resolved personal workspace, restoring an existing caller context after
  successful provisioning. Verification, token consumption and workspace
  creation remain one atomic transaction; no authorization bypass was added.
- Added a runtime-role integration test that starts unscoped and proves the
  complete account creation and verification flow under `jupiter_app` RLS.
- All 144 API tests, 16 Web tests, API lint, API/Web typechecks and builds, and
  diff validation passed. Commit `fe39351` is deployed on Preview and canonical
  release `fe39351-verify-rls`; Jupiter Web/health/readiness and Arandi return
  HTTP 200 with API, worker, mail, Nginx and Arandi services active.
- The original failed request rolled back atomically. No raw token, email,
  credential or partial personal workspace was recorded in repository
  evidence.

## 2026-10-12 — Production email-verification delivery

- Added an SMTP adapter to the existing verification-delivery boundary with a
  Persian text/HTML message, canonical HTTPS verification URL, recipient
  acceptance checking and bounded connection timeouts.
- Added DEC-034 and deployment documentation. SMTP credentials remain optional
  only for a loopback MTA; TLS bypass is rejected for all non-loopback hosts.
- Added three delivery tests. The complete gate passed 142 API tests, 16 Web
  tests, both lint/typecheck/build pipelines and diff validation.
- Deployed commit `f4ad0e1` to Preview and canonical release
  `f4ad0e1-smtp`. The main host now runs loopback-only Postfix/OpenDKIM with no
  public SMTP listener or open relay and with the private DKIM key outside the
  repository and database.
- An isolated canonical registration returned HTTP 201/`DELIVERED`, OpenDKIM
  recorded its signature, and all fixture database/queue data was removed.
  Jupiter and Arandi endpoints stayed HTTP 200 and their bounded services
  remained active.
- Cloudflare now publishes the generated SPF, DKIM and strict DMARC records.
  Both 1.1.1.1 and 8.8.8.8 return them, and the SHA-256 of the DNS DKIM public
  key exactly matches the public key derived from the protected server key.

## 2026-10-12 — Public registration audit-scope remediation

- Fixed canonical public account creation, which rolled back with HTTP 500
  when the required unscoped audit row was rejected by tenant RLS.
- Added migration 061 with NULL-safe audit scope comparison: unscoped rows are
  available only in unscoped request context and remain isolated from every
  tenant context.
- Added integration coverage for public insert/read, tenant invisibility and
  denial of an unscoped insert from tenant context; duplicate emails now return
  a Persian conflict message.
- All 140 API tests, all 16 Web tests, both typechecks/builds and diff checks
  passed. Commit `7642bca` was deployed to Preview and the canonical main host
  after Jupiter-only backups. A real canonical registration returned HTTP 201,
  the temporary fixture was fully removed, and the co-hosted Arandi endpoint
  remained HTTP 200 with its service untouched.
- Verification delivery remains disabled on both authorized hosts, so account
  creation reports `PENDING_CONFIGURATION` until a delivery provider is
  explicitly configured; no secret or verification bypass was introduced.

## 2026-10-12 — Program-wide interaction contrast audit

- Made the global button Hover foreground explicit so every control that falls
  through to the strong Lavender hover surface receives `on-primary` text.
- Made nested SVG glyphs follow the resolved control foreground and replaced
  fixed-white brand states in composer, mobile navigation and header controls
  with the deterministic semantic token, preserving light Custom Primary
  compatibility.
- Added a stylesheet regression test that rejects any strong-brand
  Hover/Focus/Active rule without `on-primary`; 16 Web tests, typecheck, build
  and diff validation passed.
- Deployed commit `5c6eb6e` to Preview and canonical release
  `5c6eb6e-hover-audit`. Live production CSSOM inspection checked 12 strong
  interaction rules with zero mismatch; the password icon computed white on
  Lavender. Jupiter and Arandi stayed HTTP 200 with all bounded services active.

## 2026-10-11 — Icon-button hover contrast remediation

- Corrected the CSS cascade conflict that could combine a strong Lavender
  hover surface with an inherited dark icon/text foreground.
- Icon-button hover, keyboard focus and active states now explicitly use the
  deterministic `on-primary` foreground, including their SVG glyphs.
- Fourteen Web tests, Web typecheck/build and diff validation passed. Preview
  commit `93e41dd` returns HTTP 200 for Web and API health; no API, migration,
  database or co-hosted application change was made.
- After explicit owner authorization, promoted the identical Web bundle to the
  canonical main-host release `93e41dd-hover`. Browser acceptance visibly
  confirmed the white password-visibility glyph on the filled Lavender hover
  state. Jupiter and Arandi endpoints remained HTTP 200 and all bounded
  services stayed active.

## 2026-10-11 — Isolated main-host publication

- Published release `5ba3ae8011dc` and the preview-approved Jupiter dataset to
  the authorized main host. The final user endpoint is the canonical
  `https://jupiter.arandi.io` hostname with a dedicated automatically renewable
  Let's Encrypt certificate; the former `:8443` endpoint redirects there.
- Added dedicated Jupiter OS/runtime boundaries: release path, API and worker
  services, loopback API port, PostgreSQL database/roles and Nginx listener.
- Preserved the co-hosted `arandi-platform` service, files, port and database;
  its service and public HTTPS endpoint remained healthy throughout.
- Verified Web and API HTTP 200, administrator login, authenticated profile,
  refresh rotation, Secure Cookie behavior and the in-app browser Login page.
- Kept GOAL-059 blocked on the remaining managed secrets, immutable release
  provenance, backup/restore, monitoring/alerting and Windows Connector evidence.

## 2026-10-11 — Canonical Login wordmark framing correction

- Corrected the remaining Login defect where a 77px-tall image was rendered
  inside a 54px overflow-hidden frame, clipping the artwork while retaining too
  much transparent canvas.
- Added a dedicated 184×60 Login wordmark frame using `object-fit: cover`; this
  trims only the source PNG's transparent margins and keeps the complete planet
  and Jupiter lettering visible.
- Web tests (14), typecheck, production build and diff validation passed.
  Preview commit `63ce07f` returned HTTP 200 for Web, health and readiness.
  Browser measurement confirmed identical 184×60 image/frame bounds, natural
  1774×887 source dimensions, zero broken images and zero horizontal overflow.

## 2026-10-10 — Complete mobile Jupiter wordmark

- Corrected the mobile Header logo frame so it exposes the complete canonical
  planet-and-`Jupiter` wordmark instead of cropping the asset after the planet.
- Kept the symbol-only treatment only for the genuinely collapsed desktop
  sidebar; the mobile drawer and Login continue to use the full identity.
- Web tests, typecheck, production build and diff validation passed. Preview
  commit `955ce4b` returned HTTP 200 for Web, health and readiness; authenticated
  Browser inspection confirmed the complete Header/drawer logo, no broken
  images, no visible generic error and zero document-level overflow.

## 2026-10-10 — Preview regression hardening

- Deployed commit `73c93a0` to the authorized IP Preview after 139 API tests,
  14 Web tests, both typechecks, both production builds and `git diff --check`
  passed.
- Made organization-branding reads fall back to the canonical Jupiter logo
  when optional object storage is not configured; upload operations remain
  gated by storage availability and validation.
- Removed overlapping `client.query()` calls from tenant transactions across
  commercial summaries, reporting, tickets, setup and personal capacity.
- Normalized invalid and expired JWT verification failures to HTTP 401.
- Rechecked authenticated product routes and server journals: no broken images,
  visible loading errors, document overflow, post-ready 5xx, API warnings or
  PostgreSQL overlap warnings were found. No co-hosted application or database
  was changed.

## 2026-10-10 — Authorized IP preview synchronization

- Synchronized the existing isolated HTTP Preview through application commit
  `f64d218` and rebuilt API and Web in place.
- Created a protected `jupiter`-only rollback backup, applied migrations
  057–060 and verified all 71 migration records without touching the co-hosted
  application or its database.
- Published four Personal Service Help guides, restarted only the Jupiter API
  and worker, and verified Web, health and readiness HTTP 200 responses plus
  canonical-logo rendering without document overflow.

## 2026-10-09 — Canonical Jupiter logo remediation

- Replaced the built-in Web logo with the owner-supplied Lavender/cream/gold
  Jupiter planet and wordmark asset.
- Removed duplicate product/support-center text beside the canonical wordmark,
  while preserving a planet-only compact presentation and organization logo
  override behavior.
- Pointed the initial and runtime favicon identity at the canonical asset.
- Updated only the local `jupiter-demo` logo through the supported audited
  organization-branding upload flow; other tenant branding was untouched.
- Corrected compact-symbol cropping and mobile-header containment so the
  planet no longer appears clipped beneath the menu; narrow headers now omit
  redundant context labels before compressing navigation or account targets.

## 2026-10-07 — GOAL-066 Personal Service hardening and acceptance

- Completed cross-domain Personal Service acceptance across verified account
  provisioning, canonical routing, tickets, Personal Support, SUPPORT/AI
  capacity, packages, payment callback/receipt and contextual Help.
- Corrected Personal Support lifecycle labels to canonical backend states and
  clarified public onboarding so personal activation precedes optional
  organization registration.
- Added safe payment callback-return tests and hardened Help search assertions
  for multiple equally relevant Persian AI guides.
- Passed 71-migration rehearsal, 137 API tests, 14 Web tests, typechecks,
  production builds, health smoke, security scans, diff validation and
  authenticated RTL browser acceptance at four widths; removed the temporary
  PERSONAL fixture completely.

## 2026-10-07 — GOAL-065 Personal workspace UX and Help

- Added focused Persian `/personal` dashboard and services routes with simple
  monthly/purchased capacity, package expiry, service state and manual-ticket
  fallback presentation.
- Added active-package purchase redirect/return handling, safe order states,
  cancellation and readable non-tax payment receipts without provider authority
  or secrets in Web URLs.
- Connected Personal Ticket Review and Smart Intake to the separate AI capacity
  pool with idempotent reserve, exact-once settle and failure release.
- Routed personal ticket help to Personal Support, exposed case state and
  queued cancellation, and retained organization Assist unchanged.
- Added four published Persian personal-workspace Help guides/context triggers
  and Platform AI configuration for personal workspaces.
- Passed 135 API tests, 13 Web tests, API/Web typechecks and builds, diff check,
  plus authenticated RTL/no-overflow browser acceptance at 375/768/1024/1440;
  removed the temporary acceptance workspace completely.

## 2026-10-07 — GOAL-064 Personal payment core

- Added provider-neutral payment contracts with Zarinpal v4 as the first live
  adapter and a deterministic, credential-free local adapter forbidden in
  production.
- Added immutable tenant payment-order snapshots, safe attempts, server-side
  authority/amount verification, callback replay defense and exact-once
  fulfillment into one PAYMENT package allocation.
- Added owner receipt/cancel APIs and Platform-only non-secret availability/
  mode, safe order inspection and recording of externally completed refunds.
- Kept merchant credentials environment-only and excluded provider payloads,
  card data and secrets from storage, client, logs and audit metadata.
- Passed the isolated 71/71 migration rehearsal, 134 API tests, 13 Web tests,
  API/Web typechecks, builds and diff validation.

## 2026-10-07 — GOAL-063 Personal capacity and packages

- Added separate SUPPORT and AI monthly pools with immutable UTC windows,
  defaults 3/10, no rollover and future-only Platform policy/overrides.
- Added Platform-owned support/AI package catalog and tenant allocations with
  immutable unit, Toman price and bounded-validity snapshots.
- Connected Personal Support to atomic monthly-then-nearest-expiry reservation,
  pre-accept release and exactly-once acceptance settlement.
- Added compact Platform controls for defaults, override/reset, package
  catalog, manual allocation/revocation and current capacity projection.
- Hardened RLS/composite integrity and revoked tenant writes to Platform-owned
  commercial rows; passed 70/70 migrations, 130 API tests, 13 Web tests,
  typechecks, builds and responsive authenticated browser acceptance.

## 2026-10-07 — GOAL-062 Personal Support operations

- Added a minimal Platform-owned Personal Support catalog with configurable
  availability, visible copy, operational SLA and bounded access duration.
- Added tenant-scoped Personal Support cases and a separate lifecycle without
  reusing organization Assist or changing ticket lifecycle.
- Reused the global Jupiter-agent registry while issuing only exact-ticket,
  time-bound, revocable grants and never creating tenant memberships.
- Hardened case/ticket composite integrity, RLS, application-role privileges,
  concurrency-safe acceptance, actor-accurate audit and Assist grant-source
  separation.
- Added compact Platform controls and passed the 68/68 migration rehearsal,
  126 API tests, 13 Web tests, typechecks, builds and authenticated RTL browser
  acceptance without horizontal overflow.

## 2026-10-07 — GOAL-061 Personal workspace foundation

- Added explicit organization/personal workspace typing and a unique verified
  personal owner without replacing the existing tenant/RLS boundary.
- Added transactional verification-time provisioning plus an idempotent
  login/refresh path for eligible legacy accounts.
- Added canonical `/personal` selection while preserving organization
  memberships, applications and `/o/{slug}` behavior.
- Enforced requester-only personal membership and blocked organization admin,
  owner, Commercial, Assist and organization AI semantics for personal tenants.
- Passed the isolated 001–057 migration rehearsal, 122 API tests, 13 Web tests,
  both typechecks/builds, built-API health smoke and diff validation.

## 2026-10-07 — GOAL-060 Personal Service architecture

- Approved one private personal workspace per verified account while retaining
  the existing Organization tenant/RLS boundary and organization memberships.
- Recorded separate Personal Support, support/AI allowance and package models,
  configurable Platform policy, and immutable security/settlement rules.
- Selected adapter-based, server-verified payment with Zarinpal first, Toman
  `IRT` order snapshots and exactly-once fulfillment.
- Added DEC-034 through DEC-037, GOAL-060 evidence and the GOAL-061–066 delivery
  sequence. No production code, migration, API or runtime data changed.

## 2026-10-06 — Public website training package

- Added a self-contained Persian master prompt and complete website copy for
  organization onboarding, daily member usage and users without an organization.
- Added a concise, non-marketing product introduction and a scan-friendly
  inventory of the delivered ticketing, knowledge, administration, Directory,
  AI, Assist, commercial and Appearance capabilities.
- Defined the website hierarchy around Teal `#014348`, limited Purple accent
  `#867C98`, WCAG-safe white-text Purple `#756A88`, and calm Beige guidance
  surfaces `#D8C3A6`/`#F8F2EA`.
- Grounded the material in the implemented registration, ten-step Setup Wizard,
  role boundaries, ticket lifecycle, Directory, AI and Assist behavior.
- Added simplified examples, checklists, troubleshooting, FAQ, screenshot
  placeholders, configurable CTAs and responsive/WCAG/SEO acceptance rules;
  no local address, credential or unsupported feature is included.
- Kept the work in the local Jupiter task/repository workflow; no ChatGPT Work
  Cloud task or website publication is part of this artifact.

## 2026-10-06 — Accessible deeper Lavender primary

- Deepened the canonical Jupiter primary from `#A89BBE` to `#796E89`, with
  hover `#6D627D`, active `#61566F` and deterministic white `onPrimary`.
- Applied the accessible action family consistently to Light and Dark themes,
  default logo treatment, runtime/server tokens, appearance previews,
  validation tests and Persian Appearance Help.
- Preserved warm Beige `#D8C3A6`, OCEAN/TEAL presets, explicit tenant Custom
  Primary values and all semantic success/warning/danger colors.

## 2026-10-05 — Lavender/Beige visual theme remediation

- Rebalanced the two-color identity after visual review: Beige now appears on
  secondary controls, page-context washes, empty/helpful states and the compact
  header, with accessible warm text/border companions and restrained dark-mode
  equivalents; Lavender remains the sole primary action/selection color.
- Safely fast-forwarded the authorized HTTP-only IP preview to `e4b8587`, built
  API/Web production artifacts and restarted only the dedicated Jupiter preview
  API/worker services; Web and health checks return HTTP 200.
- Verified the real Persian login renders the Lavender/Beige identity without
  document-level horizontal overflow. No migration or unrelated database,
  service or application change was made.
- Rebased Jupiter's built-in palette on Lavender `#A89BBE` and supporting
  Beige `#D8C3A6`, replacing legacy Teal identity tokens in the live UI.
- Added a compact, local user preference for accessible light and dark
  surfaces without changing persisted Platform/Organization appearance,
  existing presets, Custom Primary values or semantic status colors.
- Exposed the preference on both sign-in and account surfaces, neutralized
  browser autofill, and removed residual legacy blue identity colors from
  operational screens. Responsive light/dark acceptance passed at 375 and
  1440px without document overflow.

## 2026-09-16 — GOAL-059 Staging resume audit

- Performed the authorized non-destructive staging-host inventory from the
  protected local credential source; no existing service was overwritten.
- Recorded the canonical DNS blocker and host free-disk prerequisite in
  `docs/GOAL_059_EVIDENCE.md`; GOAL-059 remains blocked and GOAL-060 remains
  unstarted.

## 2026-09-15 — Teal palette remediation

- Rebased Jupiter's canonical primary palette, default logo and favicon on
  `#014348` without changing existing presets or custom tenant colors.

## 2026-09-08 — GOAL-059 staging release gate audit

- Recorded the real release candidate identity and an evidence-based staging
  gate matrix.
- Marked deployment-only gates BLOCKED because no staging infrastructure or
  Windows/AD Connector host is available; no local evidence was promoted to a
  staging claim.

## GOAL-058 — Full End-to-End Business Acceptance

- Executed supported application/provisioning for temporary Setup, Active and
  Isolation tenants; verified owner-only concurrent Go-Live, role boundaries,
  full ticket lifecycle and cross-tenant/Platform non-disclosure.
- Revalidated AI allowance/settlement, commercial lifecycle, Assist capacity
  and grants, Directory lifecycle, appearance and audience-safe Help against
  the integrated suite and authenticated Persian RTL routes at 375/768/1024/
  1440.
- Corrected a temporary Setup fixture cleanup order so test tickets are removed
  before memberships; final fixture and DB integrity checks are clean.
- Rehearsed migrations through 056 in an isolated database and passed 117 API
  tests, 13 Web tests, typechecks, production builds and diff check.

## GOAL-057 — Appearance Theme Migration & Custom Primary Validation

- Jupiter Light Theme primary migrated to `#315399` with deterministic derived
  primary tokens and independent semantic colors.
- Platform and Organization now have governed, audited Custom Primary overrides
  with server-side hex/contrast validation, inheritance and reset semantics.
- `onPrimary` is selected deterministically as white or the approved dark
  foreground, and authenticated RTL browser acceptance at 375/768/1024/1440
  passed without document-level overflow.
- Remediation: Platform «حذف رنگ سفارشی» now clears only `custom_primary`;
  preset, density, radius and logo remain unchanged and effective primary
  resolves from the selected preset.

## GOAL-056 — تکمیل محتوای راهنمای محصول

- کاتالوگ راهنمای فارسی به ۱۵ راهنمای دامنه‌ای منتشرشده رسید: هفت مقالهٔ پیشین با revision runtime بازبینی شدند و هشت راهنمای عملیاتی جدید افزوده شد.
- جست‌وجوی Help اکنون title، summary، دسته و برچسب را با رتبه‌بندی فارسی سبک بررسی می‌کند؛ دسته‌بندی و triggerهای contextual کامل‌تر شدند.
- publication utility فقط با Platform Admin معتبر و فقط در صورت اختلاف، revision runtime می‌سازد و منتشر می‌کند؛ seedها همچنان محتوای runtime را بازنویسی نمی‌کنند.
- remediation پذیرش: Trigger فشردهٔ «راهنمای چرخهٔ تیکت» به صفحهٔ جزئیات تیکت افزوده و anchor popover برای جلوگیری از horizontal overflow اصلاح شد؛ پذیرش احرازشدهٔ Browser در 375/768/1024/1440 گذشت.
- پذیرش نهایی Setup Wizard با fixture موقت `SETUP`، عضویت مجاز `ORG_OWNER` و مسیر canonical انجام شد: Trigger مقالهٔ منتشرشدهٔ `organization-setup-wizard` را در RTL و بدون overflow در 375 و 1440 باز کرد و همهٔ داده‌های fixture پس از آزمون حذف شدند.

## GOAL-055 — راه‌اندازی سازمان

- Wizard سازمان به progress سروری، versioned و resumable با readiness واحد و Go-Live اتمیک Owner-only ارتقا یافت.
- حداقل شرط Go-Live نام/timezone معتبر، مالک فعال و Ticket Category است؛ Directory، SLA، AI، Assist، تیم و ظاهر اختیاری‌اند.
- راهنمای فارسی runtime «راه‌اندازی سازمان» افزوده شد؛ شمارهٔ تماس سازمان اختیاری است و `contact_name` جدیدی ذخیره نمی‌شود.
- remediation: مسیر قدیمی `tenant-setup/complete` اکنون صرفاً به Go-Live canonical واگذار می‌شود؛ drift پیش از فعال‌سازی و هم‌زمانی دو درخواست با یک Audit/اعلان موفق پوشش دارد. رد readiness عمداً Audit پایدار ادعا نمی‌کند.

## GOAL-054 — عملیات عملیاتی Directory Connector

- وضعیت عملیاتی مشتق‌شده، heartbeat سبک، صف Sync دستی/زمان‌بندی‌شده و تاریخچهٔ run به Directory افزوده شد.
- نام Sync زمان‌بندی‌شده `INCREMENTAL_SNAPSHOT` است؛ Full Reconciliation مبنای lifecycle absence باقی می‌ماند.
- Scope نسخه‌دار، کشف OU/Group، نگاشت امن گروه→نقش، conflictهای قابل رسیدگی و صفحهٔ RTL عملیاتی افزوده شدند.
- پذیرش authenticated در 375/768/1024/1440 بدون document-level horizontal overflow انجام شد؛ Full با تغییر Scope Policy در میانهٔ reconciliation نیز lifecycle absence اجرا نمی‌کند.
- remediation: `POST /directory/connectors/:id/re-pair` فقط برای Connector لغوشده، همان record را با code یک‌بارمصرف جدید به جفت‌سازی مجدد می‌رساند؛ credential قبلی بازگشت‌پذیر نیست.

## GOAL-053 — مدل بسته و ظرفیت Jupiter Assist

- ظرفیت Assist به بسته‌ها، تخصیص‌های tenant-scoped و ledger تغییرناپذیر منتقل شد؛ فقط پذیرش موفق پرونده یک واحد مصرف می‌کند.
- Platform package، تخصیص، اصلاح، تعلیق و حذف صریح Owner را با Audit کنترل می‌کند؛ نمایش Owner فقط summary مجاز است.
- راهنمای فارسی Jupiter Assist در runtime به نسخهٔ ۲ منتشر شد.

## GOAL-052 — سهمیهٔ دوره‌ای و اضطراری Smart Action

- استخر مشترک ماهانهٔ عملیات هوشمند با policy قابل‌تنظیم Platform، override سازمانی، provisioning تکرارپذیر UTC، Emergency محدود و انقضای Add-on اضافه شد.

## GOAL-051 — پوشش کامل metering برای AI Smart Actions

- `AI_TICKET_REVIEW` و `AI_SMART_INTAKE` اکنون یک مسیر مشترک رزرو، telemetry امن، تحویل معتبر و تسویهٔ idempotent دارند.
- migration 049 ارجاع actor/subject و telemetry tenant-scoped را افزوده است؛ prompt، متن تیکت، transcript، فایل و secret ذخیره نمی‌شوند.
- داشبورد مالک جمع مجاز مصرف را نشان می‌دهد و Platform گزارش عملیاتیِ غیرحساس دارد؛ تبدیل مستقل صوت تجاری نشده است.

## GOAL-050 — چرخهٔ عمر اشتراک تجاری

- وضعیت‌های رسمی اشتراک، گذارهای کنترل‌شدهٔ Platform، مهلت تجاری قابل تنظیم، worker انقضا، اعلان dedupe و نمایش RTL مالک/پلتفرم افزوده شد.
- پایان اشتراک فقط قابلیت‌های تجاری و پذیرش جدید Assist را محدود می‌کند؛ ثبت و پیگیری دستی تیکت بدون وقفه باقی می‌ماند.
- remediation پذیرش: Assist اکنون فقط با entitlement و subscription مؤثر `JUPITER_ASSIST` پذیرفته می‌شود؛ تمدید `PAST_DUE` tenant-bound، پوشش graph/grace/AI و data-preservation و اعلان‌های تکرارپذیر افزوده شد.

## GOAL-049 — کنترل تجاری مالک و مصرف مازاد

- سیاست overage، درخواست تجاری، صف Platform و اعلان تجاری idempotent اضافه شد.
- remediation: اعتبارسنجی tenant-bound renewal، auditهای صریح و coverage هم‌زمانی overage افزوده شد.

## 2026-08-31

- Completed GOAL-048 cross-domain hardening and final acceptance. Rehearsed
  forward migration from the 001–032 legacy baseline through 045a, corrected
  the Appearance/Auth module startup dependency and notification event-stream
  route, and completed authenticated Persian RTL acceptance. Mobile Platform
  controls now use a concise selector instead of a clipped tab strip below
  700px.

- Completed GOAL-047 Help authoring and discovery. Added Platform Admin-only
  revision lifecycle/exports, Persian audience-aware Help Center and compact
  contextual guidance for AI, directory and Jupiter Assist settings.

- Completed GOAL-046 Product Help domain and seed pipeline. Added global,
  versioned and audience-aware published Help revisions, six Persian repository
  seeds, non-disclosing draft/unpublished reads and an idempotent seed command;
  tenant knowledge remains unchanged.

- Completed GOAL-045 Platform commercial controls and governed appearance.
  Added Assist agent/policy/capacity/SLA controls, an auditable preset-only
  platform appearance record and Persian RTL administration screen; no custom
  code, tenant theme or provider authority was introduced.

## 2026-08-30

- Completed GOAL-044 owner commercial dashboard. Added a tenant-bound,
  read-only Persian summary of allowance, packs, AI activity and Jupiter Assist
  capacity; only explicit `ORG_OWNER` memberships can open it, while platform
  commercial authority and owner-less legacy organizations remain unchanged.

- Completed GOAL-043 independent Jupiter Assist lifecycle: migration 043, independent case/SLA/access-request records, one-time acceptance capacity settlement and Persian requester ticket action; ticket status remains unchanged.

- Completed GOAL-042 Jupiter Assist commercial and access foundation. Added migration 042, platform-only policy/capacity and agent administration, tenant-bound scoped/revocable grants and restricted-ticket protection without making Jupiter agents organization members or changing ticket flow.

- Completed GOAL-041 commercial Smart Action metering for AI. Added migration
  041, effective-capability gating, idempotent reserve/release/settle behavior,
  source-order allowance consumption and a Persian operator explanation.
  Only successfully persisted and delivered AI review output can consume a
  customer unit; provider failures, tests, retries and manual ticketing do not.

- Completed GOAL-040 allowance and pack foundations. Added migrations 040/040a,
  repeat-safe Platform Admin allocations, add-on packages, tenant commercial
  state, an application-role immutable Usage Ledger and Persian RTL controls;
  no AI/provider operation can consume a customer unit yet.

- Completed GOAL-039 capability resolution. Added a tenant-safe server-side
  resolver requiring active entitlement, enabled organization setting and
  available platform capability; added concise Persian Platform Admin controls
  and all-combination integration coverage without introducing allowance or AI
  settlement.

- Completed GOAL-038 minimal commercial core. Added migration 039, Platform
  Admin-only product/agreement controls, auditable availability/organization
  setting foundations and platform-route compatibility for Platform Admins who
  also belong to an organization. Migration rehearsal, 66 API tests, 11 Web
  tests, typechecks, production builds and authenticated responsive acceptance
  passed.

- Completed GOAL-037 directory sync lifecycle. Added migration 038, paired
  rotating-device preview/apply/lifecycle records, no-email directory
  provisioning and a DPAPI/WinSW outbound Windows-service scaffold. Verified
  the supplied AD endpoint and corrected the scoped DN; no directory credential
  was retained.

- Completed GOAL-036 directory connector control plane. Added migration 037,
  tenant-bound short-lived pairing, revocable device identity, a Persian
  connector control page and a technology validation matrix; no AD credentials
  or synchronization behavior was introduced.

- Completed GOAL-035 controlled manual and CSV user provisioning. Added
  migration 036, owner-aware member governance, safe CSV preview/confirmation,
  tenant-scoped retry idempotency and Persian responsive administration UI.

- Completed GOAL-034 canonical tenant routing, explicit legacy-owner
  assignment and resumable setup activation. Added migration 035, Persian setup
  checklist, server slug-membership resolution and responsive browser evidence.

- Completed GOAL-033 Platform Admin organization review and atomic tenant
  provisioning: exact review transitions, selected-slug reservation, setup
  tenant, initial owner/admin membership, idempotent retry and no legacy-owner
  auto-promotion. Added Persian applicant review guidance and keyboard-accessible
  review tabs; authenticated responsive acceptance passed.

## 2026-08-29

- Completed GOAL-032 public organization onboarding: Persian RTL account and
  application flow, verification status/resend, applicant workspace for
  no-membership accounts, non-production local inbox and configured HTTPS
  webhook/disabled delivery modes. Added operator and Persian applicant guides.

## 2026-08-29

- Added GOAL-031 public-account and organization-application foundation:
  migration 033, additive authentication identities, directory principals,
  verification token/delivery persistence, exact application statuses,
  applicant-owned idempotent transitions, audit events and API coverage.
  Existing email/username login remains compatible; platform review and tenant
  provisioning are deferred.

## 2026-08-29

- Completed GOAL-030 documentation baseline for the approved Master Upgrade:
  added the authoritative upgrade plan, DEC-018 through DEC-027, migration and
  security gates, Persian Help impact policy, GOAL-031 preparation and evidence.
  No production code, migration, API, dependency or runtime behavior changed.

## 2026-08-29

- Replaced Organization Administration's horizontal tab strip with grouped,
  deep-linkable workspace navigation; added compact mobile section selection,
  browser-history support and DEC-017 without changing any management API or
  permission behavior.

## 2026-08-29

- Refined the product shell and navigation: compact desktop/sidebar dimensions,
  restrained active states, contextual platform/organization labels, a
  non-interactive single-organization context, accessible collapsed-route
  tooltips, and predictable mobile drawer focus behavior.

## 2026-08-29

- Added Design System V2 semantic tokens, reusable UI foundations, Persian
  terminology registry, governed future appearance rules, and the first shared
  dashboard error/loading/status treatment.
- Prepared GOAL-028 for product-shell and navigation refinement.

## 2026-08-03

- Added the canonical Jupiter architecture and execution documentation baseline.
- Added GOAL-001 completion record and prepared GOAL-002.

## 2026-08-05

- Added the pnpm TypeScript workspace, NestJS health API, React/Vite RTL shell,
  Compose development services, quality scripts, and CI baseline.

## 2026-08-09

- Added PostgreSQL migration, RLS tenant isolation, local authentication,
  bootstrap platform-admin support, and organization directory schema.
- Added tenant-scoped ticket drafts, submission, assignment, transition history,
  audit records, and lifecycle integration tests.
- Added public ticket conversation, staff-only internal notes, append-only
  ticket activity history, and recipient-scoped SSE notifications.
- Added S3-compatible attachment adapter, secure attachment metadata workflow,
  allowlisted media validation, and short-lived signed URLs.
# 2026-11-05 — Application approval RLS hotfix

Automatic unique org-applicationUUID approval address + inline errors; existing
explicit API callers preserved. Narrow main rollout, rollback auto/conflict/role/
isolation acceptance pass; Browser disabled and GitHub443 unavailable explicitly.

Follow-up: prevent implicit repeat organization applications after approval;
add explicit organization entry/another-organization intent and focus refresh.
Web63 tests/typecheck/build pass; scoped main static overlay/hash verified.

Main approve500 fixed by scoped transaction context for membership and platform/
tenant Audit writes; no RLS relaxation or full GOAL070 promotion. Actual runtime
approval/retry/owner membership rollback test passes; customer requests untouched.
# 2026-11-05 — Tenant membership visibility repair

DEC-067 scopes authenticated membership discovery and tenant actor authorization
without relaxing RLS. Affected account login/refresh and setup/member/ticket APIs
verified on main; isolated database regression and Web64 tests pass.
# 2026-11-05 — Authorized main registration/password release

Published pending minimum8/username/member-admin guidance via scoped main
overlays. Readiness/asset/hash/password boundaries pass; no Arandi/data changes.
# 2026-11-07 — Direct organization Assist routing published

DEC-071/migration075: org-admin/owner consent, visible disabled team selector,
atomic/replay-safe final submit and batch routing, case-bound24h support grants,
exact-once acceptance, public replies and completion revocation. Legacy policies
and personal support preserved. Local authenticated four-width workflow and
temporary DB cleanup pass; Preview/main publication/restore rehearsals and Help
complete. API214/2 optional skips, Web77/typechecks/builds/diff-check pass.
HTTP Preview uses secure-random UUID fallback; personal ticket header unchanged.
# 2026-11-30 — Login presentation correction

LTR/left-aligned credential values (masked/revealed password), no username
auto-capitalization/spellcheck. Secondary login interaction stays soft, including
password/theme icons, leaving primary action palette unchanged. Web79 and
typecheck/build pass; Preview/main Web-only release and live Browser checks.
# 2026-11-30 — Registration credential alignment

Email/password/confirmation explicit LTR/left, Persian name unchanged. Existing
registration uses email as identifier; no username field invented. Web81 and
typecheck/build pass; Preview/main Web-only published and Browser verified.
# 2026-11-30 — Application-wide input direction

Explicit LTR for numeric/technical controls; auto for bilingual text in Web and
Operations. Shared CSS independently aligns contents without flipping Persian
labels/layout. JSX inventory regression guards new editable fields. Web83 and
Console38 tests/typecheck/build pass; Preview/main static publication/backups.
Browser currently unavailable; no claim of all-screen visual acceptance.
