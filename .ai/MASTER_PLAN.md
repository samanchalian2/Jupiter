# Master Plan

## Approved Personal Service program

GOAL-060 fixes the architecture and decisions. Delivery then proceeds one Goal
at a time through GOAL-061 personal workspace identity/provisioning/routing,
GOAL-062 personal support/catalog/agent access, GOAL-063 allowances/packages
and Platform controls, GOAL-064 payment core/Zarinpal, GOAL-065 personal UX and
Help, and GOAL-066 hardening/E2E acceptance. Defaults are 3 support cases and
10 AI Smart Actions per UTC month; Platform Admin owns configurable commercial
and operational policy, never security invariants.

GOAL-061 through GOAL-066 are complete. The Personal Service program passed its
final cross-domain hardening/E2E acceptance; evidence is in
`docs/GOAL_066_EVIDENCE.md`. No next product Goal starts automatically.

The MVP progresses through: (1) execution/documentation baseline, (2)
foundation and local runtime, (3) tenant-aware identity and directory, (4)
ticket lifecycle, (5) conversation/audit, (6) media, (7) requester and staff
interfaces, (8) AI gateway and text analysis, (9) AI review/response, (10)
voice/jobs, (11) search/rating/dashboard, and (12) hardening/release.

Each phase is represented by one independently verified Goal in
`EXECUTION_PLAN.md`; no Goal begins automatically after its predecessor.

The approved post-MVP smart-intake extension progresses through: (13) secure
per-organization OpenAI-compatible credentials, (14) a tenant-scoped pre-ticket
text/voice pipeline, and (15) the responsive smart composer and browser
acceptance suite.

Post-MVP operational hardening adds (16) a Platform Admin-only, safe
connection diagnosis for saved AI settings before a requester uses smart intake.

The approved smart-classification enhancement progresses through: (17) an
Organization Admin-approved IT/service catalog starter template and pending
catalog governance; (18) tenant title-library and typed tag vocabulary with a
versioned intake contract; and (19) composer, search/report and acceptance
integration. Goals 017 through 019 are complete locally. Each organization
must still install the approved starter catalog or govern its own vocabulary
before AI can suggest tenant-specific categories and typed tags.

The approved multimodal guided-intake extension adds (20) ordered text/voice
conversation, separate AI interpretation and non-blocking clarification before
the final explicit ticket submission.

The approved secondary-ticket extension adds (21) requester-confirmed atomic
creation of validated, privacy-preserving secondary tickets.

The approved intake-experience refinement adds (23) a persistent compact
messenger-style follow-up composer after the first requester message, with
collapsible structured ticket details. GOAL-023 is complete locally.

The organization-control refinement adds (24) a separately governed Smart
Intake policy and one contextual send action. GOAL-024 is complete locally;
GOAL-025 continues the deferred navigation interaction polish.

The requester-intake refinement adds (26) an explicit, confirmed cancellation
path for an unsubmitted temporary intake. It deletes the pre-ticket session,
raw conversation, AI interpretation and temporary audio without changing the
fixed ticket lifecycle. GOAL-026 is complete locally.

## Master Upgrade program

The approved enterprise upgrade starts at GOAL-030. Its detailed source of
truth is `UPGRADE_MASTER_PLAN.md`; DEC-018 through DEC-027 define the approved
architecture boundaries. The sequence adds organization application and
provisioning, tenant setup/routing, user provisioning and directory connector,
minimal commercial capability/usage, commercial Smart Actions, Jupiter Assist,
platform commercial controls, product Help and final hardening. Each Goal is
independently verified and documents Persian Help impact before the next Goal.

## Post-release roadmap — Jupiter DevLoop

**Status.** Approved strategic direction for future development. DevLoop sits
alongside ITSM and J-Assist integration in the [product vision](PROJECT.md#product-vision).
Delivery timing and implementation require separate owner approval. The approved
integration priorities, current milestone, and release critical path stay in
force.

- **Capture and triage.** Accept bugs, suggestions, and other feedback through
  standalone Jupiter, embedded widgets, plugins, SDKs, and APIs. Collect only
  relevant technical context with authorization and tenant-scoped access. Use
  Observability Hub for available technical evidence. Categorize and group
  related reports while retaining their links to the original reporters.
- **Turn feedback into engineering work.** Produce an actionable task with the
  problem, permitted evidence, and acceptance criteria. Link it to GitHub Issues
  or another issue tracker. Use a provider-independent integration for coding
  agents such as Codex, Claude Code, Cursor, and GitHub Copilot.
- **Follow the work through release.** Track code changes, test results, pull
  requests, and release versions. Notify the original reporters when the outcome
  and affected version are known.
- **Reuse existing systems.** Build on ticketing, AI Gateway, Observability Hub,
  SDKs, and APIs. Prefer extending these components and adding adapters where
  needed. Offer basic capabilities for free and advanced AI capabilities as paid
  features.

This roadmap item records product intent. It authorizes documentation only.
