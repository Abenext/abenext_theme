# ABE Theme Studio (V1)

After pulling the app, migrate the installed sites and build assets. Select **Test** from Toggle Theme, then open **ABE Theme Studio** in the user menu (route `/app/theme-studio`).

- Six presets change the Test design only; they never switch or modify the six production themes.
- Workspace, Form, List and Splash use isolated sample previews. Save Draft does not change Desk. Apply to Me activates validated styling tokens for the real Test theme in the current browser.
- Draft and applied settings are separate and stored per site origin and authenticated user in browser storage. Reset restores the original Test design and removes the Studio preferences. Import/export uses JSON (64 KB import limit); no ERP data or arbitrary CSS is imported.
- Existing compact sidebar and dark preview remain separate V6 preferences. Studio's normal-width sidebar and Workspace/List color changes target light mode. Splash styling begins when the Desk assets load.
- No company-wide publishing, cross-browser sync, server settings database or login-page customization in V1. No business records, roles, transactions or permissions are modified.

## Install / upgrade
```bash
cd ~/abenext-bench
nvm use 22
git -C apps/abenext_theme pull --ff-only upstream main
bench --site amnaelastic.com migrate
bench build --app abenext_theme
bench --site amnaelastic.com clear-cache
bench --site amnaelastic.com clear-website-cache
bench restart
```
Migrate each other site on which the app is installed. Refresh the browser.
