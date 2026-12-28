# Historical design notes

These notes describe the development of Theme Studio and earlier Desk versions. The current Theme Studio is paused; its latest sources and saved designs remain available. Old versioned CSS/JS assets referenced below are historical and may be retrieved from Git history (commit `6893d38956c7264dd19f78a7620de5031897dbdc`). Do not use the old deployment or asset paths; see [current Desk maintenance](docs/fast-desk.md).

# ABE Theme Studio V4 (Live)

Open ABE Theme Studio from the user menu, or `/app/theme-studio`, while using Water, Abenext, Elastic, Royal, Emerald, Titanium or Test.

- Save Draft changes only the preview. Apply to Me styles the actual current ERP Desk theme for the authenticated user in this browser.
- Each active theme has separate draft and applied settings. Existing Test preferences remain in their original storage key and are never automatically imported into live themes. Selecting another color preset customizes the current theme; it does not switch the native ERP theme. Reset removes only the current theme's personal Studio settings.
- Until Apply to Me, all live themes retain their original styles. Switching to unsupported themes removes Studio overrides. No company-wide publishing, shared defaults, cross-device storage, or business-data writes.
- JSON import/export retains V1 format and validated settings. Existing Test compact sidebar and dark preview remain separate options. Studio previews use sample records; the real ERP retains its data and actions.
- Default editor values approximate the existing live design; applying a preset may change sizing and styling as well as colors. The original theme can always be restored with Reset.

## Default and animation
- Appearance → Default selects the original theme. Apply to Me removes Studio overrides rather than applying approximate preset values. Restore Default is the immediate confirmed reset, scoped to the current user/theme.
- Animation offers Theme Default, six identity effects, Aurora Glow, Floating Particles, Light Sweep and Gradient Flow. Any effect can be selected independently of the color preset. Speed (25–200%), intensity (0–100%), direction, enable/disable and custom effect color are saved per user and theme. The custom color applies to the four new effects; original artwork retains its own colors. Reduced-motion preferences are respected.
- Existing V1/V2 storage and JSON remain compatible. Old settings default to their previous identity motion, speed and intensity. Editing the default preview creates a custom design on Apply to Me.

## Apply feedback
- Preview-only changes, saved drafts, applied designs and original themes have distinct persistent states. Apply verifies the active Studio attributes and inline design tokens, then verifies browser storage by reading back the saved record.
- Apply and Restore Default show a native Frappe confirmation dialog with changed settings (up to five) or a no-new-changes message. A failed write is explicitly marked session-only. This confirms the configuration, not a visual audit of every ERP page.
- Preferences remain isolated by user and theme. No new Page migration is required.

## List View height
- The dedicated List density stylesheet enforces the selected 28–52px height on native List View headers and data rows in light mode, rather than only setting their minimum height. Desktop rows use the chosen height; mobile retains a 36px minimum. Existing saved settings work without re-applying. Restore Default disables these overrides. The test harness uses Frappe v15-style row markup, not a deployed ERP instance.

## Test workspace sidebar

- Test only: compact 32px menu rows, 220px default desktop width, clearer 22px icons, soft active and hover states. Existing icon-only toggle and ABE Theme Settings remain the mode control. On smaller screens rows keep at least 40px and the native sidebar overlay is preserved.
- Studio > Sidebar adds Test-only row height, menu font/icon size, icon ink, hover, animation and Favorites visibility. Draft/Apply and Restore Default retain the existing behavior. Applied personal Studio design controls target the light interface.
- In expanded mode, hover/focus a public root workspace and click its star to pin/unpin it. Favorites are based on existing native links, not a workspace reorder or a permissions change. Favorites are per user/browser, limited to 20, excluded from edit mode, and retained separately when Studio design resets. Icon-only mode shows pinned shortcuts; expand to edit pins.
- The six production themes receive no sidebar styling or controls from this experiment.

## Refined Test sidebar (V2)
- Rebalance the Test menu after user visual feedback: 22px default icon, 20–26px adjustable icon size, fixed icon slot and removal of inherited SVG margins/flex shrinking. Old saved smaller icon values are clamped to 20px on load. Other saved design values and pinned modules are preserved.
- Align top-level rows within the rail by removing the native negative margin. The full-size Compact Sidebar button becomes a low-profile Workspace header with a collapse icon; the native V6 toggle and keyboard focus remain intact.
- Only Test is affected. The six production themes continue to use their previous styling.

