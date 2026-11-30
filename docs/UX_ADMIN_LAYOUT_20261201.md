# Jupiter UX remediation — administrative layout

## What changed

- Platform Applications: filter/list/pagination first, email diagnostics in
  their own disclosure, and one focused review dialog per application.
  Existing start-review, automatic slug, request-information, rejection and
  approval behavior kept.
- Platform Organizations: list and filters stay in place; creation opens a
  separate dialog, and ownerless creation is an explicitly advanced option.
  Member access changes and owner management are separate from routine list
  actions. Status, archive acknowledgment, and restore rules are unchanged.
- Organization Members: list-first with search, status and role filters on the
  tenant's complete authorized collection. Member editing no longer replaces
  table cells. Password reset and profile/role changes have separate requests and
  outcomes; CSV is a secondary action with its own disclosure. Scope resets when
  account/session/organization changes. Search normalizes the query only.
- SLA: all four priorities are shown together, with separate response and
  resolution columns. Only the selected policy opens for editing. Calendar
  and assignment have independent loads, forms, and error states.
- Complementary layouts: catalog and team tasks lead with their lists, directory
  history and advanced scope controls are separately disclosed; the Assist
  queue is distinct from commercial settings. Mobile drawer and shared
  confirmation use native modal isolation, Escape, and focus restoration.

Existing API contracts, permissions, route/query names, brand colors and
font are retained. The change is Web-only and requires no production migration.

## Before/after evidence and verification

`scripts/check-admin-layout-browser.mjs` runs the real local UI in headless Edge
with synthetic session/API fixtures. Baseline uses the previous revision
`15bae2a` with the same fixtures, viewport and data, without changing the
worktree. With `JUPITER_ADMIN_LAYOUT_ARTIFACTS` set, it captures before/after
screenshots at 375 and 1440 under `output/jupiter-ux-layout-20261201` for the
four principal pages. The images contain no customer data.

The local scenario checks RTL and no document overflow at 320/375/768/1024/1440,
right-side drawer and Escape, safe confirmation without a mutation, route/filter
preservation, background focus isolation, independent member mutations and a
successful SLA edit. This complements Web unit and build checks; it is not a
human usability benchmark, a screen-reader conformance report, or authenticated
Preview acceptance.

Final local gates: Web 89 tests, Web typecheck and production build, P0 Browser
regression, and the admin Browser fixture passed. The focused real API suite
passed 19 tests (Assist, onboarding, membership discovery, SLA). Rehearsal of
all 86 migrations passed; the temporary database was removed and shared-role
attributes were unchanged. `git diff --check` passed. No Preview or main
deployment in this execution.
