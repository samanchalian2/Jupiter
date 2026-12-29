# Jupiter Design System V2

Ticket replies label their audience at the point of writing. Internal notes
have no attachment control; public attachment retries are secondary actions
and never repeat a submitted ticket or reply. Assist identifies the selected
organization and ticket above its composer, with separate loading, refresh
error and mutation outcome messages.

Administrative pages follow title and context → primary action → filters →
list/form → result. Keep 8px between grouped actions, 16px between controls
and 24px between sections. At narrow widths, search spans the toolbar while
short filters may share a row. Larger editors open independently of the table;
secondary imports and advanced controls use labeled disclosures. Native modal
dialogs and the existing right-side mobile drawer exclude background focus and
restore the opener on dismissal. Do not introduce parallel navigation or
adjust brand tokens to achieve the new hierarchy.

Reports distinguish edited dates from the applied dataset and export. Use
explicit loading/empty/error states and provide text for chart values.
Announcement badges reflect server unread state, not the number of items
rendered. On narrow multi-workspace sessions the header can reflow to two
rows so the context selector and actions stay visible. Setup surfaces blocking
requirements before optional recommendations; permissions remain server-owned.

Published Help, contextual Help, knowledge reading and Help authoring preview
share a bounded article style with text headings, paragraphs, lists and code.
Keep reading separate from authoring. Contextual Help uses a modal with Escape
and focus restoration; list, article and retry statuses remain distinct.
Load secondary workspaces on demand while leaving the app shell and ticket
composer available during normal navigation.

Admin/settings action groups use8px horizontal/vertical gap with wrapping; shared
groups cover inline/table/member/button-row/dialog/appearance-preview controls.
Legacy adjacent buttons/semantic button-links receive logical RTL-safe spacing
only outside these groups, preventing double gap. Do not solve spacing by growing
buttons, changing colors/weight or shrinking accessible touch targets.

GOAL-070 keeps onboarding/SLA inside existing compact semantic surfaces, palette
and Shabnam-first stack. Global organization-application entry is a normal link
from personal actions, chooser and account menu, not another navigation system.
Delivery state distinguishes unconfigured/failed/transport-accepted from verified.
Wizard summarizes COMPLETE/optional SKIPPED/pending; backend readiness is separate.
Owner is translated only for display, never added to ordinary assignable roles.
The temporary-password screen replaces normal login content until server-issued
session exists; it has no normal tenant controls or decorative new shell.
Wizard routing must consume router location, including return from administration.
Request keys use cryptographic-byte fallback on HTTP Preview, not randomUUID alone.
Compact Platform create labels/selects have min-width0 and bounded width: long owner
options must not expand document width. Non-Platform account switches on a retained
Platform URL show an explicit denied state, never an empty router-basename mismatch.

Operational Investigator optional caps stay inside the existing compact policy
form, using a semantic fieldset without decorative cards/new navigation/colors.
Blank and zero are distinct; micro-USD units and explicit per-million rates must
be labeled. Incomplete/unpriced totals are never presented as complete spend.
Wide usage evidence uses an internally scrolling keyboard-focusable table;
fieldset min-width:0 prevents mobile document overflow. Existing Shabnam-first
font/palette/touch-target conventions remain unchanged.

DEC-061 Live Monitor uses a named focusable inner-scroll table(min1100px,
max-height40rem), explicit App/env context, compact expandable descriptions/
Issue titles and separate lifetime statistics. UTC times normalize to ISO Z,
stay LTR/nowrap with210px first column. Missing relations show unknown, no nested
JSON/new card/navigation/palette. Explain pause versus collection/detail reading.

DEC-060 correlation is a lazy expandable Event-detail section, no new primary
navigation/card/palette. Explicit Trace/Request selector, UTC range/default hint,
truthful missing-ID/incomplete evidence and exact seed-tenant context. Fixed
chronological columns use850px keyboard-focusable inner scroll instead of
compressing text on375px. Technical IDs/times are isolated LTR. Outer lazy details
must share the semantic class so its summary, not just row summaries, has>=44px
hit height; native four-width measurement and Enter opening are required.

DEC-059 Investigator uses existing compact number inputs with explicit units,
bounds and per-App policy explanation. No wizard/new navigation/palette. Blank
secret means preserve, not delete; human reconcile remains a separate confirmed
action. Reset transient forms/messages on context change without claiming that
the already submitted server operation was cancelled.

