# Application input direction — 2026-11-30

User request: all numeric/English input throughout product should be LTR.
Inventory used TypeScript JSX parser, not regex-tag rewriting;161 missing direction
attributes across31 Web/reusable Operations Console source files identified and
annotated. Existing explicit LTR/conditional directions retained. Helper script
scripts/normalize-input-direction.cjs emits apply_patch patches without writes;
--inventory reports remaining unannotated fields. No runtime DOM observer added.

## Semantics

- number/email/password/url/tel/date/time and autocomplete credentials LTR.
- Text technical fields (timezone, AI model, add-on identifier, tenant/release keys)
  LTR, existing slug/key/phone/URL fields left aligned through shared CSS.
- Dynamic custom NUMBER/DATE LTR, TEXT auto.
- Free text/name/search/description/reason auto, text-align:start; Persian labels
  and Persian option labels not flipped. Numeric-only select controls LTR.
- No value normalization/transliteration, schema/API/validation/tenant change.

## Gates and limits

Web83 tests/19 files PASS; Console38/16 files PASS. Console typecheck/build,
Web typecheck/build PASS. inputDirection AST regression checks every editable
input/textarea has direction and typed numeric/credential controls are LTR.
Shared CSS asserts LTR-left/auto-start. Existing Login/Registration tests pass.
Build retains existing large-bundle advisory, not an error. git diff --check PASS.
Browser attempt reported local browser access unavailable; no fresh computed-style,
dark-mode or authenticated all-screen visual acceptance claimed. Prior login/
registration visual results are not substituted for this broader scope.

## Release

Static Web only, Preview then main; no service restart, database mutation, role,
credential or Arandi change. Root release guards retain assist-routing-20261107.
Backups: /opt/jupiter/backups/input-direction-before-20261130.tar and
/srv/jupiter/backups/input-direction-before-20261130.tar. Old assets retained.
JS index-B7Mu48Q2.js / CSS index-BoBlGMTa.css. Operations compiled before Web
bundle to include reusable console changes. Temporary local Vite stopped.
Unrelated dirty gateway/training/output/tmp excluded from commit and release.
