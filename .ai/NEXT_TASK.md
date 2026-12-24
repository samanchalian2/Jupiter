# Next Task

## INT-05 · Owner review

Review the isolated pairing candidate and the shared INT-05 evidence in Jupiter-Platform. Keep the candidate in draft pending the owner's decision. Merge, Beta, Production and GOAL-059 require separate authorization.

## Gate B remediation · 2026-12-21

Review CI and joint evidence in Jupiter-Platform/docs/audits/gate-b-remediation. Keep this draft isolated. No merge, beta, production, INT-05 or GOAL-059 without separate authorization.

## Gate B4 · 2026-12-21

Review the joint Platform B4 evidence with the owner. Stop before merging, beta, production, INT-05 or GOAL-059. Each requires separate approval.

## Gate B3 · 2026-12-21

Finish B3 evidence review, then stop for owner authorization. No automatic transition to B4, INT-05, GOAL-059 or Production. See Jupiter-Platform run GATE-B3-20261221-01 for measured results. Contract 1.0.0 stays pinned.

## 2026-12-20 — Gate B phase B2

Validate the B2 candidate against the shared Jupiter-Platform evidence and same-SHA CI. Stop at B2. B3, B4, INT-05, GOAL-059 and deployment require separate authorization.

## Deferred at owner's request — GOAL-059 staging

Official staging remains blocked at target identity and canonical TLS.
Internal DNS resolves `jupiter.pnsoffice.ir` to the current IP Preview;
strict HTTPS rejects the certificate hostname. Confirm the dedicated staging
host, ingress/DNS audience and approved CA route before changing any host.
Resume only on the owner's instruction, from `docs/GOAL_059_EVIDENCE.md`.
The customer release on Main is separate; the UX release still awaits human results.

## Separate — approved Jupiter UX remediation roadmap

P0/P1/P2 Web is published on Preview and main after authenticated admin Preview,
disposable real multi-role/browser acceptance and full release gates.
Next: close the remaining acceptance evidence (human assistive-technology and
task usability checks; wider live Preview roles using safe fixtures; external
services if controlled test accounts are available). Do not use tenant data,
create live payments or modify the co-host. Follow-up read-only Preview
keyboard/AX, 320px reflow, and actual Chrome 200% zoom checks passed; the manual checklist is in
docs/UX_RELEASE_20261201.md. The read-only live role runner is ready but
requires the ignored manifest of dedicated accounts; no prior fixture was reused.
Synthetic Preview organization and four role accounts are now prepared for the
human session; do not clean before handoff. The Owner Commercial 1024px fix
is live on Preview and Main, and verified on Preview with the four synthetic
roles. Main Web-only publication passed after scoped archive retention cleanup.
The live Personal scenario passed with temporary loopback SMTP on Preview;
temporary delivery configuration was removed after testing. Human screen-reader
and first-time usability results remain. No permanent external SMTP is configured.

2026-11-30 application-wide input direction implementation/release complete.
Web83/Console38 gates pass, static Preview/main deployed. Browser unavailable;
visual authenticated sweep remains unverified, see docs/INPUT_DIRECTION_20261130.md.
Await feedback, no new Goal or unrelated onboarding work started.

2026-11-30 registration LTR follow-up COMPLETE:81 Web tests/typecheck/build,
Preview/main Web-only deployment and actual computed browser alignment verified.
No account created or API/DB mutation. Await owner feedback.

2026-11-30 login presentation maintenance COMPLETE: Preview/main Web release,
79 tests/typecheck/build and live browser LTR/hover/focus pass. No new Goal.
Await owner feedback; unrelated dirty gateway/training edits preserved.

COMPLETE 2026-11-07 Direct organization Assist routing (DEC-071): local gates,
four-width authenticated Browser/cleanup, Preview/main release and Help pass.
Evidence docs/ASSIST_ROUTING_20261107.md. Stop; await owner's next instruction.
Self-service organization onboarding below remains separate PENDING work; mobile
explicitly deferred. GitHub connection restored and implementation pushed;
older GitHub hold/failure notes below are historical, not current instructions.