## Test Workspace Navigator
- New Test-only navigation surface: clean white (dark surface in dark preview), quiet Navigation heading, search field, compact rows, restrained active accent and clearly separated Favorites.
- Search uses the existing public root workspace links for the signed-in user, never fetches or exposes hidden workspaces, and leaves native navigation and child expansion untouched. Type to filter, Enter to open the first result, Escape to clear. Search hides in icon-only mode and workspace edit mode; the native sections return when cleared.
- Studio > Sidebar > Workspace search toggles the new field. Preview remains illustrative; new settings default to enabled, and old saved widths, sizes and favorites are preserved. Default expanded width for fresh Test preferences is 232px.
- Production themes unchanged. No new Page or migration required.

## Test sidebar hover expansion
- The Test compact sidebar expands temporarily when a desktop mouse enters and returns to icon-only when the mouse exits. The top toggle pins it open or returns to compact mode. Keyboard focus can expand the rail; touch users retain manual toggle, and small screens use the native expanded overlay.
- ABE Theme Settings > Auto Expand on Hover is on by default and can be disabled. Fresh Test preferences start compact; existing users retain their saved compact/normal choice. Temporary expansion never saves preferences. Native search, favorites and submenu controls remain in expanded mode.
- Compact row icons are centered independently of submenu arrows, including nested rows. Other themes are unchanged.

## Theme-wise shortcut counts
- Quick Access / Shortcut badges (e.g. Available, Pending, To Bill and numeric counts) now use the current theme accent and its light background, including personal Studio Primary color settings. Number Card amount color stays independently configurable; existing saved amount values are preserved.
- The stylesheet applies to all six production themes and Test, only inside non-editing workspace shortcut widgets. Form and List workflow/status colors remain unchanged. No migration or reset is required.

## Form tab sizing
- Native form tabs (Details, Dashboard, Inventory, etc.) have a 14px label, 42px minimum height and 14px horizontal padding across the six production themes and Test. Narrow screens use 11px horizontal padding; native scrolling, active colors and functionality are unchanged.
- The Studio form preview uses proportionally larger labels. No new preference, migration or reset is needed.

## Form sidebar plus hover
- Native Assigned To, Attachments, Tags, Share and Reviews add buttons get a short theme-colored circular highlight, SVG quarter-turn and 15% zoom on hover or keyboard focus. Click gives a subtle press effect. Mouse exit restores the normal icon. No native button dimensions, visibility, permissions or event handlers are changed.
- All six themes and Test use their current accent, including applied personal Studio colors. Reduced-motion and Test animation-off preferences suppress movement. No migration is needed.

## Theme-aware dialogs and upload icons
- All native Desk modal headers now follow the active theme (including personal Studio Primary color) instead of a hard-coded pink tint. Add to ToDo and Upload also get matching field borders, focus, selected-user pills, primary/secondary actions and a lightly tinted upload drop zone.
- The four built-in upload sources use new outline icons, compact cards and a short lift/zoom/tilt on hover or keyboard focus. CSS identifies the Frappe v15 native SVG path signatures, not labels or positions, so omitted sources and translated labels work. Unknown artwork is retained; Google Drive and custom source logos are not replaced.
- Existing native handlers, privacy state, readonly/disabled fields, validation and modal scrolling remain intact. Reduced-motion and Test animation-off suppress motion. Applies to all seven themes without migration.

## Readable Connections counts and compact add buttons
- All seven themes: native linked-document count badges use bold white 12px text on the current theme accent and expand to fit multi-digit counts, including 99+. Existing count values, links and hidden zero-count behavior are unchanged.
- Connections add buttons are 24px square with a 13px white plus, quarter-turn/zoom on hover or keyboard focus, and a subtle press effect. The visual feedback does not shift adjacent links.
- Frappe's permission-based button visibility, native actions, open-notification badges and other document status indicators are unchanged. Reduced-motion and Test animation-off suppress motion.