DEC-058 Human Notes shows dedicated latest notes, not a filter of an activity
page. Explain independent100-row newest-first limits without a new navigation,
card or palette. Current-state label must not imply rule-generated NEW is a
human decision. Embedded Platform query context remains intact on fragment back.

DEC-057 Incident workspace is a distinct article/page on a strict scoped host-
portable fragment, not an inline renamed detail. Named Summary/Impact/Timeline/
Issues/Feedback/AI/hypotheses/actions/human/Audit sections use readable Persian
text, evidence references and unknown/retention disclaimers. Existing palette,
compact headings and 44px controls; 640px inner-scroll tables. Separate human
status versus note/assignment forms, no auto-run suggestion controls/new main nav.

DEC-056 Issue Explorer uses compact existing controls for sorting/grouping/status
and keyboard-operable summary buttons for full-result drill-down. No new palette,
navigation/card/wizard. The list is a keyboard-focusable inner-scroll region;
affected-release evidence has explicit retained/bounded/unknown semantics.
Visual QC found a 375px no-overflow table still compressed labels into vertical
text. Issue table now has 900px inner-scroll minimum, 240px title column,
bounded 40rem viewport, sticky headings and compact expandable long titles.
Issue detail tables retain 640px inner width. Explicit select accessible names
match their Persian labels; Issue row severity/status use existing Persian map.

DEC-055 keeps own identity in compact read-only header details and grant/key
controls in lazily opened existing Applications details, not new navigation.
Preserve expanded subforms across metadata refresh while clearing one-time secret
on dismissal/context/unmount. Fixed localized error messages explain manual
duplicate/managed/expired cases; uncertain key result never implies rollback.
Tables have 560px inner-scroll minimum for readable labels on narrow RTL screens;
document overflow is forbidden. Key field is masked by default, explicit reveal
and dismiss only, no auto-copy/download. Existing palette/weights remain unchanged.

DEC-054 policy editing stays inside existing Application management with the
same semantic colors. Source checkboxes have 44px labels; category percentages
use a responsive grid, no new navigation/card/wizard. Persian impact text names
whole-App scope, terminal exclusion, independent SDK sampling and severe bypass.
Safe reason/confirmation is separate from ordinary metadata configuration.

DEC-053 adds one compact configuration section inside existing Applications
navigation, not a new menu/wizard. Application identity is read-only in a native
details block; mutable metadata/origins and environment enablement have separate
reason/impact confirmation. Known state labels are Persian, technical keys stay
LTR. Checkbox labels/summary controls retain 44px targets without decorative
cards, larger headers or palette changes. Application/environment refresh keeps
the selected environment when it still exists; stale App responses are discarded.

DEC-047 comparison stays inside the Analytics report selector. Explicit current
scope add/remove controls preserve the selected per-product environment/tenant
list while navigating App selectors; no new sidebar, wizard or decorative cards.
Results show server-provided product/environment names and scope coverage, with
readable product-name widths and a named keyboard-scrollable inner table region.
Filter/selection changes clear obsolete results; do not leave stale cross-scope
numbers visible while a replacement request is pending.

GOAL-069 analytics uses one compact report selector and existing semantic colors,
not a new navigation pattern. Ranked tables retain readable minimum column widths
and a named keyboard-focusable inner scroll region on small screens; never let
document overflow or letter-by-letter header wrapping substitute for readable
data. Selector touch target remains at least 44px. Unknown values display «—».

## Purpose and principles

Jupiter is a Persian-first, RTL enterprise service-management product. The UI
must feel calm, precise, trustworthy and efficient for prolonged Help Desk
work. Hierarchy comes first from grouping, spacing, alignment and restrained
weight—not oversized type, decoration or color. Preserve a manual path for
every AI-assisted workflow and show AI provenance clearly.

Use the minimum visual weight needed to communicate an action or state. Avoid
marketing-style heroes, heavy gradients, glass effects, decorative icons,
unnecessary card nesting, large shadows and equally prominent CTAs.

## Brand and tokens

Jupiter's canonical palette is Lavender `#796E89` and warm Beige `#D8C3A6`.
Lavender is reserved for primary actions, selected navigation and focus; Beige
is the visible but quiet companion on secondary controls, page-context washes,
empty/helpful states and the compact shell header. It must appear often enough
to establish the two-color identity, but never as body text or a large,
saturated canvas. Canvases and ordinary work surfaces remain neutral. The canonical tokens live in
`apps/web/src/design-system.css`.

