# Abenext Desk: complete design, one stylesheet per theme

The eight files in `abenext_theme/public/css/desk/` are the maintained Desk
styles. Each includes the applicable previous detailed CSS sections, in the
original cascade order, consolidated from the 48-file Classic configuration
at commit `9407e5bc9115cfc04b8780ff6fd5df9d5572613c`. Theme-exclusive selectors
for other palettes and clearly unreachable Child Table overrides were pruned;
remote font imports removed. The native Child Table palette and exclusion
guards are retained. Explicit switcher preview selectors are retained.

**Edit the existing theme file for visual changes.** Do not introduce another
global override stylesheet for each design revision. The old CSS overlays and superseded scripts are removed from the current
checkout. Their source history is available in Git at commit
`6893d38956c7264dd19f78a7620de5031897dbdc`. Separate login and game page
assets are unaffected.

- Default / `/app?abenext_engine=fast`: full consolidated CSS for the selected
  theme and the lightweight design-event runtime (company splash, filter/group
  popup headers, workspace and section icons). Custom theme animations remain
  reduced by the existing Fast Mode policy. The workspace observer is scoped to
  the visible workspace; section icons run on Frappe form events. No global
  theme MutationObserver in the default runtime.
- `/app?abenext_engine=lite`: previous minimal static gradient-navbar design,
  one shared small stylesheet, without the additional visual helpers.
- `/app?abenext_engine=classic`: same single full stylesheet; on Test theme,
  enable the older interactive Test settings/favorites/sidebar scripts
  explicitly. These scripts still have legacy observers and may cost speed.
- Frappe Light/Dark/Automatic: no Abenext Desk CSS. Native theme choices and
  saved user preferences unchanged.
- Theme Studio is removed. All Site Notifications remains paused. Game Zone
  stays on-demand. Native grid and form logic untouched.

Site-level defaults use `bench --site YOUR_SITE set-config abenext_desk_engine fast`
(or `lite` or `classic`). A query override is request-local. Save any unsaved
form before changing a theme (custom switches reload the Desk).

The full files are significantly larger than the Lite fallback. Consolidation
reduces asset requests, not necessarily CSS rendering cost. Visual comparison
and performance profiling on a real Frappe Desk are required before broad
production deployment.

## Repository cleanup

The eight files in `public/css/desk/` are the only maintained full Desk
stylesheets. The single Lite fallback, current login assets, the paused All Site
Notification assets and Classic Test scripts remain.
Obsolete generated CSS overlays, old JavaScript versions and the unused
standalone legacy login/theme examples have been removed. No business DocTypes, user theme preferences or offline game cache are removed.
Rebuild and clear the Desk cache after pulling the cleanup commit.

## Retiring Theme Studio on existing sites

The Theme Studio source page, runtime and dedicated CSS have been removed.
Studio-only selector branches have been removed from the eight consolidated
Desk stylesheets. Studio was a standard Frappe Page, not a separate DocType.
The existing published login appearance and its separate rendering assets are
retained; the embedded Studio editor is no longer available. Old browser-local
Studio drafts are inert and are not read by the new Desk.

Back up each bench's sites, then run:

```sh
bench --site all execute abenext_theme.patches.remove_theme_studio.execute
```

The maintenance function skips sites without Abenext, removes only the owned
`theme-studio` Page and its exact Workspace links/shortcuts, and keeps normal
link checks. Re-running it is safe. It also runs on a future migration as a
post-model-sync patch. No migration is required for this manual cleanup.