## List header colors and Print / Reload icons
- List View column headers and record counts follow the current theme accent, with a matching light header surface instead of the legacy fixed pink background. Applied Studio colors and Test dark List View remain supported. Existing List View density, sorting, checkbox selection, filters and data-row status colors are untouched.
- Native Print and Reload toolbar icons use the active accent. Print lifts and zooms on hover/focus; Reload rotates and zooms. The original button handlers and visibility are preserved, and movement respects reduced-motion and Test animation-off preferences. All seven themes are supported.

## Animated record status badges
- All seven themes: List View status indicators, form heading indicators and native indicators inside forms/child tables have a rounded outline, stronger label and short lift/zoom/glow on hover or keyboard focus. Semantic Frappe color classes retain their usual palette; older theme overrides of green/gray are corrected. The hover ring follows the active theme, including Studio custom colors.
- Plain, nonempty text-only status/workflow_state cells in child rows and read-only form values receive a theme-tinted neutral badge. Existing rich/custom HTML, editable controls, headers and validation errors are untouched. No record updates, filtering changes or new status inference are introduced.
- The existing unsaved theme tint remains for dirty forms. Continuous pulsing is replaced by a short hover interaction. Test animation-off and system reduced-motion preferences suppress movement.

## Transparent Link actions
- All seven themes: native Link field clear (X) and open (arrow) controls have transparent wrappers, compact 12px theme-colored glyphs with a 3.4-unit stroke, and short rotation/slide/zoom feedback. Main forms, expanded child rows, and dialog Link controls share the native markup. Hidden/permission-restricted actions and native events are preserved; visible icons get additional space at the input edge. Unknown browsers retain original SVG artwork.
- The added Save sizing and motion overrides have been removed, restoring the existing theme's original Save styling. Reduced-motion and Test animation-off still disable Link icon movement. No migration needed.

## Theme-aware field end border
- Existing Link, Dynamic Link, Select and Awesomplete input right-edge accents use the active theme's light border token instead of the hard-coded light green color. The shared Elastic/Test base rule also follows the token. Personal Studio colors are supported.
- Existing field sizing, backgrounds, focus/validation overrides and Test's compact form design remain unchanged. No new strip is added where a later style already uses a standard border.

## Premium List View (Test only)
- Test-only refresh: 40px fresh row/header defaults, white/alternate rows, subtle theme accent on hover and selected rows, stronger record names, neutral sorting chevrons on native sortable headings, and DocType-category icons (folder, box, person, invoice, payment, building or generic document). Record names retain their native full-text tooltips. Existing colored status badges and native quick actions are preserved; hover adds small icon feedback and a decorative open arrow on the record link.
- On desktop the list header sticks below the native navbar/page heading. The native sidebar filter controls receive a compact card layout; small screens retain native overlay behavior. No column reorder, synthetic records, new filtering, or permission changes.
- Studio > List View adds Test-only Animated row hover, Sticky list header and DocType-wise icons toggles alongside existing row height and Alternate row colors. Fresh Test default is 40px, previously saved Studio sizes remain intact, and applied settings are per user/browser. Restore Default returns to the new Test baseline. Test dark mode retains its palette; Studio customizations target light mode. Reduced motion is respected.
- The six production themes remain unchanged. No migration needed. Browser verification on the actual site is required for sticky positioning and custom list formatters.

## Theme-aware List View icons (all themes)
- Native List View toolbar and filter icons, sidebar toggle/dropdown icons, comments, favorite hearts and selectable checkboxes follow the active theme accent, including personal Studio colors. Primary buttons retain contrasting glyphs. Hover feedback is scoped to the control: refresh rotates, clear-filter X turns, sort/comment icons lift and other icons zoom. No row geometry or action handlers change.
- Favorite hearts remain outline or filled according to Frappe's real liked/active class. Disabled/readonly boolean cells and document status badges retain native meaning. Reduced-motion and Test animation-off suppress the new movement. Premium List layout remains Test-only; this icon update applies to all seven themes.