The canonical built-in brand asset is `apps/web/public/jupiter-logo.png`: the
Lavender/cream/gold planet and Jupiter wordmark supplied by the product owner.
Full-size brand placements use the asset without adjacent duplicate product
text. Compact shell and mobile placements reveal its planet symbol from the
same asset. Tenant-provided overrides remain standalone; wide wordmarks use a
bounded leading-symbol crop only in icon-sized contexts.

| Group | Tokens |
| --- | --- |
| Surfaces | canvas, surface, surface-subtle, surface-raised |
| Borders | border, border-strong |
| Text | text-primary, text-secondary, text-tertiary, technical |
| Brand | brand, brand-hover, brand-active, brand-soft, brand-border, warm, warm-soft, on-primary |
| Semantics | success, warning, danger, info |
| Spacing | 4, 8, 12, 16, 20, 24, 32, 40 px |
| Radius | small 6px, medium 10px, large 14px |
| Elevation | none, subtle, elevated |

New code uses semantic `--color-*`, `--space-*`, `--font-*` and
`--radius-*` tokens. Legacy aliases remain only while existing page CSS is
migrated. Supported density hooks are `comfortable`, `standard` (default) and
`compact`; they may affect control and table-row height, never semantic colors
or unreasonable type sizes.

## Typography and layout

Use the deployable Shabnam font first, followed by Vazirmatn and Persian-safe
system sans-serif fallbacks. Page titles are compact, section titles only
slightly stronger than body text, labels use medium weight, and ordinary button
text uses normal/medium weight. Technical identifiers, emails, URLs and code
use `dir="ltr"` and the technical font token when helpful.

Use a narrow content container for forms/settings and a wide workspace
container for queues and data tables. Tables may use contained horizontal scroll
on small screens; document-level horizontal overflow is never acceptable.

## Reusable primitives

`ui.tsx` is the shared primitive entrypoint. It provides Button, IconButton,
Card, PageHeader, SectionHeader, EmptyState, Alert, LoadingState, StatusBadge,
TableShell, HelpTrigger and ConfirmDialog. New or redesigned screens should
prefer these over raw controls when the primitive fits.

- Button hierarchy: one primary action per local task; secondary for important
  alternatives; ghost for contextual actions; danger only for destructive work.
- Alerts distinguish server/action failure from inline form validation and can
  include a retry action.
- LoadingState is the shared non-blocking loading pattern; do not combine a
  persistent loading message with an error state.
- StatusBadge uses semantic tone plus readable text. Color is never the only
  state signal.
- EmptyState explains what is absent and gives the next permitted action.
- HelpTrigger is the single compact entrypoint for tooltip/short help/future
  documentation; do not scatter arbitrary question-mark icons.

GOAL-047 uses this trigger for AI ticket review, directory connection and
Jupiter Assist policy guidance. The Help Center is a two-column discovery/read
workspace on desktop and a single-column sequence on small screens; it uses
ordinary cards and text hierarchy rather than a new navigation pattern.

## Forms, tables and feedback

Labels sit with their controls, required/disabled/read-only state is explicit,
and help text is close to the affected field. Group long forms by task rather
than placing all controls in one card. Tables keep IDs and metadata visually
secondary, use a subtle row hover/focus state, keep actions contextual, and use
a menu when actions become numerous.

Use Persian, action-oriented feedback. Technical server details are not shown
by default. Retry is shown only when it is meaningful. Dialogs must have an
accessible name, Escape close, a visible initial focus target and focus return.

## Navigation, RTL and accessibility

The product shell remains sidebar + header on desktop and drawer + header on
mobile. Active navigation is clear but restrained. Organization Administration
will use an internal grouped navigation rather than a growing horizontal tab
strip. Platform context and organization context must be visibly distinct by
label/structure, not by a separate theme.

### Product shell decisions

- Desktop uses a 232px sidebar and a 56px header; the collapsed sidebar is
  64px wide. These are functional dimensions, not decorative whitespace.
- Navigation labels and buttons default to normal/medium weight. An active
  entry uses the brand soft surface, a subtle border and a narrow inline-start
  accent—not heavy bold text or a filled purple block.
- Collapsed desktop navigation preserves an accessible name and native tooltip
  for every icon-only route. Icons retain at least a 40px target.
