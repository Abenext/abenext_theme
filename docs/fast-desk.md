# Abenext Desk: complete design, one stylesheet per theme

The eight files in `abenext_theme/public/css/desk/` are the maintained Desk
styles. Each includes the applicable previous detailed CSS sections, in the
original cascade order, consolidated from the 48-file Classic configuration
at commit `9407e5bc9115cfc04b8780ff6fd5df9d5572613c`. Theme-exclusive selectors
for other palettes and clearly unreachable Child Table overrides were pruned;
remote font imports removed. The Child Table keeps Frappe's native layout and
behaviour, with the theme's colours from the "Child Table design v2" section at
the end of each file. Explicit switcher preview selectors are retained.

**Edit the existing theme file for visual changes.** Do not introduce another
global override stylesheet for each design revision. The old CSS overlays and superseded scripts are removed from the current
checkout. Their source history is available in Git at commit
`6893d38956c7264dd19f78a7620de5031897dbdc`. Separate login and game page
assets are unaffected.

- Default / `/app?abenext_engine=fast`: full consolidated CSS for the selected
  theme and the filter/group popup decorator only. Company splash, workspace
  icon classification and form section icon processing have been removed.
  Fast Mode is retained. The navbar animation runs in Fast Mode at 20 steps a
  second; it follows the "reduce motion" setting of the computer. No observers or timers in the design-event runtime.
- `/app?abenext_engine=lite`: previous minimal static gradient-navbar design,
  one shared small stylesheet, without the additional visual helpers.
- `/app?abenext_engine=classic`: same single full stylesheet; on Test theme,
  enable the older interactive Test settings/favorites/sidebar scripts
  explicitly. These scripts still have legacy observers and may cost speed.
- Frappe Light/Dark/Automatic: no Abenext Desk CSS. Native theme choices and
  saved user preferences unchanged.
- Theme Studio: see below. All Site Notification is back since 0.1.2 as
  one light navbar item (`all_site_notification.js`), in every theme. Game Zone
  stays on-demand. Native grid and form logic untouched.

Site-level defaults use `bench --site YOUR_SITE set-config abenext_desk_engine fast`
(or `lite` or `classic`). A query override is request-local. Save any unsaved
form before changing a theme in Lite or Classic mode, where the Desk reloads. In
the default Fast mode the theme changes in place, without a reload.

The full files are significantly larger than the Lite fallback. Consolidation
reduces asset requests, not necessarily CSS rendering cost. Visual comparison
and performance profiling on a real Frappe Desk are required before broad
production deployment.

## Theme Studio (0.1.0)

A new, small Theme Studio replaces the one removed on 28 December 2026. Users
open it from the user menu or from the Switch Theme dialog. It opens beside the
real page, which is the preview.

- Settings belong to one user and one theme, and follow the user to any
  computer. They are stored in Frappe's user defaults (`abenext_theme_studio`).
  There is no DocType and no migration.
- `theme_studio.py` checks every value. `theme_studio.js` writes one `<style>`
  from the saved settings, without observers or timers.
  `theme_studio_editor.js`, the panel, loads only when it is opened.
- `hooks.py` gained `extend_bootinfo`, and Frappe caches hooks: clear the site
  cache once after this update.
- A new colour in a theme file should use the theme's variables, or Theme Studio
  cannot change it.

## Selectors that slow down the Desk

Do not put these in a Desk stylesheet. `test_desk_engines.py` fails if they return.

- `:has()` on a page-level element (`.page-container`, `.layout-main`,
  `.layout-main-section`). The browser re-checks the whole page, and every
  hidden page still in memory, after each small change. Use the route that
  Frappe already writes: `[data-page-route^="List/"]` on the page, or
  `[data-route^="Form/"]` on the body.
- `[class*="..."]`. Every class change anywhere in the Desk triggers it. Name
  the classes.

The theme's Desk CSS and JS URLs carry a version made from the file itself,
because Bench lets browsers keep `/assets` files for a year.

`desk_design_events.js` also skips Frappe's per-value HTML parse for values that
hold only plain tags. All other values still go through Frappe's own check. It
also asks for a report's definition, script and dimensions early, while the
pointer rests on a link to it or when the address changes. For this it wraps
`frappe.xcall` and `frappe.call` for those methods only; every answer is
Frappe's own and a failure falls back to the normal request.

## Repository cleanup

The eight files in `public/css/desk/` are the only maintained full Desk
stylesheets. The single Lite fallback, current login assets, the All Site
Notification script and Classic Test scripts remain.
Obsolete generated CSS overlays, old JavaScript versions and the unused
standalone legacy login/theme examples have been removed. No business DocTypes, user theme preferences or offline game cache are removed.
Rebuild and clear the Desk cache after pulling the cleanup commit.

## Retiring the first Theme Studio on existing sites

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