PENDING owner-requested self-service onboarding: remove Platform approval for new
org submissions, safe defaults and minimal holds. DEC-070 +
docs/SELF_SERVICE_ONBOARDING_20261105.md record review/acceptance. Implementation,
tests/Preview/main publication still pending. Preserve email proof/isolation,
legacy applications and no paid-service autoenablement. GitHub remains deferred.

Latest owner request default IT category COMPLETE on main. Ramin tenant now ready
with no blockers; owner may explicitly Go-Live. Prior category-prerequisite notes
below superseded. No automatic activation or requester role change. GitHub hold.

Current maintenance complete: completed product published main, owner Browser
navigation verified, Ramin now only current sahra organization after authorized
archive. Workspace deletion ambiguity resolved by explicit owner instruction.
Await new work. Do not push until owner says connectivity restored. Do not change
requester role or activate tenant: category prerequisite still needs owner input.
Earlier pending cleanup/Browser-unavailable notes below are historical.

Owner deferred GitHub push: do not retry until user says connection restored.
Browser now enabled; actual owner navigation acceptance recorded in
docs/UNIFIED_MAIN_BROWSER_20261105.md. Test-5 current tenant has category blocker,
not requester role issue. Owner requested workspace deletion, exact scope asked;
no archive/suspend/data removal until clarified. Preserve current sahra tenant.

## Owner policy 2026-11-05 — publish completed features to main by default

Owner explicitly authorizes ALL completed features on main and future normal
publication without repeat permission, except an explicitly named feature marked
"فعلاً این روی سرور اصلی منتشر نشود". This supersedes earlier Preview-only/no-main
notes for completed product features. Preserve tests/backups/rollback/isolation;
never treat this as authority to change customer roles/data, ignore secrets,
publish unfinished features or modify co-hosted Arandi. Exclude dirty unrelated
user edits. Integrated main API/Web/worker/Help publication and backup rehearsal
are COMPLETE: current=/srv/jupiter/releases/unified-20261105, migration85,
readiness200. See docs/UNIFIED_MAIN_20261105.md. Await owner usage feedback;
GitHub network push and Work Browser visual acceptance remain unresolved.

All older LOCAL/pending/no070-publication instructions below are HISTORICAL and
superseded for this completed product release, not new work to repeat.

Registration/password8 authorized main publication complete; see
docs/REGISTRATION_MAIN_20261105.md. Await new user issue; pending GitHub network
push and Work Browser visual check remain external limitations. No next Goal.

LOCAL member/admin registration guidance joins pending username warning and
password8 release. Verify matching runtime and publish only with scoped deployment.

LOCAL missing-username warnings and password8 await matching runtime release;
do not claim these Web changes on main before publication/acceptance.

Password minimum8 local implementation done under DEC-068; validate/release
matching Preview/main runtime before claiming live minimum8. Do not promote070
implicitly or reset any existing password. GitHub connectivity remains unresolved.

Membership RLS remediation deployed main; verify visually when Work Browser is
enabled. Retry pending GitHub push when network available; preserve other edits.

2026-11-05 latest: automatic application approval slug narrowly deployed main.
Work Browser access disabled; await enablement for authenticated UI acceptance.
GitHub443 inaccessible; retry pending local commit push when reachable. Preserve
customer duplicate requests; do not autoapprove/delete or start next Goal.

2026-11-05 maintenance: main approval RLS hotfix applied with rollback-only
acceptance; see docs/APPLICATION_APPROVAL_RLS_FIX_20261105.md. Await owner
verification of their real pending application. No next Goal authorized.

Follow-up approved-landing UI deployed narrowly to main; no implicit new form.
User should reload applicant tab and enter an already-approved organization.
Existing duplicate pending requests intentionally preserved, not auto-approved.

## GOAL-070 accepted on Preview — no next Goal authorized

Owner-approved P0→P1→P2 implementation and separate Saba Preview acceptance pass;
see docs/GOAL_070_EVIDENCE.md for exact gates, limitations, restoration and source
archive. Runtime3cd85c4 pushed and CI40453875707 completed SUCCESS; no runtime change
after that gate. Final evidence-only follow-up records natural SLA alert progression.
Stop. Await explicit authorization before main rollout, public guide/PDF
publication, email activation or a new Goal. Existing Saba data and Arandi preserved.
Preview remains HTTP with delivery disabled; no claim of production mail acceptance.