## Filter, View dropdown and Report View polish (all themes)
- Preserve the existing Filter popover. Its native remove-filter X rotates and zooms on hover; Add a Filter receives a small lift. Filter and clear-filter toolbar icons retain visible theme-colored glyphs and matching labels on the light theme hover surface, including applied filters and open popovers.
- The native View dropdown (entries marked with data-view) has theme-tinted hover/focus states and small icon motion. Report View's native toolbar icons also follow the active palette, with Refresh rotation. No menu options or handlers change.
- Native DocType Report View (Report Builder) uses theme-colored DataTable column headings, subtly striped data rows, hover/selection tint, matching inline filters, cell focus and column menus. Column sizes, native cell height, virtualization, resizing, report data and editable controls remain intact. Existing query-report pages and Test-only Premium List layout are not redesigned.
- All seven themes, personal Studio colors, Test dark palette and reduced-motion preferences are supported. Live ERP visual verification is still needed.

## Sort, Add Group and Filter dropdown highlights
- Sort and popup autocomplete options use current theme hover and keyboard highlights, including both FieldSelect li and ControlLink role=option markup.
- Native Add Group and Filter selects use customizable pickers on supporting desktop browsers. Other browsers and touch devices retain their OS picker, where option hover color is not guaranteed.
- Popup and toolbar X glyphs are bold 16px, with rotation and scale on hover. The separate 12px Link-field icons and native events remain unchanged. All seven themes, personal colors and reduced-motion preferences are supported. Live visual testing is required.

## Premium Filter popup (all themes)
- Native FilterGroup popovers receive a theme-gradient header, an accessible Close button, subtle neutral fields, and rounded Add/Clear/Apply buttons. Header uses the generic translated Filters label for every DocType. Existing per-row remove icons, editable field types, autocomplete suggestions, keyboard selection, dropdown arrows and filter handlers remain intact.
- Close follows Frappe's existing popover hide behavior, which applies current filters. It does not clear or discard them. Native values, including any pre-existing invalid filter, are not changed by the visual enhancement.
- Supports all seven palettes, Studio accent overrides, Test dark mode, small screens and reduced motion. No migration required. Verify real popover placement and filter events after deployment.

## Unified premium Desk popups and selection lists
- All seven themes use the approved Filter visual language on standard Frappe modals (assignment, attachments/upload, share, quick entry, settings, confirmations and other native dialogs). Existing titles and native close/minimize controls are preserved, with a dark theme gradient and white header text/icons. Normal enabled primary/secondary footer buttons and editable fields match; disabled, readonly, validation and explicitly semantic button states are excluded. Visible status dots retain their own colors.
- The Group By popover shares the Filter header design and native Bootstrap close path, with its own translated title. Existing group removal and aggregation behavior remain intact. Other Bootstrap popovers get the same rounded surface and gradient on any existing title; tooltips, toast/error indicators, browser dialogs and third-party custom popup implementations are not replaced.
- Standard dropdowns, Link/Awesomplete search options, multiselect options and DataTable column menus receive theme-colored hover, keyboard and selection states. Native single-select pickers use the progressive desktop CSS enhancement with right-aligned arrows. Unsupported browsers and touch devices retain native OS pickers. Original values, selection ticks, events, modal sizes, permissions, scrolling and positioning are unchanged. Studio accent, Test dark palette and reduced motion are supported. Live site testing remains required.

## Final compact popup headers and Desk action buttons
- Standard Frappe modals and already-titled Bootstrap popovers now match the approved Filter heading: 46px minimum height, 15px white title, matching gradient, 18px decorative glyph and 28px round native close/minimize buttons. Assignment, upload and sharing glyphs follow native field/container markers; other titles use a generic dialog glyph. Native semantic indicators and hidden/minimized states remain intact. Header controls are aligned in flow; long labels may wrap. Untitled informational popovers are not given fictitious titles.
- All seven themes use the Filter action visual language for standard primary/default/secondary/light Desk buttons, including form, workspace, list, report and child-table actions. Primary gradient, outline secondary, tinted hover, pill corners and consistent sprite contrast preserve original button dimensions and action handlers. Existing Filter/Group popovers, split picker controls, editor controls, semantic buttons, links, disabled colors and connected group geometry are excluded as appropriate. Reduced-motion and Test animation-off suppress movement.
- Theme Studio's fresh button radius defaults to 24px and the button preview matches the gradient/outline design. Existing personal button radius/shadow/hover choices remain available; saved custom corners are not overwritten. No record/permission/backend changes. Verify popup layout and button interactions on the real ERP after pulling.

