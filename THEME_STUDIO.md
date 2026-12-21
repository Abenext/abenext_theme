# ABE Theme Studio V2 (Live)

Open ABE Theme Studio from the user menu, or `/app/theme-studio`, while using Water, Abenext, Elastic, Royal, Emerald, Titanium or Test.

- Save Draft changes only the preview. Apply to Me styles the actual current ERP Desk theme for the authenticated user in this browser.
- Each active theme has separate draft and applied settings. Existing Test preferences remain in their original storage key and are never automatically imported into live themes. Selecting another color preset customizes the current theme; it does not switch the native ERP theme. Reset removes only the current theme's personal Studio settings.
- Until Apply to Me, all live themes retain their original styles. Switching to unsupported themes removes Studio overrides. No company-wide publishing, shared defaults, cross-device storage, or business-data writes.
- JSON import/export retains V1 format and validated settings. Existing Test compact sidebar and dark preview remain separate options. Studio previews use sample records; the real ERP retains its data and actions.
- Default editor values approximate the existing live design; applying a preset may change sizing and styling as well as colors. The original theme can always be restored with Reset.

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
