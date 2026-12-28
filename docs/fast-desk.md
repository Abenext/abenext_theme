# Abenext Fast Desk (one stylesheet per theme)
 
Default for the eight custom themes. The full Frappe Light/Dark/Automatic
choices remain native. No migrations or new database fields.

- Eight independent source files under `abenext_theme/public/css/desk/`.
  Only the saved custom theme's one stylesheet is added by `desk_engines.py`.
  Frappe Light/Dark/Automatic add no Abenext CSS. No CSS imports.
  All native form and child table CSS/JS is untouched; the application no
  longer loads the 48 Classic styles or workspace/sidebar/section observers
  by default. Edit the existing theme file, not a new overlay stylesheet.
- Switching to or from a custom theme requires a confirmed Desk reload.
  Unsaved documents are protected by the existing dirty-form guard.
- Two small JS files: theme switcher and Game Zone link. The game is still
  prepared inside its own page, and saved scores and profiles are unchanged.
- Native splash, forms, filters, lists, dialogs and sidebar structure. Gradient
  navbar, existing palette, workspace title accents and bold workspace labels.
  Premium motion, custom form/list/dialog styling, special Test sidebar features
  and custom splash are not loaded in Fast mode.
- Theme Studio and All Site Notifications remain paused in both modes.
- Existing login appearance and theme validation hooks are unchanged.

Compare the previous design without writing a user or site preference:
`/app?abenext_engine=classic` (requires a custom theme selected).
Return to `/app?abenext_engine=fast`. The query is only applied to the current
full Desk response, not persisted by SPA navigation.
 
To use the previous engine as a site default (run from the bench):
 
```sh
bench --site YOUR_SITE set-config abenext_desk_engine classic
bench --site YOUR_SITE clear-cache
```
 
Use `fast` instead of `classic` to restore the default Fast Engine.
No uninstall or migration. Existing theme preferences are unchanged.
 
Regression tests: Python context asset selection, JavaScript syntax and mocked
theme switching. Live Frappe UI compatibility and speed need site testing.