## Viewport-safe dialogs, premium action corners and form activity
- Standard title-section-based Frappe dialogs are constrained to the current viewport with a scrollable body and visible native footer. Hidden/disabled actions stay hidden/disabled, and search, fullscreen, minimized and custom dialogs are excluded. The compact modal header gains the approved Filter radial sheen. Dropdowns inside long dialogs can scroll within the body.
- Earlier toolbar overrides are superseded for ordinary action buttons, including modal footer and child-table actions. Default corners are pill-shaped even for previously saved Studio settings. Existing radius values are retained; enable Buttons > Use custom button corners to reactivate a personal radius. Split controls, semantic actions, editor and picker controls remain excluded.
- Actual native .comment-input-wrapper and .new-timeline structures receive theme-tinted headings, timeline markers, event cards and matching action buttons. The document sidebar receives a card surface, hover highlights, stats and audit details. No timestamps, comment editor, history, permissions, likes/follow or handlers are replaced. All seven themes, Studio palette and reduced-motion support retained. Browser/ERP visual verification required.

## Lighter action buttons and creation actions
- Standard enabled standalone Desk buttons use a single 1px light theme border and no inset outline. Secondary controls have softer typography; Assigned To, Created By and Tags use neutral text at rest with theme highlights on hover. Pointer focus no longer draws an extra outline; keyboard focus remains clearly visible.
- Primary gradients use 96% and 80% of the active accent mixed with black instead of the former dark gradient. Add/New actions retain their original plus icon and receive a subtle raised gradient with hover emphasis. Native action labels/icons, existing Studio corner preferences, disabled/hidden states, connected button groups, semantic actions and the approved Filter/Group popup design remain unchanged. All seven themes, including Test dark-mode palette and reduced-motion handling. Verify on the real ERP after pulling.

## Compact rounded-rectangle action buttons
- Supersedes the oversized 44px text-action sizing. Standard actions use an 8px default radius, soft neutral secondary backgrounds and solid theme-colored primary actions. The form/list/report toolbar uses a shared 32px minimum height, 36px-wide icon buttons and natural text-button widths with 12px horizontal padding. Native icons, hover states, keyboard focus, hidden/disabled actions, grouped controls and semantic colors are retained.
- The approved Filter popup is restored to its previous compact sizing and its original styling is otherwise unchanged. Existing personal custom corner settings remain available. Theme Studio preview and fresh defaults match the new rounded rectangle. No non-button layout or behavior changes. Live browser verification required.

## ChannelTek theme
- Adds the eighth selectable theme (`channeltek`, ChannelTek), inspired by the orange and amber logo. The Desk uses a burnt-orange accent, warm cream tints and a pixel-tile navbar animation. Company logos and login authentication are unchanged.
- Toggle Theme, the per-user theme allowlist and User theme options include ChannelTek. Theme Studio supports the preset, independent Pixel Flow animation and Restore Default. Shared form, list, report, workspace, modal, button and icon styles include ChannelTek. Existing theme selectors retain their existing behavior. Live ERP verification is required after pulling.

## Switch Theme asset refresh
- Desk loads the versioned `abenext_theme_switcher_v2.js` asset, which exposes all eight choices. The old URL remains for compatibility with cached Desk pages and is no longer registered in hooks. The versioned script preserves the existing Workspace icon logic.
- ChannelTek has a dedicated orange Pixel Flow thumbnail, scoped to its switcher card. The live theme colors, other theme cards and native switch actions are unchanged.
- If the menu still shows seven entries, verify the server checkout contains this commit, rebuild the app, clear site caches, restart and hard-refresh the Desk. Inspect the Network tab for `abenext_theme_switcher_v2.js` if needed. A stale browser/server asset is a possible cause, not a confirmed live diagnosis.