- The header is a thin contextual bar, not a card or persistent banner. Search,
  notifications, organization context and account controls are compact,
  neutral controls and use the brand surface only for hover/open/focus.
- A member of one organization sees a non-interactive organization context;
  organization selection appears only when there is a genuine choice.
- The header label distinguishes organization and platform context without a
  separate theme. A Platform Admin's ordinary organization access continues to
  use the same shell.
- Mobile keeps the existing menu button and modal drawer. The drawer has no
  bottom navigation or decorative shortcuts; it focuses its first control when
  opened, closes with Escape or its backdrop, and returns focus to the menu
  trigger. Its rows retain a 44px touch target.
- The compact brand symbol and mobile menu are separate fixed-size header
  targets with visible spacing; image cropping must remain contained within the
  brand frame. At narrow widths, remove the redundant page title and then the
  single-organization label instead of shrinking or overlapping these targets.

### Organization administration workspace

Organization Administration is a workspace, not a horizontally growing tab
strip. Desktop uses grouped vertical sub-navigation beside the selected
section. The groups reflect only delivered capability: users; services and
structure; operations; settings. Do not add placeholders for directory,
commercial AI, Jupiter Assist, billing, owner, help or other future product
areas.

Each delivered section has a stable `/admin/<section>` deep link and uses the
same workspace heading, navigation and feedback area. On mobile, replace the
vertical navigation with a single labelled grouped section selector; do not
introduce horizontal scrolling tabs or bottom navigation. Active entries use
the same restrained surface, border and inline accent as product navigation.

Target WCAG AA: keyboard operation, visible focus, semantic landmarks/labels,
dialog behavior, contrast, touch targets and non-color status cues. Test 375,
768, 1024 and 1440px after each affected screen migration. Chevrons, drawers,
tables, pagination and inline LTR values must read natively in RTL.

### Platform administration workspace

Platform Administration uses compact grouped in-page navigation rather than
an expanding horizontal tab strip. Desktop presents a quiet sticky rail for
overview, organization/access, service and platform-setting groups; widths at
1100px and below use one labelled grouped selector. The selected section is
stored in the URL so refresh, browser history and direct links remain stable.

Operational lists use a shared filter toolbar, visible result count and
10/25/50 item pagination. Search, status and page state are URL-backed. A
filtered no-result message must be distinct from a genuinely empty dataset.
Row actions open a bounded detail surface; create/edit forms remain hidden
until an explicit action requests them. The Commercial console additionally
uses task-oriented subsections so product, subscription, capacity, personal
service and Assist controls are never presented as one continuous page.

These patterns reuse the active Jupiter semantic tokens. Platform context does
not introduce a new palette, dense card decoration, chart library or alternate
shell. Navigation active state uses the existing soft surface, border and
narrow inline accent, with medium—not heavy—label weight.

## Observability self-health workspace

The shared Console health view uses quiet sections and source-separated field
groups, not new cards/charts/shell. It distinguishes measured server counters,
reported Browser SDK and reported Node SDK. Unknown/null is “هنوز اندازه‌گیری
نشده”, never a fabricated zero/green health signal. Environment-wide scope and
logical-row storage basis are explicit; tenant filters do not pretend to apply.
Refresh has a 44px target; unrelated list pagination/CSV is absent. App/environment
switch unmounts old health state immediately. Use inherited semantic brand/font
tokens with no palette change. Shared authenticated RTL checks cover 375/768/
1024/1440; they do not replace final live-Jupiter host-shell acceptance.

## Persian terminology

| Concept | Standard term |
| --- | --- |
| End-user work item | درخواست (requester view), تیکت (operational view) |
| Person with tenant access | عضو سازمان |
| End-user | درخواست‌کننده |
| Service agent | کارشناس |
| Queue lead | سرپرست |
| Tenant administrator | مدیر سازمان |
| SaaS administrator | مدیر پلتفرم |
| Service unit | واحد |
| Taxonomy | دسته‌بندی / زیردسته |
| State / urgency | وضعیت / اولویت |
| Service target | SLA |
| Reviewed articles | دانش‌نامه |
| Assisted analysis | هوش مصنوعی |

## Appearance governance and overrides

GOAL-045 provides data-driven, validated, auditable platform appearance
settings. They are restricted to approved brand presets with contrast review,
platform logo/default identity, density and radius presets. They never accept
arbitrary CSS or JavaScript, external logo URLs, or changes to semantic
success/warning/danger colors.

