# Jupiter UX remediation — reports and workspace workflow

## Changes and invariants

- Reports now keep draft dates separate from the last successful summary and
  breakdown. Out-of-order responses are discarded. Inclusive date bounds match
  the existing UTC API (maximum 366 days), with a Persian date equivalent
  and safe handling of blank, invalid and reversed dates. CSV always uses the
  displayed range and reads the controller's actual text response through
  the existing session/tenant-aware request client. Zero values have no bar,
  hashtags retain their names, and a textual table accompanies the daily chart.
- Workspace search now distinguishes unsubmitted, loading, empty and failed
  requests. Each account/tenant has a separate instance. In-app notifications
  read the existing scoped server inbox, no longer rehydrate an organization-only
  browser cache, and use the read endpoint. SSE triggers inbox revalidation
  rather than creating duplicate client-only entries. The unread count is for
  items in the bounded server inbox, not a count for all historic events.
- Setup now separates load errors, blockers, optional recommendations, and
  the final owner action. Requesters receive an explicit next step and can
  refresh membership status without making an administrator request. Failed
  setup requests do not create an optimistic ready state. Route denials and
  unknown paths show a safe way back instead of silently appearing to work.
- Two-row compact header on narrow multi-organization sessions, without hiding
  the selector or altering palette/brand; popovers remain within the viewport.

No product schema, backend endpoints, role policy, ticket lifecycle, or
tenant authorization changed. Existing self-service onboarding policy and
the owner's explicit organization activation step remain unchanged.

## Verification

`scripts/check-workflow-ux-browser.mjs`: local real browser with synthetic HTTP
responses, covering date validation, late report/search responses, actual CSV
download, zero bars and named tags, unread persistence after reload, search
reset on account switch, owner/requester setup states and explicit unknown or
denied routes. Report shell checked at 320/375/768/1024/1440 with a
multi-organization session. This is not authenticated Preview acceptance.

Focused API: 52 passed (reports, organization apps, setup, conversation);
86 migrations rehearsed and isolated database removed, shared roles unchanged.
Web: 93 tests, typecheck and production build. Previous P0 and admin browser
fixtures rerun successfully. No Preview or main deployment in this execution.