## Theme-aware editable field colors
- All eight Desk palettes use a soft 8% active-accent tint on editable text, numeric, date, Link, Select and multiline controls in forms, child tables, list/report filters and standard dialogs, including Filter and Group By popovers. Border tint and focus ring follow the active accent and Theme Studio overrides; the Studio sample fields match.
- Existing field sizes, link edge widths, input arrows, read-only/disabled styles, validation indicators, specialist editors, navbar search, buttons, login and business logic are unchanged. The Test dark list/workspace/dialog palette uses its dark surface and light ink. No migration required. Visual verification on the deployed ERP is still required.

## Login Page Designer (preview release)
- A separate Login Page section in Theme Studio offers seven editable presets: Corporate Split, Glass Premium, Neural Network, Aurora, Liquid Waves, Image Immersive and Minimal Professional. Preview on desktop or mobile, using the native Frappe login logo (or the default Company logo fallback), with optional local logo and background image uploads.
- Customize alignment, layout, colors, glass/solid card, background image/animation/both, motion, logo size, card width/radius, button and branding copy. The image presets ship with an illustrative fallback rather than a photograph of the customer's factory. Upload the actual image for a matching result.
- Drafts and image copies are stored only in the current site's browser, scoped to the signed-in user. Import/export and reset are independent from Desk theme settings. No login form or credentials are collected by the preview. Real prompt-based AI generation and site-wide admin publishing are not included in this release. Existing public login templates, authentication and website assets are unchanged.
- After upgrading, refresh Desk and open ABE Theme Studio → Login Page. Preview the seven presets and upload images before choosing a live design.

## Sticky live preview
- On desktop (at least 781px wide and 480px high), the right-hand preview follows the settings page scroll below the navbar and sticky page heading. Applies to Workspace, Form, List, Splash and Login previews across every supported theme.
- Short desktop previews can be scrolled independently. Narrow or very short viewports retain normal document flow. Only Studio layout CSS changes; saved designs, login and authentication are unchanged.
- Sticky positioning and independent preview scrolling were exercised in a local Chromium fixture with matching Studio layout structure, including a sticky page header and clipping ancestor. Verify the actual deployed Desk layout after pulling.

## Business Portal and Modern Gradient (login preview)
- Adds two presets to the original seven, with reference-inspired blue/gold dashboard branding and purple/blue wave/product showcase layouts. Both use the configured site logo (or an uploaded logo), not the reference companies' logos. The dashboard graphics and POS device drawings are decorative samples, not actual company data or product photographs.
- The new presets include their own default palette, an editable highlight color, and customizable service or feature text. They retain image upload, animation settings, card positioning, desktop/mobile preview and the existing v1 browser draft/import format. Additional authentication options pictured in the references are not enabled or simulated as working actions.
- The public login and existing ERP themes remain unchanged. Verify rendering on the actual Desk after updating.

## Login field icons
- All nine Login Page Designer presets now display standalone email/username and password-lock SVG icons in their existing preview fields. Icon colors follow the selected login palette, with a lighter tint for dark/glass cards. No new field heights, authentication controls, credential inputs, or changes to the public login.
- Versioned CSS and JS assets refresh the preview after upgrade. The existing browser drafts and sticky preview remain compatible.

## Site login publishing (opt-in)
- Theme Studio → Login Page → Keep your design / Site login: Administrator and System Manager can publish the selected design or Restore Live Default. Save Draft remains personal and Restore Default only resets the local draft. Existing sites have no published design until an admin explicitly publishes.
- A bounded, validated site-private JSON file stores only visual settings and re-encoded raster images. Published settings/images are intentionally public through a read-only GET method. Do not publish confidential images. No authentication endpoint, login fields, credentials, or session handling are replaced. The native Frappe section container is decorated only when the expected native markup is present. Other/custom templates remain unchanged.
- Test in an incognito window; the normal logged-in browser can redirect to Desk. /login?abenext_login_default=1 bypasses the design even when a design is published. Restore Live Default removes the file. No schema migration needed. Back up private site files to retain published designs.
- Live layout is an adaptation of the Studio preview to Frappe's native controls (including existing optional auth methods); not pixel-identical. Confirm password login, forgot password, enabled email-link/SSO/LDAP, 2FA, mobile, custom logo and fallback on a test site before production publishing.