Override order is explicit: platform defaults → organization logo/approved
organization identity → page content. Organization branding cannot override
semantic tokens, security-sensitive UI or layout rules. Adding persisted
platform appearance settings requires an ADR and a separate Goal because it
changes API/data contracts.

The Lavender/Beige remediation makes `#796E89` the built-in Jupiter primary and
permits only an audited, hex-normalized Custom Primary override. The fixed
Light family is hover `#6D627D`, active `#61566F`, soft `#F4F1F6` and emphasis
border `#D9D1E0`. Beige `#D8C3A6` is paired with soft `#F8F2EA`, border
`#E7D8C5` and accessible text `#67543F`; the base Beige is never used as
ordinary body text. The
Dark family uses black-adjacent neutral surfaces with a lighter Lavender action
token and the same restrained Beige support token. Theme preference is a
local, user-controlled visual preference—not a Platform or tenant setting.
Runtime precedence is System → Platform → Organization, and each reset removes
only its Custom Primary override while preserving preset, density, radius and
logo. Button foreground is selected deterministically between white and the
approved dark foreground; canonical Jupiter primary controls use white at
`4.77:1`, while primary text on light surfaces uses the derived accessible
primary-text token.
Strong brand hover and active surfaces must always use the matching
`on-primary` foreground for both text and icons. Soft brand surfaces retain an
accessible `primary-text` foreground; never combine a strong brand background
with an inherited dark or muted foreground. The Web contrast regression test
audits every Hover/Focus/Active rule that uses a strong brand surface and must
remain in the release gate.

## Do / don't

Observed impact panels use the existing compact semantic field grid and neutral
surface, without extra decorative cards or new palette. Label lifetime Issue
statistics, live retained observations and Incident rule-time snapshots separately.
UTC timestamps stay LTR within RTL; long explicit feature codes wrap. Unknown is
—, not0; zero observed evidence never means healthy. No automatic priority-score
decoration or model-generated business-state treatment is introduced.

The Hub Help adapter uses existing compact HelpTrigger/neutral surface tokens,
44px minimum targets and a bounded plaintext reader. Position the reader within
the viewport at desktop and mobile widths; document scrollWidth alone cannot
detect RTL clipping, so acceptance also checks the complete bounding rectangle.
No additional product navigation or palette is introduced. Its reusable Console
remains independent of Jupiter's Help engine.

Do use neutral surfaces, compact headings, meaningful grouping, controlled
brand emphasis and reusable primitives. Don't add a new component library,
change the React/Vite stack, create arbitrary tenant themes, make AI look like
decoration, or alter ticket/AI/authorization behavior for visual convenience.
# Assist routing (DEC-071)

Login credential values explicitly use LTR/left alignment, independent of Persian
RTL labels. Login secondary/register/link and icon hover/focus/active remain on
soft brand surfaces with text-primary foreground, never mimic the filled primary
login CTA. Preserve visible focus outline and current palette.
Public registration email, password/confirmation and autocomplete=username inputs
also use LTR/left alignment. Real-name fields and Persian labels remain RTL.

Application-wide input direction: numeric/date/time/email/username/password/URL,
technical identifiers, phone, model, timezone and code controls explicitly LTR and
left aligned. Free text/search/name/description use dir=auto and text-align:start
so Persian/English content follows its first strong character. Dynamic custom
NUMBER/DATE fields LTR; custom TEXT auto. Labels/layout/selects with Persian
option labels remain RTL. Do not rewrite values, numbers, validation or API input.
The same rule covers reusable Operations Console controls; inputDirection test
audits JSX editable control coverage and numeric/technical type direction.

Use a compact native radio group labelled «رسیدگی توسط», default organization
team. Jupiter remains visible when disabled, with readable inline reason rather
than tooltip-only text. No color/brand change or new navigation. Native keyboard
behavior and44px label targets. Operational Assist reply forms are not commercial
configuration forms and must remain visible when those forms are collapsed.


## Gate B5 · 2026-12-29

Human-Friendly, Agent-Ready and Automation-First are permanent design principles. Keep standalone use, role checks and explicit human approvals. Test named controls, keyboard navigation, RTL and mobile first actions. Role-specific queues, scoped technical context and public onboarding. Keep public replies separate from internal notes and service evidence separate from ticket progress.