The notes below describe the completed predecessor and remain historical context.

Subsequent owner-requested website guide AND PDF corrections were published on
2026-10-25; see docs/WEBSITE_GUIDE_REFRESH_20261025.md and deploy/arandi-guide.
This educational maintenance did not start another product Goal or modify
Jupiter runtime/database. Await owner's next instruction.

GOAL-069 implementation and LOCAL acceptance are complete; runtime fe64140 was
committed/pushed with actual CI success. Following the owner's explicit later
instruction, preview and main deployment are also complete. See
docs/GOAL_069_DEPLOYMENT.md for live URLs, backups, smoke checks and limitations.
Do not start another Goal without the Product Owner's direction.

Source of truth:
- docs/GOAL_069_SPECIFICATION.md — original sections1–73, A–I and all32 DoD items.
- docs/GOAL_069_REQUIREMENTS_AUDIT.md — requirement-level disposition and defects.
- docs/GOAL_069_EVIDENCE.md —47 evidence fields, actual runs/results/limitations.
- .ai/CURRENT_STATE.md — latest verified state; older checkpoint notes historical.

### Verified acceptance

The final all-flags serial run56046 terminated0:
output/goal069-final-acceptance-release.log ends
GOAL069_FINAL_ACCEPTANCE_RELEASE_EXIT=0.
513 tests:180API,40Web,99 SDK/core/adapters,156 server and38 Console.
All builds/lint/typechecks,84 migration rehearsal/RLS, actual HTTPS/four-role
matrix, real Python/C# processes, native offline/reference/performance and
actual compiled Jupiter/API/Web workflows pass. Both fetch/React native fault
scripts pass. Browser/performance/REFERENCE_CLIENTS/Python/OpenSSL were explicit;
no optional branch or skipped test was inferred as execution.

Main LOCAL readback:84 migrations,27 Hub tables,zero temporary databases/roles,
zero active AI reservations,unchanged enabled100000 combined-token budget and
optional caps/rates null. Ephemeral TLS directories0. Eleven required Help
guides are runtime-published and readable through the normal public audience
service; their registry mappings/history are preserved. Shared3000/5174 listeners
are absent; acceptance did not leave a shared server running.

### Permanent boundaries for owner review and future work

- GOAL-059 remains BLOCKED. LOCAL GOAL-069 acceptance is NOT staging acceptance.
  The initial Goal was LOCAL-only; the owner subsequently authorized and received
  preview172.20.190.16/main deployment on2026-10-24. Preserve the co-hosted Arandi
  application/database. Future releases still require deployment instruction.
- Jupiter development API3000/Web5174;5173 belongs to another application.
  Before any later restart, identify the exact owned process and active attempts.
- Keep PostgreSQL durable outbox/leases and generic Hub identities. No business
  module imports, implicit membership promotion, broader scopes or secret-policy
  change without the approved decision process.
- Preserve the approved GapGPT gpt-6-luna/encrypted credential/100000 input+output
  tokens per UTC month. Never invent usage reconciliation or use customer
  AI_SMART_ACTIONS/Personal allowance. No Hub audio operation was added.
- No model-driven code/permission/business/Incident mutation. Human review only.
- Observed Impact is not downtime; retained Issue counts differ from lifetime
  counters and rule-time Incident snapshots. Unknown is not zero/healthy.
- Offline memory fallback is not durability or a PWA guarantee; no physical
  storage erasure promise when storage is inaccessible. LOCAL measurements are
  not a production SLO, physical disk metric or ten-loaded-product capacity.
- Preserve unrelated user gateway/training edits, output/tmp and AGENTS.md.txt.
  Do not transfer this chat elsewhere or spawn agents without explicit authority.
- Future fixtures must use supported disposable paths, normal membership/RLS and
  complete cleanup. Keep normal runtime Help publication/history intact.

Historical run instructions were consolidated out of this current-task file;
their implementation/failure evidence remains in Evidence, Changelog and Git.