## Login preview rendering repair
- Restores the shared logo renderer to the Studio preview after the publishing refactor. All nine presets render with a site logo, a custom logo, missing-logo fallback or disabled logo. Preview errors now display a message rather than leaving an empty panel.
- No published settings, local drafts, authentication methods, or server-side publishing behavior are changed.

## Published login loading and diagnostics
- Login appearance assets are included directly in successful guest GET /login HTML responses via Frappe's after_request hook. Other pages, POSTs, redirects, signed-in users, unmodified default login and bypass requests are not changed. Standard Frappe and the known Abenext website authentication layout are supported; unknown templates remain untouched. Existing credentials and authentication handlers are not replaced.
- Existing published designs are reused. Test with /login?abenext_login_debug=1 in an incognito window: the banner reports whether the design applied, was not saved, an asset/API failed, or the template was not recognized. No banner on normal login. If necessary /login?abenext_login_default=1 retains original login.
- Confirm the installed site's login layout and authentication flows after updating; custom templates other than the recognized layouts may need a dedicated adapter.

## Abenext Game Zone
- Desk navbar Games opens a separate static page containing Snake, Space Runner, Car Racing and a 16-card memory match game (no wagering). Supports keyboard/WASD, touch arrows, pause, restart, and local best scores. Games pause when the page loses focus. The launcher does not navigate away from the active ERP record.
- The launcher prepares the offline cache in the background on an online Desk visit. Open Game Zone once, confirm "Ready for offline play", and bookmark the exact /assets/abenext_theme/games/index.html URL. HTTPS and service-worker-capable browsers are required for offline access; private browsing, storage clearing/eviction, or failed first-time setup can prevent offline access. A completely unloaded ERP page cannot show the launcher during an outage, but the prepared bookmarked game URL can still open.
- The worker is scoped to /assets/abenext_theme/games/ and caches only four explicitly listed static game assets. It never handles /app, login, APIs, credentials or ERP records. No backend calls or user identity for game logic; best scores and theme preference stay in local browser storage. All themes inherit matching accent colors. Online indicator reflects browser connectivity, not ERP server health.
- After update, test on the actual site: prepare online, disconnect network, reopen bookmarked page, play all four games, reconnect and use Back to ERP. No site schema changes.

## Abenext Game Zone v2
- Eight games: Snake, Space Runner, Car Racing, Card Match, Brick Breaker, 2048, Tic-Tac-Toe vs computer, and Minesweeper. Game selection opens an immersive full-window arena and requests native fullscreen from the click; browser restrictions can require clicking Full Screen again. The Desk launcher opens a separate tab (browsers do not grant automatic fullscreen to newly opened tabs). Return to Game Zone or press Escape to leave native fullscreen.
- New standard Abenext Game Round DocType requires bench migrate on each installed site. Results store player, game, score, active seconds and outcome. The API uses the active ERP session, rejects mismatched profile namespaces, and accepts only bounded validated game results; deterministic primary keys make resends idempotent. Casual scores are client-reported, not competitive anti-cheat scores. System Managers can read game records; users retrieve their own aggregate data via the API. The leaderboard displays pseudonymous aliases, not email addresses.
- Offline rounds use separate local browser namespaces supplied by Desk boot. The Game Zone syncs after reconnecting or reopening while signed in to that same account. An old account's pending rounds never upload under a different account; offline identity is a namespace, not authentication. Guest records and old v1 browser-shared scores are not attributed to any user. Browser storage is not a secure vault on shared devices; a full browser crash may lose an unfinished round. Active time excludes pauses, and a round is recorded when completed, restarted, switched or closed.
- First open the new /assets/abenext_theme/games/play.html URL online, wait for Ready for offline play, and bookmark it. Cache v2 contains seven game-only static assets, never ERP data or API responses. After deployment, verify migrations, two-user isolation, offline/reconnect sync, game play, fullscreen and existing ERP form preservation.

## Upgrade
```bash
cd ~/abenext-bench
nvm use 22
git -C apps/abenext_theme pull --ff-only upstream main
bench build --app abenext_theme
bench --site amnaelastic.com clear-cache
bench --site amnaelastic.com clear-website-cache
bench restart
```
The existing V1 Page does not need a new migration. If Theme Studio V1 has not been installed on a site, migrate that site first. Hard-refresh the browser.
