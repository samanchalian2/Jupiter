# Login credential direction and secondary interaction — 2026-11-30

Root cause: inputs inherited RTL/right alignment; login-register-link had no
interactive override for the generic strong button:hover. Icon hover was also
explicitly using the primary fill. Scoped semantic rules preserve existing palette
and primary CTA, keeping register/link/icon interactions soft and readable.

Changed only login markup, Design System CSS, regression tests and docs.
Username/password explicit dir=ltr/class with text-align:left; password reveal
preserves it. Labels/layout remain Persian RTL. Auth behavior unchanged.

Validation:79 Web tests/17 files PASS; Web typecheck/build PASS. Two added source
regressions cover input direction/reveal and soft secondary interaction states.
Local browser with synthetic unsubmitted values: both computed ltr/left, keyboard
focus soft surface,375px document375/no overflow. No login submitted/account changed.
Main after reload: both computed ltr/left; password icon actual :hover=true,
background rgb(244,241,246), text rgb(40,35,45); register keyboard focus matches.
The first live tab loaded a cached old bundle; explicit reload resolved current
index-CdSpZHG1.js. Users with an old open page should refresh.

Static dist deployed Preview then main under existing assist-routing-20261107
release, backups respectively:
/opt/jupiter/backups/login-presentation-before-20261130.tar
/srv/jupiter/backups/login-presentation-before-20261130.tar.
Old hashed assets retained. No API restart, database, credential, other tenant,
Arandi or theme setting mutation. Current JS index-CdSpZHG1.js and CSS
index-DA60gcGl.css. Screenshot output/login-presentation-20261130.jpg contains
synthetic non-secret values only. Temporary tabs/local Vite stopped/closed.

## Registration follow-up

PublicRegistration email, password and confirmation explicit dir=ltr/class and
semantic public-form rule forces left alignment. Existing registration has no
separate username field; email remains identifier. autocomplete=username controls
are covered by the same CSS without adding identity fields or API contracts.
Persian real name remains RTL. Added rendered-markup/CSS regression2 tests;
Web81/18 files, typecheck/build PASS. Actual public main Browser computed
email/password/confirmation=ltr/left, real name=rtl/start. Only synthetic email
typed; account not submitted, password not entered, temporary tab closed.
Preview/main Web-only backups registration-ltr-before-20261130.tar in the same
Jupiter backup directories. JS index-Dcwwr1AX.js, CSS index-jMZ7Y5Q3.css.
No API restart/DB/Arandi changes. git diff --check PASS.
